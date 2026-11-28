import fetch from 'node-fetch';
import { DDNSProvider } from './base.js';

const API = 'https://api.cloudflare.com/client/v4';

export class CloudflareProvider extends DDNSProvider {
  get name() { return 'cloudflare'; }
  get label() { return 'Cloudflare'; }
  get fields() {
    return [
      { key: 'api_token', label: 'API Token', type: 'password', required: true, help: 'Token with Zone:DNS:Edit permission' },
      { key: 'proxied', label: 'Proxy through Cloudflare', type: 'boolean', default: false }
    ];
  }

  get headers() {
    return {
      'Authorization': `Bearer ${(this.config.api_token || '').trim()}`,
      'Content-Type': 'application/json'
    };
  }

  async api(path, opts = {}) {
    const res = await fetch(`${API}${path}`, { ...opts, headers: { ...this.headers, ...opts.headers } });
    const data = await res.json();
    if (!data.success) throw new Error(data.errors?.[0]?.message || 'Cloudflare API error');
    return data;
  }

  async verify() {
    const data = await this.api('/user/tokens/verify');
    return { valid: true, status: data.result?.status };
  }

  async listZones() {
    const zones = [];
    let page = 1;
    while (true) {
      const data = await this.api(`/zones?page=${page}&per_page=50&status=active`);
      zones.push(...data.result.map(z => ({ id: z.id, name: z.name })));
      if (data.result_info.page >= data.result_info.total_pages) break;
      page++;
    }
    return zones;
  }

  async listDomains() {
    const zones = await this.listZones();
    const domains = [];
    for (const zone of zones) {
      const data = await this.api(`/zones/${zone.id}/dns_records?type=A,AAAA&per_page=100`);
      for (const r of data.result) {
        domains.push({
          domain: r.name,
          record_type: r.type,
          current_ip: r.content,
          proxied: r.proxied,
          ttl: r.ttl,
          zone_id: zone.id,
          record_id: r.id
        });
      }
    }
    return domains;
  }

  async findZoneId(domain) {
    const parts = domain.split('.');
    for (let i = 0; i < parts.length - 1; i++) {
      const zone = parts.slice(i).join('.');
      try {
        const data = await this.api(`/zones?name=${zone}`);
        if (data.result.length > 0) return data.result[0].id;
      } catch { /* try parent */ }
    }
    throw new Error(`Zone not found for ${domain}`);
  }

  async findRecord(zoneId, domain, type) {
    const data = await this.api(`/zones/${zoneId}/dns_records?type=${type}&per_page=100`);
    const name = domain.toLowerCase();
    return data.result.find(r => r.name.toLowerCase() === name) || null;
  }

  async update(domain, ip, recordType = 'A') {
    const zoneId = await this.findZoneId(domain);
    const existing = await this.findRecord(zoneId, domain, recordType);
    const proxied = this.config.proxied || false;

    if (existing) {
      if (existing.content === ip) return { changed: false, ip };
      await this.api(`/zones/${zoneId}/dns_records/${existing.id}`, {
        method: 'PUT',
        body: JSON.stringify({ type: recordType, name: domain, content: ip, proxied, ttl: 1 })
      });
      return { changed: true, ip, old_ip: existing.content };
    }

    try {
      await this.api(`/zones/${zoneId}/dns_records`, {
        method: 'POST',
        body: JSON.stringify({ type: recordType, name: domain, content: ip, proxied, ttl: 1 })
      });
    } catch (err) {
      if (err.message.includes('already exists')) {
        const record = await this.findRecord(zoneId, domain, recordType);
        if (record) {
          if (record.content === ip) return { changed: false, ip };
          await this.api(`/zones/${zoneId}/dns_records/${record.id}`, {
            method: 'PUT',
            body: JSON.stringify({ type: recordType, name: domain, content: ip, proxied, ttl: 1 })
          });
          return { changed: true, ip, old_ip: record.content };
        }
      }
      throw err;
    }
    return { changed: true, ip, old_ip: null };
  }
}
