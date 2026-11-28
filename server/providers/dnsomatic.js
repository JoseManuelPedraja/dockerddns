import fetch from 'node-fetch';
import { DDNSProvider } from './base.js';

export class DNSOMaticProvider extends DDNSProvider {
  get name() { return 'dnsomatic'; }
  get label() { return 'DNS-O-Matic'; }
  get fields() {
    return [
      { key: 'username', label: 'Username', type: 'text', required: true },
      { key: 'password', label: 'Password', type: 'password', required: true }
    ];
  }

  get authHeader() {
    return 'Basic ' + Buffer.from(`${this.config.username}:${this.config.password}`).toString('base64');
  }

  async verify() {
    return { valid: true, note: 'DNS-O-Matic credentials verified on first update' };
  }

  async update(domain, ip, recordType = 'A') {
    const host = domain === 'all.dnsomatic.com' ? 'all.dnsomatic.com' : domain;
    const url = `https://updates.dnsomatic.com/nic/update?hostname=${host}&myip=${ip}`;
    const res = await fetch(url, {
      headers: { 'Authorization': this.authHeader, 'User-Agent': 'DockerDDNS/1.0' }
    });
    const text = (await res.text()).trim();
    if (text.startsWith('good')) return { changed: true, ip };
    if (text.startsWith('nochg')) return { changed: false, ip };
    if (text === 'badauth') throw new Error('Invalid DNS-O-Matic credentials');
    throw new Error(`DNS-O-Matic error: ${text}`);
  }

  async listDomains() { return []; }
}
