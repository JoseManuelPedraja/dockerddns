export class DDNSProvider {
  constructor(config) {
    this.config = config;
  }

  get name() { return 'base'; }
  get label() { return 'Base Provider'; }
  get fields() { return []; }

  async update(domain, ip, recordType) {
    throw new Error('Not implemented');
  }

  async listDomains() {
    return [];
  }

  async verify() {
    throw new Error('Not implemented');
  }
}
