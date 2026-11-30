import fetch from 'node-fetch';
import { DDNSProvider } from './base.js';

export class NetcupProvider extends DDNSProvider {
  get name() { return 'netcup'; }
  get label() { return 'Netcup'; }
  get fields() {
    return [
      { key: 'customer_id', label: 'Customer Number', type: 'text', required: true },
      { key: 'api_key', label: 'API Key', type: 'password', required: true },
      { key: 'api_password', label: 'API Password', type: 'password', required: true }
    ];
  }

  async api(action, params = {}) {
    const res = await fetch('https://ccp.netcup.net/run/webservice/servers/endpoint.php?JSON', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, param: { customernumber: (this.config.customer_id || '').trim(), apikey: (this.config.api_key || '').trim(), apipassword: (this.config.api_password || '').trim(), ...params } })
    });
    const data = await res.json();
    if (data.status !== 'success') throw new Error(data.longmessage || data.shortmessage || 'Netcup API error');
    return data;
  }

  async verify() {
    const data = await this.api('login');
    if (data.responsedata?.apisessionid) return { valid: true };
    throw new Error('Invalid Netcup credentials');
  }

  async update(domain, ip, recordType = 'A') {
    const loginData = await this.api('login');
    const sessionId = loginData.responsedata.apisessionid;
    const parts = domain.split('.');
    const zone = parts.slice(-2).join('.');
    const sub = parts.length > 2 ? parts.slice(0, -2).join('.') : '@';
    const params = { domainname: zone, apisessionid: sessionId };
    let existing;
    try {
      const records = await this.api('infoDnsRecords', params);
      existing = (records.responsedata?.dnsrecords || []).find(r => r.type === recordType && (r.hostname === sub || r.hostname === domain));
    } catch {}
    const record = { hostname: sub, type: recordType, destination: ip, priority: 0 };
    if (existing) {
      if (existing.destination === ip) return { changed: false, ip };
      record.id = existing.id;
    }
    await this.api('updateDnsRecords', { ...params, dnsrecordset: { dnsrecords: [record] } });
    await this.api('logout', { apisessionid: sessionId }).catch(() => {});
    return { changed: true, ip, old_ip: existing?.destination };
  }

  async listDomains() {
    const loginData = await this.api('login');
    const sessionId = loginData.responsedata.apisessionid;
    try {
      const data = await this.api('infoDnsZone', { apisessionid: sessionId });
      const zone = data.responsedata?.name;
      if (!zone) return [];
      const records = await this.api('infoDnsRecords', { domainname: zone, apisessionid: sessionId });
      return (records.responsedata?.dnsrecords || [])
        .filter(r => r.type === 'A' || r.type === 'AAAA')
        .map(r => ({ domain: r.hostname === '@' ? zone : `${r.hostname}.${zone}`, record_type: r.type, current_ip: r.destination }));
    } finally {
      await this.api('logout', { apisessionid: sessionId }).catch(() => {});
    }
  }
}
