import fetch from 'node-fetch';
import { DDNSProvider } from './base.js';

export class StratoProvider extends DDNSProvider {
  get name() { return 'strato'; }
  get label() { return 'Strato'; }
  get fields() {
    return [
      { key: 'username', label: 'Domain', type: 'text', required: true, help: 'Your domain (e.g. example.com)' },
      { key: 'password', label: 'DynDNS Password', type: 'password', required: true, help: 'DynDNS password from Strato panel' }
    ];
  }

  get authHeader() {
    return 'Basic ' + Buffer.from(`${this.config.username}:${this.config.password}`).toString('base64');
  }

  async verify() {
    return { valid: true, note: 'Strato credentials verified on first update' };
  }

  async update(domain, ip, recordType = 'A') {
    const url = `https://dyndns.strato.com/nic/update?hostname=${domain}&myip=${ip}`;
    const res = await fetch(url, {
      headers: { 'Authorization': this.authHeader, 'User-Agent': 'DockerDDNS/1.0' }
    });
    const text = (await res.text()).trim();
    if (text.startsWith('good')) return { changed: true, ip };
    if (text.startsWith('nochg')) return { changed: false, ip };
    if (text === 'badauth') throw new Error('Invalid Strato credentials');
    throw new Error(`Strato error: ${text}`);
  }

  async listDomains() { return []; }
}
