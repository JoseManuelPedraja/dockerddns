import fetch from 'node-fetch';
import { DDNSProvider } from './base.js';

export class NamecheapProvider extends DDNSProvider {
  get name() { return 'namecheap'; }
  get label() { return 'Namecheap'; }
  get fields() {
    return [
      { key: 'ddns_password', label: 'Dynamic DNS Password', type: 'password', required: true, help: 'From domain Advanced DNS settings' }
    ];
  }

  async verify() {
    return { valid: true, note: 'Namecheap credentials verified on first update' };
  }

  splitDomain(domain) {
    const parts = domain.split('.');
    if (parts.length <= 2) return { host: '@', zone: domain };
    return { host: parts.slice(0, -2).join('.'), zone: parts.slice(-2).join('.') };
  }

  async update(domain, ip) {
    const { host, zone } = this.splitDomain(domain);
    const url = `https://dynamicdns.park-your-domain.com/update?host=${host}&domain=${zone}&password=${this.config.ddns_password}&ip=${ip}`;
    const res = await fetch(url, { headers: { 'User-Agent': 'DDNS-Panel/1.0' } });
    const text = await res.text();
    if (text.includes('<ErrCount>0</ErrCount>')) {
      return { changed: true, ip };
    }
    const errMatch = text.match(/<Err1>(.*?)<\/Err1>/);
    throw new Error(errMatch ? errMatch[1] : 'Namecheap update failed');
  }
}
