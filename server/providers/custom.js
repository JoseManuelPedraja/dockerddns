import fetch from 'node-fetch';
import { DDNSProvider } from './base.js';

export class CustomProvider extends DDNSProvider {
  get name() { return 'custom'; }
  get label() { return 'Custom URL'; }
  get fields() {
    return [
      { key: 'update_url', label: 'Update URL', type: 'text', required: true,
        help: 'Use {{IP}}, {{IPV6}}, {{DOMAIN}}, {{HOST}}, {{ZONE}} as placeholders' },
      { key: 'method', label: 'HTTP Method', type: 'select', options: ['GET', 'POST', 'PUT'], default: 'GET' },
      { key: 'headers', label: 'Custom Headers (JSON)', type: 'textarea', required: false, help: '{"Key": "Value"}' },
      { key: 'body', label: 'Request Body', type: 'textarea', required: false, help: 'For POST/PUT. Use same placeholders.' },
      { key: 'success_match', label: 'Success Response Match', type: 'text', required: false, help: 'Text that indicates success' },
      { key: 'auth_user', label: 'Basic Auth Username', type: 'text', required: false },
      { key: 'auth_pass', label: 'Basic Auth Password', type: 'password', required: false }
    ];
  }

  async verify() {
    return { valid: true, note: 'Custom provider verified on first update' };
  }

  replacePlaceholders(template, domain, ip, recordType) {
    const parts = domain.split('.');
    const zone = parts.slice(-2).join('.');
    const host = parts.length > 2 ? parts.slice(0, -2).join('.') : '@';
    return template
      .replace(/\{\{IP\}\}/g, recordType === 'A' ? ip : '')
      .replace(/\{\{IPV6\}\}/g, recordType === 'AAAA' ? ip : '')
      .replace(/\{\{DOMAIN\}\}/g, domain)
      .replace(/\{\{HOST\}\}/g, host)
      .replace(/\{\{ZONE\}\}/g, zone);
  }

  async update(domain, ip, recordType = 'A') {
    const url = this.replacePlaceholders(this.config.update_url, domain, ip, recordType);
    const method = this.config.method || 'GET';
    const headers = { 'User-Agent': 'DDNS-Panel/1.0' };

    if (this.config.auth_user) {
      headers['Authorization'] = 'Basic ' + Buffer.from(`${this.config.auth_user}:${this.config.auth_pass || ''}`).toString('base64');
    }
    if (this.config.headers) {
      try { Object.assign(headers, JSON.parse(this.config.headers)); } catch { /* ignore */ }
    }

    const opts = { method, headers };
    if (this.config.body && (method === 'POST' || method === 'PUT')) {
      opts.body = this.replacePlaceholders(this.config.body, domain, ip, recordType);
    }

    const res = await fetch(url, opts);
    const text = await res.text();

    if (!res.ok) throw new Error(`Custom update failed: HTTP ${res.status} - ${text.slice(0, 200)}`);
    if (this.config.success_match && !text.includes(this.config.success_match)) {
      throw new Error(`Custom update: success match not found in response`);
    }

    return { changed: true, ip };
  }
}
