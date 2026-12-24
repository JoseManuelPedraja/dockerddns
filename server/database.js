import knex from 'knex';
import { resolve } from 'path';
import crypto from 'crypto';
import fs from 'fs';
import { config } from './config.js';

const DATA_DIR = config.dataDir;
const DB_TYPE = config.dbType;

function getConnection() {
  if (DB_TYPE === 'mysql' || DB_TYPE === 'mariadb') {
    return {
      host: config.dbHost,
      port: config.dbPort,
      user: config.dbUser,
      password: config.dbPass,
      database: config.dbName,
      charset: 'utf8mb4',
      timezone: 'Z'
    };
  }
  if (DB_TYPE === 'postgres') {
    return config.dbUrl || {
      host: config.dbHost,
      port: config.dbPort,
      user: config.dbUser,
      password: config.dbPass,
      database: config.dbName
    };
  }
  return { filename: resolve(DATA_DIR, 'ddns.db') };
}

const isSqlite = !['mysql', 'mariadb', 'postgres'].includes(DB_TYPE);
const isMysql = DB_TYPE === 'mysql' || DB_TYPE === 'mariadb';

function getPool() {
  if (isSqlite) {
    return { min: 1, max: 1, afterCreate(conn, cb) { conn.pragma('journal_mode = WAL'); conn.pragma('synchronous = NORMAL'); conn.pragma('cache_size = -2000'); conn.pragma('mmap_size = 0'); cb(null, conn); } };
  }
  // Dates are always written and read as UTC
  if (isMysql) return { min: 0, max: 5, afterCreate(conn, cb) { conn.query("SET time_zone = '+00:00'", err => cb(err, conn)); } };
  return { min: 0, max: 5 };
}

const db = knex({
  client: DB_TYPE === 'postgres' ? 'pg' : DB_TYPE === 'mysql' || DB_TYPE === 'mariadb' ? 'mysql2' : 'better-sqlite3',
  connection: getConnection(),
  useNullAsDefault: true,
  pool: getPool()
});

// SQLite keeps dates as ISO text; MariaDB and PostgreSQL need real dates
export function dbTime(ms = Date.now()) {
  const date = new Date(ms);
  return isSqlite ? date.toISOString() : date;
}

// Inserts one row and returns its id on every supported database
export async function insertRow(table, row) {
  const query = db(table).insert(row);
  const [res] = await (DB_TYPE === 'postgres' ? query.returning('id') : query);
  return typeof res === 'object' ? res.id : res;
}

const ENC_KEY_HEX = config.encryptionKey;

let _encKey = null;
let _encKeyIsNew = false;
export function isNewEncryptionKey() { return _encKeyIsNew; }

async function encKey() {
  if (_encKey) return _encKey;
  if (ENC_KEY_HEX && ENC_KEY_HEX.length === 64) {
    _encKey = Buffer.from(ENC_KEY_HEX, 'hex');
  } else {
    const keyPath = resolve(DATA_DIR, '.enc_key');
    try {
      _encKey = fs.readFileSync(keyPath);
    } catch {
      _encKey = crypto.randomBytes(32);
      _encKeyIsNew = true;
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(keyPath, _encKey, { mode: 0o600 });
    }
  }
  return _encKey;
}

export function encrypt(text) {
  if (!_encKey) throw new Error('Encryption key not loaded');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', _encKey, iv);
  const enc = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return iv.toString('hex') + ':' + tag.toString('hex') + ':' + enc.toString('hex');
}

