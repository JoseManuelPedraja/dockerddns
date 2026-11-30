import { db } from './database.js';

export async function getMetrics() {
  const providers = await db('providers');
  const domains = await db('domains');
  const enabledProviders = providers.filter(p => p.enabled).length;
  const enabledDomains = domains.filter(d => d.enabled).length;
  const okDomains = domains.filter(d => d.status === 'ok').length;
  const errorDomains = domains.filter(d => d.status === 'error').length;
  const pendingDomains = domains.filter(d => d.status === 'pending').length;

  const totalUpdates = (await db('update_logs').count('id as c').first()).c;
  const successUpdates = (await db('update_logs').where({ status: 'success' }).count('id as c').first()).c;
  const errorUpdates = (await db('update_logs').where({ status: 'error' }).count('id as c').first()).c;
  const ipChanges = (await db('ip_history').count('id as c').first()).c;

  const lines = [
    '# HELP ddns_providers_total Total number of configured providers',
    '# TYPE ddns_providers_total gauge',
    `ddns_providers_total ${providers.length}`,
    '# HELP ddns_providers_enabled Number of enabled providers',
    '# TYPE ddns_providers_enabled gauge',
    `ddns_providers_enabled ${enabledProviders}`,
    '# HELP ddns_domains_total Total number of configured domains',
    '# TYPE ddns_domains_total gauge',
    `ddns_domains_total ${domains.length}`,
    '# HELP ddns_domains_enabled Number of enabled domains',
    '# TYPE ddns_domains_enabled gauge',
    `ddns_domains_enabled ${enabledDomains}`,
    '# HELP ddns_domains_status Number of domains by status',
    '# TYPE ddns_domains_status gauge',
    `ddns_domains_status{status="ok"} ${okDomains}`,
    `ddns_domains_status{status="error"} ${errorDomains}`,
    `ddns_domains_status{status="pending"} ${pendingDomains}`,
    '# HELP ddns_updates_total Total DNS update attempts',
    '# TYPE ddns_updates_total counter',
    `ddns_updates_total ${totalUpdates}`,
    '# HELP ddns_updates_success Successful DNS updates',
    '# TYPE ddns_updates_success counter',
    `ddns_updates_success ${successUpdates}`,
    '# HELP ddns_updates_error Failed DNS updates',
    '# TYPE ddns_updates_error counter',
    `ddns_updates_error ${errorUpdates}`,
    '# HELP ddns_ip_changes_total Total IP address changes recorded',
    '# TYPE ddns_ip_changes_total counter',
    `ddns_ip_changes_total ${ipChanges}`,
  ];

  for (const d of domains) {
    const label = d.domain.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');
    const lastUpdated = d.last_updated ? new Date(d.last_updated).getTime() : 0;
    lines.push(`ddns_domain_last_updated{domain="${label}"} ${lastUpdated}`);
    if (d.current_ip) lines.push(`ddns_domain_ip{domain="${label}",type="A"} 1`);
    if (d.current_ipv6) lines.push(`ddns_domain_ip{domain="${label}",type="AAAA"} 1`);
  }

  return lines.join('\n') + '\n';
}
