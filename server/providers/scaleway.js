import fetch from 'node-fetch';
import { DDNSProvider } from './base.js';

export class ScalewayProvider extends DDNSProvider {
  get name() { return 'scaleway'; }
  get label() { return 'Scaleway'; }
  get fields() {
    return [
      { key: 'api_key', label: 'API Secret Key', type: 'password', required: true, help: 'Scaleway API secret key' }
    ];
  }

  async api(path, opts = {}) {
    const res = await fetch(`https://api.scaleway.com/domain/v2beta1${path}`, {
      ...opts,
      headers: { 'X-Auth-Token': (this.config.api_key || '').trim(), 'Content-Type': 'application/json', ...opts.headers }
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Scaleway API ${res.status}: ${body}`);
    }
    return res.json();
  }

  async verify() {
    await this.api('/dns-zones');
    return { valid: true };
  }

  async update(domain, ip, recordType = 'A') {
    const parts = domain.split('.');
    const dnsZone = parts.slice(-2).join('.');
    const sub = parts.length > 2 ? parts.slice(0, -2).join('.') : '';
    const data = await this.api(`/dns-zones/${dnsZone}/records?type=${recordType}&name=${sub}`);
    const existing = (data.records || [])[0];
    if (existing && existing.data === ip) return { changed: false, ip };
    const changes = [{
      set: { records: [{ data: ip, ttl: 300 }], id_fields: { name: sub || '', type: recordType } }
    }];
    await this.api(`/dns-zones/${dnsZone}/records`, {
      method: 'PATCH',
      body: JSON.stringify({ return_all_records: false, changes })
    });
    return { changed: true, ip, old_ip: existing?.data };
  }

  async listDomains() {
    const data = await this.api('/dns-zones');
    const results = [];
    for (const z of (data.dns_zones || []).slice(0, 20)) {
      try {
        for (const type of ['A', 'AAAA']) {
          const recs = await this.api(`/dns-zones/${z.dns_zone}/records?type=${type}`);
          for (const r of (recs.records || [])) {
            const name = r.name ? `${r.name}.${z.domain}` : z.domain;
            results.push({ domain: name, record_type: type, current_ip: r.data });
          }
        }
      } catch {}
    }
    return results;
  }
}
