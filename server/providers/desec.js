import fetch from 'node-fetch';
import { DDNSProvider } from './base.js';

export class DesecProvider extends DDNSProvider {
  get name() { return 'desec'; }
  get label() { return 'deSEC.io'; }
  get fields() {
    return [
      { key: 'token', label: 'API Token', type: 'password', required: true }
    ];
  }

  async verify() {
    const res = await fetch('https://desec.io/api/v1/auth/account/', {
      headers: { 'Authorization': `Token ${this.config.token}` }
    });
    if (!res.ok) throw new Error('Invalid deSEC token');
    return { valid: true };
  }

  async update(domain, ip, recordType = 'A') {
    const url = `https://update.dedyn.io/?hostname=${domain}&myipv4=${recordType === 'A' ? ip : ''}&myipv6=${recordType === 'AAAA' ? ip : ''}`;
    const res = await fetch(url, {
      headers: { 'Authorization': `Token ${this.config.token}`, 'User-Agent': 'DDNS-Panel/1.0' }
    });
    const text = (await res.text()).trim();
    if (text.startsWith('good')) return { changed: true, ip };
    if (text.startsWith('nochg')) return { changed: false, ip };
    throw new Error(`deSEC error: ${text}`);
  }

  async listDomains() {
    const res = await fetch('https://desec.io/api/v1/domains/', {
      headers: { 'Authorization': `Token ${this.config.token}` }
    });
    if (!res.ok) return [];
    const domains = await res.json();
    const results = [];
    for (const d of domains.slice(0, 20)) {
      try {
        const rRes = await fetch(`https://desec.io/api/v1/domains/${d.name}/rrsets/`, {
          headers: { 'Authorization': `Token ${this.config.token}` }
        });
        if (!rRes.ok) continue;
        for (const rr of (await rRes.json()).filter(r => r.type === 'A' || r.type === 'AAAA')) {
          for (const ip of rr.records) {
            results.push({ domain: rr.subname ? `${rr.subname}.${d.name}` : d.name, record_type: rr.type, current_ip: ip });
          }
        }
      } catch {}
    }
    return results;
  }
}
