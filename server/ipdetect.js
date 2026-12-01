import fetch from 'node-fetch';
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
    parse: body => body.trim()
  },
  seeip: {
    v4: 'https://api.seeip.org',
    v6: 'https://api.seeip.org',
    parse: body => body.trim()
  }
};

async function fetchWithTimeout(url, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'DDNS-Panel/1.0' }
    });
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
  const body = await fetchWithTimeout(url, TIMEOUT);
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

export async function testAllProviders(family = 'v4') {
  const results = [];
  for (const name of Object.keys(PROVIDERS)) {
    try {
      const ip = await detectIP(name, family);
      results.push({ provider: name, ok: true, ip });
    } catch (err) {
      results.push({ provider: name, ok: false, error: err.message || String(err) });
    }
  }
  return results;
}

export function listIPProviders() {
  return Object.keys(PROVIDERS);
}
