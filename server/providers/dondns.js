import fetch from 'node-fetch';
import { DDNSProvider } from './base.js';

export class DonDNSProvider extends DDNSProvider {
  get name() { return 'dondns'; }
  get label() { return 'DonDNS (DonDominio)'; }
  get fields() {
    return [
      { key: 'username', label: 'Username', type: 'text', required: true, help: 'DonDominio username' },
      { key: 'api_key', label: 'DonDNS Key', type: 'password', required: true, help: 'DonDNS Key from Mi Cuenta' }
    ];
  }

  async verify() {
    const user = (this.config.username || '').trim();
    const key = (this.config.api_key || '').trim();
    if (!user || !key) throw new Error('Username and DonDNS Key are required');
    return { valid: true };
  }

  async update(domain, ip, recordType = 'A') {
    const user = (this.config.username || '').trim();
    const key = (this.config.api_key || '').trim();
    const params = new URLSearchParams({ user, password: key, host: domain, ip });
    const res = await fetch(`https://dondns.dondominio.com/json/?${params}`);
    const data = await res.json();
    if (!data.success) {
      const msg = data.messages ? data.messages.join('; ') : 'DonDNS update failed';
      throw new Error(msg);
    }
    const changed = data.host?.updated === true;
    return { changed, ip, old_ip: changed ? undefined : ip };
  }

  async listDomains() {
    return [];
  }
}
