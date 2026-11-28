import fetch from 'node-fetch';
import { DDNSProvider } from './base.js';

export class FreeDNSProvider extends DDNSProvider {
  get name() { return 'freedns'; }
  get label() { return 'FreeDNS (afraid.org)'; }
  get fields() {
    return [
      { key: 'update_token', label: 'Update Token', type: 'password', required: true, help: 'Direct URL token from FreeDNS' }
    ];
  }

  async verify() {
    return { valid: true, note: 'FreeDNS token verified on first update' };
  }

  async update(domain, ip) {
    const url = `https://freedns.afraid.org/dynamic/update.php?${this.config.update_token}&address=${ip}`;
    const res = await fetch(url, { headers: { 'User-Agent': 'DDNS-Panel/1.0' } });
    const text = (await res.text()).trim();
    if (text.includes('Updated') || text.includes('has not changed')) {
      return { changed: !text.includes('has not changed'), ip };
    }
    throw new Error(`FreeDNS error: ${text}`);
  }
}
