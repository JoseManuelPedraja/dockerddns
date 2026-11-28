import fetch from 'node-fetch';
import { DDNSProvider } from './base.js';

export class NoIPProvider extends DDNSProvider {
  get name() { return 'noip'; }
  get label() { return 'No-IP'; }
  get fields() {
    return [
      { key: 'username', label: 'Username/Email', type: 'text', required: true },
      { key: 'password', label: 'Password', type: 'password', required: true }
    ];
  }

  get authHeader() {
    return 'Basic ' + Buffer.from(`${this.config.username}:${this.config.password}`).toString('base64');
  }

  async verify() {
    return { valid: true, note: 'No-IP credentials verified on first update' };
  }

  async update(domain, ip, recordType = 'A') {
    const url = `https://dynupdate.no-ip.com/nic/update?hostname=${domain}&myip=${ip}`;
    const res = await fetch(url, {
      headers: { 'Authorization': this.authHeader, 'User-Agent': 'DDNS-Panel/1.0 admin@ddns-panel' }
    });
    const text = (await res.text()).trim();
    if (text.startsWith('good')) return { changed: true, ip };
    if (text.startsWith('nochg')) return { changed: false, ip };
    if (text === 'badauth') throw new Error('Invalid No-IP credentials');
    if (text === 'nohost') throw new Error('Hostname not found in No-IP account');
    if (text === '!donator') throw new Error('Feature not available for this No-IP account');
    if (text === 'abuse') throw new Error('No-IP account blocked for abuse');
    throw new Error(`No-IP error: ${text}`);
  }
}
