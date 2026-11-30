import fetch from 'node-fetch';
import { DDNSProvider } from './base.js';

export class HetznerProvider extends DDNSProvider {
  get name() { return 'hetzner'; }
  get label() { return 'Hetzner Cloud'; }
  get fields() {
    return [
      { key: 'api_token', label: 'DNS API Token', type: 'password', required: true, help: 'Hetzner DNS Console API token' }
    ];
  }

  async api(path, opts = {}) {
    const res = await fetch(`https://dns.hetzner.com/api/v1${path}`, {
      ...opts,
      headers: { 'Auth-API-Token': (this.config.api_token || '').trim(), 'Content-Type': 'application/json', ...opts.headers }
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Hetzner API ${res.status}: ${body}`);
    }
    return res.json();
  }

  async verify() {
    await this.api('/zones');
    return { valid: true };
  }

  async findZone(domain) {
    const data = await this.api('/zones');
    const zones = data.zones || [];
    const sorted = zones.sort((a, b) => b.name.length - a.name.length);
    return sorted.find(z => domain === z.name || domain.endsWith('.' + z.name));
  }

  async update(domain, ip, recordType = 'A') {
    const zone = await this.findZone(domain);
    if (!zone) throw new Error(`No Hetzner zone found for ${domain}`);
    const sub = domain === zone.name ? '@' : domain.replace('.' + zone.name, '');
    const records = await this.api(`/records?zone_id=${zone.id}`);
    const record = (records.records || []).find(r => r.type === recordType && (r.name === sub || r.name === domain));
    if (record) {
      if (record.value === ip) return { changed: false, ip };
      await this.api(`/records/${record.id}`, {
        method: 'PUT',
        body: JSON.stringify({ zone_id: zone.id, type: recordType, name: sub, value: ip, ttl: 300 })
      });
      return { changed: true, ip, old_ip: record.value };
    }
    await this.api('/records', {
      method: 'POST',
      body: JSON.stringify({ zone_id: zone.id, type: recordType, name: sub, value: ip, ttl: 300 })
    });
    return { changed: true, ip };
  }

  async listDomains() {
    const data = await this.api('/zones');
    const results = [];
    for (const z of (data.zones || []).slice(0, 20)) {
      try {
        const recs = await this.api(`/records?zone_id=${z.id}`);
        for (const r of (recs.records || []).filter(r => r.type === 'A' || r.type === 'AAAA')) {
          results.push({ domain: r.name === '@' ? z.name : `${r.name}.${z.name}`, record_type: r.type, current_ip: r.value });
        }
      } catch {}
    }
    return results;
  }
}
