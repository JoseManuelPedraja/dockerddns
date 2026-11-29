import { readFileSync } from 'fs';

function env(name, fallback = '') {
  const fileVar = process.env[name + '_FILE'];
  if (fileVar) {
    try { return readFileSync(fileVar, 'utf8').trim(); } catch { /* fall through */ }
  }
  return process.env[name] || fallback;
}

const dbType = env('DDNS_DB_TYPE', 'sqlite').toLowerCase();
const defaultPort = dbType === 'postgres' ? '5432' : '3306';

export const config = {
  port: parseInt(env('DDNS_PORT', '3000')),
  dataDir: env('DDNS_DATA_DIR', '/app/data'),
  sessionSecret: env('DDNS_SESSION_SECRET', 'change-me-' + Math.random().toString(36).slice(2)),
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
