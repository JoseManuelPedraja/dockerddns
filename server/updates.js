import { readFileSync } from 'fs';
import { getSetting, setSetting } from './database.js';
import { sendNotifications } from './notification/index.js';
import { httpsGet } from './dnshelper.js';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const REPO = 'JoseManuelPedraja/dockerddns';
const COMMAND = 'docker compose pull && docker compose up -d';
const EVERY = 6 * 60 * 60 * 1000;
const enabled = !['0', 'false', 'no'].includes((process.env.DDNS_UPDATE_CHECK || '').toLowerCase());

let update = null;

export function isNewer(a, b) {
  const [x, y] = [a, b].map(v => v.split('.').map(Number));
  for (let i = 0; i < 3; i++) {
    if (x[i] !== y[i]) return x[i] > y[i];
  }
  return false;
}

/** The new version, or null when the panel is up to date. */
export function getUpdate() { return update; }

/** Looks for a new version on GitHub and tells about each one only once. */
export async function checkForUpdates(current = pkg.version) {
  const res = await httpsGet(`https://api.github.com/repos/${REPO}/releases/latest`, {
    headers: { 'Accept': 'application/vnd.github+json' },
    timeout: 10000
  });
  if (!res.ok) return update;

  const version = String((await res.json()).tag_name || '').replace(/^v/, '');
  if (!/^\d+\.\d+\.\d+$/.test(version) || !isNewer(version, current)) {
    update = null;
    return null;
  }

  update = { version, url: `https://github.com/${REPO}/releases/tag/v${version}`, command: COMMAND };

  if (await getSetting('update_notified') !== version) {
    const sent = await sendNotifications('update', { ...update, current });
    if (sent) await setSetting('update_notified', version);
  }
  return update;
}

export function startUpdateChecks() {
  if (!enabled) return;
  const run = () => checkForUpdates().catch(err => console.error(`[Updates] ${err.message}`));
  setTimeout(run, 20000).unref();
  setInterval(run, EVERY).unref();
}
