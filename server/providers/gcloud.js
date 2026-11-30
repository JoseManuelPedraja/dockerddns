import fetch from 'node-fetch';
import { createSign } from 'crypto';
import { DDNSProvider } from './base.js';

export class GCloudDNSProvider extends DDNSProvider {
  get name() { return 'gcloud'; }
  get label() { return 'Google Cloud DNS'; }
  get fields() {
    return [
      { key: 'project_id', label: 'Project ID', type: 'text', required: true },
      { key: 'managed_zone', label: 'Managed Zone Name', type: 'text', required: true },
      { key: 'client_email', label: 'Service Account Email', type: 'text', required: true },
      { key: 'private_key', label: 'Private Key (PEM)', type: 'password', required: true, help: 'From service account JSON key file' }
    ];
  }

  async getAccessToken() {
    const email = (this.config.client_email || '').trim();
    const key = (this.config.private_key || '').trim().replace(/\\n/g, '\n');
    const now = Math.floor(Date.now() / 1000);
    const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
    const payload = Buffer.from(JSON.stringify({
      iss: email, scope: 'https://www.googleapis.com/auth/ndev.clouddns.readwrite',
      aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600
    })).toString('base64url');
    const sign = createSign('RSA-SHA256');
    sign.update(`${header}.${payload}`);
    const signature = sign.sign(key, 'base64url');
    const jwt = `${header}.${payload}.${signature}`;
    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`
    });
    const data = await res.json();
    if (!data.access_token) throw new Error(data.error_description || 'GCP auth failed');
    return data.access_token;
  }

  async api(path, opts = {}) {
    const token = await this.getAccessToken();
    const project = (this.config.project_id || '').trim();
    const res = await fetch(`https://dns.googleapis.com/dns/v1/projects/${project}${path}`, {
      ...opts,
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', ...opts.headers }
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`GCloud DNS ${res.status}: ${body}`);
    }
    return res.json();
  }

  async verify() {
    const zone = (this.config.managed_zone || '').trim();
    await this.api(`/managedZones/${zone}`);
    return { valid: true };
  }

  async update(domain, ip, recordType = 'A') {
    const zone = (this.config.managed_zone || '').trim();
    const fqdn = domain.endsWith('.') ? domain : domain + '.';
    let oldRecord;
    try {
      const data = await this.api(`/managedZones/${zone}/rrsets/${fqdn}/${recordType}`);
      oldRecord = data;
    } catch {}
    const change = { additions: [{ name: fqdn, type: recordType, ttl: 300, rrdatas: [ip] }] };
    if (oldRecord?.rrdatas) {
      if (oldRecord.rrdatas[0] === ip) return { changed: false, ip };
      change.deletions = [{ name: fqdn, type: recordType, ttl: oldRecord.ttl, rrdatas: oldRecord.rrdatas }];
    }
    await this.api(`/managedZones/${zone}/changes`, { method: 'POST', body: JSON.stringify(change) });
    return { changed: true, ip, old_ip: oldRecord?.rrdatas?.[0] };
  }

  async listDomains() {
    const zone = (this.config.managed_zone || '').trim();
    const data = await this.api(`/managedZones/${zone}/rrsets`);
    return (data.rrsets || [])
      .filter(r => r.type === 'A' || r.type === 'AAAA')
      .map(r => ({ domain: r.name.replace(/\.$/, ''), record_type: r.type, current_ip: r.rrdatas?.[0] }));
  }
}
