import fetch from 'node-fetch';
import { DDNSProvider } from './base.js';

export class DynuProvider extends DDNSProvider {
  get name() { return 'dynu'; }
  get label() { return 'Dynu'; }
  get fields() {
    return [
      { key: 'username', label: 'Username', type: 'text', required: true },
      { key: 'password', label: 'Password (or IP Update Password)', type: 'password', required: true }
    ];
  }

  get authHeader() {
    return 'Basic ' + Buffer.from(`${this.config.username}:${this.config.password}`).toString('base64');
  }

  async verify() {
    return { valid: true, note: 'Dynu credentials verified on first update' };
  }

  async update(domain, ip, recordType = 'A') {
    const ipParam = recordType === 'AAAA' ? `myipv6=${ip}` : `myip=${ip}`;
    const url = `https://api.dynu.com/nic/update?hostname=${domain}&${ipParam}`;
    const res = await fetch(url, {
      headers: { 'Authorization': this.authHeader, 'User-Agent': 'DDNS-Panel/1.0' }
    });
    const text = (await res.text()).trim();
    if (text.startsWith('good')) return { changed: true, ip };
    if (text.startsWith('nochg')) return { changed: false, ip };
    if (text === 'badauth') throw new Error('Invalid Dynu credentials');
    if (text === 'nohost') throw new Error('Hostname not found');
    throw new Error(`Dynu error: ${text}`);
  }
}
