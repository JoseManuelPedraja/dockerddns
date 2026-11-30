import { readFileSync } from 'fs';
import fetch from 'node-fetch';
import { db, decrypt, encrypt, getSetting } from './database.js';
import { detectIPWithFallback } from './ipdetect.js';
import { createProvider } from './providers/index.js';
import { sendNotifications } from './notification/index.js';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

const timers = new Map();
let io = null;
let latestRelease = null;
let lastUpdateCheck = 0;
const UPDATE_CHECK_INTERVAL = 6 * 60 * 60 * 1000;

async function checkForUpdates() {
  const now = Date.now();
  if (latestRelease && now - lastUpdateCheck < UPDATE_CHECK_INTERVAL) return latestRelease;
  try {
    const res = await fetch('https://api.github.com/repos/JoseManuelPedraja/dockerddns/releases/latest', {
      headers: { 'Accept': 'application/vnd.github.v3+json', 'User-Agent': 'DockerDDNS' },
      signal: AbortSignal.timeout(5000)
    });
    if (res.ok) {
      const data = await res.json();
      const latest = (data.tag_name || '').replace(/^v/, '');
      latestRelease = { version: latest, url: data.html_url, published: data.published_at };
      lastUpdateCheck = now;
    }
  } catch { /* silent — don't block status */ }
  return latestRelease;
}

export function setSocketIO(socketIO) { io = socketIO; }

function emit(event, data) {
  if (io) io.emit(event, data);
}

async function addLog(domainId, providerId, domain, providerName, action, oldIp, newIp, status, message) {
  await db('update_logs').insert({
    domain_id: domainId, provider_id: providerId,
    domain, provider_name: providerName,
    action, old_ip: oldIp, new_ip: newIp, status, message
  });
  const days = parseInt(await getSetting('log_retention_days', '90')) || 0;
  if (days > 0) {
    const cutoff = new Date(Date.now() - days * 86400000).toISOString();
    await db('update_logs').where('created_at', '<', cutoff).del();
  }
}

async function updateSingleRecord(provider, providerRow, domainRow, recordType, family) {
  const ipProvider = await getSetting('ip_provider') || 'cloudflare';
  const { ip } = await detectIPWithFallback(ipProvider, family);
  const result = await provider.update(domainRow.domain, ip, recordType);
  return { ...result, ip, recordType, family };
}

async function updateDomain(providerRow, domainRow) {
  const creds = JSON.parse(decrypt(providerRow.credentials_enc));
  const provider = createProvider(providerRow.type, creds);
  const isDual = domainRow.record_type === 'A+AAAA';

  try {
    if (isDual) {
      const results = await Promise.allSettled([
        updateSingleRecord(provider, providerRow, domainRow, 'A', 'v4'),
        updateSingleRecord(provider, providerRow, domainRow, 'AAAA', 'v6')
      ]);

      const v4 = results[0].status === 'fulfilled' ? results[0].value : null;
      const v6 = results[1].status === 'fulfilled' ? results[1].value : null;
      const errors = [];
      if (results[0].status === 'rejected') errors.push(`A: ${results[0].reason.message}`);
      if (results[1].status === 'rejected') errors.push(`AAAA: ${results[1].reason.message}`);

      const dbUpdate = { status: errors.length ? 'error' : 'ok', last_updated: new Date().toISOString() };
      if (v4) dbUpdate.current_ip = v4.ip;
      if (v6) dbUpdate.current_ipv6 = v6.ip;
      if (errors.length) dbUpdate.last_error = errors.join('; ').slice(0, 500);
      else dbUpdate.last_error = null;
      await db('domains').where({ id: domainRow.id }).update(dbUpdate);

      let anyChanged = false;
      if (v4?.changed) {
        anyChanged = true;
        await addLog(domainRow.id, providerRow.id, domainRow.domain, providerRow.name,
          'update-A', v4.old_ip || domainRow.current_ip, v4.ip, 'success', 'IPv4 updated');
        await db('ip_history').insert({ domain_id: domainRow.id, domain: domainRow.domain, ip: v4.ip, ip_type: 'v4', source: providerRow.name });
      }
      if (v6?.changed) {
        anyChanged = true;
        await addLog(domainRow.id, providerRow.id, domainRow.domain, providerRow.name,
          'update-AAAA', v6.old_ip || domainRow.current_ipv6, v6.ip, 'success', 'IPv6 updated');
        await db('ip_history').insert({ domain_id: domainRow.id, domain: domainRow.domain, ip: v6.ip, ip_type: 'v6', source: providerRow.name });
      }
      if (anyChanged) {
        emit('domain:updated', { id: domainRow.id, domain: domainRow.domain, ip: v4?.ip, ipv6: v6?.ip });
        await sendNotifications('ip_change', {
          domain: domainRow.domain, provider: providerRow.name,
          old_ip: v4?.old_ip || domainRow.current_ip, new_ip: v4?.ip || v6?.ip
        });
      } else {
        emit('domain:checked', { id: domainRow.id, domain: domainRow.domain, ip: v4?.ip, ipv6: v6?.ip });
      }

      if (errors.length) {
        for (const e of errors) {
          await addLog(domainRow.id, providerRow.id, domainRow.domain, providerRow.name, 'update', null, null, 'error', e);
        }
        emit('domain:error', { id: domainRow.id, domain: domainRow.domain, error: errors.join('; ') });
        await sendNotifications('error', { domain: domainRow.domain, provider: providerRow.name, error: errors.join('; ') });
      }

      return { success: !errors.length, changed: anyChanged, ip: v4?.ip, ipv6: v6?.ip };
    }

    const family = domainRow.record_type === 'AAAA' ? 'v6' : 'v4';
    const ipProvider = await getSetting('ip_provider') || 'cloudflare';
    const { ip } = await detectIPWithFallback(ipProvider, family);
    const result = await provider.update(domainRow.domain, ip, domainRow.record_type);

    await db('domains').where({ id: domainRow.id }).update({
      current_ip: ip, status: 'ok', last_error: null, last_updated: new Date().toISOString()
    });

    if (result.changed) {
      await addLog(domainRow.id, providerRow.id, domainRow.domain, providerRow.name,
        'update', result.old_ip || domainRow.current_ip, ip, 'success', 'IP updated');
      await db('ip_history').insert({ domain_id: domainRow.id, domain: domainRow.domain, ip, ip_type: family, source: providerRow.name });
      emit('domain:updated', { id: domainRow.id, domain: domainRow.domain, ip, old_ip: result.old_ip });
      await sendNotifications('ip_change', {
        domain: domainRow.domain, provider: providerRow.name,
        old_ip: result.old_ip || domainRow.current_ip, new_ip: ip
      });
    } else {
      emit('domain:checked', { id: domainRow.id, domain: domainRow.domain, ip });
    }

    return { success: true, changed: result.changed, ip };
  } catch (err) {
    const msg = err.message || 'Unknown error';
    await db('domains').where({ id: domainRow.id }).update({
      status: 'error', last_error: msg.slice(0, 500), last_updated: new Date().toISOString()
    });
    await addLog(domainRow.id, providerRow.id, domainRow.domain, providerRow.name,
      'update', null, null, 'error', msg);
    emit('domain:error', { id: domainRow.id, domain: domainRow.domain, error: msg });
    await sendNotifications('error', {
      domain: domainRow.domain, provider: providerRow.name, error: msg
    });
    return { success: false, error: msg };
  }
}

