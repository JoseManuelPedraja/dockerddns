import { Router } from 'express';
import { createUser, verifyPassword, changePassword, setupTotp, verifyTotp, enableTotp, disableTotp, isSetupComplete, requireAuth } from '../auth.js';
import { db, addAuditLog } from '../database.js';
import QRCode from 'qrcode';

const router = Router();

router.get('/setup-status', async (req, res) => {
  res.json({ setup_complete: await isSetupComplete() });
});

router.post('/setup', async (req, res) => {
  if (await isSetupComplete()) return res.status(400).json({ error: 'Setup already complete' });
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Username and password required' });
  if (typeof password !== 'string' || password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });
  const id = await createUser(username, password);
  req.session.userId = id;
  req.session.username = username;
  await addAuditLog(id, 'setup', 'Initial setup completed', req.ip);
  res.json({ success: true });
});

router.post('/login', async (req, res) => {
  const { username, password, totp_token } = req.body;
  const user = await verifyPassword(username, password);
  if (!user) {
    await addAuditLog(null, 'login_failed', `Failed login for: ${username}`, req.ip);
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (user.totp_enabled) {
    if (!totp_token) return res.json({ requires_totp: true });
    const valid = await verifyTotp(user.id, totp_token);
    if (!valid) return res.status(401).json({ error: 'Invalid 2FA code' });
  }
  req.session.userId = user.id;
  req.session.username = user.username;
  await addAuditLog(user.id, 'login', 'User logged in', req.ip);
  res.json({ success: true, username: user.username });
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => res.json({ success: true }));
});

router.get('/me', requireAuth, async (req, res) => {
  const user = await db('users').where({ id: req.session.userId }).select('id', 'username', 'totp_enabled', 'role', 'created_at').first();
  res.json(user || {});
});

router.post('/change-password', requireAuth, async (req, res) => {
  const { current_password, new_password } = req.body;
  const user = await db('users').where({ id: req.session.userId }).first();
  const valid = await verifyPassword(user.username, current_password);
  if (!valid) return res.status(401).json({ error: 'Current password is incorrect' });
  if (typeof new_password !== 'string' || new_password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });
  await changePassword(req.session.userId, new_password);
  await addAuditLog(req.session.userId, 'password_change', 'Password changed', req.ip);
  res.json({ success: true });
});

router.post('/totp/setup', requireAuth, async (req, res) => {
  const result = await setupTotp(req.session.userId);
  const qrCode = await QRCode.toDataURL(result.uri);
  res.json({ secret: result.secret, qr_code: qrCode, uri: result.uri });
});

router.post('/totp/enable', requireAuth, async (req, res) => {
  const { token } = req.body;
  const valid = await verifyTotp(req.session.userId, token);
  if (!valid) return res.status(400).json({ error: 'Invalid verification code' });
  await enableTotp(req.session.userId);
  await addAuditLog(req.session.userId, '2fa_enabled', '2FA enabled', req.ip);
  res.json({ success: true });
});

router.post('/totp/disable', requireAuth, async (req, res) => {
  const { password } = req.body;
  const user = await db('users').where({ id: req.session.userId }).first();
  const valid = await verifyPassword(user.username, password);
  if (!valid) return res.status(401).json({ error: 'Invalid password' });
  await disableTotp(req.session.userId);
  await addAuditLog(req.session.userId, '2fa_disabled', '2FA disabled', req.ip);
  res.json({ success: true });
});

export default router;
