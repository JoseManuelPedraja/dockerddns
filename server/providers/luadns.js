import fetch from 'node-fetch';
import { DDNSProvider } from './base.js';

export class LuaDNSProvider extends DDNSProvider {
  get name() { return 'luadns'; }
  get label() { return 'LuaDNS'; }
  get fields() {
    return [
      { key: 'email', label: 'Email', type: 'text', required: true },
      { key: 'api_key', label: 'API Key', type: 'password', required: true }
    ];
  }

  get authHeader() {
    return 'Basic ' + Buffer.from(`${(this.config.email || '').trim()}:${(this.config.api_key || '').trim()}`).toString('base64');
  }

  async api(path, opts = {}) {
    const res = await fetch(`https://api.luadns.com/v1${path}`, {
      ...opts,
      headers: { 'Authorization': this.authHeader, 'Accept': 'application/json', 'Content-Type': 'application/json', ...opts.headers }
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`LuaDNS API ${res.status}: ${body}`);
    }
    return res.json();
  }

  async verify() {
    await this.api('/zones');
    return { valid: true };
  }

  async findZone(domain) {
    const zones = await this.api('/zones');
    const sorted = zones.sort((a, b) => b.name.length - a.name.length);
    return sorted.find(z => domain === z.name || domain.endsWith('.' + z.name));
  }

  async update(domain, ip, recordType = 'A') {
    const zone = await this.findZone(domain);
    if (!zone) throw new Error(`No LuaDNS zone found for ${domain}`);
    const sub = domain === zone.name ? '' : domain.replace('.' + zone.name, '');
    const records = await this.api(`/zones/${zone.id}/records`);
    const existing = records.find(r => r.type === recordType && (r.name === domain + '.' || r.name === (sub || zone.name) + '.'));
    if (existing) {
      if (existing.content === ip) return { changed: false, ip };
      await this.api(`/zones/${zone.id}/records/${existing.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...existing, content: ip })
      });
      return { changed: true, ip, old_ip: existing.content };
    }
    await this.api(`/zones/${zone.id}/records`, {
      method: 'POST',
      body: JSON.stringify({ name: domain + '.', type: recordType, content: ip, ttl: 300 })
    });
    return { changed: true, ip };
  }

  async listDomains() {
    const zones = await this.api('/zones');
    const results = [];
    for (const z of (zones || []).slice(0, 20)) {
      try {
        const recs = await this.api(`/zones/${z.id}/records`);
        for (const r of (recs || []).filter(r => r.type === 'A' || r.type === 'AAAA')) {
          results.push({ domain: r.name.replace(/\.$/, ''), record_type: r.type, current_ip: r.content });
        }
      } catch {}
    }
    return results;
  }
}
