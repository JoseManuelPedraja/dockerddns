(function() {
'use strict';

const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

let state = {
  page: 'dashboard',
  user: null,
  status: null,
  providers: [],
  domains: [],
  logs: [],
  notifications: [],
  providerTypes: [],
  notificationTypes: [],
  ipProviders: [],
  lang: localStorage.getItem('ddns_lang') || (navigator.language.startsWith('es') ? 'es' : 'en'),
  theme: localStorage.getItem('ddns_theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
  setupComplete: null,
  sidebarOpen: false
};

let i18n = {};

// === API ===
async function api(path, opts = {}) {
  const res = await fetch(`/api${path}`, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...opts.headers },
    body: opts.body ? JSON.stringify(opts.body) : undefined
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

// === i18n ===
async function loadI18n() {
  try {
    const res = await fetch(`/locales/${state.lang}.json`);
    i18n = await res.json();
  } catch { i18n = {}; }
}

function t(key, params = {}) {
  let str = key.split('.').reduce((o, k) => o?.[k], i18n) || key;
  for (const [k, v] of Object.entries(params)) str = str.replace(`{${k}}`, v);
  return str;
}

// === Theme ===
function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.theme);
  localStorage.setItem('ddns_theme', state.theme);
}

function toggleTheme() {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  applyTheme();
}

const LANGS = [
  { code: 'en', flag: '🇬🇧', label: 'English' },
  { code: 'es', flag: '🇪🇸', label: 'Español' },
  { code: 'fr', flag: '🇫🇷', label: 'Français' },
  { code: 'de', flag: '🇩🇪', label: 'Deutsch' },
  { code: 'pt', flag: '🇧🇷', label: 'Português' },
  { code: 'it', flag: '🇮🇹', label: 'Italiano' },
  { code: 'zh', flag: '🇨🇳', label: '中文' },
  { code: 'ja', flag: '🇯🇵', label: '日本語' }
];

function setLang(code) {
  state.lang = code;
  localStorage.setItem('ddns_lang', code);
  loadI18n().then(render);
}

function currentLangFlag() {
  return (LANGS.find(l => l.code === state.lang) || LANGS[0]).flag;
}

function langMenuHtml(containerId) {
  return `<div class="lang-menu" id="${containerId}">
    ${LANGS.map(l => `<button class="lang-option ${l.code === state.lang ? 'active' : ''}" data-lang="${l.code}">
      ${l.flag} ${l.label}
    </button>`).join('')}
  </div>`;
}

function bindLangMenu(btn, containerId) {
  btn.onclick = e => {
    e.stopPropagation();
    let menu = document.getElementById(containerId);
    if (menu) { menu.remove(); return; }
    btn.insertAdjacentHTML('afterend', langMenuHtml(containerId));
    menu = document.getElementById(containerId);
    menu.querySelectorAll('.lang-option').forEach(opt => {
      opt.onclick = ev => { ev.stopPropagation(); setLang(opt.dataset.lang); };
    });
    const close = () => { menu?.remove(); document.removeEventListener('click', close); };
    setTimeout(() => document.addEventListener('click', close), 0);
  };
}

// === Toast ===
function toast(msg, type = 'info') {
  let container = $('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 300); }, 4000);
}

// === Modal ===
let currentModal = null;
function showModal(title, bodyHtml, footerHtml, opts = {}) {
  closeModal();
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `<div class="modal" style="${opts.wide ? 'max-width:700px' : ''}">
    <div class="modal-header"><h3>${title}</h3><button class="btn btn-ghost btn-icon modal-close">&times;</button></div>
    <div class="modal-body">${bodyHtml}</div>
    ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
  </div>`;
  document.body.appendChild(overlay);
  currentModal = overlay;
  overlay.querySelector('.modal-close').onclick = closeModal;
  overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });
  return overlay;
}

function closeModal() {
  if (currentModal) { currentModal.remove(); currentModal = null; }
}

// === Time Format ===
function timeAgo(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return t('time.just_now');
  if (diff < 3600) return t('time.minutes_ago', { n: Math.floor(diff / 60) });
  if (diff < 86400) return t('time.hours_ago', { n: Math.floor(diff / 3600) });
  return d.toLocaleDateString();
}

function formatDate(dateStr) {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleString();
}

// === Render helpers ===
function statusBadge(status) {
  const map = { ok: 'ok', error: 'error', pending: 'pending', disabled: 'disabled' };
  const cls = map[status] || 'pending';
  const label = t(`status.${status}`) || status;
  return `<span class="badge badge-${cls}">${label}</span>`;
}

function providerBadge(type) {
  const colors = {
    cloudflare: '#f38020', duckdns: '#4ca84c', noip: '#2e7bcf', dynu: '#0066cc',
    freedns: '#cc6600', desec: '#1a73e8', godaddy: '#1bdbdb', namecheap: '#de5833',
    ovh: '#000e9c', dondns: '#1e3a5f', strato: '#003d8f', inwx: '#00aeef',
    infomaniak: '#0098db', porkbun: '#ef6e8a', selfhost: '#339933',
    changeip: '#4169e1', he: '#cc0000', gandi: '#5b2d8e', route53: '#ff9900',
    digitalocean: '#0080ff', hetzner: '#d50c2d', netcup: '#1d2d50', transip: '#57b847',
    nsupdate: '#555555', powerdns: '#1e4f8c', scaleway: '#4f0599', gcloud: '#4285f4',
    ns1: '#7b2d8e', luadns: '#1a1a2e', custom: '#6b7280'
  };
  const ext = { route53: 'webp', transip: 'webp', custom: 'svg' };
  const color = colors[type] || '#6b7280';
  const logoExt = ext[type] || 'png';
  return `<span class="badge badge-provider" style="background:${color}20;color:${color}"><img src="/img/providers/${type}.${logoExt}" alt="" style="width:16px;height:16px;vertical-align:middle;margin-right:4px">${type}</span>`;
}

// === Pages ===
function renderSetup() {
  $('#app').innerHTML = `<div class="login-wrap">
    <div class="login-card">
      <div class="login-header">
        <img src="/img/logo.png" alt="DockerDDNS" style="max-width:180px">
        <h2>${t('setup.title')}</h2>
        <p>${t('setup.subtitle')}</p>
      </div>
      <div class="login-body">
        <div class="form-group"><label class="form-label">${t('auth.username')}</label>
          <input class="form-input" id="setup-user" type="text" autocomplete="username"></div>
        <div class="form-group"><label class="form-label">${t('auth.password')}</label>
          <input class="form-input" id="setup-pass" type="password" autocomplete="new-password"></div>
        <div class="form-group"><label class="form-label">${t('setup.confirm_password')}</label>
          <input class="form-input" id="setup-pass2" type="password" autocomplete="new-password"></div>
        <button class="btn btn-primary" id="setup-btn">${t('setup.create')}</button>
      </div>
    </div>
  </div>`;

  $('#setup-btn').onclick = async () => {
    const user = $('#setup-user').value.trim();
    const pass = $('#setup-pass').value;
    const pass2 = $('#setup-pass2').value;
    if (!user || !pass) return toast(t('setup.fill_all'), 'error');
    if (pass !== pass2) return toast(t('setup.passwords_mismatch'), 'error');
    if (pass.length < 8) return toast(t('setup.password_short'), 'error');
    try {
      await api('/auth/setup', { method: 'POST', body: { username: user, password: pass } });
      toast(t('setup.success'), 'success');
      state.setupComplete = true;
      await loadUser();
      render();
    } catch (err) { toast(err.message, 'error'); }
  };
}

function renderLogin() {
  let showTotp = false;
  $('#app').innerHTML = `<div class="login-wrap">
    <div class="login-card">
      <div class="login-header">
        <img src="/img/logo.png" alt="DockerDDNS" style="max-width:180px">
        <h2>${t('auth.login_title')}</h2>
        <p>${t('auth.login_subtitle')}</p>
      </div>
      <div class="login-body">
        <div class="form-group"><label class="form-label">${t('auth.username')}</label>
          <input class="form-input" id="login-user" type="text" autocomplete="username"></div>
        <div class="form-group"><label class="form-label">${t('auth.password')}</label>
          <input class="form-input" id="login-pass" type="password" autocomplete="current-password"></div>
        <div class="form-group" id="totp-group" style="display:none"><label class="form-label">${t('auth.totp_code')}</label>
          <input class="form-input" id="login-totp" type="text" maxlength="6" autocomplete="one-time-code" inputmode="numeric"></div>
        <button class="btn btn-primary" id="login-btn">${t('auth.login')}</button>
      </div>
      <div style="padding:0 32px 16px;text-align:center">
        <button class="lang-toggle" id="login-lang-btn">${currentLangFlag()} ${state.lang.toUpperCase()}</button>
        <button class="theme-toggle" onclick="window.__toggleTheme()">${state.theme === 'dark' ? '☀️' : '🌙'}</button>
      </div>
    </div>
  </div>`;

  async function doLogin() {
    const user = $('#login-user').value.trim();
    const pass = $('#login-pass').value;
    const totp = $('#login-totp')?.value;
    if (!user || !pass) return toast(t('auth.fill_credentials'), 'error');
    try {
      const data = await api('/auth/login', { method: 'POST', body: { username: user, password: pass, totp_token: totp } });
      if (data.requires_totp) {
        $('#totp-group').style.display = '';
        $('#login-totp').focus();
        return;
      }
      state.user = { username: data.username };
      await loadAppData();
      state.page = 'dashboard';
      render();
    } catch (err) { toast(err.message, 'error'); }
  }

  $('#login-btn').onclick = doLogin;
  $('#login-pass').addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
  bindLangMenu($('#login-lang-btn'), 'login-lang-menu');
}

async function loadUser() {
  try {
    state.user = await api('/auth/me');
  } catch { state.user = null; }
}

async function loadAppData() {
  try {
    const [status, providers, providerTypes, ipProviders, notifTypes, notifs] = await Promise.all([
      api('/status'),
      api('/providers'),
      api('/provider-types'),
      api('/ip-providers'),
      api('/notification-types'),
      api('/notifications')
    ]);
    state.status = status;
    state.providers = providers;
    state.providerTypes = providerTypes;
    state.ipProviders = ipProviders;
    state.notificationTypes = notifTypes;
    state.notifications = notifs;
    state.domains = status.providers.flatMap(p => p.domains || []);
  } catch { /* may fail if not logged in */ }
}

// === Main Layout ===
function renderApp() {
  const pages = [
    { id: 'dashboard', icon: '📊', label: t('nav.dashboard') },
    { id: 'providers', icon: '🔌', label: t('nav.providers') },
    { id: 'domains', icon: '🌐', label: t('nav.domains') },
    { id: 'notifications', icon: '🔔', label: t('nav.notifications') },
    { id: 'logs', icon: '📋', label: t('nav.logs') },
    { id: 'settings', icon: '⚙️', label: t('nav.settings') },
  ];

  $('#app').innerHTML = `
    <div class="layout">
      <aside class="sidebar ${state.sidebarOpen ? 'open' : ''}" id="sidebar">
        <div class="sidebar-header">
          <img src="/img/logo-sidebar.png" alt="DockerDDNS" class="sidebar-logo">
        </div>
        <nav class="sidebar-nav">
          ${pages.map(p => `<div class="nav-item ${state.page === p.id ? 'active' : ''}" data-page="${p.id}">
            <span class="icon">${p.icon}</span>${p.label}
          </div>`).join('')}
        </nav>
        <div class="sidebar-footer">
          <div>${state.user?.username || 'admin'}</div>
          <div class="version">DDNS Panel v${state.status?.version || ''}</div>
        </div>
      </aside>
      <div class="main">
        <header class="topbar">
          <div style="display:flex;align-items:center;gap:12px">
            <button class="mobile-toggle" id="menu-toggle">☰</button>
            <span class="topbar-title">${pages.find(p => p.id === state.page)?.label || ''}</span>
          </div>
          <div class="topbar-actions">
            <button class="lang-toggle" id="lang-btn">${currentLangFlag()} ${state.lang.toUpperCase()}</button>
            <button class="theme-toggle" id="theme-btn">${state.theme === 'dark' ? '☀️' : '🌙'}</button>
            <button class="btn btn-sm btn-ghost" id="logout-btn">${t('auth.logout')}</button>
          </div>
        </header>
        <div class="content" id="page-content"></div>
      </div>
    </div>`;

  $$('.nav-item').forEach(el => {
    el.onclick = () => { state.page = el.dataset.page; state.sidebarOpen = false; renderApp(); };
  });
  $('#menu-toggle').onclick = () => { state.sidebarOpen = !state.sidebarOpen; $('#sidebar').classList.toggle('open'); };
  $('#theme-btn').onclick = () => { toggleTheme(); render(); };
  bindLangMenu($('#lang-btn'), 'topbar-lang-menu');
  $('#logout-btn').onclick = async () => {
    await api('/auth/logout', { method: 'POST' });
    state.user = null;
    render();
  };

  renderPage();
}

function renderPage() {
  const el = $('#page-content');
  if (!el) return;
  switch (state.page) {
    case 'dashboard': renderDashboard(el); break;
    case 'providers': renderProviders(el); break;
    case 'domains': renderDomains(el); break;
    case 'notifications': renderNotifications(el); break;
    case 'logs': renderLogs(el); break;
    case 'settings': renderSettings(el); break;
  }
}

// === Dashboard ===
function renderDashboard(el) {
  const s = state.status || {};
  el.innerHTML = `
    <div class="ip-hero">
      <div class="ip-card ip-card-v4">
        <div class="ip-card-header"><span class="ip-card-badge">IPv4</span></div>
        <div class="ip-card-value">${s.current_ipv4 || t('dashboard.unavailable')}</div>
      </div>
      <div class="ip-card ip-card-v6">
        <div class="ip-card-header"><span class="ip-card-badge">IPv6</span></div>
        <div class="ip-card-value">${s.current_ipv6 || t('dashboard.unavailable')}</div>
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card"><div class="stat-icon">🔌</div>
        <div class="stat-value">${s.providers?.length || 0}</div>
        <div class="stat-label">${t('dashboard.providers')}</div>
      </div>
      <div class="stat-card"><div class="stat-icon">🌐</div>
        <div class="stat-value">${s.total_domains || 0}</div>
        <div class="stat-label">${t('dashboard.total_domains')}</div>
      </div>
      <div class="stat-card"><div class="stat-icon">✅</div>
        <div class="stat-value" style="color:var(--success)">${s.ok_domains || 0}</div>
        <div class="stat-label">${t('dashboard.ok_domains')}</div>
      </div>
      <div class="stat-card"><div class="stat-icon">❌</div>
        <div class="stat-value" style="color:var(--danger)">${s.error_domains || 0}</div>
        <div class="stat-label">${t('dashboard.error_domains')}</div>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
      <div class="card">
        <div class="card-header"><h3>${t('dashboard.providers_status')}</h3>
          <button class="btn btn-sm" id="refresh-status">↻ ${t('dashboard.refresh')}</button>
        </div>
        <div class="card-body" id="providers-list">
          ${!s.providers?.length ? `<div class="empty-state"><p>${t('dashboard.no_providers')}</p>
            <button class="btn btn-primary btn-sm" id="go-providers">+ ${t('nav.providers')}</button></div>` :
            s.providers.map(p => `<div class="activity-item">
              <div class="activity-dot ${p.running ? 'success' : 'error'}"></div>
              <div style="flex:1">
                <div style="display:flex;align-items:center;gap:8px">
                  <strong>${p.name}</strong> ${providerBadge(p.type)}
                  ${p.enabled ? `<span class="badge badge-ok">${t('status.active')}</span>` : `<span class="badge badge-disabled">${t('status.disabled')}</span>`}
                </div>
                <div style="font-size:12px;color:var(--text-muted);margin-top:2px">
                  ${p.domains?.length || 0} ${t('dashboard.domains_label')} · ${t('dashboard.interval', { n: p.update_interval })}
                </div>
              </div>
            </div>`).join('')}
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3>${t('dashboard.recent_activity')}</h3></div>
        <div class="card-body" id="recent-activity" style="max-height:400px;overflow-y:auto"></div>
      </div>
    </div>`;

  if ($('#go-providers')) $('#go-providers').onclick = () => { state.page = 'providers'; renderApp(); };
  $('#refresh-status').onclick = async () => {
    try {
      state.status = await api('/status');
      state.domains = state.status.providers.flatMap(p => p.domains || []);
      renderDashboard(el);
      toast(t('dashboard.refreshed'), 'success');
    } catch (err) { toast(err.message, 'error'); }
  };

  loadRecentLogs();
}

async function loadRecentLogs() {
  try {
    const data = await api('/logs?limit=20');
    const el = $('#recent-activity');
    if (!el) return;
    if (!data.logs.length) { el.innerHTML = `<div class="empty-state"><p>${t('logs.no_logs')}</p></div>`; return; }
    el.innerHTML = data.logs.map(l => `<div class="activity-item">
      <div class="activity-dot ${l.status === 'success' ? 'success' : 'error'}"></div>
      <div style="flex:1">
        <div><strong>${l.domain || '-'}</strong> <span style="color:var(--text-muted)">${l.provider_name || ''}</span></div>
        <div style="font-size:12px;color:var(--text-muted)">${l.message || l.action}${l.new_ip ? ` → ${l.new_ip}` : ''}</div>
      </div>
      <div class="activity-time">${timeAgo(l.created_at)}</div>
    </div>`).join('');
  } catch { /* ignore */ }
}

// === Providers ===
function renderProviders(el) {
  const configuredTypes = new Set(state.providers.map(p => p.type));
  el.innerHTML = `
    <div class="provider-catalog">
      <h3 style="margin-bottom:12px">${t('providers.available')}</h3>
      <div class="provider-grid">
        ${state.providerTypes.map(pt => {
          const configured = configuredTypes.has(pt.type);
          return `<div class="provider-type-card ${configured ? 'configured' : ''}" data-type="${pt.type}">
            <div class="provider-type-icon">${pt.logo ? `<img src="${pt.logo}" alt="${pt.label}" style="width:48px;height:48px">` : `<span style="color:${pt.color || '#6b7280'}">${pt.icon || '🔌'}</span>`}</div>
            <div class="provider-type-name">${pt.label}</div>
            <div class="provider-type-desc">${pt.desc || ''}</div>
            <button class="btn btn-sm ${configured ? '' : 'btn-primary'} provider-quick-add" data-type="${pt.type}">
              ${configured ? '✓ ' + t('providers.configured') : '+ ' + t('providers.configure')}
            </button>
          </div>`;
        }).join('')}
      </div>
    </div>

    ${state.providers.length ? `<div style="display:flex;justify-content:space-between;align-items:center;margin:24px 0 16px">
      <h3>${t('providers.my_providers')}</h3>
      <button class="btn btn-primary" id="add-provider">+ ${t('providers.add')}</button>
    </div>
    <div class="card"><div class="table-wrap"><table>
      <thead><tr>
        <th>${t('providers.name')}</th><th>${t('providers.type')}</th>
        <th>${t('providers.interval')}</th><th>${t('providers.domains')}</th>
        <th>${t('providers.status')}</th><th>${t('providers.actions')}</th>
      </tr></thead>
      <tbody id="providers-tbody">
        ${state.providers.map(p => {
            const doms = state.domains.filter(d => d.provider_id === p.id);
            return `<tr>
              <td><strong>${p.name}</strong></td>
              <td>${providerBadge(p.type)}</td>
              <td>${p.update_interval}s</td>
              <td>${doms.length}</td>
              <td>${p.enabled ? statusBadge('ok') : statusBadge('disabled')}</td>
              <td>
                <button class="btn btn-sm provider-update" data-id="${p.id}" title="${t('providers.force_update')}">↻</button>
                <button class="btn btn-sm provider-edit" data-id="${p.id}" title="${t('providers.edit')}">✏️</button>
                <button class="btn btn-sm provider-import" data-id="${p.id}" data-type="${p.type}" title="${t('providers.import')}">📥</button>
                <button class="btn btn-sm btn-danger provider-delete" data-id="${p.id}" data-name="${p.name}" title="${t('providers.delete')}">🗑️</button>
              </td>
            </tr>`;
          }).join('')}
      </tbody>
    </table></div></div>` : ''}`;

  el.querySelectorAll('.provider-quick-add').forEach(btn => {
    btn.onclick = () => showProviderModal(null, btn.dataset.type);
  });
  if ($('#add-provider')) $('#add-provider').onclick = () => showProviderModal();
  el.querySelectorAll('.provider-update').forEach(btn => {
    btn.onclick = async () => {
      btn.disabled = true; btn.innerHTML = '<span class="spin">↻</span>';
      try {
        await api(`/providers/${btn.dataset.id}/update`, { method: 'POST' });
        toast(t('providers.updated'), 'success');
        await loadAppData(); renderProviders(el);
      } catch (err) { toast(err.message, 'error'); }
      btn.disabled = false; btn.textContent = '↻';
    };
  });
  el.querySelectorAll('.provider-edit').forEach(btn => {
    btn.onclick = () => showProviderModal(state.providers.find(p => p.id == btn.dataset.id));
  });
  el.querySelectorAll('.provider-import').forEach(btn => {
    btn.onclick = () => importDomains(parseInt(btn.dataset.id), btn.dataset.type);
  });
  el.querySelectorAll('.provider-delete').forEach(btn => {
    btn.onclick = async () => {
      if (!confirm(t('providers.confirm_delete', { name: btn.dataset.name }))) return;
      try {
        await api(`/providers/${btn.dataset.id}`, { method: 'DELETE' });
        toast(t('providers.deleted'), 'success');
        await loadAppData(); renderProviders(el);
      } catch (err) { toast(err.message, 'error'); }
    };
  });
}

function showProviderModal(editing = null, preselectedType = null) {
  const types = state.providerTypes;
  const selectedType = editing ? types.find(t => t.type === editing.type) : (preselectedType ? types.find(t => t.type === preselectedType) : types[0]);

  let html = `<div class="form-group"><label class="form-label">${t('providers.name')}</label>
    <input class="form-input" id="prov-name" value="${editing?.name || ''}"></div>`;

  if (!editing) {
    html += `<div class="form-group"><label class="form-label">${t('providers.type')}</label>
      <select class="form-select" id="prov-type">
        ${types.map(tp => `<option value="${tp.type}" ${tp.type === selectedType?.type ? 'selected' : ''}>${tp.label}</option>`).join('')}
      </select></div>`;
  } else {
    html += `<div class="form-group"><label class="form-label">${t('providers.type')}</label>
      <input class="form-input" value="${selectedType?.label || editing.type}" disabled></div>`;
  }

  html += `<div id="prov-fields"></div>`;

  html += `<div class="form-row">
    <div class="form-group"><label class="form-label">${t('providers.interval')} (${t('providers.seconds')})</label>
      <input class="form-input" id="prov-interval" type="number" min="60" value="${editing?.update_interval || 300}"></div>
    <div class="form-group"><label class="form-label">IP ${t('providers.detection')}</label>
      <select class="form-select" id="prov-ip4">
        ${state.ipProviders.map(p => `<option value="${p}" ${(editing?.ip4_provider || 'cloudflare') === p ? 'selected' : ''}>${p}</option>`).join('')}
      </select></div>
  </div>`;

  html += `<div class="form-row">
    <div class="form-group"><label class="form-check"><input type="checkbox" id="prov-ipv4" ${editing?.ipv4_enabled !== false ? 'checked' : ''}> IPv4</label></div>
    <div class="form-group"><label class="form-check"><input type="checkbox" id="prov-ipv6" ${editing?.ipv6_enabled ? 'checked' : ''}> IPv6</label></div>
  </div>`;

  if (!editing) {
    html += `<div class="form-group"><label class="form-check"><input type="checkbox" id="prov-enabled" checked> ${t('providers.enabled')}</label></div>`;
  }

  const modal = showModal(editing ? t('providers.edit_provider') : t('providers.add_provider'), html,
    `<button class="btn" onclick="window.__closeModal()">${t('common.cancel')}</button>
     <button class="btn btn-primary" id="prov-save">${t('common.save')}</button>`);

  function renderFields(type) {
    const pt = types.find(t => t.type === type);
    if (!pt) return;
    const container = modal.querySelector('#prov-fields');
    container.innerHTML = pt.fields.map(f => {
      if (f.type === 'boolean') {
        return `<div class="form-group"><label class="form-check">
          <input type="checkbox" class="prov-cred" data-key="${f.key}" ${f.default ? 'checked' : ''}> ${f.label}
        </label></div>`;
      }
      if (f.type === 'select') {
        return `<div class="form-group"><label class="form-label">${f.label}</label>
          <select class="form-select prov-cred" data-key="${f.key}">
            ${f.options.map(o => `<option value="${o}" ${o === f.default ? 'selected' : ''}>${o}</option>`).join('')}
          </select></div>`;
      }
      if (f.type === 'textarea') {
        return `<div class="form-group"><label class="form-label">${f.label}</label>
          <textarea class="form-textarea prov-cred" data-key="${f.key}" placeholder="${f.help || ''}">${f.default || ''}</textarea>
          ${f.help ? `<div class="form-help">${f.help}</div>` : ''}</div>`;
      }
      return `<div class="form-group"><label class="form-label">${f.label}${f.required ? ' *' : ''}</label>
        <input class="form-input prov-cred" data-key="${f.key}" type="${f.type === 'password' ? 'password' : 'text'}"
          placeholder="${f.help || ''}" value="${f.default || ''}">
        ${f.help ? `<div class="form-help">${f.help}</div>` : ''}</div>`;
    }).join('');
  }

  renderFields(selectedType?.type || types[0]?.type);
  if (!editing) {
    modal.querySelector('#prov-type').onchange = e => renderFields(e.target.value);
  }

  modal.querySelector('#prov-save').onclick = async () => {
    const name = modal.querySelector('#prov-name').value.trim();
    if (!name) return toast(t('providers.name_required'), 'error');
    const type = editing ? editing.type : modal.querySelector('#prov-type').value;
    const creds = {};
    modal.querySelectorAll('.prov-cred').forEach(el => {
      const key = el.dataset.key;
      if (el.type === 'checkbox') creds[key] = el.checked;
      else creds[key] = el.value;
    });

    const body = {
      name, type, credentials: creds,
      update_interval: parseInt(modal.querySelector('#prov-interval').value) || 300,
      ipv4_enabled: modal.querySelector('#prov-ipv4').checked,
      ipv6_enabled: modal.querySelector('#prov-ipv6').checked,
      ip4_provider: modal.querySelector('#prov-ip4').value
    };
    if (!editing && modal.querySelector('#prov-enabled')) body.enabled = modal.querySelector('#prov-enabled').checked;

    try {
      if (editing) await api(`/providers/${editing.id}`, { method: 'PUT', body });
      else await api('/providers', { method: 'POST', body });
      toast(t(editing ? 'providers.saved' : 'providers.created'), 'success');
      closeModal(); await loadAppData(); renderProviders($('#page-content'));
    } catch (err) { toast(err.message, 'error'); }
  };
}

async function importDomains(providerId, type) {
  toast(t('providers.importing'), 'info');
  try {
    const rawDomains = await api(`/providers/${providerId}/import-domains`);
    if (!rawDomains.length) return toast(t('providers.no_domains_found'), 'error');

    const domainMap = new Map();
    for (const d of rawDomains) {
      const key = d.domain;
      if (domainMap.has(key)) {
        const existing = domainMap.get(key);
        if ((existing.record_type === 'A' && d.record_type === 'AAAA') ||
            (existing.record_type === 'AAAA' && d.record_type === 'A')) {
          existing.record_type = 'A+AAAA';
          existing.current_ip = existing.record_type === 'A' ? existing.current_ip : d.current_ip;
        }
      } else {
        domainMap.set(key, { ...d });
      }
    }
    const domains = [...domainMap.values()];

    let html = `<p style="margin-bottom:12px">${t('providers.select_domains', { n: domains.length })}</p>`;
    html += `<div style="max-height:300px;overflow-y:auto">`;
    html += domains.map((d, i) => `<label class="form-check" style="padding:6px 0;border-bottom:1px solid var(--border)">
      <input type="checkbox" class="import-dom" data-idx="${i}" checked>
      <span><strong>${d.domain}</strong> <span style="color:var(--text-muted)">${d.record_type} ${d.current_ip || ''}</span></span>
    </label>`).join('');
    html += '</div>';

    const modal = showModal(t('providers.import_domains'), html,
      `<button class="btn" onclick="window.__closeModal()">${t('common.cancel')}</button>
       <button class="btn btn-primary" id="import-save">${t('providers.import_selected')}</button>`);

    modal.querySelector('#import-save').onclick = async () => {
      const selected = [];
      modal.querySelectorAll('.import-dom:checked').forEach(cb => {
        selected.push(domains[parseInt(cb.dataset.idx)]);
      });
      if (!selected.length) return toast(t('providers.select_at_least_one'), 'error');
      try {
        await api('/domains/bulk', { method: 'POST', body: { provider_id: providerId, domains: selected } });
        toast(t('providers.imported', { n: selected.length }), 'success');
        closeModal(); await loadAppData();
        state.page = 'domains'; renderApp();
      } catch (err) { toast(err.message, 'error'); }
    };
  } catch (err) { toast(err.message, 'error'); }
}

// === Domains ===
function renderDomains(el) {
  const allDomains = state.domains;
  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
      <div style="display:flex;gap:8px;align-items:center">
        <select class="form-select" id="domain-filter" style="width:auto">
          <option value="">${t('domains.all_providers')}</option>
          ${state.providers.map(p => `<option value="${p.id}">${p.name}</option>`).join('')}
        </select>
      </div>
      <button class="btn btn-primary" id="add-domain">+ ${t('domains.add')}</button>
    </div>
    <div class="card"><div class="table-wrap"><table>
      <thead><tr>
        <th>${t('domains.domain')}</th><th>${t('domains.type')}</th><th>${t('domains.provider')}</th>
        <th>IP</th><th>${t('domains.status')}</th><th>${t('domains.last_update')}</th><th>${t('domains.actions')}</th>
      </tr></thead>
      <tbody id="domains-tbody">
        ${!allDomains.length ? `<tr><td colspan="7"><div class="empty-state">${t('domains.no_domains')}</div></td></tr>` :
          allDomains.map(d => {
            const prov = state.providers.find(p => p.id === d.provider_id);
            const isDual = d.record_type === 'A+AAAA';
            const ipDisplay = isDual
              ? `<div><span class="badge badge-ok" style="font-size:10px;padding:1px 5px">v4</span> <code style="font-size:12px">${d.current_ip || '-'}</code></div>
                 <div><span class="badge badge-pending" style="font-size:10px;padding:1px 5px">v6</span> <code style="font-size:12px">${d.current_ipv6 || '-'}</code></div>`
              : `<code style="font-size:12px">${d.current_ip || '-'}</code>`;
            return `<tr>
              <td><strong>${d.domain}</strong></td>
              <td>${isDual ? '<span class="badge" style="background:#7c3aed20;color:#7c3aed">A+AAAA</span>' : d.record_type}</td>
              <td>${prov ? providerBadge(prov.type) : '-'}</td>
              <td>${ipDisplay}</td>
              <td>${d.enabled ? statusBadge(d.status) : statusBadge('disabled')}${d.last_error ? `<div style="font-size:11px;color:var(--danger);max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${d.last_error}">${d.last_error}</div>` : ''}</td>
              <td style="font-size:12px;color:var(--text-muted)">${timeAgo(d.last_updated)}</td>
              <td>
                <button class="btn btn-sm domain-update" data-id="${d.id}" title="${t('domains.force_update')}">↻</button>
                <label class="toggle" title="${d.enabled ? t('domains.disable') : t('domains.enable')}">
                  <input type="checkbox" class="domain-toggle" data-id="${d.id}" ${d.enabled ? 'checked' : ''}>
                  <span class="slider"></span>
                </label>
                <button class="btn btn-sm btn-danger domain-delete" data-id="${d.id}" data-name="${d.domain}">🗑️</button>
              </td>
            </tr>`;
          }).join('')}
      </tbody>
    </table></div></div>`;

  $('#add-domain').onclick = () => showDomainModal();
  $('#domain-filter').onchange = async e => {
    const pid = e.target.value;
    if (pid) state.domains = (await api(`/domains?provider_id=${pid}`));
    else state.domains = state.status.providers.flatMap(p => p.domains || []);
    renderDomains(el);
  };

  el.querySelectorAll('.domain-update').forEach(btn => {
    btn.onclick = async () => {
      btn.disabled = true;
      try {
        const r = await api(`/domains/${btn.dataset.id}/update`, { method: 'POST' });
        toast(r.success ? t('domains.updated') : r.error, r.success ? 'success' : 'error');
        await loadAppData(); renderDomains(el);
      } catch (err) { toast(err.message, 'error'); }
      btn.disabled = false;
    };
  });
  el.querySelectorAll('.domain-toggle').forEach(cb => {
    cb.onchange = async () => {
      try {
        await api(`/domains/${cb.dataset.id}`, { method: 'PUT', body: { enabled: cb.checked } });
        await loadAppData(); renderDomains(el);
      } catch (err) { toast(err.message, 'error'); }
    };
  });
  el.querySelectorAll('.domain-delete').forEach(btn => {
    btn.onclick = async () => {
      if (!confirm(t('domains.confirm_delete', { name: btn.dataset.name }))) return;
      try {
        await api(`/domains/${btn.dataset.id}`, { method: 'DELETE' });
        toast(t('domains.deleted'), 'success');
        await loadAppData(); renderDomains(el);
      } catch (err) { toast(err.message, 'error'); }
    };
  });
}

function showDomainModal() {
  if (!state.providers.length) return toast(t('domains.add_provider_first'), 'error');
  const html = `
    <div class="form-group"><label class="form-label">${t('domains.provider')}</label>
      <select class="form-select" id="dom-provider">
        ${state.providers.map(p => `<option value="${p.id}">${p.name} (${p.type})</option>`).join('')}
      </select></div>
    <div class="form-group"><label class="form-label">${t('domains.domain')}</label>
      <input class="form-input" id="dom-domain" placeholder="sub.example.com"></div>
    <div class="form-row">
      <div class="form-group"><label class="form-label">${t('domains.record_type')}</label>
        <select class="form-select" id="dom-type"><option value="A+AAAA">A+AAAA (IPv4+IPv6)</option><option value="A">A (IPv4)</option><option value="AAAA">AAAA (IPv6)</option></select></div>
      <div class="form-group"><label class="form-label">TTL</label>
        <input class="form-input" id="dom-ttl" type="number" value="1" min="1"></div>
    </div>
    <div class="form-group"><label class="form-check"><input type="checkbox" id="dom-proxied"> ${t('domains.proxied')}</label>
      <div class="form-help">${t('domains.proxied_help')}</div></div>`;

  const modal = showModal(t('domains.add_domain'), html,
    `<button class="btn" onclick="window.__closeModal()">${t('common.cancel')}</button>
     <button class="btn btn-primary" id="dom-save">${t('common.save')}</button>`);

  modal.querySelector('#dom-save').onclick = async () => {
    const domain = modal.querySelector('#dom-domain').value.trim();
    if (!domain) return toast(t('domains.domain_required'), 'error');
    try {
      await api('/domains', { method: 'POST', body: {
        provider_id: parseInt(modal.querySelector('#dom-provider').value),
        domain,
        record_type: modal.querySelector('#dom-type').value,
        ttl: parseInt(modal.querySelector('#dom-ttl').value) || 1,
        proxied: modal.querySelector('#dom-proxied').checked
      }});
      toast(t('domains.created'), 'success');
      closeModal(); await loadAppData(); renderDomains($('#page-content'));
    } catch (err) { toast(err.message, 'error'); }
  };
}

// === Notifications ===
function renderNotifications(el) {
  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
      <div></div>
      <button class="btn btn-primary" id="add-notif">+ ${t('notifications.add')}</button>
    </div>
    <div class="card"><div class="table-wrap"><table>
      <thead><tr>
        <th>${t('notifications.name')}</th><th>${t('notifications.type')}</th>
        <th>${t('notifications.events')}</th><th>${t('notifications.status')}</th><th>${t('notifications.actions')}</th>
      </tr></thead>
      <tbody>
        ${!state.notifications.length ? `<tr><td colspan="5"><div class="empty-state">${t('notifications.no_channels')}</div></td></tr>` :
          state.notifications.map(n => `<tr>
            <td><strong>${n.name}</strong></td>
            <td>${n.type}</td>
            <td style="font-size:12px">
              ${n.on_ip_change ? '🔄 IP' : ''} ${n.on_error ? '❌ Error' : ''} ${n.on_restore ? '✅ Restore' : ''}
            </td>
            <td>${n.enabled ? statusBadge('ok') : statusBadge('disabled')}</td>
            <td>
              <button class="btn btn-sm notif-test" data-id="${n.id}">📤 ${t('notifications.test')}</button>
              <label class="toggle"><input type="checkbox" class="notif-toggle" data-id="${n.id}" ${n.enabled ? 'checked' : ''}><span class="slider"></span></label>
              <button class="btn btn-sm btn-danger notif-delete" data-id="${n.id}">🗑️</button>
            </td>
          </tr>`).join('')}
      </tbody>
    </table></div></div>`;

  $('#add-notif').onclick = () => showNotifModal();
  el.querySelectorAll('.notif-test').forEach(btn => {
    btn.onclick = async () => {
      btn.disabled = true;
      try {
        await api(`/notifications/${btn.dataset.id}/test`, { method: 'POST' });
        toast(t('notifications.test_sent'), 'success');
      } catch (err) { toast(err.message, 'error'); }
      btn.disabled = false;
    };
  });
  el.querySelectorAll('.notif-toggle').forEach(cb => {
    cb.onchange = async () => {
      await api(`/notifications/${cb.dataset.id}`, { method: 'PUT', body: { enabled: cb.checked } });
      await loadAppData(); renderNotifications(el);
    };
  });
  el.querySelectorAll('.notif-delete').forEach(btn => {
    btn.onclick = async () => {
      if (!confirm(t('notifications.confirm_delete'))) return;
      await api(`/notifications/${btn.dataset.id}`, { method: 'DELETE' });
      toast(t('notifications.deleted'), 'success');
      await loadAppData(); renderNotifications(el);
    };
  });
}

function showNotifModal() {
  const types = state.notificationTypes;
  let html = `
    <div class="form-group"><label class="form-label">${t('notifications.name')}</label>
      <input class="form-input" id="notif-name" placeholder="${t('notifications.name_placeholder')}"></div>
    <div class="form-group"><label class="form-label">${t('notifications.type')}</label>
      <select class="form-select" id="notif-type">
        ${types.map(t => `<option value="${t.type}">${t.label}</option>`).join('')}
      </select></div>
    <div id="notif-fields"></div>
    <div style="margin-top:12px">
      <div class="form-label">${t('notifications.trigger_events')}</div>
      <div style="display:flex;gap:16px;margin-top:4px">
        <label class="form-check"><input type="checkbox" id="notif-ip" checked> 🔄 ${t('notifications.on_ip_change')}</label>
        <label class="form-check"><input type="checkbox" id="notif-err" checked> ❌ ${t('notifications.on_error')}</label>
        <label class="form-check"><input type="checkbox" id="notif-restore" checked> ✅ ${t('notifications.on_restore')}</label>
      </div>
    </div>`;

  const modal = showModal(t('notifications.add_channel'), html,
    `<button class="btn" onclick="window.__closeModal()">${t('common.cancel')}</button>
     <button class="btn btn-primary" id="notif-save">${t('common.save')}</button>`);

  function renderFields(type) {
    const nt = types.find(t => t.type === type);
    if (!nt) return;
    modal.querySelector('#notif-fields').innerHTML = nt.fields.map(f => {
      if (f.type === 'select') {
        return `<div class="form-group"><label class="form-label">${f.label}</label>
          <select class="form-select notif-cfg" data-key="${f.key}">
            ${f.options.map(o => `<option value="${o}" ${o === f.default ? 'selected' : ''}>${o}</option>`).join('')}
          </select></div>`;
      }
      if (f.type === 'textarea') {
        return `<div class="form-group"><label class="form-label">${f.label}</label>
          <textarea class="form-textarea notif-cfg" data-key="${f.key}">${f.default || ''}</textarea></div>`;
      }
      return `<div class="form-group"><label class="form-label">${f.label}${f.required ? ' *' : ''}</label>
        <input class="form-input notif-cfg" data-key="${f.key}" type="${f.type === 'password' ? 'password' : 'text'}"
          value="${f.default || ''}" placeholder="${f.help || ''}"></div>`;
    }).join('');
  }

  renderFields(types[0]?.type);
  modal.querySelector('#notif-type').onchange = e => renderFields(e.target.value);

  modal.querySelector('#notif-save').onclick = async () => {
    const name = modal.querySelector('#notif-name').value.trim();
    if (!name) return toast(t('notifications.name_required'), 'error');
    const config = {};
    modal.querySelectorAll('.notif-cfg').forEach(el => { config[el.dataset.key] = el.value; });
    try {
      await api('/notifications', { method: 'POST', body: {
        type: modal.querySelector('#notif-type').value, name, config,
        on_ip_change: modal.querySelector('#notif-ip').checked,
        on_error: modal.querySelector('#notif-err').checked,
        on_restore: modal.querySelector('#notif-restore').checked
      }});
      toast(t('notifications.created'), 'success');
      closeModal(); await loadAppData(); renderNotifications($('#page-content'));
    } catch (err) { toast(err.message, 'error'); }
  };
}

// === Logs ===
function renderLogs(el) {
  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
      <div></div>
      <div style="display:flex;gap:8px">
        <button class="btn btn-sm" id="refresh-logs">↻ ${t('logs.refresh')}</button>
        <button class="btn btn-sm btn-danger" id="clear-logs">🗑️ ${t('logs.clear')}</button>
      </div>
    </div>
    <div class="card"><div class="table-wrap"><table>
      <thead><tr>
        <th>${t('logs.time')}</th><th>${t('logs.domain')}</th><th>${t('logs.provider')}</th>
        <th>${t('logs.action')}</th><th>${t('logs.old_ip')}</th><th>${t('logs.new_ip')}</th>
        <th>${t('logs.status')}</th><th>${t('logs.message')}</th>
      </tr></thead>
      <tbody id="logs-tbody"><tr><td colspan="8"><div class="loading"><div class="spinner"></div></div></td></tr></tbody>
    </table></div></div>`;

  loadLogsTable();
  $('#refresh-logs').onclick = () => loadLogsTable();
  $('#clear-logs').onclick = async () => {
    if (!confirm(t('logs.confirm_clear'))) return;
    await api('/logs', { method: 'DELETE' });
    toast(t('logs.cleared'), 'success');
    loadLogsTable();
  };
}

async function loadLogsTable() {
  try {
    const data = await api('/logs?limit=200');
    const tbody = $('#logs-tbody');
    if (!tbody) return;
    if (!data.logs.length) { tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state">${t('logs.no_logs')}</div></td></tr>`; return; }
    tbody.innerHTML = data.logs.map(l => `<tr>
      <td style="font-size:12px;white-space:nowrap">${formatDate(l.created_at)}</td>
      <td><strong>${l.domain || '-'}</strong></td>
      <td style="font-size:12px">${l.provider_name || '-'}</td>
      <td>${l.action}</td>
      <td><code style="font-size:11px">${l.old_ip || '-'}</code></td>
      <td><code style="font-size:11px">${l.new_ip || '-'}</code></td>
      <td>${statusBadge(l.status)}</td>
      <td style="font-size:12px;word-break:break-word" title="${(l.message || '').replace(/"/g, '&quot;')}">${l.message || '-'}</td>
    </tr>`).join('');
  } catch { /* ignore */ }
}

