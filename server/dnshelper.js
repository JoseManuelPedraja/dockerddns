import dns from 'dns/promises';
import https from 'https';
import { isIP } from 'net';

export function httpsGet(urlStr, options = {}) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(urlStr);
    const hostname = parsed.hostname.replace(/^\[|\]$/g, '');

    const reqOpts = {
      hostname,
      port: parsed.port || 443,
      path: parsed.pathname + parsed.search,
      method: 'GET',
      headers: { 'User-Agent': 'DDNS-Panel/1.0', ...options.headers },
      ...(isIP(hostname) ? {} : { servername: hostname }),
      timeout: options.timeout || 10000
    };

    const req = https.request(reqOpts, res => {
      let body = '';
      res.on('data', c => body += c);
      res.on('end', () => resolve({
        ok: res.statusCode >= 200 && res.statusCode < 300,
        status: res.statusCode,
        body,
        text() { return Promise.resolve(body); },
        json() { return Promise.resolve(JSON.parse(body)); }
      }));
    });

    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });

    if (options.signal) {
      if (options.signal.aborted) { req.destroy(); return reject(new Error('aborted')); }
      options.signal.addEventListener('abort', () => { req.destroy(); reject(new Error('aborted')); }, { once: true });
    }

    req.end();
  });
}

export async function fetchResolved(urlStr, options = {}) {
  const parsed = new URL(urlStr);
  const hostname = parsed.hostname.replace(/^\[|\]$/g, '');
  const literal = isIP(hostname) !== 0;

  let connectHost = hostname;
  if (!literal) {
    try {
      const addrs = await dns.resolve4(hostname);
      if (addrs?.length) connectHost = addrs[0];
    } catch { /* use original hostname */ }
  }

  return new Promise((resolve, reject) => {
    const reqOpts = {
      hostname: connectHost,
      port: parsed.port || 443,
      path: parsed.pathname + parsed.search,
      method: 'GET',
      headers: {
        'Host': parsed.hostname,
        'User-Agent': 'DDNS-Panel/1.0',
        ...options.headers
      },
      ...(isIP(hostname) ? {} : { servername: hostname }),
      timeout: options.timeout || 10000
    };

    const req = https.request(reqOpts, res => {
      let body = '';
      res.on('data', c => body += c);
      res.on('end', () => resolve({
        ok: res.statusCode >= 200 && res.statusCode < 300,
        status: res.statusCode,
        body,
        text() { return Promise.resolve(body); },
        json() { return Promise.resolve(JSON.parse(body)); }
      }));
    });

    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });

    if (options.signal) {
      if (options.signal.aborted) { req.destroy(); return reject(new Error('aborted')); }
      options.signal.addEventListener('abort', () => { req.destroy(); reject(new Error('aborted')); }, { once: true });
    }

    req.end();
  });
}
