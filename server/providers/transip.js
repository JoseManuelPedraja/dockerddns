import fetch from 'node-fetch';
import { DDNSProvider } from './base.js';

export class TransIPProvider extends DDNSProvider {
  get name() { return 'transip'; }
  get label() { return 'TransIP'; }
  get fields() {
    return [
      { key: 'username', label: 'Username', type: 'text', required: true },
      { key: 'api_token', label: 'API Token', type: 'password', required: true, help: 'TransIP REST API token (from control panel)' }
    ];
  }

  async api(path, opts = {}) {
    const res = await fetch(`https://api.transip.nl/v6${path}`, {
      ...opts,
      headers: { 'Authorization': `Bearer ${(this.config.api_token || '').trim()}`, 'Content-Type': 'application/json', ...opts.headers }
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`TransIP API ${res.status}: ${body}`);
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
    const data = await this.api(`/domains/${zone}/dns`);
    const entries = data.dnsEntries || [];
    const existing = entries.find(e => e.name === sub && e.type === recordType);
    if (existing && existing.content === ip) return { changed: false, ip };
    const entry = { name: sub, expire: 300, type: recordType, content: ip };
    if (existing) {
      await this.api(`/domains/${zone}/dns`, {
        method: 'PATCH',
        body: JSON.stringify({ dnsEntry: entry })
      });
      return { changed: true, ip, old_ip: existing.content };
    }
    await this.api(`/domains/${zone}/dns`, {
      method: 'POST',
      body: JSON.stringify({ dnsEntry: entry })
    });
    return { changed: true, ip };
  }

  async listDomains() {
    const data = await this.api('/domains');
    const results = [];
    for (const d of (data.domains || []).slice(0, 20)) {
      try {
        const dns = await this.api(`/domains/${d.name}/dns`);
        for (const e of (dns.dnsEntries || []).filter(e => e.type === 'A' || e.type === 'AAAA')) {
          results.push({ domain: e.name === '@' ? d.name : `${e.name}.${d.name}`, record_type: e.type, current_ip: e.content });
        }
      } catch {}
    }
    return results;
  }
}
