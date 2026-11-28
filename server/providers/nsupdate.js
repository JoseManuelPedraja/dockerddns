import { execFile } from 'child_process';
import { writeFile, unlink } from 'fs/promises';
import { join } from 'path';
import { tmpdir } from 'os';
import { DDNSProvider } from './base.js';

export class NsupdateProvider extends DDNSProvider {
  get name() { return 'nsupdate'; }
  get label() { return 'nsupdate (RFC 2136)'; }
  get fields() {
    return [
      { key: 'server', label: 'DNS Server', type: 'text', required: true, help: 'IP or hostname of the DNS server' },
      { key: 'tsig_key_name', label: 'TSIG Key Name', type: 'text', required: true },
      { key: 'tsig_key', label: 'TSIG Key (base64)', type: 'password', required: true },
      { key: 'tsig_algo', label: 'TSIG Algorithm', type: 'text', required: false, help: 'Default: hmac-sha256' },
      { key: 'zone', label: 'Zone', type: 'text', required: false, help: 'DNS zone (auto-detected if empty)' },
      { key: 'ttl', label: 'TTL', type: 'text', required: false, help: 'Default: 300' }
    ];
  }

  async verify() {
    if (!(this.config.server || '').trim()) throw new Error('DNS server is required');
    if (!(this.config.tsig_key_name || '').trim()) throw new Error('TSIG key name is required');
    if (!(this.config.tsig_key || '').trim()) throw new Error('TSIG key is required');
    return { valid: true, note: 'nsupdate requires the nsupdate binary in the container' };
  }

  async update(domain, ip, recordType = 'A') {
    const server = (this.config.server || '').trim();
    const keyName = (this.config.tsig_key_name || '').trim();
    const key = (this.config.tsig_key || '').trim();
    const algo = (this.config.tsig_algo || 'hmac-sha256').trim();
    const zone = (this.config.zone || '').trim();
    const ttl = parseInt(this.config.ttl) || 300;
    const fqdn = domain.endsWith('.') ? domain : domain + '.';
    const cmds = [
      `server ${server}`,
      zone ? `zone ${zone}` : '',
      `update delete ${fqdn} ${recordType}`,
      `update add ${fqdn} ${ttl} ${recordType} ${ip}`,
      'send'
    ].filter(Boolean).join('\n');
    const keyFile = join(tmpdir(), `nsupdate-${Date.now()}.key`);
    const keyContent = `key "${keyName}" {\n  algorithm ${algo};\n  secret "${key}";\n};`;
    await writeFile(keyFile, keyContent);
    try {
      await new Promise((resolve, reject) => {
        const proc = execFile('nsupdate', ['-k', keyFile], { timeout: 15000 }, (err, stdout, stderr) => {
          if (err) reject(new Error(stderr || err.message));
          else resolve(stdout);
        });
        proc.stdin.write(cmds);
        proc.stdin.end();
      });
    } finally {
      await unlink(keyFile).catch(() => {});
    }
    return { changed: true, ip };
  }

  async listDomains() { return []; }
}
