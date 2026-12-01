import dns from 'dns';
import net from 'net';
dns.setDefaultResultOrder('ipv4first');
dns.setServers(['8.8.8.8', '1.1.1.1']);
const _lookup = dns.lookup.bind(dns);
dns.lookup = function(hostname, opts, cb) {
  if (typeof opts === 'function') { cb = opts; opts = {}; }
  if (net.isIP(hostname)) return _lookup(hostname, opts, cb);
  dns.resolve4(hostname, (err, addrs) => {
    if (!err && addrs?.length) return cb(null, addrs[0], 4);
    _lookup(hostname, opts, cb);
  });
};

import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import session from 'express-session';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import ConnectSessionKnex from 'connect-session-knex';
import fs from 'fs';
import { resolve } from 'path';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

import { config } from './config.js';
import { db, initDatabase, getSetting } from './database.js';
import { startAllProviders, setSocketIO } from './ddns.js';
import authRoutes from './routes/auth.js';
import apiRoutes from './routes/api.js';
import { getMetrics } from './metrics.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const PORT = config.port;
const DATA_DIR = config.dataDir;
const SESSION_SECRET = config.sessionSecret;
const TRUST_PROXY = config.trustProxy;

const app = express();
const server = createServer(app);
const io = new Server(server, { cors: false });

if (TRUST_PROXY) app.set('trust proxy', 1);

app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:"],
      connectSrc: ["'self'", "ws:", "wss:"]
    }
  },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: 'same-site' }
}));

app.get('/metrics', async (req, res) => {
  const metricsToken = process.env.DDNS_METRICS_TOKEN;
  if (metricsToken) {
    const auth = req.headers.authorization;
    if (!auth || auth !== `Bearer ${metricsToken}`) {
      return res.status(401).send('# unauthorized\n');
    }
  }
  try {
    const body = await getMetrics();
    res.set('Content-Type', 'text/plain; version=0.0.4; charset=utf-8').send(body);
  } catch (err) {
    res.status(500).send(`# error: ${err.message}\n`);
  }
});

app.get('/health', async (req, res) => {
  try {
    await db.raw('SELECT 1');
    res.json({ status: 'ok', uptime: Math.floor(process.uptime()), db: config.dbType });
  } catch {
    res.status(503).json({ status: 'error', uptime: Math.floor(process.uptime()), db: 'unreachable' });
  }
});

app.use(express.static(join(__dirname, '..', 'public'), { maxAge: '1h' }));
app.use('/locales', express.static(join(__dirname, '..', 'locales'), { maxAge: '1h' }));

app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

const KnexSessionStore = ConnectSessionKnex(session);
const sessionStore = new KnexSessionStore({ knex: db, tablename: 'sessions', createtable: true });

const sessionMiddleware = session({
  store: sessionStore,
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: TRUST_PROXY,
    httpOnly: true,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    sameSite: 'lax'
  }
});

app.use(sessionMiddleware);
io.use((socket, next) => sessionMiddleware(socket.request, {}, next));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Too many attempts, try again later' }
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/setup', authLimiter);

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  message: { error: 'Rate limit exceeded' }
});
app.use('/api/', apiLimiter);

app.get('/api/public/status', async (req, res) => {
  const enabled = await getSetting('status_page_enabled', 'false');
  if (enabled !== 'true') return res.status(404).json({ error: 'Not found' });
  const domains = await db('domains').select('domain', 'record_type', 'status', 'last_updated', 'tags');
  const title = await getSetting('status_page_title', 'Service Status');
  res.json({
    title,
    generated: new Date().toISOString(),
    services: domains.map(d => ({
      domain: d.domain,
      type: d.record_type,
      status: d.status,
      lastChecked: d.last_updated,
      tags: d.tags || ''
    }))
  });
});

app.use('/api/auth', authRoutes);
app.use('/api', apiRoutes);

app.get('/status', (req, res) => {
  res.sendFile(join(__dirname, '..', 'public', 'status.html'));
});

app.get('*', (req, res) => {
  res.sendFile(join(__dirname, '..', 'public', 'index.html'));
});

app.use((err, req, res, next) => {
  console.error('[Error]', err.message);
  res.status(500).json({ error: 'Internal server error' });
});

io.on('connection', socket => {
  const sess = socket.request.session;
  if (!sess || !sess.userId) {
    socket.disconnect(true);
    return;
  }
  socket.join(`user:${sess.userId}`);
});

setSocketIO(io);

async function start() {
  if (SESSION_SECRET.startsWith('change-me-')) {
    console.warn('[SECURITY] ⚠ Using auto-generated session secret. Set DDNS_SESSION_SECRET for persistent sessions.');
  }

  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  } catch { /* may already exist or no permissions */ }

  await initDatabase();
  console.log(`[DB] Database initialized (${config.dbType})`);

  await startAllProviders();

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[DDNS Panel] Running on http://0.0.0.0:${PORT}`);
    console.log(`[DDNS Panel] Data directory: ${DATA_DIR}`);
  });
}

process.on('SIGTERM', async () => {
  console.log('[DDNS Panel] Shutting down...');
  const { stopAllProviders } = await import('./ddns.js');
  await stopAllProviders();
  server.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('[DDNS Panel] Interrupted, shutting down...');
  const { stopAllProviders } = await import('./ddns.js');
  await stopAllProviders();
  server.close();
  process.exit(0);
});

start().catch(err => {
  console.error('[FATAL]', err);
  process.exit(1);
});
