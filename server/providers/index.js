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
import { DonDNSProvider } from './dondns.js';
import { StratoProvider } from './strato.js';
import { INWXProvider } from './inwx.js';
import { InfomaniakProvider } from './infomaniak.js';
import { PorkbunProvider } from './porkbun.js';
import { DNSOMaticProvider } from './dnsomatic.js';
import { SelfhostProvider } from './selfhost.js';
import { ChangeIPProvider } from './changeip.js';
import { HEProvider } from './he.js';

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
  dondns: DonDNSProvider,
  strato: StratoProvider,
  inwx: INWXProvider,
  infomaniak: InfomaniakProvider,
  porkbun: PorkbunProvider,
  dnsomatic: DNSOMaticProvider,
  selfhost: SelfhostProvider,
  changeip: ChangeIPProvider,
  he: HEProvider,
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
  cloudflare:  { icon: '☁️',  logo: '/img/providers/cloudflare.svg',  color: '#f38020', desc: 'Full API — zones, records, proxy' },
  duckdns:     { icon: '🦆',  logo: '/img/providers/duckdns.svg',     color: '#4ca84c', desc: 'Free DDNS subdomain service' },
  noip:        { icon: '🚫',  logo: '/img/providers/noip.svg',        color: '#2e7bcf', desc: 'DDNS with username/password' },
  dynu:        { icon: '🔄',  logo: '/img/providers/dynu.svg',        color: '#0066cc', desc: 'Free dynamic DNS' },
  freedns:     { icon: '🆓',  logo: '/img/providers/freedns.svg',     color: '#cc6600', desc: 'afraid.org free DNS' },
  desec:       { icon: '🔒',  logo: '/img/providers/desec.svg',       color: '#1a73e8', desc: 'Secure DNSSEC-enabled DDNS' },
  godaddy:     { icon: '🏢',  logo: '/img/providers/godaddy.svg',     color: '#1bdbdb', desc: 'GoDaddy DNS API' },
  namecheap:   { icon: '💲',  logo: '/img/providers/namecheap.svg',   color: '#de5833', desc: 'Namecheap Dynamic DNS' },
  ovh:         { icon: '🇪🇺',  logo: '/img/providers/ovh.svg',        color: '#000e9c', desc: 'OVH DynHost' },
  dondns:      { icon: '🇪🇸',  logo: '/img/providers/dondns.svg',     color: '#1e3a5f', desc: 'DonDominio DonDNS (Spain)' },
  strato:      { icon: '🇩🇪',  logo: '/img/providers/strato.svg',     color: '#003d8f', desc: 'Strato DynDNS (Germany)' },
  inwx:        { icon: '🇩🇪',  logo: '/img/providers/inwx.svg',       color: '#00aeef', desc: 'INWX DynDNS (Germany)' },
  infomaniak:  { icon: '🇨🇭',  logo: '/img/providers/infomaniak.svg', color: '#0098db', desc: 'Infomaniak DynDNS (Switzerland)' },
  porkbun:     { icon: '🐷',  logo: '/img/providers/porkbun.svg',    color: '#ef6e8a', desc: 'Porkbun DNS API' },
  dnsomatic:   { icon: '🔀',  logo: '/img/providers/dnsomatic.svg',  color: '#ff6600', desc: 'DNS-O-Matic (OpenDNS)' },
  selfhost:    { icon: '🇩🇪',  logo: '/img/providers/selfhost.svg',   color: '#339933', desc: 'Selfhost.de DynDNS (Germany)' },
  changeip:    { icon: '🔄',  logo: '/img/providers/changeip.svg',   color: '#4169e1', desc: 'ChangeIP Dynamic DNS' },
  he:          { icon: '🌐',  logo: '/img/providers/he.svg',         color: '#cc0000', desc: 'Hurricane Electric DNS' },
  custom:      { icon: '🔧',  logo: '/img/providers/custom.svg',      color: '#6b7280', desc: 'Any URL-based update provider' }
};

export function listProviderTypes() {
  return Object.entries(PROVIDERS).map(([key, Cls]) => {
    const inst = new Cls({});
    const meta = PROVIDER_META[key] || {};
    return { type: key, label: inst.label, fields: inst.fields, icon: meta.icon, logo: meta.logo, color: meta.color, desc: meta.desc };
  });
}

export { PROVIDERS };
