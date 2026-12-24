(function() {
'use strict';

const APP_VERSION = '1.4.0';
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
function esc(s) { const d = document.createElement('div'); d.textContent = s ?? ''; return d.innerHTML; }

const SVG_ICONS = {
  dashboard: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
  providers: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><circle cx="6" cy="6" r="1" fill="currentColor"/><circle cx="6" cy="18" r="1" fill="currentColor"/></svg>',
  domains: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
  notifications: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
  logs: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
  settings: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  refresh: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>',
  trash: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
  globe: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
  lock: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
  check: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
  x: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
  user: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
  palette: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r="2"/><circle cx="17.5" cy="10.5" r="2"/><circle cx="8.5" cy="7.5" r="2"/><circle cx="6.5" cy="12.5" r="2"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.7-.8 1.7-1.7 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.8-1.7 1.7-1.7H16c3.3 0 6-2.7 6-6 0-5.5-4.5-10-10-10z"/></svg>',
  key: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.78 7.78 5.5 5.5 0 0 1 7.78-7.78zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>',
  save: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>',
  chart: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
  clipboard: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/></svg>',
  sun: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>',
  moon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
  menu: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>',
  download: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
  upload: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
  externalLink: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
  edit: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
  arrowUp: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>',
  eye: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
  eyeOff: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>',
};
function icon(name, size) {
  const svg = SVG_ICONS[name] || '';
  if (!size) return svg;
  return svg.replace(/width="\d+"/, `width="${size}"`).replace(/height="\d+"/, `height="${size}"`);
}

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
    const res = await fetch(`/locales/${state.lang}.json?v=${APP_VERSION}`);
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
function utcDate(dateStr) {
  if (!dateStr) return null;
  let s = String(dateStr);
  if (!/[Z+-]\d{0,4}$/.test(s)) s = s.replace(' ', 'T') + 'Z';
  return new Date(s);
}

function timeAgo(dateStr) {
  const d = utcDate(dateStr);
  if (!d) return '-';
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return t('time.just_now');
  if (diff < 3600) return t('time.minutes_ago', { n: Math.floor(diff / 60) });
  if (diff < 86400) return t('time.hours_ago', { n: Math.floor(diff / 3600) });
  return d.toLocaleDateString();
}

function formatDate(dateStr) {
  const d = utcDate(dateStr);
  if (!d) return '-';
  return d.toLocaleString();
}

function passwordField(id, label, autocomplete = 'current-password') {
  return `<div class="form-group"><label class="form-label">${label}</label>
    <div style="position:relative">
      <input class="form-input" id="${id}" type="password" autocomplete="${autocomplete}" style="padding-right:40px">
      <button type="button" class="pw-toggle" data-target="${id}" style="position:absolute;right:8px;top:50%;transform:translateY(-50%);background:none;border:none;cursor:pointer;color:var(--text-muted);padding:4px">${icon('eye')}</button>
    </div></div>`;
}

function bindPasswordToggles(container) {
  (container || document).querySelectorAll('.pw-toggle').forEach(btn => {
    btn.onclick = () => {
      const inp = document.getElementById(btn.dataset.target);
      if (!inp) return;
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      btn.innerHTML = show ? icon('eyeOff') : icon('eye');
    };
  });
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

// === Tag Colors ===
const TAG_COLORS = [
  { bg: '#dbeafe', color: '#2563eb' },
  { bg: '#dcfce7', color: '#16a34a' },
  { bg: '#fef3c7', color: '#d97706' },
  { bg: '#fee2e2', color: '#dc2626' },
  { bg: '#ede9fe', color: '#7c3aed' },
  { bg: '#fce7f3', color: '#db2777' },
  { bg: '#ccfbf1', color: '#0d9488' },
  { bg: '#ffedd5', color: '#ea580c' },
  { bg: '#e0e7ff', color: '#4f46e5' },
  { bg: '#f0fdf4', color: '#15803d' },
];
function tagColorIndex(tag) {
  let hash = 0;
  for (let i = 0; i < tag.length; i++) hash = ((hash << 5) - hash + tag.charCodeAt(i)) | 0;
  return Math.abs(hash) % TAG_COLORS.length;
}
function tagStyle(tag) {
  const c = TAG_COLORS[tagColorIndex(tag)];
  return `background:${c.bg};color:${c.color}`;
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
        ${passwordField('setup-pass', t('auth.password'), 'new-password')}
        ${passwordField('setup-pass2', t('setup.confirm_password'), 'new-password')}
        <button class="btn btn-primary" id="setup-btn">${t('setup.create')}</button>
      </div>
    </div>
  </div>`;
  bindPasswordToggles();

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
        ${passwordField('login-pass', t('auth.password'), 'current-password')}
        <div class="form-group" id="totp-group" style="display:none"><label class="form-label">${t('auth.totp_code')}</label>
          <input class="form-input" id="login-totp" type="text" maxlength="6" autocomplete="one-time-code" inputmode="numeric"></div>
        <button class="btn btn-primary" id="login-btn">${t('auth.login')}</button>
      </div>
      <div style="padding:0 32px 16px;text-align:center">
        <button class="lang-toggle" id="login-lang-btn">${currentLangFlag()} ${state.lang.toUpperCase()}</button>
        <button class="theme-toggle" onclick="window.__toggleTheme()">${state.theme === 'dark' ? icon('sun') : icon('moon')}</button>
      </div>
    </div>
  </div>`;
  bindPasswordToggles();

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
    { id: 'dashboard', icon: icon('dashboard'), label: t('nav.dashboard') },
    { id: 'providers', icon: icon('providers'), label: t('nav.providers') },
    { id: 'domains', icon: icon('domains'), label: t('nav.domains') },
    { id: 'notifications', icon: icon('notifications'), label: t('nav.notifications') },
    { id: 'logs', icon: icon('logs'), label: t('nav.logs') },
    { id: 'settings', icon: icon('settings'), label: t('nav.settings') },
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
          <div class="version">DDNS Panel v${state.status?.version || ''}${state.status?.update?.version && state.status.update.version !== state.status.version ? ` · <a href="${state.status.update.url}" target="_blank" rel="noopener" style="color:var(--warning);text-decoration:none" title="${t('settings.update_available') || 'Update available'}">v${state.status.update.version} ${icon('arrowUp')}</a>` : ''}</div>
        </div>
      </aside>
      <div class="main">
        <header class="topbar">
          <div style="display:flex;align-items:center;gap:12px">
            <button class="mobile-toggle" id="menu-toggle">${icon('menu')}</button>
            <span class="topbar-title">${pages.find(p => p.id === state.page)?.label || ''}</span>
          </div>
          <div class="topbar-actions">
            <button class="lang-toggle" id="lang-btn">${currentLangFlag()} ${state.lang.toUpperCase()}</button>
            <button class="theme-toggle" id="theme-btn">${state.theme === 'dark' ? icon('sun') : icon('moon')}</button>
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
    ${s.update ? `<div class="alert alert-update" style="background:var(--warning-light);color:var(--warning);padding:12px 16px;border-radius:var(--radius);margin-bottom:16px">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-weight:600">${icon('arrowUp')} ${t('dashboard.update_available')}: <a href="${esc(s.update.url)}" target="_blank" rel="noopener" style="color:inherit">v${esc(s.update.version)}</a> <span style="font-weight:400;opacity:0.8">(${t('dashboard.current')}: v${esc(s.version)})</span></div>
      <div style="margin-top:6px;font-size:13px">${t('dashboard.update_how')} <code style="overflow-wrap:anywhere;user-select:all">${esc(s.update.command)}</code></div>
    </div>` : ''}
    <div class="ip-hero">
      <div class="ip-card ip-card-v4">
        <div class="ip-card-header"><span class="ip-card-badge">IPv4</span></div>
        <div class="ip-card-value">${esc(s.current_ipv4) || t('dashboard.unavailable')}</div>
      </div>
      <div class="ip-card ip-card-v6${!s.current_ipv6 ? ' ip-card-disabled' : ''}">
        <div class="ip-card-header"><span class="ip-card-badge">IPv6</span></div>
        <div class="ip-card-value">${esc(s.current_ipv6) || t('dashboard.no_ipv6')}</div>
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card"><div class="stat-icon">${icon('providers', 24)}</div>
        <div class="stat-value">${s.providers?.length || 0}</div>
        <div class="stat-label">${t('dashboard.providers')}</div>
      </div>
      <div class="stat-card"><div class="stat-icon">${icon('domains', 24)}</div>
        <div class="stat-value">${s.total_domains || 0}</div>
        <div class="stat-label">${t('dashboard.total_domains')}</div>
      </div>
      <div class="stat-card"><div class="stat-icon" style="color:var(--success)">${icon('check', 24)}</div>
        <div class="stat-value" style="color:var(--success)">${s.ok_domains || 0}</div>
        <div class="stat-label">${t('dashboard.ok_domains')}</div>
      </div>
      <div class="stat-card"><div class="stat-icon" style="color:var(--danger)">${icon('x', 24)}</div>
        <div class="stat-value" style="color:var(--danger)">${s.error_domains || 0}</div>
        <div class="stat-label">${t('dashboard.error_domains')}</div>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
      <div class="card">
        <div class="card-header"><h3>${t('dashboard.providers_status')}</h3>
          <button class="btn btn-sm" id="refresh-status">${icon('refresh')} ${t('dashboard.refresh')}</button>
        </div>
        <div class="card-body" id="providers-list">
          ${!s.providers?.length ? `<div class="empty-state"><p>${t('dashboard.no_providers')}</p>
            <button class="btn btn-primary btn-sm" id="go-providers">+ ${t('nav.providers')}</button></div>` :
            s.providers.map(p => `<div class="activity-item">
              <div class="activity-dot ${p.running ? 'success' : 'error'}"></div>
              <div style="flex:1">
                <div style="display:flex;align-items:center;gap:8px">
                  <strong>${esc(p.name)}</strong> ${providerBadge(p.type)}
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
    </div>

    <div class="card" style="margin-top:16px">
      <div class="card-header">
        <h3>${t('dashboard.ip_history') || 'IP History'}</h3>
        <select id="ip-history-days" class="form-control" style="width:auto;padding:4px 8px;font-size:12px">
          <option value="7">7 ${t('dashboard.days') || 'days'}</option>
          <option value="30" selected>30 ${t('dashboard.days') || 'days'}</option>
          <option value="90">90 ${t('dashboard.days') || 'days'}</option>
        </select>
      </div>
      <div class="card-body" id="ip-history-timeline" style="max-height:400px;overflow-y:auto"></div>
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
  $('#ip-history-days').onchange = () => loadIpHistory();

  loadRecentLogs();
  loadIpHistory();
}

async function loadIpHistory() {
  const el = $('#ip-history-timeline');
  if (!el) return;
  const days = $('#ip-history-days')?.value || '30';
  try {
    const history = await api(`/ip-history?days=${days}`);
    if (!history.length) {
      el.innerHTML = `<div class="empty-state" style="padding:24px"><p style="color:var(--text-muted)">${t('dashboard.no_ip_history') || 'No IP changes recorded yet'}</p></div>`;
      return;
    }
    el.innerHTML = history.map(h => `<div class="activity-item">
      <div class="activity-dot ${h.ip_type === 'v6' ? 'info' : 'success'}"></div>
      <div style="flex:1">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <strong>${esc(h.domain)}</strong>
          <span class="badge badge-ok">${h.ip_type === 'v6' ? 'IPv6' : 'IPv4'}</span>
          <code style="font-size:12px;background:var(--bg-secondary);padding:2px 6px;border-radius:4px">${esc(h.ip)}</code>
        </div>
        <div style="font-size:11px;color:var(--text-muted);margin-top:2px">${timeAgo(h.changed_at)}${h.source ? ' · ' + esc(h.source) : ''}</div>
      </div>
    </div>`).join('');
  } catch {}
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
        <div><strong>${esc(l.domain) || '-'}</strong> <span style="color:var(--text-muted)">${esc(l.provider_name)}</span></div>
        <div style="font-size:12px;color:var(--text-muted)">${esc(l.message || l.action)}${l.new_ip ? ` → ${esc(l.new_ip)}` : ''}</div>
      </div>
      <div class="activity-time">${timeAgo(l.created_at)}</div>
    </div>`).join('');
  } catch { /* ignore */ }
}

// === Providers ===
function renderProviders(el) {
  const typeCounts = {};
  state.providers.forEach(p => { typeCounts[p.type] = (typeCounts[p.type] || 0) + 1; });
  el.innerHTML = `
    <div class="provider-catalog">
      <h3 style="margin-bottom:12px">${t('providers.available')}</h3>
      <div class="provider-grid">
        ${state.providerTypes.map(pt => {
          const count = typeCounts[pt.type] || 0;
          return `<div class="provider-type-card ${count ? 'configured' : ''}" data-type="${pt.type}">
            ${count ? `<span class="provider-count-badge">${count}</span>` : ''}
            <div class="provider-type-icon">${pt.logo ? `<img src="${pt.logo}" alt="${pt.label}" style="width:48px;height:48px">` : `<span style="color:${pt.color || '#6b7280'}">${pt.icon || icon('providers', 24)}</span>`}</div>
            <div class="provider-type-name">${pt.label}</div>
            <div class="provider-type-desc">${pt.desc || ''}</div>
            ${pt.canImport ? `<span class="provider-feature-tag" title="${t('providers.import_domains')}">📥 Import</span>` : ''}
            <button class="btn btn-sm btn-primary provider-quick-add" data-type="${pt.type}">
              + ${t('providers.configure')}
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
            const ptMeta = state.providerTypes.find(t => t.type === p.type);
            return `<tr>
              <td><strong>${esc(p.name)}</strong></td>
              <td>${providerBadge(p.type)}</td>
              <td>${p.update_interval}s</td>
              <td>${doms.length}</td>
              <td>${p.enabled ? statusBadge('ok') : statusBadge('disabled')}</td>
              <td>
                <button class="btn btn-sm provider-update" data-id="${p.id}" title="${t('providers.force_update')}">${icon('refresh')}</button>
                <button class="btn btn-sm provider-edit" data-id="${p.id}" title="${t('providers.edit')}">${icon('edit')}</button>
                ${ptMeta?.canImport ? `<button class="btn btn-sm provider-import" data-id="${p.id}" data-type="${esc(p.type)}" title="${t('providers.import')}">📥</button>` : `<button class="btn btn-sm" disabled style="opacity:0.3;cursor:not-allowed" title="${t('providers.import_not_supported')}">📥</button>`}
                <button class="btn btn-sm btn-danger provider-delete" data-id="${p.id}" data-name="${esc(p.name)}" title="${t('providers.delete')}">${icon('trash')}</button>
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
      btn.disabled = true; btn.innerHTML = `<span class="spin">${icon('refresh')}</span>`;
      try {
        await api(`/providers/${btn.dataset.id}/update`, { method: 'POST' });
        toast(t('providers.updated'), 'success');
        await loadAppData(); renderProviders(el);
      } catch (err) { toast(err.message, 'error'); }
      btn.disabled = false; btn.innerHTML = icon('refresh');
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
    <input class="form-input" id="prov-name" value="${esc(editing?.name || '')}"></div>`;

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

  html += `<div class="form-group"><label class="form-label">${t('providers.interval')} (${t('providers.seconds')})</label>
      <input class="form-input" id="prov-interval" type="number" min="60" value="${editing?.update_interval || 300}"></div>`;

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
      ipv6_enabled: modal.querySelector('#prov-ipv6').checked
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
      <span><strong>${esc(d.domain)}</strong> <span style="color:var(--text-muted)">${esc(d.record_type)} ${esc(d.current_ip)}</span></span>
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
  const allTags = [...new Set(allDomains.flatMap(d => (d.tags || '').split(',').map(t => t.trim()).filter(Boolean)))].sort();
  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <select class="form-select" id="domain-filter" style="width:auto">
          <option value="">${t('domains.all_providers')}</option>
          ${state.providers.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}
        </select>
        ${allTags.length ? `<select class="form-select" id="domain-tag-filter" style="width:auto">
          <option value="">${t('domains.all_tags') || 'All tags'}</option>
          ${allTags.map(tag => `<option value="${esc(tag)}">${esc(tag)}</option>`).join('')}
        </select>` : ''}
      </div>
      <div style="display:flex;gap:8px">
        ${state.providers.some(p => state.providerTypes.find(t => t.type === p.type)?.canImport) ? `<button class="btn" id="import-domains-btn">${icon('download')} ${t('providers.import_domains')}</button>` : ''}
        <button class="btn btn-primary" id="add-domain">+ ${t('domains.add')}</button>
      </div>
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
              ? `<div><span class="badge badge-ok" style="font-size:10px;padding:1px 5px">v4</span> <code style="font-size:12px">${esc(d.current_ip) || '-'}</code></div>
                 <div><span class="badge badge-pending" style="font-size:10px;padding:1px 5px">v6</span> <code style="font-size:12px">${esc(d.current_ipv6) || '-'}</code></div>`
              : `<code style="font-size:12px">${esc(d.current_ip) || '-'}</code>`;
            const domTags = (d.tags || '').split(',').map(t => t.trim()).filter(Boolean);
            const isWild = d.domain.startsWith('*.');
            return `<tr>
              <td><strong>${esc(d.domain)}</strong>${isWild ? ' <span class="badge" style="font-size:10px;padding:1px 6px;background:#a855f722;color:#a855f7">wildcard</span>' : ''}${domTags.length ? `<div style="margin-top:2px">${domTags.map(tag => `<span class="tag-badge" style="${tagStyle(tag)}">${esc(tag)}</span>`).join('')}</div>` : ''}</td>
              <td>${isDual ? '<span class="badge" style="background:#7c3aed20;color:#7c3aed">A+AAAA</span>' : esc(d.record_type)}</td>
              <td>${prov ? `${providerBadge(prov.type)}<div style="font-size:11px;color:var(--text-muted);margin-top:2px">${esc(prov.name)}</div>` : '-'}</td>
              <td>${ipDisplay}</td>
              <td>${d.enabled ? statusBadge(d.status) : statusBadge('disabled')}${d.last_error ? `<div style="font-size:11px;color:var(--danger);max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${esc(d.last_error)}">${esc(d.last_error)}</div>` : ''}</td>
              <td style="font-size:12px;color:var(--text-muted)">${timeAgo(d.last_updated)}</td>
              <td>
                <button class="btn btn-sm domain-update" data-id="${d.id}" title="${t('domains.force_update')}">${icon('refresh')}</button>
                <button class="btn btn-sm domain-edit" data-id="${d.id}" title="${t('common.edit')}">${icon('edit')}</button>
                <button class="btn btn-sm domain-propagation" data-id="${d.id}" title="${t('domains.check_propagation') || 'Check DNS propagation'}">${icon('globe')}</button>
                <button class="btn btn-sm domain-ssl" data-id="${d.id}" title="${t('domains.check_ssl') || 'Check SSL certificate'}">${icon('lock')}</button>
                <label class="toggle" title="${d.enabled ? t('domains.disable') : t('domains.enable')}">
                  <input type="checkbox" class="domain-toggle" data-id="${d.id}" ${d.enabled ? 'checked' : ''}>
                  <span class="slider"></span>
                </label>
                <button class="btn btn-sm btn-danger domain-delete" data-id="${d.id}" data-name="${esc(d.domain)}">${icon('trash')}</button>
              </td>
            </tr>`;
          }).join('')}
      </tbody>
    </table></div></div>`;

  $('#add-domain').onclick = () => showDomainModal(null);
  if ($('#import-domains-btn')) {
    $('#import-domains-btn').onclick = () => {
      const provs = state.providers.filter(p => state.providerTypes.find(t => t.type === p.type)?.canImport);
      if (!provs.length) return toast(t('providers.no_domains_found'), 'error');
      if (provs.length === 1) return importDomains(provs[0].id, provs[0].type);
      let html = `<p style="margin-bottom:12px">${t('providers.select_provider')}</p>`;
      html += provs.map(p => `<button class="btn" style="display:flex;align-items:center;gap:8px;width:100%;margin-bottom:8px;justify-content:flex-start" data-pid="${p.id}" data-ptype="${p.type}">
        ${providerBadge(p.type)} <strong>${esc(p.name)}</strong>
      </button>`).join('');
      const modal = showModal(t('providers.import_domains'), html, '');
      modal.querySelectorAll('[data-pid]').forEach(btn => {
        btn.onclick = () => { closeModal(); importDomains(parseInt(btn.dataset.pid), btn.dataset.ptype); };
      });
    };
  }
  $('#domain-filter').onchange = async e => {
    const pid = e.target.value;
    if (pid) state.domains = (await api(`/domains?provider_id=${pid}`));
    else state.domains = state.status.providers.flatMap(p => p.domains || []);
    renderDomains(el);
  };
  if ($('#domain-tag-filter')) {
    $('#domain-tag-filter').onchange = e => {
      const tag = e.target.value;
      if (tag) {
        const all = state.status.providers.flatMap(p => p.domains || []);
        state.domains = all.filter(d => (d.tags || '').split(',').map(t => t.trim()).includes(tag));
      } else {
        state.domains = state.status.providers.flatMap(p => p.domains || []);
      }
      renderDomains(el);
    };
  }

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
  el.querySelectorAll('.domain-edit').forEach(btn => {
    btn.onclick = () => {
      const dom = state.domains.find(d => d.id == btn.dataset.id);
      if (dom) showDomainModal(dom);
    };
  });
  el.querySelectorAll('.domain-propagation').forEach(btn => {
    btn.onclick = async () => {
      btn.disabled = true;
      btn.textContent = '...';
      try {
        const info = await api(`/domains/${btn.dataset.id}/check-propagation`);
        if (!info.expected) { toast('No IP recorded yet', 'error'); btn.innerHTML = icon('globe'); btn.disabled = false; return; }
        const allMatch = info.results.every(r => r.match);
        const bodyHtml = `
          <div class="propagation-header">
            <div class="propagation-domain">${esc(info.domain)}</div>
            <div class="propagation-meta"><span class="badge badge-ok">${esc(info.type)}</span> <code>${esc(info.expected)}</code></div>
          </div>
          <div class="propagation-results">
            ${info.results.map(r => `<div class="propagation-row ${r.match ? 'match' : (r.error ? 'timeout' : 'mismatch')}">
              <span class="propagation-icon">${r.match ? '✅' : (r.error ? '⏳' : '❌')}</span>
              <span class="propagation-resolver">${esc(r.resolver)}</span>
              <span class="propagation-ips">${r.ips.length ? r.ips.map(ip => `<code>${esc(ip)}</code>`).join(' ') : (r.error ? '<span class="text-muted">timeout</span>' : '<span class="text-muted">no record</span>')}</span>
              <span class="propagation-status badge ${r.match ? 'badge-ok' : (r.error ? 'badge-pending' : 'badge-error')}">${r.match ? 'OK' : (r.error ? 'timeout' : 'mismatch')}</span>
            </div>`).join('')}
          </div>
          <div class="propagation-summary ${allMatch ? 'propagation-ok' : 'propagation-warn'}">
            ${allMatch ? '✅ DNS fully propagated' : '⚠️ DNS not fully propagated yet'}
          </div>`;
        showModal(`${icon('globe', 18)} ${t('domains.check_propagation')}`, bodyHtml, `<button class="btn" onclick="window.__closeModal()">${t('common.close')}</button>`, { wide: true });
      } catch (err) { toast(err.message, 'error'); }
      btn.innerHTML = icon('globe');
      btn.disabled = false;
    };
  });
  el.querySelectorAll('.domain-ssl').forEach(btn => {
    btn.onclick = async () => {
      btn.disabled = true;
      btn.textContent = '...';
      try {
        const r = await api(`/domains/${btn.dataset.id}/ssl`);
        let bodyHtml;
        if (r.error) {
          bodyHtml = `<div class="ssl-result ssl-error">
            <div class="ssl-icon">❌</div>
            <div class="ssl-subject">${esc(r.subject)}</div>
            <div class="ssl-detail">${esc(r.error)}</div>
          </div>`;
        } else {
          const cls = r.expired ? 'ssl-expired' : r.warning ? 'ssl-warning' : 'ssl-ok';
          const statusIcon = r.expired ? '🔴' : r.warning ? '🟡' : '🟢';
          bodyHtml = `<div class="ssl-result ${cls}">
            <div class="ssl-icon">${statusIcon}</div>
            <div class="ssl-subject">${esc(r.subject)}</div>
            <div class="ssl-days">${r.expired ? 'EXPIRED' : r.daysLeft + ' days left'}</div>
            <div class="ssl-details-grid">
              <div class="ssl-detail-row"><span class="ssl-label">Issuer</span><span>${esc(r.issuer)}</span></div>
              <div class="ssl-detail-row"><span class="ssl-label">Valid from</span><span>${r.validFrom?.slice(0,10)}</span></div>
              <div class="ssl-detail-row"><span class="ssl-label">Valid to</span><span>${r.validTo?.slice(0,10)}</span></div>
              ${r.altNames?.length ? `<div class="ssl-detail-row"><span class="ssl-label">SANs</span><span>${r.altNames.slice(0,5).map(n => esc(n)).join(', ')}${r.altNames.length > 5 ? ` +${r.altNames.length-5}` : ''}</span></div>` : ''}
            </div>
          </div>`;
        }
        showModal(`${icon('lock', 18)} ${t('domains.check_ssl')}`, bodyHtml, `<button class="btn" onclick="window.__closeModal()">${t('common.close')}</button>`);
      } catch (err) { toast(err.message, 'error'); }
      btn.innerHTML = icon('lock');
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

function showDomainModal(editing = null) {
  if (!state.providers.length) return toast(t('domains.add_provider_first'), 'error');
  const isEdit = !!editing;
  const html = `
    <div class="form-group"><label class="form-label">${t('domains.provider')}</label>
      <select class="form-select" id="dom-provider">
        ${state.providers.map(p => `<option value="${p.id}" ${editing?.provider_id === p.id ? 'selected' : ''}>${esc(p.name)} (${esc(p.type)})</option>`).join('')}
      </select></div>
    <div class="form-group"><label class="form-label">${t('domains.domain')}</label>
      <input class="form-input" id="dom-domain" placeholder="sub.example.com or *.example.com" value="${esc(editing?.domain || '')}"></div>
    <div class="form-row">
      <div class="form-group"><label class="form-label">${t('domains.record_type')}</label>
        <select class="form-select" id="dom-type">
          <option value="A+AAAA" ${editing?.record_type === 'A+AAAA' ? 'selected' : ''}>A+AAAA (IPv4+IPv6)</option>
          <option value="A" ${editing?.record_type === 'A' ? 'selected' : ''}>A (IPv4)</option>
          <option value="AAAA" ${editing?.record_type === 'AAAA' ? 'selected' : ''}>AAAA (IPv6)</option>
        </select></div>
      <div class="form-group"><label class="form-label">TTL</label>
        <input class="form-input" id="dom-ttl" type="number" value="${editing?.ttl || 1}" min="1"></div>
    </div>
    <div class="form-group"><label class="form-label">${t('domains.tags') || 'Tags'}</label>
      <input class="form-input" id="dom-tags" placeholder="${t('domains.tags_help') || 'web, production, internal (comma separated)'}" value="${esc(editing?.tags || '')}">
      <div id="dom-tags-preview" style="margin-top:6px"></div></div>
    <div class="form-group" id="dom-proxied-wrap" style="display:none"><label class="form-check"><input type="checkbox" id="dom-proxied" ${editing?.proxied ? 'checked' : ''}> ${t('domains.proxied')}</label>
      <div class="form-help">${t('domains.proxied_help')}</div></div>`;

  const title = isEdit ? t('domains.edit_domain') : t('domains.add_domain');
  const modal = showModal(title, html,
    `<button class="btn" onclick="window.__closeModal()">${t('common.cancel')}</button>
     <button class="btn btn-primary" id="dom-save">${t('common.save')}</button>`);

  const updateProxiedVisibility = () => {
    const pid = parseInt(modal.querySelector('#dom-provider').value);
    const prov = state.providers.find(p => p.id === pid);
    const wrap = modal.querySelector('#dom-proxied-wrap');
    if (wrap) wrap.style.display = prov?.type === 'cloudflare' ? '' : 'none';
  };
  const updateTagsPreview = () => {
    const tags = (modal.querySelector('#dom-tags')?.value || '').split(',').map(t => t.trim()).filter(Boolean);
    const el = modal.querySelector('#dom-tags-preview');
    if (el) el.innerHTML = tags.map(tag => `<span class="tag-badge" style="${tagStyle(tag)}">${tag}</span>`).join('');
  };
  updateProxiedVisibility();
  updateTagsPreview();
  modal.querySelector('#dom-provider').onchange = updateProxiedVisibility;
  modal.querySelector('#dom-tags').addEventListener('input', updateTagsPreview);

  modal.querySelector('#dom-save').onclick = async () => {
    const domain = modal.querySelector('#dom-domain').value.trim();
    if (!domain) return toast(t('domains.domain_required'), 'error');
    const body = {
      provider_id: parseInt(modal.querySelector('#dom-provider').value),
      domain,
      record_type: modal.querySelector('#dom-type').value,
      ttl: parseInt(modal.querySelector('#dom-ttl').value) || 1,
      proxied: modal.querySelector('#dom-proxied').checked,
      tags: (modal.querySelector('#dom-tags')?.value || '').trim()
    };
    try {
      if (isEdit) {
        await api(`/domains/${editing.id}`, { method: 'PUT', body });
        toast(t('domains.saved'), 'success');
      } else {
        await api('/domains', { method: 'POST', body });
        toast(t('domains.created'), 'success');
      }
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
            <td><strong>${esc(n.name)}</strong></td>
            <td>${esc(n.type)}</td>
            <td style="font-size:12px">
              ${n.on_ip_change ? `${icon('refresh')} IP` : ''} ${n.on_error ? `${icon('x')} Error` : ''} ${n.on_restore ? `${icon('check')} Restore` : ''}
            </td>
            <td>${n.enabled ? statusBadge('ok') : statusBadge('disabled')}</td>
            <td>
              <button class="btn btn-sm notif-test" data-id="${n.id}">📤 ${t('notifications.test')}</button>
              <label class="toggle"><input type="checkbox" class="notif-toggle" data-id="${n.id}" ${n.enabled ? 'checked' : ''}><span class="slider"></span></label>
              <button class="btn btn-sm btn-danger notif-delete" data-id="${n.id}">${icon('trash')}</button>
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
        <label class="form-check"><input type="checkbox" id="notif-ip" checked> ${t('notifications.on_ip_change')}</label>
        <label class="form-check"><input type="checkbox" id="notif-err" checked> ${t('notifications.on_error')}</label>
        <label class="form-check"><input type="checkbox" id="notif-restore" checked> ${t('notifications.on_restore')}</label>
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
        <button class="btn btn-sm" id="refresh-logs">${icon('refresh')} ${t('logs.refresh')}</button>
        <button class="btn btn-sm btn-danger" id="clear-logs">${icon('trash')} ${t('logs.clear')}</button>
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
      <td><strong>${esc(l.domain) || '-'}</strong></td>
      <td style="font-size:12px">${esc(l.provider_name) || '-'}</td>
      <td>${esc(l.action)}</td>
      <td><code style="font-size:11px">${esc(l.old_ip) || '-'}</code></td>
      <td><code style="font-size:11px">${esc(l.new_ip) || '-'}</code></td>
      <td>${statusBadge(l.status)}</td>
      <td style="font-size:12px;word-break:break-word" title="${esc(l.message)}">${esc(l.message) || '-'}</td>
    </tr>`).join('');
  } catch { /* ignore */ }
}

