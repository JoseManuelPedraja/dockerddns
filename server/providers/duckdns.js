import fetch from 'node-fetch';
import { DDNSProvider } from './base.js';

export class DuckDNSProvider extends DDNSProvider {
  get name() { return 'duckdns'; }
  get label() { return 'DuckDNS'; }
  get fields() {
    return [
      { key: 'token', label: 'Token', type: 'password', required: true, help: 'Your DuckDNS token' }
    ];
  }

  async verify() {
    const res = await fetch(`https://www.duckdns.org/update?domains=verify&token=${this.config.token}&verbose=true`);
    const text = await res.text();
    if (text.startsWith('KO')) throw new Error('Invalid DuckDNS token');
    return { valid: true };
  }

  async update(domain, ip, recordType = 'A') {
    const sub = domain.replace(/\.duckdns\.org$/i, '');
    const ipParam = recordType === 'AAAA' ? `ipv6=${ip}` : `ip=${ip}`;
    const url = `https://www.duckdns.org/update?domains=${sub}&token=${this.config.token}&${ipParam}&verbose=true`;
    const res = await fetch(url);
    const text = await res.text();
    const lines = text.trim().split('\n');
    if (lines[0] !== 'OK') throw new Error(`DuckDNS update failed: ${text}`);
    const changed = lines[1]?.trim() === 'UPDATED' || lines[1]?.trim() !== 'NOCHANGE';
    return { changed, ip };
  }

  async listDomains() {
    return [];
  }
}
