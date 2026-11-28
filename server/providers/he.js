import fetch from 'node-fetch';
import { DDNSProvider } from './base.js';

export class HEProvider extends DDNSProvider {
  get name() { return 'he'; }
  get label() { return 'Hurricane Electric (he.net)'; }
  get fields() {
    return [
      { key: 'password', label: 'DDNS Key', type: 'password', required: true, help: 'Per-record DDNS key from dns.he.net' }
    ];
  }

  async verify() {
    return { valid: true, note: 'HE credentials verified on first update' };
  }

  async update(domain, ip, recordType = 'A') {
    const url = `https://dyn.dns.he.net/nic/update?hostname=${domain}&myip=${ip}&password=${(this.config.password || '').trim()}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'DockerDDNS/1.0' }
    });
    const text = (await res.text()).trim();
    if (text.startsWith('good')) return { changed: true, ip };
    if (text.startsWith('nochg')) return { changed: false, ip };
    if (text === 'badauth') throw new Error('Invalid Hurricane Electric DDNS key');
    throw new Error(`HE error: ${text}`);
  }

  async listDomains() { return []; }
}
