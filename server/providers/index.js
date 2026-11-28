import { CloudflareProvider } from './cloudflare.js';
import { DuckDNSProvider } from './duckdns.js';
import { NoIPProvider } from './noip.js';
import { DynuProvider } from './dynu.js';
import { FreeDNSProvider } from './freedns.js';
import { DesecProvider } from './desec.js';
import { GoDaddyProvider } from './godaddy.js';
import { NamecheapProvider } from './namecheap.js';
import { OVHProvider } from './ovh.js';
import { CustomProvider } from './custom.js';

const PROVIDERS = {
  cloudflare: CloudflareProvider,
  duckdns: DuckDNSProvider,
  noip: NoIPProvider,
  dynu: DynuProvider,
  freedns: FreeDNSProvider,
  desec: DesecProvider,
  godaddy: GoDaddyProvider,
  namecheap: NamecheapProvider,
  ovh: OVHProvider,
  custom: CustomProvider
};

export function getProviderClass(type) {
  const cls = PROVIDERS[type];
  if (!cls) throw new Error(`Unknown provider: ${type}`);
  return cls;
}

export function createProvider(type, config) {
  const Cls = getProviderClass(type);
  return new Cls(config);
}

export function listProviderTypes() {
  return Object.entries(PROVIDERS).map(([key, Cls]) => {
    const inst = new Cls({});
    return { type: key, label: inst.label, fields: inst.fields };
  });
}

export { PROVIDERS };
