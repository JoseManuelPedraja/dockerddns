import fetch from 'node-fetch';
import { DDNSProvider } from './base.js';

export class PorkbunProvider extends DDNSProvider {
  get name() { return 'porkbun'; }
  get label() { return 'Porkbun'; }
  get fields() {
    return [
      { key: 'api_key', label: 'API Key', type: 'password', required: true },
      { key: 'secret_key', label: 'Secret API Key', type: 'password', required: true }
    ];
  }

  async api(path, body) {
    const res = await fetch(`https://api.porkbun.com/api/json/v3${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apikey: (this.config.api_key || '').trim(), secretapikey: (this.config.secret_key || '').trim(), ...body })
    });
    return res.json();
  }

  async verify() {
    const data = await this.api('/ping');
    if (data.status !== 'SUCCESS') throw new Error(data.message || 'Invalid Porkbun API keys');
    return { valid: true };
  }

  async update(domain, ip, recordType = 'A') {
    const parts = domain.split('.');
    const tld = parts.slice(-2).join('.');
    const sub = parts.length > 2 ? parts.slice(0, -2).join('.') : '';
    const path = sub
      ? `/dns/editByNameType/${tld}/${recordType}/${sub}`
      : `/dns/editByNameType/${tld}/${recordType}`;
    const data = await this.api(path, { content: ip, ttl: '300' });
    if (data.status !== 'SUCCESS') {
      const createPath = `/dns/create/${tld}`;
      const createData = await this.api(createPath, { type: recordType, name: sub || tld, content: ip, ttl: '300' });
      if (createData.status !== 'SUCCESS') throw new Error(createData.message || 'Porkbun update failed');
    }
    return { changed: true, ip };
  }

  async listDomains() {
    const data = await this.api('/domain/listAll');
    if (data.status !== 'SUCCESS') return [];
    const results = [];
    for (const d of (data.domains || []).slice(0, 20)) {
      try {
        const recs = await this.api(`/dns/retrieve/${d.domain}`);
        if (recs.status !== 'SUCCESS') continue;
        for (const r of (recs.records || []).filter(r => r.type === 'A' || r.type === 'AAAA')) {
          results.push({ domain: r.name || d.domain, record_type: r.type, current_ip: r.content });
        }
      } catch {}
    }
    return results;
  }
}