// === Settings ===
function renderSettings(el) {
  el.innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
      <div class="card">
        <div class="card-header"><h3>👤 ${t('settings.account')}</h3></div>
        <div class="card-body">
          <div class="form-group"><label class="form-label">${t('auth.username')}</label>
            <input class="form-input" value="${state.user?.username || ''}" disabled></div>
          <button class="btn btn-sm" id="change-pass-btn">${t('settings.change_password')}</button>
          <div style="margin-top:12px">
            <button class="btn btn-sm" id="setup-2fa-btn">${state.user?.totp_enabled ? t('settings.disable_2fa') : t('settings.enable_2fa')}</button>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3>🎨 ${t('settings.appearance')}</h3></div>
        <div class="card-body">
          <div class="form-group"><label class="form-label">${t('settings.theme')}</label>
            <div style="display:flex;gap:8px">
              <button class="btn btn-sm ${state.theme === 'light' ? 'btn-primary' : ''}" id="theme-light">☀️ ${t('settings.light')}</button>
              <button class="btn btn-sm ${state.theme === 'dark' ? 'btn-primary' : ''}" id="theme-dark">🌙 ${t('settings.dark')}</button>
            </div>
          </div>
          <div class="form-group"><label class="form-label">${t('settings.language')}</label>
            <div style="display:flex;flex-wrap:wrap;gap:8px">
              ${LANGS.map(l => `<button class="btn btn-sm ${state.lang === l.code ? 'btn-primary' : ''} settings-lang" data-lang="${l.code}">${l.flag} ${l.label}</button>`).join('')}
            </div>
          </div>
        </div>
      </div>

      <div class="card" style="grid-column:1/-1">
        <div class="card-header"><h3>📋 ${t('settings.audit_log')}</h3></div>
        <div class="card-body"><div class="table-wrap"><table>
          <thead><tr><th>${t('logs.time')}</th><th>${t('settings.action')}</th><th>${t('settings.detail')}</th><th>IP</th></tr></thead>
          <tbody id="audit-tbody"><tr><td colspan="4"><div class="loading"><div class="spinner"></div></div></td></tr></tbody>
        </table></div></div>
      </div>
    </div>`;

  loadAuditLog();

  $('#theme-light').onclick = () => { state.theme = 'light'; applyTheme(); renderApp(); };
  $('#theme-dark').onclick = () => { state.theme = 'dark'; applyTheme(); renderApp(); };
  el.querySelectorAll('.settings-lang').forEach(btn => {
    btn.onclick = () => setLang(btn.dataset.lang);
  });
  $('#change-pass-btn').onclick = showChangePasswordModal;
  $('#setup-2fa-btn').onclick = () => state.user?.totp_enabled ? showDisable2FAModal() : showSetup2FAModal();
}

async function loadAuditLog() {
  try {
    const logs = await api('/audit-log?limit=50');
    const tbody = $('#audit-tbody');
    if (!tbody) return;
    tbody.innerHTML = logs.map(l => `<tr>
      <td style="font-size:12px;white-space:nowrap">${formatDate(l.created_at)}</td>
      <td>${l.action}</td><td>${l.detail || '-'}</td>
      <td style="font-size:12px">${l.ip || '-'}</td>
    </tr>`).join('') || `<tr><td colspan="4" style="text-align:center;color:var(--text-muted)">No entries</td></tr>`;
  } catch { /* ignore */ }
}

function showChangePasswordModal() {
  const html = `
    <div class="form-group"><label class="form-label">${t('settings.current_password')}</label>
      <input class="form-input" id="cur-pass" type="password"></div>
    <div class="form-group"><label class="form-label">${t('settings.new_password')}</label>
      <input class="form-input" id="new-pass" type="password"></div>
    <div class="form-group"><label class="form-label">${t('settings.confirm_new_password')}</label>
      <input class="form-input" id="new-pass2" type="password"></div>`;
  const modal = showModal(t('settings.change_password'), html,
    `<button class="btn" onclick="window.__closeModal()">${t('common.cancel')}</button>
     <button class="btn btn-primary" id="pass-save">${t('common.save')}</button>`);
  modal.querySelector('#pass-save').onclick = async () => {
    const cur = modal.querySelector('#cur-pass').value;
    const np = modal.querySelector('#new-pass').value;
    const np2 = modal.querySelector('#new-pass2').value;
    if (np !== np2) return toast(t('setup.passwords_mismatch'), 'error');
    try {
      await api('/auth/change-password', { method: 'POST', body: { current_password: cur, new_password: np } });
      toast(t('settings.password_changed'), 'success'); closeModal();
    } catch (err) { toast(err.message, 'error'); }
  };
}

function showSetup2FAModal() {
  showModal(t('settings.setup_2fa'), '<div class="loading"><div class="spinner"></div></div>', '');
  api('/auth/totp/setup', { method: 'POST' }).then(data => {
    const modal = showModal(t('settings.setup_2fa'),
      `<div style="text-align:center"><img src="${data.qr_code}" style="max-width:200px;border-radius:8px"><p style="margin-top:8px;font-size:12px;color:var(--text-muted)">${t('settings.scan_qr')}</p>
       <code style="font-size:11px;word-break:break-all">${data.secret}</code></div>
       <div class="form-group" style="margin-top:16px"><label class="form-label">${t('settings.verify_code')}</label>
         <input class="form-input" id="totp-verify" maxlength="6" inputmode="numeric"></div>`,
      `<button class="btn" onclick="window.__closeModal()">${t('common.cancel')}</button>
       <button class="btn btn-primary" id="totp-enable">${t('settings.enable_2fa')}</button>`);
    modal.querySelector('#totp-enable').onclick = async () => {
      const token = modal.querySelector('#totp-verify').value;
      try {
        await api('/auth/totp/enable', { method: 'POST', body: { token } });
        toast(t('settings.2fa_enabled'), 'success'); closeModal();
        await loadUser(); renderApp();
      } catch (err) { toast(err.message, 'error'); }
    };
  });
}

function showDisable2FAModal() {
  const html = `<p>${t('settings.disable_2fa_confirm')}</p>
    <div class="form-group" style="margin-top:12px"><label class="form-label">${t('auth.password')}</label>
      <input class="form-input" id="dis-pass" type="password"></div>`;
  const modal = showModal(t('settings.disable_2fa'), html,
    `<button class="btn" onclick="window.__closeModal()">${t('common.cancel')}</button>
     <button class="btn btn-danger" id="dis-2fa">${t('settings.disable_2fa')}</button>`);
  modal.querySelector('#dis-2fa').onclick = async () => {
    try {
      await api('/auth/totp/disable', { method: 'POST', body: { password: modal.querySelector('#dis-pass').value } });
      toast(t('settings.2fa_disabled'), 'success'); closeModal();
      await loadUser(); renderApp();
    } catch (err) { toast(err.message, 'error'); }
  };
}

// === Socket.IO ===
function connectSocket() {
  if (typeof io === 'undefined') {
    const script = document.createElement('script');
    script.src = '/socket.io/socket.io.js';
    script.onload = () => initSocket();
    document.head.appendChild(script);
  } else {
    initSocket();
  }
}

function initSocket() {
  const socket = io();
  socket.on('domain:updated', data => {
    toast(`${data.domain}: IP → ${data.ip}`, 'success');
    refreshStatusQuiet();
  });
  socket.on('domain:error', data => {
    toast(`${data.domain}: ${data.error}`, 'error');
    refreshStatusQuiet();
  });
  socket.on('domain:checked', () => refreshStatusQuiet());
}

async function refreshStatusQuiet() {
  try {
    state.status = await api('/status');
    state.domains = state.status.providers.flatMap(p => p.domains || []);
  } catch { /* ignore */ }
}

// === Main Render ===
function render() {
  applyTheme();
  if (state.setupComplete === false) return renderSetup();
  if (!state.user) return renderLogin();
  renderApp();
}

// === Global helpers ===
window.__closeModal = closeModal;
window.__toggleTheme = toggleTheme;

// === Init ===
async function init() {
  applyTheme();
  await loadI18n();
  try {
    const { setup_complete } = await api('/auth/setup-status');
    state.setupComplete = setup_complete;
    if (setup_complete) await loadUser();
    if (state.user) await loadAppData();
  } catch { /* server unavailable */ }
  render();
  if (state.user) connectSocket();
}

init();
})();
