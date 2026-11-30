import fetch from 'node-fetch';
import { DDNSProvider } from './base.js';

export class NS1Provider extends DDNSProvider {
  get name() { return 'ns1'; }
  get label() { return 'NS1'; }
  get fields() {
    return [
      { key: 'api_key', label: 'API Key', type: 'password', required: true }
    ];
  }

  async api(path, opts = {}) {
    const res = await fetch(`https://api.nsone.net/v1${path}`, {
      ...opts,
      headers: { 'X-NSONE-Key': (this.config.api_key || '').trim(), 'Content-Type': 'application/json', ...opts.headers }
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`NS1 API ${res.status}: ${body}`);
    }
    return res.status === 204 ? null : res.json();
  }

  async verify() {
    await this.api('/zones');
    return { valid: true };
  }

  async update(domain, ip, recordType = 'A') {
    const parts = domain.split('.');
    const zone = parts.slice(-2).join('.');
    try {
      const record = await this.api(`/zones/${zone}/${domain}/${recordType}`);
      const currentIp = record.short_answers?.[0];
      if (currentIp === ip) return { changed: false, ip };
      await this.api(`/zones/${zone}/${domain}/${recordType}`, {
        method: 'POST',
        body: JSON.stringify({ answers: [{ answer: [ip] }] })
      });
      return { changed: true, ip, old_ip: currentIp };
    } catch (err) {
      if (err.message.includes('404')) {
        await this.api(`/zones/${zone}/${domain}/${recordType}`, {
          method: 'PUT',
          body: JSON.stringify({ zone, domain, type: recordType, answers: [{ answer: [ip] }] })
        });
        return { changed: true, ip };
      }
      throw err;
    }
  }

  async listDomains() {
    const zones = await this.api('/zones');
    const results = [];
    for (const z of (zones || []).slice(0, 20)) {
      try {
        const zone = await this.api(`/zones/${z.zone}`);
        for (const rec of (zone.records || []).filter(r => r.type === 'A' || r.type === 'AAAA')) {
          for (const ans of (rec.short_answers || [])) {
            results.push({ domain: rec.domain, record_type: rec.type, current_ip: ans });
          }
        }
      } catch {}
    }
    return results;
  }
}