export function decrypt(data) {
  if (!_encKey) throw new Error('Encryption key not loaded');
  const [ivHex, tagHex, encHex] = data.split(':');
  const decipher = crypto.createDecipheriv('aes-256-gcm', _encKey, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  return decipher.update(Buffer.from(encHex, 'hex'), null, 'utf8') + decipher.final('utf8');
}

export async function initDatabase() {
  await encKey();

  if (!await db.schema.hasTable('users')) {
    await db.schema.createTable('users', t => {
      t.increments('id').primary();
      t.string('username', 64).notNullable().unique();
      t.string('password_hash', 255).notNullable();
      t.string('totp_secret', 255).nullable();
      t.boolean('totp_enabled').defaultTo(false);
      t.string('role', 16).defaultTo('admin');
      t.timestamp('created_at').defaultTo(db.fn.now());
    });
  }

  if (!await db.schema.hasTable('providers')) {
    await db.schema.createTable('providers', t => {
      t.increments('id').primary();
      t.integer('user_id').unsigned().notNullable().references('id').inTable('users').onDelete('CASCADE');
      t.string('type', 32).notNullable();
      t.string('name', 128).notNullable();
      t.text('credentials_enc').notNullable();
      t.boolean('enabled').defaultTo(true);
      t.integer('update_interval').defaultTo(300);
      t.boolean('ipv4_enabled').defaultTo(true);
      t.boolean('ipv6_enabled').defaultTo(false);
      t.string('ip4_provider', 64).defaultTo('cloudflare');
      t.string('ip6_provider', 64).defaultTo('cloudflare');
      t.timestamp('created_at').defaultTo(db.fn.now());
      t.timestamp('updated_at').defaultTo(db.fn.now());
    });
  }

  if (!await db.schema.hasTable('domains')) {
    await db.schema.createTable('domains', t => {
      t.increments('id').primary();
      t.integer('provider_id').unsigned().notNullable().references('id').inTable('providers').onDelete('CASCADE');
      t.string('domain', 255).notNullable();
      t.string('record_type', 8).defaultTo('A');
      t.boolean('proxied').defaultTo(false);
      t.integer('ttl').defaultTo(1);
      t.boolean('enabled').defaultTo(true);
      t.string('current_ip', 64).nullable();
      t.string('status', 16).defaultTo('pending');
      t.string('last_error', 512).nullable();
      t.timestamp('last_updated').nullable();
      t.timestamp('created_at').defaultTo(db.fn.now());
    });
  }

  if (await db.schema.hasTable('domains') && !await db.schema.hasColumn('domains', 'tags')) {
    await db.schema.alterTable('domains', t => {
      t.string('tags', 512).nullable().defaultTo('');
    });
  }

  if (await db.schema.hasTable('domains') && !await db.schema.hasColumn('domains', 'current_ipv6')) {
    await db.schema.alterTable('domains', t => {
      t.string('current_ipv6', 64).nullable();
    });
  }

  if (!await db.schema.hasTable('update_logs')) {
    await db.schema.createTable('update_logs', t => {
      t.increments('id').primary();
      t.integer('domain_id').unsigned().nullable().references('id').inTable('domains').onDelete('SET NULL');
      t.integer('provider_id').unsigned().nullable().references('id').inTable('providers').onDelete('SET NULL');
      t.string('domain', 255).nullable();
      t.string('provider_name', 128).nullable();
      t.string('action', 32).notNullable();
      t.string('old_ip', 64).nullable();
      t.string('new_ip', 64).nullable();
      t.string('status', 16).notNullable();
      t.text('message').nullable();
      t.timestamp('created_at').defaultTo(db.fn.now());
    });
  }

  if (!await db.schema.hasTable('settings')) {
    await db.schema.createTable('settings', t => {
      t.string('key', 128).primary();
      t.text('value').nullable();
    });
  }

  if (!await db.schema.hasTable('notifications')) {
    await db.schema.createTable('notifications', t => {
      t.increments('id').primary();
      t.string('type', 32).notNullable();
      t.string('name', 128).notNullable();
      t.text('config_enc').notNullable();
      t.boolean('enabled').defaultTo(true);
      t.boolean('on_ip_change').defaultTo(true);
      t.boolean('on_error').defaultTo(true);
      t.boolean('on_restore').defaultTo(true);
      t.timestamp('created_at').defaultTo(db.fn.now());
    });
  }

  if (!await db.schema.hasTable('audit_log')) {
    await db.schema.createTable('audit_log', t => {
      t.increments('id').primary();
      t.integer('user_id').nullable();
      t.string('action', 64).notNullable();
      t.string('detail', 512).nullable();
      t.string('ip', 64).nullable();
      t.timestamp('created_at').defaultTo(db.fn.now());
    });
  }
  const ipProv = await db('settings').where({ key: 'ip_provider' }).first();
  if (!ipProv) {
    await db('settings').insert({ key: 'ip_provider', value: 'cloudflare' });
  }
  const logRet = await db('settings').where({ key: 'log_retention_days' }).first();
  if (!logRet) {
    await db('settings').insert({ key: 'log_retention_days', value: '90' });
  }

  if (!await db.schema.hasTable('ip_history')) {
    await db.schema.createTable('ip_history', t => {
      t.increments('id').primary();
      t.integer('domain_id').unsigned().nullable().references('id').inTable('domains').onDelete('SET NULL');
      t.string('domain', 255).notNullable();
      t.string('ip', 64).notNullable();
      t.string('ip_type', 4).defaultTo('v4');
      t.string('source', 32).nullable();
      t.timestamp('changed_at').defaultTo(db.fn.now());
    });
  }

  if (!await db.schema.hasTable('api_tokens')) {
    await db.schema.createTable('api_tokens', t => {
      t.increments('id').primary();
      t.integer('user_id').notNullable();
      t.string('name', 128).notNullable();
      t.string('token_hash', 128).notNullable().unique();
      t.string('prefix', 8).notNullable();
      t.timestamp('last_used').nullable();
      t.timestamp('created_at').defaultTo(db.fn.now());
    });
  }
}

export async function getSetting(key, defaultVal = null) {
  const row = await db('settings').where({ key }).first();
  return row ? row.value : defaultVal;
}

export async function setSetting(key, value) {
  const exists = await db('settings').where({ key }).first();
  if (exists) await db('settings').where({ key }).update({ value });
  else await db('settings').insert({ key, value });
}

export async function addAuditLog(userId, action, detail, ip) {
  await db('audit_log').insert({ user_id: userId, action, detail, ip });
}

export async function purgeLogs() {
  const days = parseInt(await getSetting('log_retention_days', '90')) || 0;
  if (days > 0) {
    const cutoff = dbTime(Date.now() - days * 86400000);
    await db('update_logs').where('created_at', '<', cutoff).del();
    await db('audit_log').where('created_at', '<', cutoff).del();
    await db('ip_history').where('changed_at', '<', cutoff).del();
  }
}

export { db };
export default db;
