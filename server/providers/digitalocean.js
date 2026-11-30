import fetch from 'node-fetch';
import { DDNSProvider } from './base.js';

export class DigitalOceanProvider extends DDNSProvider {
  get name() { return 'digitalocean'; }
  get label() { return 'DigitalOcean'; }
  get fields() {
    return [
      { key: 'api_token', label: 'API Token', type: 'password', required: true, help: 'DigitalOcean personal access token' }
    ];
  }

  async api(path, opts = {}) {
    const res = await fetch(`https://api.digitalocean.com/v2${path}`, {
      ...opts,
      headers: { 'Authorization': `Bearer ${(this.config.api_token || '').trim()}`, 'Content-Type': 'application/json', ...opts.headers }
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`DigitalOcean API ${res.status}: ${body}`);
    }
    return res.status === 204 ? null : res.json();
  }

  async verify() {
    await this.api('/domains');
    return { valid: true };
  }

  async update(domain, ip, recordType = 'A') {
    const parts = domain.split('.');
    const zone = parts.slice(-2).join('.');
    const sub = parts.length > 2 ? parts.slice(0, -2).join('.') : '@';
    const data = await this.api(`/domains/${zone}/records?type=${recordType}&name=${domain}`);
    const record = data.domain_records?.find(r => r.name === sub || r.name === domain);
    if (record) {
      if (record.data === ip) return { changed: false, ip };
      await this.api(`/domains/${zone}/records/${record.id}`, {
        method: 'PUT',
        body: JSON.stringify({ data: ip })
      });
      return { changed: true, ip, old_ip: record.data };
    }
    await this.api(`/domains/${zone}/records`, {
      method: 'POST',
      body: JSON.stringify({ type: recordType, name: sub, data: ip, ttl: 300 })
    });
    return { changed: true, ip };
  }

  async listDomains() {
    const data = await this.api('/domains');
    const results = [];
    for (const d of (data.domains || []).slice(0, 20)) {
      try {
        for (const type of ['A', 'AAAA']) {
          const recs = await this.api(`/domains/${d.name}/records?type=${type}&per_page=100`);
          for (const r of (recs.domain_records || [])) {
            results.push({ domain: r.name === '@' ? d.name : `${r.name}.${d.name}`, record_type: r.type, current_ip: r.data });
          }
        }
      } catch {}
    }
    return results;
  }
}
