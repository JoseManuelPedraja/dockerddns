import fetch from 'node-fetch';
import dns from 'dns';
import https from 'https';

const dohAgent = new https.Agent({
  lookup: (hostname, opts, cb) => dns.lookup(hostname, { ...opts, family: 4 }, cb)
});

const RESOLVERS = [
  { name: 'Cloudflare', url: 'https://cloudflare-dns.com/dns-query' },
  { name: 'Google', url: 'https://dns.google/resolve' },
  { name: 'Quad9', url: 'https://dns.quad9.net/dns-query' }
];

async function queryDoH(resolverUrl, domain, type = 'A') {
  const url = `${resolverUrl}?name=${encodeURIComponent(domain)}&type=${type}`;
  const res = await fetch(url, {
    headers: { 'Accept': 'application/dns-json' },
    agent: dohAgent,
    signal: AbortSignal.timeout(8000)
  });
  if (!res.ok) return null;
  const data = await res.json();
  const answers = (data.Answer || []).filter(a => a.type === (type === 'AAAA' ? 28 : 1));
  return answers.map(a => a.data);
}

export async function checkPropagation(domain, expectedIp, type = 'A') {
  const results = await Promise.allSettled(
    RESOLVERS.map(async r => {
      const ips = await queryDoH(r.url, domain, type);
      return { resolver: r.name, ips: ips || [], match: (ips || []).includes(expectedIp) };
    })
  );
  return results.map((r, i) => r.status === 'fulfilled'
    ? r.value
    : { resolver: RESOLVERS[i].name, ips: [], match: false, error: true }
  );
}
