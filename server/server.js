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

import { db, initDatabase, getSetting } from './database.js';
import { startAllProviders, setSocketIO } from './ddns.js';
import authRoutes from './routes/auth.js';
import apiRoutes from './routes/api.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const PORT = parseInt(process.env.DDNS_PORT || '3000');
const DATA_DIR = process.env.DDNS_DATA_DIR || '/app/data';
const SESSION_SECRET = process.env.DDNS_SESSION_SECRET || 'change-me-' + Math.random().toString(36).slice(2);
const TRUST_PROXY = process.env.DDNS_TRUST_PROXY === 'true';

const app = express();
const server = createServer(app);
const io = new Server(server, { cors: false });

if (TRUST_PROXY) app.set('trust proxy', 1);

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:"],
      connectSrc: ["'self'", "ws:", "wss:"],
      upgradeInsecureRequests: []
    }
  },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: 'same-site' }
}));

app.get('/health', (req, res) => res.json({ status: 'ok', uptime: process.uptime() }));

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
    secure: false,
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

app.use('/api/auth', authRoutes);
app.use('/api', apiRoutes);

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
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  } catch { /* may already exist or no permissions */ }

  await initDatabase();
  console.log(`[DB] Database initialized (${process.env.DDNS_DB_TYPE || 'sqlite'})`);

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
