import fetch from 'node-fetch';
import { DDNSProvider } from './base.js';

export class ChangeIPProvider extends DDNSProvider {
  get name() { return 'changeip'; }
  get label() { return 'ChangeIP'; }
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
    return { valid: true, note: 'ChangeIP credentials verified on first update' };
  }

  async update(domain, ip, recordType = 'A') {
    const url = `https://nic.changeip.com/nic/update?hostname=${domain}&myip=${ip}`;
    const res = await fetch(url, {
      headers: { 'Authorization': this.authHeader, 'User-Agent': 'DockerDDNS/1.0' }
    });
    const text = (await res.text()).trim();
    if (text.startsWith('good')) return { changed: true, ip };
    if (text.startsWith('nochg')) return { changed: false, ip };
    if (text === 'badauth') throw new Error('Invalid ChangeIP credentials');
    throw new Error(`ChangeIP error: ${text}`);
  }

  async listDomains() { return []; }
}
