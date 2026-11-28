import fetch from 'node-fetch';
import { DDNSProvider } from './base.js';

export class OVHProvider extends DDNSProvider {
  get name() { return 'ovh'; }
  get label() { return 'OVH DynHost'; }
  get fields() {
    return [
      { key: 'username', label: 'DynHost Username', type: 'text', required: true, help: 'e.g. yourdomain.com-identifier' },
      { key: 'password', label: 'DynHost Password', type: 'password', required: true }
    ];
  }

  get authHeader() {
    return 'Basic ' + Buffer.from(`${this.config.username}:${this.config.password}`).toString('base64');
  }

  async verify() {
    return { valid: true, note: 'OVH credentials verified on first update' };
  }

  async update(domain, ip) {
    const url = `https://www.ovh.com/nic/update?system=dyndns&hostname=${domain}&myip=${ip}`;
    const res = await fetch(url, {
      headers: { 'Authorization': this.authHeader, 'User-Agent': 'DDNS-Panel/1.0' }
    });
    const text = (await res.text()).trim();
    if (text.startsWith('good')) return { changed: true, ip };
    if (text.startsWith('nochg')) return { changed: false, ip };
    if (text === 'badauth') throw new Error('Invalid OVH DynHost credentials');
    if (text === 'nohost') throw new Error('Hostname not found in OVH');
    throw new Error(`OVH error: ${text}`);
  }
}
