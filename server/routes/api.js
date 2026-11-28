import { Router } from 'express';
import { requireAuth } from '../auth.js';
import { db, encrypt, decrypt, addAuditLog, getSetting, setSetting } from '../database.js';
import { createProvider, listProviderTypes } from '../providers/index.js';
import { listIPProviders, detectIPWithFallback } from '../ipdetect.js';
import { getStatus, restartProvider, forceUpdateProvider, forceUpdateDomain } from '../ddns.js';
import { listNotificationTypes, SENDERS } from '../notification/index.js';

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

// Providers CRUD
router.get('/providers', async (req, res) => {
  const providers = await db('providers').where({ user_id: req.session.userId });
  const result = providers.map(p => ({ ...p, credentials_enc: undefined }));
  res.json(result);
});

router.post('/providers', async (req, res) => {
  const { type, name, credentials, update_interval, ipv4_enabled, ipv6_enabled, ip4_provider, ip6_provider } = req.body;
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
    ip4_provider: ip4_provider || 'cloudflare',
    ip6_provider: ip6_provider || 'cloudflare'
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
  if (req.body.ip4_provider) updates.ip4_provider = req.body.ip4_provider;
  if (req.body.ip6_provider) updates.ip6_provider = req.body.ip6_provider;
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
  const providerId = req.query.provider_id;
  const q = db('domains');
  if (providerId) q.where({ provider_id: providerId });
  const domains = await q;
  res.json(domains);
});

router.post('/domains', async (req, res) => {
  const { provider_id, domain, record_type, proxied, ttl, enabled } = req.body;
  if (!provider_id || !domain) return res.status(400).json({ error: 'Provider and domain required' });
  const p = await db('providers').where({ id: provider_id, user_id: req.session.userId }).first();
  if (!p) return res.status(404).json({ error: 'Provider not found' });

  const [id] = await db('domains').insert({
    provider_id, domain: domain.toLowerCase().trim(),
    record_type: record_type || 'A',
    proxied: proxied || false,
    ttl: ttl || 1,
    enabled: enabled !== false
  });
  await addAuditLog(req.session.userId, 'domain_add', `Added domain: ${domain}`, req.ip);
  res.json({ id, success: true });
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
});

router.put('/domains/:id', async (req, res) => {
  const d = await db('domains').where({ id: req.params.id }).first();
  if (!d) return res.status(404).json({ error: 'Domain not found' });
  const updates = {};
  if (req.body.enabled !== undefined) updates.enabled = req.body.enabled;
  if (req.body.record_type) updates.record_type = req.body.record_type;
  if (req.body.proxied !== undefined) updates.proxied = req.body.proxied;
  if (req.body.ttl) updates.ttl = req.body.ttl;
  await db('domains').where({ id: req.params.id }).update(updates);
  res.json({ success: true });
});

router.delete('/domains/:id', async (req, res) => {
  const d = await db('domains').where({ id: req.params.id }).first();
  if (!d) return res.status(404).json({ error: 'Domain not found' });
  await db('domains').where({ id: req.params.id }).del();
  await addAuditLog(req.session.userId, 'domain_delete', `Deleted domain: ${d.domain}`, req.ip);
  res.json({ success: true });
});

router.post('/domains/:id/update', async (req, res) => {
  try {
    const result = await forceUpdateDomain(parseInt(req.params.id));
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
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

router.put('/settings', async (req, res) => {
  for (const [key, value] of Object.entries(req.body)) {
    await setSetting(key, String(value));
  }
  await addAuditLog(req.session.userId, 'settings_update', 'Settings updated', req.ip);
  res.json({ success: true });
});

// Audit log
router.get('/audit-log', async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit || '100'), 500);
  const logs = await db('audit_log').orderBy('created_at', 'desc').limit(limit);
  res.json(logs);
});

export default router;
