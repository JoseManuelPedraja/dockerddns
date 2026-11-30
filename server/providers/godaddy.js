import fetch from 'node-fetch';
import { DDNSProvider } from './base.js';

export class GoDaddyProvider extends DDNSProvider {
  get name() { return 'godaddy'; }
  get label() { return 'GoDaddy'; }
  get fields() {
    return [
      { key: 'api_key', label: 'API Key', type: 'password', required: true },
      { key: 'api_secret', label: 'API Secret', type: 'password', required: true }
    ];
  }

  get headers() {
    return {
      'Authorization': `sso-key ${this.config.api_key}:${this.config.api_secret}`,
      'Content-Type': 'application/json'
    };
  }

  async verify() {
    const res = await fetch('https://api.godaddy.com/v1/domains?limit=1', { headers: this.headers });
    if (!res.ok) throw new Error('Invalid GoDaddy API credentials');
    return { valid: true };
  }

  splitDomain(domain) {
    const parts = domain.split('.');
    if (parts.length <= 2) return { zone: domain, record: '@' };
    return { zone: parts.slice(-2).join('.'), record: parts.slice(0, -2).join('.') };
  }

  async update(domain, ip, recordType = 'A') {
    const { zone, record } = this.splitDomain(domain);
    const url = `https://api.godaddy.com/v1/domains/${zone}/records/${recordType}/${record}`;

    let oldIp = null;
    try {
      const getRes = await fetch(url, { headers: this.headers });
      if (getRes.ok) {
        const data = await getRes.json();
        if (data[0]?.data === ip) return { changed: false, ip };
        oldIp = data[0]?.data;
      }
    } catch { /* proceed with update */ }

    const res = await fetch(url, {
      method: 'PUT',
      headers: this.headers,
      body: JSON.stringify([{ data: ip, ttl: 600 }])
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `GoDaddy update failed: HTTP ${res.status}`);
    }
    return { changed: true, ip, old_ip: oldIp };
  }

  async listDomains() {
    const res = await fetch('https://api.godaddy.com/v1/domains?limit=100', { headers: this.headers });
    if (!res.ok) return [];
    const domains = await res.json();
    const results = [];
    for (const d of domains.slice(0, 20)) {
      try {
        for (const type of ['A', 'AAAA']) {
          const rRes = await fetch(`https://api.godaddy.com/v1/domains/${d.domain}/records/${type}`, { headers: this.headers });
          if (!rRes.ok) continue;
          for (const r of (await rRes.json())) {
            const name = r.name === '@' ? d.domain : `${r.name}.${d.domain}`;
            results.push({ domain: name, record_type: type, current_ip: r.data });
          }
        }
      } catch {}
    }
    return results;
  }
}
