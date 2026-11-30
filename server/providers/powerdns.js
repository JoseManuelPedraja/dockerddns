import fetch from 'node-fetch';
import { DDNSProvider } from './base.js';

export class PowerDNSProvider extends DDNSProvider {
  get name() { return 'powerdns'; }
  get label() { return 'PowerDNS'; }
  get fields() {
    return [
      { key: 'server_url', label: 'Server URL', type: 'text', required: true, help: 'e.g. http://pdns.example.com:8081' },
      { key: 'api_key', label: 'API Key', type: 'password', required: true },
      { key: 'server_id', label: 'Server ID', type: 'text', required: false, help: 'Default: localhost' }
    ];
  }

  async api(path, opts = {}) {
    const base = (this.config.server_url || '').trim().replace(/\/$/, '');
    const serverId = (this.config.server_id || 'localhost').trim();
    const res = await fetch(`${base}/api/v1/servers/${serverId}${path}`, {
      ...opts,
      headers: { 'X-API-Key': (this.config.api_key || '').trim(), 'Content-Type': 'application/json', ...opts.headers }
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`PowerDNS API ${res.status}: ${body}`);
    }
    return res.status === 204 ? null : res.json();
  }

  async verify() {
    await this.api('/zones');
    return { valid: true };
  }

  async update(domain, ip, recordType = 'A') {
    const fqdn = domain.endsWith('.') ? domain : domain + '.';
    const parts = domain.split('.');
    let zone;
    for (let i = 1; i < parts.length; i++) {
      const candidate = parts.slice(i).join('.') + '.';
      try {
        await this.api(`/zones/${candidate}`);
        zone = candidate;
        break;
      } catch {}
    }
    if (!zone) {
      zone = parts.slice(-2).join('.') + '.';
    }
    await this.api(`/zones/${zone}`, {
      method: 'PATCH',
      body: JSON.stringify({
        rrsets: [{ name: fqdn, type: recordType, ttl: 300, changetype: 'REPLACE', records: [{ content: ip, disabled: false }] }]
      })
    });
    return { changed: true, ip };
  }

  async listDomains() {
    const zones = await this.api('/zones');
    const results = [];
    for (const z of (zones || []).slice(0, 20)) {
      try {
        const zone = await this.api(`/zones/${z.id}`);
        for (const rr of (zone.rrsets || []).filter(r => r.type === 'A' || r.type === 'AAAA')) {
          for (const rec of (rr.records || [])) {
            results.push({ domain: rr.name.replace(/\.$/, ''), record_type: rr.type, current_ip: rec.content });
          }
        }
      } catch {}
    }
    return results;
  }
}
