import fetch from 'node-fetch';
import { createHmac, createHash } from 'crypto';
import { DDNSProvider } from './base.js';

export class Route53Provider extends DDNSProvider {
  get name() { return 'route53'; }
  get label() { return 'AWS Route 53'; }
  get fields() {
    return [
      { key: 'access_key', label: 'Access Key ID', type: 'text', required: true },
      { key: 'secret_key', label: 'Secret Access Key', type: 'password', required: true },
      { key: 'hosted_zone_id', label: 'Hosted Zone ID', type: 'text', required: true, help: 'e.g. Z1234567890ABC' },
      { key: 'region', label: 'Region', type: 'text', required: false, help: 'Default: us-east-1' }
    ];
  }

  sign(key, msg) { return createHmac('sha256', key).update(msg).digest(); }
  sha256(msg) { return createHash('sha256').update(msg).digest('hex'); }

  getSignatureKey(key, dateStamp, region, service) {
    let k = this.sign('AWS4' + key, dateStamp);
    k = this.sign(k, region);
    k = this.sign(k, service);
    k = this.sign(k, 'aws4_request');
    return k;
  }

  async awsRequest(method, path, body) {
    const region = (this.config.region || 'us-east-1').trim();
    const service = 'route53';
    const host = 'route53.amazonaws.com';
    const now = new Date();
    const amzDate = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const dateStamp = amzDate.slice(0, 8);
    const payloadHash = this.sha256(body || '');
    const canonical = [method, path, '', `host:${host}`, `x-amz-date:${amzDate}`, '', 'host;x-amz-date', payloadHash].join('\n');
    const credScope = `${dateStamp}/${region}/${service}/aws4_request`;
    const toSign = ['AWS4-HMAC-SHA256', amzDate, credScope, this.sha256(canonical)].join('\n');
    const sigKey = this.getSignatureKey((this.config.secret_key || '').trim(), dateStamp, region, service);
    const signature = createHmac('sha256', sigKey).update(toSign).digest('hex');
    const authHeader = `AWS4-HMAC-SHA256 Credential=${(this.config.access_key || '').trim()}/${credScope}, SignedHeaders=host;x-amz-date, Signature=${signature}`;
    const res = await fetch(`https://${host}${path}`, {
      method,
      headers: { 'Host': host, 'X-Amz-Date': amzDate, 'Authorization': authHeader, 'Content-Type': 'text/xml' },
      body: body || undefined
    });
    return res.text();
  }

  async verify() {
    const zoneId = (this.config.hosted_zone_id || '').trim();
    const text = await this.awsRequest('GET', `/2013-04-01/hostedzone/${zoneId}`);
    if (text.includes('<Error>')) throw new Error('Invalid Route 53 credentials or zone ID');
    return { valid: true };
  }

  async update(domain, ip, recordType = 'A') {
    const zoneId = (this.config.hosted_zone_id || '').trim();
    const fqdn = domain.endsWith('.') ? domain : domain + '.';
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<ChangeResourceRecordSetsRequest xmlns="https://route53.amazonaws.com/doc/2013-04-01/">
  <ChangeBatch><Changes><Change>
    <Action>UPSERT</Action>
    <ResourceRecordSet>
      <Name>${fqdn}</Name><Type>${recordType}</Type><TTL>300</TTL>
      <ResourceRecords><ResourceRecord><Value>${ip}</Value></ResourceRecord></ResourceRecords>
    </ResourceRecordSet>
  </Change></Changes></ChangeBatch>
</ChangeResourceRecordSetsRequest>`;
    const text = await this.awsRequest('POST', `/2013-04-01/hostedzone/${zoneId}/rrset`, xml);
    if (text.includes('<Error>')) throw new Error(`Route 53 error: ${text.match(/<Message>(.*?)<\/Message>/)?.[1] || text}`);
    return { changed: true, ip };
  }

  async listDomains() {
    const zoneId = (this.config.hosted_zone_id || '').trim();
    const text = await this.awsRequest('GET', `/2013-04-01/hostedzone/${zoneId}/rrset?type=A&maxitems=100`);
    const domains = [];
    const aRecords = text.match(/<ResourceRecordSet>[\s\S]*?<\/ResourceRecordSet>/g) || [];
    for (const rr of aRecords) {
      const type = rr.match(/<Type>(.*?)<\/Type>/)?.[1];
      if (type !== 'A' && type !== 'AAAA') continue;
      const name = (rr.match(/<Name>(.*?)<\/Name>/)?.[1] || '').replace(/\.$/, '');
      const ip = rr.match(/<Value>(.*?)<\/Value>/)?.[1];
      if (name) domains.push({ domain: name, record_type: type, current_ip: ip });
    }
    return domains;
  }
}
