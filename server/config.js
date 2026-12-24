import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import { randomBytes } from 'crypto';
import { join } from 'path';

function env(name, fallback = '') {
  const fileVar = process.env[name + '_FILE'];
  if (fileVar) {
    try { return readFileSync(fileVar, 'utf8').trim(); } catch { /* fall through */ }
  }
  return process.env[name] || fallback;
}

const dbType = env('DDNS_DB_TYPE', 'sqlite').toLowerCase();
const defaultPort = dbType === 'postgres' ? '5432' : '3306';

const dataDir = env('DDNS_DATA_DIR', '/app/data');

// Without DDNS_SESSION_SECRET, a random one is kept in the data directory so
// sessions survive a restart
function sessionSecret() {
  const fromEnv = env('DDNS_SESSION_SECRET');
  if (fromEnv) return fromEnv;
  const file = join(dataDir, '.session_secret');
  try {
    const saved = readFileSync(file, 'utf8').trim();
    if (saved) return saved;
  } catch { /* first start */ }
  const secret = randomBytes(32).toString('hex');
  try {
    mkdirSync(dataDir, { recursive: true });
    writeFileSync(file, secret, { mode: 0o600 });
  } catch (err) {
    console.warn(`[SECURITY] Could not save the session secret (${err.message}); sessions will be lost on restart.`);
  }
  return secret;
}

export const config = {
  port: parseInt(env('DDNS_PORT', '3000')),
  dataDir,
  sessionSecret: sessionSecret(),
  trustProxy: env('DDNS_TRUST_PROXY') === 'true',
  dbType,
  dbHost: env('DDNS_DB_HOST', 'localhost'),
  dbPort: parseInt(env('DDNS_DB_PORT', defaultPort)),
  dbUser: env('DDNS_DB_USER', 'ddns'),
  dbPass: env('DDNS_DB_PASS', ''),
  dbName: env('DDNS_DB_NAME', 'ddns_panel'),
  dbUrl: env('DDNS_DB_URL', ''),
  encryptionKey: env('DDNS_ENCRYPTION_KEY', ''),
  detectionTimeout: parseInt(env('DDNS_DETECTION_TIMEOUT', '8000'))
};
