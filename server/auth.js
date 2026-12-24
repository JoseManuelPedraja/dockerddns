import bcrypt from 'bcryptjs';
import { db, dbTime, insertRow, encrypt, decrypt } from './database.js';
import * as OTPAuth from 'otpauth';

const SALT_ROUNDS = 10;

export async function createUser(username, password) {
  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  return insertRow('users', { username, password_hash: hash });
}

export async function verifyPassword(username, password) {
  if (typeof username !== 'string' || typeof password !== 'string') return null;
  const user = await db('users').where({ username }).first();
  if (!user) return null;
  const valid = await bcrypt.compare(password, user.password_hash);
  return valid ? user : null;
}

export async function changePassword(userId, newPassword) {
  const hash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await db('users').where({ id: userId }).update({ password_hash: hash });
}

export async function setupTotp(userId) {
  const secret = new OTPAuth.Secret();
  const totp = new OTPAuth.TOTP({
    issuer: 'DDNS Panel',
    label: 'admin',
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret
  });
  const encSecret = encrypt(secret.base32);
  await db('users').where({ id: userId }).update({ totp_secret: encSecret });
  return { uri: totp.toString(), secret: secret.base32 };
}

export async function verifyTotp(userId, token) {
  const user = await db('users').where({ id: userId }).first();
  if (!user || !user.totp_secret) return false;
  const secretB32 = decrypt(user.totp_secret);
  const totp = new OTPAuth.TOTP({
    issuer: 'DDNS Panel',
    label: 'admin',
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromBase32(secretB32)
  });
  const delta = totp.validate({ token: String(token || ''), window: 1 });
  return delta !== null;
}

export async function enableTotp(userId) {
  await db('users').where({ id: userId }).update({ totp_enabled: true });
}

export async function disableTotp(userId) {
  await db('users').where({ id: userId }).update({ totp_enabled: false, totp_secret: null });
}

import crypto from 'crypto';

export async function requireAuth(req, res, next) {
  if (req.session && req.session.userId) return next();
  const auth = req.headers.authorization;
  if (auth?.startsWith('Bearer ')) {
    const token = auth.slice(7);
    const hash = crypto.createHash('sha256').update(token).digest('hex');
    const row = await db('api_tokens').where({ token_hash: hash }).first();
    if (row) {
      req.session = req.session || {};
      req.session.userId = row.user_id;
      db('api_tokens').where({ id: row.id }).update({ last_used: dbTime() }).catch(() => {});
      return next();
    }
  }
  res.status(401).json({ error: 'unauthorized' });
}

export function generateApiToken() {
  return 'ddns_' + crypto.randomBytes(24).toString('base64url');
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function isSetupComplete() {
  const count = await db('users').count('id as c').first();
  return Number(count.c) > 0;
}