async function runProviderUpdate(providerId) {
  const provider = await db('providers').where({ id: providerId, enabled: true }).first();
  if (!provider) return;
  const domains = await db('domains').where({ provider_id: providerId, enabled: true });
  const results = [];
  for (const domain of domains) {
    results.push(await updateDomain(provider, domain));
  }
  emit('provider:updated', { id: providerId, name: provider.name, results });
  return results;
}

function scheduleProvider(providerId, intervalSec) {
  stopProvider(providerId);
  const run = () => runProviderUpdate(providerId).catch(() => {});
  run();
  const timer = setInterval(run, intervalSec * 1000);
  timers.set(providerId, timer);
}

function stopProvider(providerId) {
  const timer = timers.get(providerId);
  if (timer) {
    clearInterval(timer);
    timers.delete(providerId);
  }
}

export async function startAllProviders() {
  const providers = await db('providers').where({ enabled: true });
  for (const p of providers) {
    scheduleProvider(p.id, p.update_interval || 300);
  }
  console.log(`[DDNS] Started ${providers.length} provider(s)`);
}

export async function restartProvider(providerId) {
  const p = await db('providers').where({ id: providerId }).first();
  if (!p) return;
  if (p.enabled) scheduleProvider(p.id, p.update_interval || 300);
  else stopProvider(p.id);
}

export async function stopAllProviders() {
  for (const [id] of timers) stopProvider(id);
}

export async function forceUpdateProvider(providerId) {
  return runProviderUpdate(providerId);
}

export async function forceUpdateDomain(domainId) {
  const domain = await db('domains').where({ id: domainId }).first();
  if (!domain) throw new Error('Domain not found');
  const provider = await db('providers').where({ id: domain.provider_id }).first();
  if (!provider) throw new Error('Provider not found');
  return updateDomain(provider, domain);
}

export async function getStatus() {
  const providers = await db('providers').select('id', 'name', 'type', 'enabled', 'update_interval');
  const domains = await db('domains');
  const ipProviders = ['cloudflare', 'ipify', 'icanhazip', 'ifconfig', 'seeip'];

  const ipProvider = await getSetting('ip_provider') || 'cloudflare';
  const [v4Result, v6Result] = await Promise.allSettled([
    detectIPWithFallback(ipProvider, 'v4'),
    detectIPWithFallback(ipProvider, 'v6')
  ]);

  return {
    current_ipv4: v4Result.status === 'fulfilled' ? v4Result.value.ip : null,
    current_ipv6: v6Result.status === 'fulfilled' ? v6Result.value.ip : null,
    providers: providers.map(p => ({
      ...p,
      domains: domains.filter(d => d.provider_id === p.id),
      running: timers.has(p.id)
    })),
    total_domains: domains.length,
    active_domains: domains.filter(d => d.enabled).length,
    ok_domains: domains.filter(d => d.status === 'ok').length,
    error_domains: domains.filter(d => d.status === 'error').length,
    ip_providers: ipProviders,
    version: pkg.version,
    update: await checkForUpdates()
  };
}
