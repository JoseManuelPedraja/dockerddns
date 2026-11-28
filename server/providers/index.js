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

const PROVIDER_META = {
  cloudflare:  { icon: '☁️',  color: '#f38020', desc: 'Full API — zones, records, proxy' },
  duckdns:     { icon: '🦆',  color: '#4ca84c', desc: 'Free DDNS subdomain service' },
  noip:        { icon: '🚫',  color: '#2e7bcf', desc: 'DDNS with username/password' },
  dynu:        { icon: '🔄',  color: '#0066cc', desc: 'Free dynamic DNS' },
  freedns:     { icon: '🆓',  color: '#cc6600', desc: 'afraid.org free DNS' },
  desec:       { icon: '🔒',  color: '#1a73e8', desc: 'Secure DNSSEC-enabled DDNS' },
  godaddy:     { icon: '🏢',  color: '#1bdbdb', desc: 'GoDaddy DNS API' },
  namecheap:   { icon: '💲',  color: '#de5833', desc: 'Namecheap Dynamic DNS' },
  ovh:         { icon: '🇪🇺',  color: '#000e9c', desc: 'OVH DynHost' },
  custom:      { icon: '🔧',  color: '#6b7280', desc: 'Any URL-based update provider' }
};

export function listProviderTypes() {
  return Object.entries(PROVIDERS).map(([key, Cls]) => {
    const inst = new Cls({});
    const meta = PROVIDER_META[key] || {};
    return { type: key, label: inst.label, fields: inst.fields, icon: meta.icon, color: meta.color, desc: meta.desc };
  });
}

export { PROVIDERS };
