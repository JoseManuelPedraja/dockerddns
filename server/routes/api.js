import { Router } from 'express';
import { requireAuth } from '../auth.js';
import { db, encrypt, decrypt, addAuditLog, getSetting, setSetting } from '../database.js';
import { createProvider, listProviderTypes } from '../providers/index.js';
import { listIPProviders, detectIPWithFallback, testAllProviders } from '../ipdetect.js';
import { getStatus, restartProvider, forceUpdateProvider, forceUpdateDomain } from '../ddns.js';
import { listNotificationTypes, SENDERS } from '../notification/index.js';

import { checkCertificate } from '../sslcheck.js';
import { generateApiToken, hashToken } from '../auth.js';

const router = Router();
router.use(requireAuth);

// Dashboard
router.get('/status', async (req, res) => {
  const status = await getStatus();
  res.json(status);
});

router.get('/ip/detect/:family?', async (req, res) => {
  try {
    const family = req.params.family || 'v4';
    const provider = req.query.provider || 'cloudflare';
    const result = await detectIPWithFallback(provider, family);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Provider types
router.get('/provider-types', (req, res) => {
  res.json(listProviderTypes());
});

router.get('/ip-providers', (req, res) => {
  res.json(listIPProviders());
});

router.get('/ip/test-all', async (req, res) => {
  try {
    const family = req.query.family || 'v4';
    const results = await testAllProviders(family);
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Providers CRUD
router.get('/providers', async (req, res) => {
  const providers = await db('providers').where({ user_id: req.session.userId });
  const result = providers.map(p => ({ ...p, credentials_enc: undefined }));
  res.json(result);
});

router.post('/providers', async (req, res) => {
  const { type, name, credentials, update_interval, ipv4_enabled, ipv6_enabled } = req.body;
  if (!type || !name || !credentials) return res.status(400).json({ error: 'Missing required fields' });

  try {
    const provider = createProvider(type, credentials);
    await provider.verify();
  } catch (err) {
    return res.status(400).json({ error: `Verification failed: ${err.message}` });
  }

  const credEnc = encrypt(JSON.stringify(credentials));
  const [id] = await db('providers').insert({
    user_id: req.session.userId, type, name,
    credentials_enc: credEnc,
    update_interval: update_interval || 300,
    ipv4_enabled: ipv4_enabled !== false,
    ipv6_enabled: ipv6_enabled || false,
  });
  await restartProvider(id);
  await addAuditLog(req.session.userId, 'provider_add', `Added provider: ${name} (${type})`, req.ip);
  res.json({ id, success: true });
});

router.put('/providers/:id', async (req, res) => {
  const p = await db('providers').where({ id: req.params.id, user_id: req.session.userId }).first();
  if (!p) return res.status(404).json({ error: 'Provider not found' });

  const updates = {};
  if (req.body.name) updates.name = req.body.name;
  if (req.body.enabled !== undefined) updates.enabled = req.body.enabled;
  if (req.body.update_interval) updates.update_interval = req.body.update_interval;
  if (req.body.ipv4_enabled !== undefined) updates.ipv4_enabled = req.body.ipv4_enabled;
  if (req.body.ipv6_enabled !== undefined) updates.ipv6_enabled = req.body.ipv6_enabled;
  if (req.body.credentials) {
    try {
      const provider = createProvider(p.type, req.body.credentials);
      await provider.verify();
    } catch (err) {
      return res.status(400).json({ error: `Verification failed: ${err.message}` });
    }
    updates.credentials_enc = encrypt(JSON.stringify(req.body.credentials));
  }
  updates.updated_at = new Date().toISOString();

  await db('providers').where({ id: req.params.id }).update(updates);
  await restartProvider(parseInt(req.params.id));
  await addAuditLog(req.session.userId, 'provider_update', `Updated provider: ${p.name}`, req.ip);
  res.json({ success: true });
});

router.delete('/providers/:id', async (req, res) => {
  const p = await db('providers').where({ id: req.params.id, user_id: req.session.userId }).first();
  if (!p) return res.status(404).json({ error: 'Provider not found' });
  await db('providers').where({ id: req.params.id }).del();
  await restartProvider(parseInt(req.params.id));
  await addAuditLog(req.session.userId, 'provider_delete', `Deleted provider: ${p.name}`, req.ip);
  res.json({ success: true });
});

router.post('/providers/:id/update', async (req, res) => {
  const p = await db('providers').where({ id: req.params.id, user_id: req.session.userId }).first();
  if (!p) return res.status(404).json({ error: 'Provider not found' });
  const results = await forceUpdateProvider(parseInt(req.params.id));
  res.json({ success: true, results });
});

router.get('/providers/:id/import-domains', async (req, res) => {
  const p = await db('providers').where({ id: req.params.id, user_id: req.session.userId }).first();
  if (!p) return res.status(404).json({ error: 'Provider not found' });
  try {
    const creds = JSON.parse(decrypt(p.credentials_enc));
    const provider = createProvider(p.type, creds);
    const domains = await provider.listDomains();
    res.json(domains);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Domains CRUD
router.get('/domains', async (req, res) => {
  const userProviders = await db('providers').where({ user_id: req.session.userId }).select('id');
  const providerIds = userProviders.map(p => p.id);
  const providerId = req.query.provider_id;
  let q = db('domains').whereIn('provider_id', providerIds);
  if (providerId) q = q.where({ provider_id: providerId });
  const domains = await q;
  res.json(domains);
});

router.post('/domains', async (req, res) => {
  const { provider_id, domain, record_type, proxied, ttl, enabled, tags } = req.body;
  if (!provider_id || !domain) return res.status(400).json({ error: 'Provider and domain required' });
  const p = await db('providers').where({ id: provider_id, user_id: req.session.userId }).first();
  if (!p) return res.status(404).json({ error: 'Provider not found' });

  const [id] = await db('domains').insert({
    provider_id, domain: domain.toLowerCase().trim(),
    record_type: record_type || 'A',
    proxied: proxied || false,
    ttl: ttl || 1,
    enabled: enabled !== false,
    tags: tags || ''
  });
  await addAuditLog(req.session.userId, 'domain_add', `Added domain: ${domain}`, req.ip);
  res.json({ id, success: true });
  forceUpdateDomain(id).catch(() => {});
});

router.post('/domains/bulk', async (req, res) => {
  const { provider_id, domains } = req.body;
  if (!provider_id || !domains?.length) return res.status(400).json({ error: 'Missing fields' });
  const p = await db('providers').where({ id: provider_id, user_id: req.session.userId }).first();
  if (!p) return res.status(404).json({ error: 'Provider not found' });

  const ids = [];
  for (const d of domains) {
    const [id] = await db('domains').insert({
      provider_id,
      domain: (d.domain || d).toLowerCase().trim(),
      record_type: d.record_type || 'A',
      proxied: d.proxied || false,
      ttl: d.ttl || 1,
      enabled: true
    });
    ids.push(id);
  }
  await addAuditLog(req.session.userId, 'domain_bulk_add', `Imported ${ids.length} domains`, req.ip);
  res.json({ ids, success: true });
  for (const id of ids) forceUpdateDomain(id).catch(() => {});
});

router.put('/domains/:id', async (req, res) => {
  const d = await db('domains').where({ id: req.params.id }).first();
  if (!d) return res.status(404).json({ error: 'Domain not found' });
  const p = await db('providers').where({ id: d.provider_id, user_id: req.session.userId }).first();
  if (!p) return res.status(403).json({ error: 'Forbidden' });
  const updates = {};
  if (req.body.enabled !== undefined) updates.enabled = req.body.enabled;
  if (req.body.domain) updates.domain = req.body.domain.toLowerCase().trim();
  if (req.body.record_type) updates.record_type = req.body.record_type;
  if (req.body.proxied !== undefined) updates.proxied = req.body.proxied;
  if (req.body.ttl) updates.ttl = req.body.ttl;
  if (req.body.tags !== undefined) updates.tags = req.body.tags;
  if (req.body.provider_id) {
    const np = await db('providers').where({ id: req.body.provider_id, user_id: req.session.userId }).first();
    if (np) updates.provider_id = req.body.provider_id;
  }
  await db('domains').where({ id: req.params.id }).update(updates);
  res.json({ success: true });
});

router.delete('/domains/:id', async (req, res) => {
  const d = await db('domains').where({ id: req.params.id }).first();
  if (!d) return res.status(404).json({ error: 'Domain not found' });
  const p = await db('providers').where({ id: d.provider_id, user_id: req.session.userId }).first();
  if (!p) return res.status(403).json({ error: 'Forbidden' });
  await db('domains').where({ id: req.params.id }).del();
  await addAuditLog(req.session.userId, 'domain_delete', `Deleted domain: ${d.domain}`, req.ip);
  res.json({ success: true });
});

router.post('/domains/:id/update', async (req, res) => {
  const d = await db('domains').where({ id: req.params.id }).first();
  if (!d) return res.status(404).json({ error: 'Domain not found' });
  const p = await db('providers').where({ id: d.provider_id, user_id: req.session.userId }).first();
  if (!p) return res.status(403).json({ error: 'Forbidden' });
  try {
    const result = await forceUpdateDomain(parseInt(req.params.id));
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DNS propagation check (server-side DoH queries)
router.get('/domains/:id/check-propagation', async (req, res) => {
  const d = await db('domains').where({ id: req.params.id }).first();
  if (!d) return res.status(404).json({ error: 'Domain not found' });
  const rtype = (d.record_type === 'A+AAAA' ? 'A' : d.record_type) || 'A';
  const expected = rtype === 'AAAA' ? d.current_ipv6 : d.current_ip;

  const resolvers = [
    { name: 'Cloudflare', url: `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(d.domain)}&type=${rtype}` },
    { name: 'Google', url: `https://dns.google/resolve?name=${encodeURIComponent(d.domain)}&type=${rtype}` },
    { name: 'Quad9', url: `https://dns.quad9.net:5053/dns-query?name=${encodeURIComponent(d.domain)}&type=${rtype}` }
  ];
  const dnsType = rtype === 'AAAA' ? 28 : 1;

  const results = await Promise.allSettled(resolvers.map(async r => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const resp = await fetch(r.url, { headers: { Accept: 'application/dns-json' }, signal: ctrl.signal });
      clearTimeout(timer);
      if (!resp.ok) return { resolver: r.name, ips: [], error: false };
      const data = await resp.json();
      const ips = (data.Answer || []).filter(a => a.type === dnsType).map(a => a.data);
      return { resolver: r.name, ips, match: ips.includes(expected) };
    } catch { clearTimeout(timer); return { resolver: r.name, ips: [], error: true }; }
  }));

  const checks = results.map(r => r.status === 'fulfilled' ? r.value : { resolver: '?', ips: [], error: true });
  res.json({ domain: d.domain, expected: expected || null, type: rtype, results: checks });
});

// Logs
router.get('/logs', async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit || '100'), 500);
  const offset = parseInt(req.query.offset || '0');
  const logs = await db('update_logs').orderBy('created_at', 'desc').limit(limit).offset(offset);
  const total = (await db('update_logs').count('id as c').first()).c;
  res.json({ logs, total });
});

router.delete('/logs', async (req, res) => {
  await db('update_logs').del();
  await addAuditLog(req.session.userId, 'logs_clear', 'Cleared update logs', req.ip);
  res.json({ success: true });
});

// Notifications
router.get('/notification-types', (req, res) => {
  res.json(listNotificationTypes());
});

router.get('/notifications', async (req, res) => {
  const channels = await db('notifications');
  res.json(channels.map(c => ({ ...c, config_enc: undefined })));
});

router.post('/notifications', async (req, res) => {
  const { type, name, config, on_ip_change, on_error, on_restore } = req.body;
  if (!type || !name || !config) return res.status(400).json({ error: 'Missing fields' });
  const configEnc = encrypt(JSON.stringify(config));
  const [id] = await db('notifications').insert({
    type, name, config_enc: configEnc,
    on_ip_change: on_ip_change !== false,
    on_error: on_error !== false,
    on_restore: on_restore !== false
  });
  await addAuditLog(req.session.userId, 'notification_add', `Added notification: ${name} (${type})`, req.ip);
  res.json({ id, success: true });
});

router.put('/notifications/:id', async (req, res) => {
  const n = await db('notifications').where({ id: req.params.id }).first();
  if (!n) return res.status(404).json({ error: 'Notification not found' });
  const updates = {};
  if (req.body.name) updates.name = req.body.name;
  if (req.body.enabled !== undefined) updates.enabled = req.body.enabled;
  if (req.body.on_ip_change !== undefined) updates.on_ip_change = req.body.on_ip_change;
  if (req.body.on_error !== undefined) updates.on_error = req.body.on_error;
  if (req.body.on_restore !== undefined) updates.on_restore = req.body.on_restore;
  if (req.body.config) updates.config_enc = encrypt(JSON.stringify(req.body.config));
  await db('notifications').where({ id: req.params.id }).update(updates);
  res.json({ success: true });
});

router.delete('/notifications/:id', async (req, res) => {
  await db('notifications').where({ id: req.params.id }).del();
  await addAuditLog(req.session.userId, 'notification_delete', 'Deleted notification channel', req.ip);
  res.json({ success: true });
});

router.post('/notifications/:id/test', async (req, res) => {
  const n = await db('notifications').where({ id: req.params.id }).first();
  if (!n) return res.status(404).json({ error: 'Not found' });
  try {
    const config = JSON.parse(decrypt(n.config_enc));
    const sender = SENDERS[n.type];
    if (!sender) return res.status(400).json({ error: 'Unknown type' });
    await sender(config, 'DDNS Panel Test', 'This is a test notification from your DDNS Panel.');
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Settings
router.get('/settings', async (req, res) => {
  const settings = await db('settings');
  const obj = {};
  for (const s of settings) obj[s.key] = s.value;
  res.json(obj);
});

const ALLOWED_SETTINGS = new Set([
  'status_page_enabled', 'status_page_title', 'ip_provider', 'log_retention_days'
]);
router.put('/settings', async (req, res) => {
  for (const [key, value] of Object.entries(req.body)) {
    if (!ALLOWED_SETTINGS.has(key)) continue;
    await setSetting(key, String(value).slice(0, 500));
  }
  await addAuditLog(req.session.userId, 'settings_update', 'Settings updated', req.ip);
  res.json({ success: true });
});

// Backup & Restore
router.get('/backup', async (req, res) => {
  const providers = await db('providers').where({ user_id: req.session.userId });
  const domains = await db('domains');
  const notifications = await db('notifications');
  const settings = await db('settings');
  res.json({
    version: 1,
    created: new Date().toISOString(),
    providers: providers.map(p => ({ type: p.type, name: p.name, credentials_enc: p.credentials_enc, update_interval: p.update_interval, ipv4_enabled: p.ipv4_enabled, ipv6_enabled: p.ipv6_enabled, enabled: p.enabled })),
    domains: domains.map(d => ({ provider_name: providers.find(p => p.id === d.provider_id)?.name, domain: d.domain, record_type: d.record_type, proxied: d.proxied, ttl: d.ttl, enabled: d.enabled, tags: d.tags || '' })),
    notifications: notifications.map(n => ({ type: n.type, name: n.name, config_enc: n.config_enc, on_ip_change: n.on_ip_change, on_error: n.on_error, on_restore: n.on_restore, enabled: n.enabled })),
    settings: settings.reduce((o, s) => { o[s.key] = s.value; return o; }, {})
  });
});

router.post('/restore', async (req, res) => {
  const data = req.body;
  if (!data?.version || !data.providers) return res.status(400).json({ error: 'Invalid backup file' });
  let imported = { providers: 0, domains: 0, notifications: 0 };
  for (const p of data.providers || []) {
    const existing = await db('providers').where({ name: p.name, user_id: req.session.userId }).first();
    if (existing) continue;
    const [id] = await db('providers').insert({ user_id: req.session.userId, type: p.type, name: p.name, credentials_enc: p.credentials_enc, update_interval: p.update_interval || 300, ipv4_enabled: p.ipv4_enabled !== false, ipv6_enabled: p.ipv6_enabled || false, enabled: p.enabled !== false });
    imported.providers++;
    const providerDomains = (data.domains || []).filter(d => d.provider_name === p.name);
    for (const d of providerDomains) {
      const existingDom = await db('domains').where({ domain: d.domain, provider_id: id }).first();
      if (existingDom) continue;
      await db('domains').insert({ provider_id: id, domain: d.domain, record_type: d.record_type || 'A', proxied: d.proxied || false, ttl: d.ttl || 1, enabled: d.enabled !== false });
      imported.domains++;
    }
  }
  for (const n of data.notifications || []) {
    const existing = await db('notifications').where({ name: n.name, type: n.type }).first();
    if (existing) continue;
    await db('notifications').insert({ type: n.type, name: n.name, config_enc: n.config_enc, on_ip_change: n.on_ip_change !== false, on_error: n.on_error !== false, on_restore: n.on_restore !== false, enabled: n.enabled !== false });
    imported.notifications++;
  }
  for (const [key, value] of Object.entries(data.settings || {})) {
    if (key === 'setup_done') continue;
    await setSetting(key, String(value));
  }
  await addAuditLog(req.session.userId, 'backup_restore', `Restored: ${imported.providers} providers, ${imported.domains} domains, ${imported.notifications} notifications`, req.ip);
  const { startAllProviders } = await import('../ddns.js');
  await startAllProviders();
  res.json({ success: true, imported });
});

// API Tokens
router.get('/api-tokens', async (req, res) => {
  const tokens = await db('api_tokens').where({ user_id: req.session.userId }).select('id', 'name', 'prefix', 'last_used', 'created_at');
  res.json(tokens);
});

router.post('/api-tokens', async (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Name required' });
  const token = generateApiToken();
  const hash = hashToken(token);
  const [id] = await db('api_tokens').insert({ user_id: req.session.userId, name, token_hash: hash, prefix: token.slice(0, 8) });
  await addAuditLog(req.session.userId, 'token_create', `Created API token: ${name}`, req.ip);
  res.json({ id, token, name, prefix: token.slice(0, 8) });
});

router.delete('/api-tokens/:id', async (req, res) => {
  const t = await db('api_tokens').where({ id: req.params.id, user_id: req.session.userId }).first();
  if (!t) return res.status(404).json({ error: 'Token not found' });
  await db('api_tokens').where({ id: req.params.id }).del();
  await addAuditLog(req.session.userId, 'token_delete', `Deleted API token: ${t.name}`, req.ip);
  res.json({ success: true });
});

// SSL certificate check
router.get('/domains/:id/ssl', async (req, res) => {
  const d = await db('domains').where({ id: req.params.id }).first();
  if (!d) return res.status(404).json({ error: 'Domain not found' });
  const hostname = d.domain.replace(/^\*\./, '');
  try {
    const cert = await checkCertificate(hostname);
    res.json(cert);
  } catch (err) {
    res.json({ error: err.message, subject: hostname, daysLeft: null, expired: null });
  }
});

// IP History
router.get('/ip-history', async (req, res) => {
  const { domain_id, days } = req.query;
  const cutoff = new Date(Date.now() - (parseInt(days) || 30) * 86400000).toISOString();
  let q = db('ip_history').where('changed_at', '>=', cutoff).orderBy('changed_at', 'desc').limit(500);
  if (domain_id) q = q.where({ domain_id: parseInt(domain_id) });
  const history = await q;
  res.json(history);
});

// Audit log
router.get('/audit-log', async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit || '100'), 500);
  const logs = await db('audit_log').orderBy('created_at', 'desc').limit(limit);
  res.json(logs);
});

export default router;
