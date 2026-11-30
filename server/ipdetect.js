import fetch from 'node-fetch';
import dns from 'dns';
import http from 'http';
import https from 'https';
import { config } from './config.js';

const TIMEOUT = config.detectionTimeout;

const PROVIDERS = {
  cloudflare: {
    v4: 'https://1.1.1.1/cdn-cgi/trace',
    v6: 'https://[2606:4700:4700::1111]/cdn-cgi/trace',
    parse: body => body.match(/ip=(.+)/)?.[1]?.trim()
  },
  ipify: {
    v4: 'https://api4.ipify.org?format=json',
    v6: 'https://api6.ipify.org?format=json',
    parse: body => JSON.parse(body).ip
  },
  icanhazip: {
    v4: 'https://ipv4.icanhazip.com',
    v6: 'https://ipv6.icanhazip.com',
    parse: body => body.trim()
  },
  ifconfig: {
    v4: 'https://ifconfig.me/ip',
    v6: 'https://ifconfig.me/ip',
    parse: body => body.trim(),
    forceFamily: true
  },
  seeip: {
    v4: 'https://api.seeip.org',
    v6: 'https://api.seeip.org',
    parse: body => body.trim(),
    forceFamily: true
  }
};

const ipv4Agent = new https.Agent({
  lookup: (hostname, opts, cb) => dns.lookup(hostname, { ...opts, family: 4 }, cb)
});
const ipv6Agent = new https.Agent({
  lookup: (hostname, opts, cb) => dns.lookup(hostname, { ...opts, family: 6 }, cb)
});

async function fetchWithTimeout(url, timeoutMs, forceFamily = null) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const opts = { signal: controller.signal, headers: { 'User-Agent': 'DDNS-Panel/1.0' } };
  if (forceFamily === 'v4') opts.agent = ipv4Agent;
  else if (forceFamily === 'v6') opts.agent = ipv6Agent;
  try {
    const res = await fetch(url, opts);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

export async function detectIP(providerName = 'cloudflare', family = 'v4') {
  const provider = PROVIDERS[providerName];
  if (!provider) throw new Error(`Unknown IP provider: ${providerName}`);
  const url = provider[family];
  if (!url) throw new Error(`Provider ${providerName} does not support ${family}`);
  const forceFamily = provider.forceFamily ? family : null;
  const body = await fetchWithTimeout(url, TIMEOUT, forceFamily);
  const ip = provider.parse(body);
  if (!ip) throw new Error(`Failed to parse IP from ${providerName}`);
  if (family === 'v6' && !ip.includes(':')) throw new Error(`Provider ${providerName} returned IPv4 for v6 request`);
  if (family === 'v4' && ip.includes(':')) throw new Error(`Provider ${providerName} returned IPv6 for v4 request`);
  return ip;
}

export async function detectIPWithFallback(providerName = 'cloudflare', family = 'v4') {
  const order = [providerName, ...Object.keys(PROVIDERS).filter(p => p !== providerName)];
  for (const name of order) {
    try {
      return { ip: await detectIP(name, family), provider: name, fallback: name !== providerName };
    } catch { /* try next */ }
  }
  throw new Error('All IP detection providers failed');
}

export function listIPProviders() {
  return Object.keys(PROVIDERS);
}