// === Settings ===
function renderSettings(el) {
  el.innerHTML = `
    <div class="card" style="margin-bottom:16px">
      <div class="card-header"><h3>${icon('globe', 18)} ${t('settings.ip_detection')}</h3></div>
      <div class="card-body">
        <p style="font-size:13px;color:var(--text-muted);margin-bottom:12px">${t('settings.ip_detection_desc')}</p>
        <div style="display:flex;align-items:end;gap:12px;flex-wrap:wrap">
          <div class="form-group" style="margin-bottom:0"><label class="form-label">${t('settings.ip_provider')}</label>
            <select class="form-select" id="ip-provider-select" style="min-width:200px">
              ${state.ipProviders.map(p => `<option value="${p}">${p}</option>`).join('')}
            </select></div>
          <button class="btn btn-sm btn-primary" id="ip-provider-save">${icon('save')} ${t('common.save')}</button>
          <button class="btn btn-sm" id="ip-provider-test">${icon('refresh')} ${t('settings.ip_test')}</button>
          <div id="ip-test-result"></div>
        </div>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
      <div class="card">
        <div class="card-header"><h3>${icon('user')} ${t('settings.account')}</h3></div>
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
        <div class="card-header"><h3>${icon('palette')} ${t('settings.appearance')}</h3></div>
        <div class="card-body">
          <div class="form-group"><label class="form-label">${t('settings.theme')}</label>
            <div style="display:flex;gap:8px">
              <button class="btn btn-sm ${state.theme === 'light' ? 'btn-primary' : ''}" id="theme-light">${icon('sun')} ${t('settings.light')}</button>
              <button class="btn btn-sm ${state.theme === 'dark' ? 'btn-primary' : ''}" id="theme-dark">${icon('moon')} ${t('settings.dark')}</button>
            </div>
          </div>
          <div class="form-group"><label class="form-label">${t('settings.language')}</label>
            <div style="display:flex;flex-wrap:wrap;gap:8px">
              ${LANGS.map(l => `<button class="btn btn-sm ${state.lang === l.code ? 'btn-primary' : ''} settings-lang" data-lang="${l.code}">${l.flag} ${l.label}</button>`).join('')}
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3>${icon('key')} ${t('settings.api_tokens') || 'API Tokens'}</h3></div>
        <div class="card-body">
          <p style="font-size:13px;color:var(--text-muted);margin-bottom:12px">${t('settings.api_tokens_desc') || 'Create tokens for REST API access (scripts, Home Assistant, etc.)'}</p>
          <div id="tokens-list" style="margin-bottom:12px"></div>
          <div style="display:flex;gap:8px">
            <input class="form-input" id="token-name-input" placeholder="${t('settings.token_name') || 'Token name'}" style="max-width:200px">
            <button class="btn btn-sm btn-primary" id="create-token-btn">+ ${t('settings.create_token') || 'Create'}</button>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3>${icon('save')} ${t('settings.backup') || 'Backup & Restore'}</h3></div>
        <div class="card-body">
          <p style="font-size:13px;color:var(--text-muted);margin-bottom:12px">${t('settings.backup_desc') || 'Export or import your providers, domains, notifications, and settings.'}</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-sm btn-primary" id="backup-btn">${icon('download')} ${t('settings.export') || 'Export'}</button>
            <label class="btn btn-sm" style="cursor:pointer">${icon('upload')} ${t('settings.import') || 'Import'}<input type="file" accept=".json" id="restore-input" style="display:none"></label>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3>${icon('logs')} ${t('settings.log_retention') || 'Log Retention'}</h3></div>
        <div class="card-body">
          <p style="font-size:13px;color:var(--text-muted);margin-bottom:12px">${t('settings.log_retention_desc') || 'Configure how long logs and IP history are kept.'}</p>
          <div style="display:flex;align-items:end;gap:12px;flex-wrap:wrap">
            <div class="form-group" style="margin-bottom:0"><label class="form-label">${t('settings.retention_period') || 'Retention period'}</label>
              <select class="form-select" id="log-retention-select" style="min-width:200px">
                <option value="7">${t('settings.retention_7d') || '7 days'}</option>
                <option value="14">${t('settings.retention_14d') || '14 days'}</option>
                <option value="30">${t('settings.retention_30d') || '30 days'}</option>
                <option value="60">${t('settings.retention_60d') || '60 days'}</option>
                <option value="90">${t('settings.retention_90d') || '90 days'}</option>
                <option value="180">${t('settings.retention_180d') || '180 days'}</option>
                <option value="365">${t('settings.retention_365d') || '1 year'}</option>
                <option value="0">${t('settings.retention_forever') || 'Forever'}</option>
              </select>
            </div>
            <button class="btn btn-sm btn-primary" id="log-retention-save">${icon('save')} ${t('common.save') || 'Save'}</button>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3>${icon('chart')} ${t('settings.status_page') || 'Public Status Page'}</h3></div>
        <div class="card-body">
          <p style="font-size:13px;color:var(--text-muted);margin-bottom:12px">${t('settings.status_page_desc') || 'Show a public page at /status with the state of your domains.'}</p>
          <div class="form-group"><label class="form-check">
            <input type="checkbox" id="status-page-toggle"> ${t('settings.enable_status_page') || 'Enable public status page'}
          </label></div>
          <div class="form-group"><label class="form-label">${t('settings.status_page_title') || 'Page title'}</label>
            <input class="form-input" id="status-page-title" value="" placeholder="Service Status" style="max-width:300px">
          </div>
          <button class="btn btn-sm btn-primary" id="status-page-save">${t('common.save') || 'Save'}</button>
          <a href="/status" target="_blank" class="btn btn-sm" style="margin-left:8px">${icon('externalLink')} ${t('settings.view_status') || 'View'}</a>
        </div>
      </div>

      <div class="card" style="grid-column:1/-1">
        <div class="card-header"><h3>${icon('clipboard')} ${t('settings.audit_log')}</h3></div>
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
  loadApiTokens();
  $('#create-token-btn').onclick = async () => {
    const name = $('#token-name-input')?.value?.trim();
    if (!name) return toast(t('settings.token_name_required') || 'Enter a token name', 'error');
    const r = await api('/api-tokens', { method: 'POST', body: { name } });
    if (r.token) {
      prompt(t('settings.token_created') || 'Token created (copy now — it won\'t be shown again):', r.token);
      loadApiTokens();
    }
  };
  $('#change-pass-btn').onclick = showChangePasswordModal;
  $('#setup-2fa-btn').onclick = () => state.user?.totp_enabled ? showDisable2FAModal() : showSetup2FAModal();
  $('#backup-btn').onclick = async () => {
    const data = await api('/backup');
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ddns-backup-${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast(t('settings.backup_done') || 'Backup downloaded', 'success');
  };
  $('#restore-input').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!confirm(t('settings.restore_confirm') || 'Restore from backup? Existing items with the same name will be skipped.')) return;
    const text = await file.text();
    try {
      const data = JSON.parse(text);
      const r = await api('/restore', { method: 'POST', body: data });
      toast(`${t('settings.restore_done') || 'Restored'}: ${r.imported.providers} providers, ${r.imported.domains} domains, ${r.imported.notifications} notifications`, 'success');
      await loadAppData(); renderApp();
    } catch (err) { toast(err.message, 'error'); }
  };
  (async () => {
    try {
      const settings = await api('/settings');
      if (settings.status_page_enabled === 'true') $('#status-page-toggle').checked = true;
      if (settings.status_page_title) $('#status-page-title').value = settings.status_page_title;
      if (settings.ip_provider && $('#ip-provider-select')) $('#ip-provider-select').value = settings.ip_provider;
      if (settings.log_retention_days && $('#log-retention-select')) $('#log-retention-select').value = settings.log_retention_days;
    } catch {}
  })();
  $('#log-retention-save').onclick = async () => {
    try {
      await api('/settings', { method: 'PUT', body: { log_retention_days: $('#log-retention-select').value } });
      toast(t('settings.saved'), 'success');
    } catch (err) { toast(err.message, 'error'); }
  };
  $('#ip-provider-save').onclick = async () => {
    try {
      await api('/settings', { method: 'PUT', body: { ip_provider: $('#ip-provider-select').value } });
      toast(t('settings.saved'), 'success');
    } catch (err) { toast(err.message, 'error'); }
  };
  $('#ip-provider-test').onclick = async () => {
    const prov = $('#ip-provider-select').value;
    const el = $('#ip-test-result');
    el.innerHTML = '<span class="spin">' + icon('refresh') + '</span>';
    try {
      const r = await api(`/ip/detect/v4?provider=${prov}`);
      const fallbackWarn = r.fallback ? ` <span style="font-size:11px;color:var(--warning)">⚠ ${esc(prov)} ${t('settings.ip_failed_fallback')}</span>` : '';
      el.innerHTML = `<code style="font-size:13px;background:var(--bg-input);padding:4px 8px;border-radius:4px">${esc(r.ip)}</code> <span style="font-size:12px;color:var(--text-muted)">via ${esc(r.provider)}</span>${fallbackWarn}`;
    } catch (err) { el.innerHTML = `<span style="color:var(--danger);font-size:12px">${err.message}</span>`; }
  };
  $('#status-page-save').onclick = async () => {
    try {
      await api('/settings', { method: 'PUT', body: {
        status_page_enabled: $('#status-page-toggle').checked ? 'true' : 'false',
        status_page_title: $('#status-page-title').value.trim() || 'Service Status'
      }});
      toast(t('settings.saved') || 'Settings saved', 'success');
    } catch (err) { toast(err.message, 'error'); }
  };
}

async function loadApiTokens() {
  const el = $('#tokens-list');
  if (!el) return;
  try {
    const tokens = await api('/api-tokens');
    if (!tokens.length) { el.innerHTML = `<div style="font-size:12px;color:var(--text-muted)">${t('settings.no_tokens') || 'No tokens created yet'}</div>`; return; }
    el.innerHTML = tokens.map(tk => `<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
      <code style="font-size:12px">${tk.prefix}...</code>
      <strong style="font-size:13px">${tk.name}</strong>
      <span style="font-size:11px;color:var(--text-muted)">${tk.last_used ? timeAgo(tk.last_used) : t('settings.never_used') || 'never used'}</span>
      <button class="btn btn-sm btn-danger token-delete" data-id="${tk.id}" style="margin-left:auto;padding:2px 8px">✕</button>
    </div>`).join('');
    el.querySelectorAll('.token-delete').forEach(btn => {
      btn.onclick = async () => {
        if (!confirm(t('settings.delete_token_confirm') || 'Delete this token?')) return;
        await api(`/api-tokens/${btn.dataset.id}`, { method: 'DELETE' });
        loadApiTokens();
      };
    });
  } catch {}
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
    ${passwordField('cur-pass', t('settings.current_password'), 'current-password')}
    ${passwordField('new-pass', t('settings.new_password'), 'new-password')}
    ${passwordField('new-pass2', t('settings.confirm_new_password'), 'new-password')}`;
  const modal = showModal(t('settings.change_password'), html,
    `<button class="btn" onclick="window.__closeModal()">${t('common.cancel')}</button>
     <button class="btn btn-primary" id="pass-save">${t('common.save')}</button>`);
  bindPasswordToggles(modal);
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
    ${passwordField('dis-pass', t('auth.password'), 'current-password')}`;
  const modal = showModal(t('settings.disable_2fa'), html,
    `<button class="btn" onclick="window.__closeModal()">${t('common.cancel')}</button>
     <button class="btn btn-danger" id="dis-2fa">${t('settings.disable_2fa')}</button>`);
  bindPasswordToggles(modal);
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
