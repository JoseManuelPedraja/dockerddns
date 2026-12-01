import dns from 'dns/promises';
import https from 'https';
import fetch from 'node-fetch';

export async function fetchResolved(url, options = {}) {
  const parsed = new URL(url);
  const hostname = parsed.hostname;
  const isLiteral = /^\d+\.\d+\.\d+\.\d+$/.test(hostname) || hostname.startsWith('[');

  let agent;
  if (!isLiteral && parsed.protocol === 'https:') {
    try {
      const addrs = await dns.resolve4(hostname);
      if (addrs.length) {
        agent = new https.Agent({
          maxSockets: 1,
          lookup: (_h, _o, cb) => cb(null, addrs[0], 4)
        });
      }
    } catch { /* fall through to default DNS */ }
  }

  try {
    const opts = { ...options };
    if (agent) opts.agent = agent;
    return await fetch(url, opts);
  } finally {
    if (agent) agent.destroy();
  }
}
