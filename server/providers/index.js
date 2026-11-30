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
import { SelfhostProvider } from './selfhost.js';
import { ChangeIPProvider } from './changeip.js';
import { HEProvider } from './he.js';
import { GandiProvider } from './gandi.js';
import { Route53Provider } from './route53.js';
import { DigitalOceanProvider } from './digitalocean.js';
import { HetznerProvider } from './hetzner.js';
import { NetcupProvider } from './netcup.js';
import { TransIPProvider } from './transip.js';
import { NsupdateProvider } from './nsupdate.js';
import { PowerDNSProvider } from './powerdns.js';
import { ScalewayProvider } from './scaleway.js';
import { GCloudDNSProvider } from './gcloud.js';
import { NS1Provider } from './ns1.js';
import { LuaDNSProvider } from './luadns.js';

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
  selfhost: SelfhostProvider,
  changeip: ChangeIPProvider,
  he: HEProvider,
  gandi: GandiProvider,
  route53: Route53Provider,
  digitalocean: DigitalOceanProvider,
  hetzner: HetznerProvider,
  netcup: NetcupProvider,
  transip: TransIPProvider,
  nsupdate: NsupdateProvider,
  powerdns: PowerDNSProvider,
  scaleway: ScalewayProvider,
  gcloud: GCloudDNSProvider,
  ns1: NS1Provider,
  luadns: LuaDNSProvider,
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
  cloudflare:  { icon: '☁️',  logo: '/img/providers/cloudflare.png',  color: '#f38020', desc: 'Full API — zones, records, proxy' },
  duckdns:     { icon: '🦆',  logo: '/img/providers/duckdns.png',     color: '#4ca84c', desc: 'Free DDNS subdomain service' },
  noip:        { icon: '🚫',  logo: '/img/providers/noip.png',        color: '#2e7bcf', desc: 'DDNS with username/password' },
  dynu:        { icon: '🔄',  logo: '/img/providers/dynu.png',        color: '#0066cc', desc: 'Free dynamic DNS' },
  freedns:     { icon: '🆓',  logo: '/img/providers/freedns.png',     color: '#cc6600', desc: 'afraid.org free DNS' },
  desec:       { icon: '🔒',  logo: '/img/providers/desec.png',       color: '#1a73e8', desc: 'Secure DNSSEC-enabled DDNS' },
  godaddy:     { icon: '🏢',  logo: '/img/providers/godaddy.png',     color: '#1bdbdb', desc: 'GoDaddy DNS API' },
  namecheap:   { icon: '💲',  logo: '/img/providers/namecheap.png',   color: '#de5833', desc: 'Namecheap Dynamic DNS' },
  ovh:         { icon: '🇪🇺',  logo: '/img/providers/ovh.png',        color: '#000e9c', desc: 'OVH DynHost' },
  dondns:      { icon: '🇪🇸',  logo: '/img/providers/dondns.png',     color: '#1e3a5f', desc: 'DonDominio DonDNS (Spain)' },
  strato:      { icon: '🇩🇪',  logo: '/img/providers/strato.png',     color: '#003d8f', desc: 'Strato DynDNS (Germany)' },
  inwx:        { icon: '🇩🇪',  logo: '/img/providers/inwx.png',       color: '#00aeef', desc: 'INWX DynDNS (Germany)' },
  infomaniak:  { icon: '🇨🇭',  logo: '/img/providers/infomaniak.png', color: '#0098db', desc: 'Infomaniak DynDNS (Switzerland)' },
  porkbun:     { icon: '🐷',  logo: '/img/providers/porkbun.png',    color: '#ef6e8a', desc: 'Porkbun DNS API' },
  selfhost:    { icon: '🇩🇪',  logo: '/img/providers/selfhost.png',   color: '#339933', desc: 'Selfhost.de DynDNS (Germany)' },
  changeip:    { icon: '🔄',  logo: '/img/providers/changeip.png',   color: '#4169e1', desc: 'ChangeIP Dynamic DNS' },
  he:          { icon: '🌐',  logo: '/img/providers/he.png',         color: '#cc0000', desc: 'Hurricane Electric DNS' },
  gandi:       { icon: '🇫🇷',  logo: '/img/providers/gandi.png',      color: '#5b2d8e', desc: 'Gandi LiveDNS (France)' },
  route53:     { icon: '🟠',  logo: '/img/providers/route53.webp',   color: '#ff9900', desc: 'AWS Route 53' },
  digitalocean:{ icon: '🌊',  logo: '/img/providers/digitalocean.png',color: '#0080ff', desc: 'DigitalOcean DNS' },
  hetzner:     { icon: '🇩🇪',  logo: '/img/providers/hetzner.png',    color: '#d50c2d', desc: 'Hetzner Cloud DNS (Germany)' },
  netcup:      { icon: '🇩🇪',  logo: '/img/providers/netcup.png',     color: '#1d2d50', desc: 'Netcup DNS API (Germany)' },
  transip:     { icon: '🇳🇱',  logo: '/img/providers/transip.webp',   color: '#57b847', desc: 'TransIP DNS (Netherlands)' },
  nsupdate:    { icon: '📡',  logo: '/img/providers/nsupdate.png',   color: '#555555', desc: 'nsupdate RFC 2136 / TSIG' },
  powerdns:    { icon: '⚡',  logo: '/img/providers/powerdns.png',   color: '#1e4f8c', desc: 'PowerDNS API' },
  scaleway:    { icon: '🇫🇷',  logo: '/img/providers/scaleway.png',   color: '#4f0599', desc: 'Scaleway DNS (France)' },
  gcloud:      { icon: '☁️',  logo: '/img/providers/gcloud.png',     color: '#4285f4', desc: 'Google Cloud DNS' },
  ns1:         { icon: '🔷',  logo: '/img/providers/ns1.png',        color: '#7b2d8e', desc: 'NS1 Managed DNS' },
  luadns:      { icon: '🌙',  logo: '/img/providers/luadns.png',     color: '#1a1a2e', desc: 'LuaDNS' },
  custom:      { icon: '🔧',  logo: '/img/providers/custom.svg',      color: '#6b7280', desc: 'Any URL-based update provider' }
};

const IMPORTABLE_PROVIDERS = new Set([
  'cloudflare', 'desec', 'godaddy', 'digitalocean', 'hetzner', 'porkbun',
  'gandi', 'transip', 'powerdns', 'scaleway', 'ns1', 'luadns',
  'route53', 'gcloud', 'netcup'
]);

export function listProviderTypes() {
  return Object.entries(PROVIDERS).map(([key, Cls]) => {
    const inst = new Cls({});
    const meta = PROVIDER_META[key] || {};
    return { type: key, label: inst.label, fields: inst.fields, icon: meta.icon, logo: meta.logo, color: meta.color, desc: meta.desc, canImport: IMPORTABLE_PROVIDERS.has(key) };
  });
}

export { PROVIDERS };
