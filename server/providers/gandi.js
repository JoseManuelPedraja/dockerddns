import fetch from 'node-fetch';
import { DDNSProvider } from './base.js';

export class GandiProvider extends DDNSProvider {
  get name() { return 'gandi'; }
  get label() { return 'Gandi'; }
  get fields() {
    return [
      { key: 'pat', label: 'Personal Access Token', type: 'password', required: true, help: 'Gandi v5 API Personal Access Token' }
    ];
  }

  async api(path, opts = {}) {
    const res = await fetch(`https://api.gandi.net/v5${path}`, {
      ...opts,
      headers: { 'Authorization': `Bearer ${(this.config.pat || '').trim()}`, 'Content-Type': 'application/json', ...opts.headers }
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Gandi API ${res.status}: ${body}`);
    }
    return res.status === 204 ? null : res.json();
  }

  async verify() {
    await this.api('/livedns/domains');
    return { valid: true };
  }

  async update(domain, ip, recordType = 'A') {
    const parts = domain.split('.');
    const zone = parts.slice(-2).join('.');
    const sub = parts.length > 2 ? parts.slice(0, -2).join('.') : '@';
    try {
      const existing = await this.api(`/livedns/domains/${zone}/records/${sub}/${recordType}`);
      if (existing?.rrset_values?.[0] === ip) return { changed: false, ip };
    } catch {}
    await this.api(`/livedns/domains/${zone}/records/${sub}/${recordType}`, {
      method: 'PUT',
      body: JSON.stringify({ rrset_values: [ip], rrset_ttl: 300 })
    });
    return { changed: true, ip };
  }

  async listDomains() {
    const domains = await this.api('/livedns/domains');
    const results = [];
    for (const d of (domains || []).slice(0, 20)) {
      try {
        const recs = await this.api(`/livedns/domains/${d.fqdn}/records`);
        for (const r of (recs || []).filter(r => r.rrset_type === 'A' || r.rrset_type === 'AAAA')) {
          const name = r.rrset_name === '@' ? d.fqdn : `${r.rrset_name}.${d.fqdn}`;
          for (const ip of (r.rrset_values || [])) {
            results.push({ domain: name, record_type: r.rrset_type, current_ip: ip });
          }
        }
      } catch {}
    }
    return results;
  }
}
