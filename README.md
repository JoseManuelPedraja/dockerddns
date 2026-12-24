<p align="center">
  <img src="public/img/logo.png" alt="DockerDDNS" width="300">
</p>

<h1 align="center">DockerDDNS</h1>

<p align="center">Full-featured web panel for managing Dynamic DNS with multiple providers.<br>Designed to run in Docker on low-power devices such as NanoPi, Raspberry Pi, OpenWrt routers, and servers.</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.2.1-blue" alt="Version">
  <img src="https://img.shields.io/badge/docker-ready-blue?logo=docker" alt="Docker">
  <img src="https://img.shields.io/badge/platforms-amd64%20%7C%20arm64-green" alt="Platforms">
  <img src="https://img.shields.io/badge/license-GPL--2.0-blue" alt="License">
  <img src="https://img.shields.io/badge/RAM-~37MB-brightgreen" alt="RAM">
  <img src="https://img.shields.io/badge/CPU-~0.04%25-brightgreen" alt="CPU">
</p>

<p align="center">
  <a href="https://github.com/JoseManuelPedraja/dockerddns/wiki"><strong>Documentation</strong></a>
</p>

---

## Features

- **30 built-in DDNS providers** — Cloudflare, DuckDNS, No-IP, Dynu, FreeDNS, deSEC, GoDaddy, Namecheap, OVH, DonDNS, Strato, INWX, Infomaniak, Porkbun, Selfhost.de, ChangeIP, Hurricane Electric, Gandi, AWS Route 53, DigitalOcean, Hetzner, Netcup, TransIP, nsupdate, PowerDNS, Scaleway, Google Cloud DNS, NS1, LuaDNS, and Custom URL. [Full list →](https://github.com/JoseManuelPedraja/dockerddns/wiki/Providers)
- **Dual-stack IP detection (A+AAAA)** — Simultaneous IPv4 and IPv6 with 5 detection providers and automatic fallback. Direct DNS resolution via c-ares (bypasses Docker DNS relay). Global IP provider selection from Settings with live test button
- **Full web interface** — Dashboard with IP history, provider/domain/notification management, colored domain tags, DNS propagation check (server-side DoH via Cloudflare, Google, AdGuard), SSL certificate monitoring, domain editing, dark/light mode, 8 languages (EN, ES, FR, DE, PT, IT, ZH, JA), responsive, real-time WebSocket updates
- **9 notification channels** — Telegram, Discord, Slack, Email (SMTP), ntfy, Webhook, Gotify, Pushover, Matrix
- **REST API & Prometheus metrics** — Bearer token auth, OpenMetrics format at `/metrics`, Home Assistant integration ready
- **Backup & restore** — Export/import all providers, domains, notifications and settings
- **Public status page** — Optional public page at `/status` showing domain health
- **PWA support** — Installable as a Progressive Web App on mobile and desktop
- **Security** — bcrypt auth, optional 2FA (TOTP), AES-256-GCM encrypted credentials, Helmet CSP, rate limiting, XSS protection, settings whitelist, non-root container, audit log, API tokens with hashed storage
- **Database** — SQLite (default), MariaDB/MySQL, or PostgreSQL
- **Docker Secrets** — Native support for sensitive env vars via `_FILE` suffix

---

## Quick Start

### Docker Run

```bash
docker run -d \
  --name ddns-panel \
  -p 3000:3000 \
  -v ddns-data:/app/data \
  -e DDNS_SESSION_SECRET=$(openssl rand -hex 32) \
  ghcr.io/josemanuelpedraja/dockerddns:latest
```

### Docker Compose

```yaml
services:
  ddns:
    image: ghcr.io/josemanuelpedraja/dockerddns:latest
    container_name: ddns-panel
    restart: unless-stopped
    ports:
      - "3000:3000"
    volumes:
      - ddns-data:/app/data
    environment:
      - DDNS_SESSION_SECRET=your-random-secret-here

volumes:
  ddns-data:
```

Open `http://your-ip:3000` and complete the setup wizard.

> For OpenWrt, MariaDB/PostgreSQL, and advanced deployment, see the **[Wiki](https://github.com/JoseManuelPedraja/dockerddns/wiki/Installation)**.

---

## Security Notice

> **DockerDDNS is designed for private/internal network use only.** Do not expose the panel to the public internet. It manages DNS provider credentials and should only be accessible from your local network or through a VPN.

Recommendations:

1. **Keep it on your local network** — bind to `127.0.0.1:3000` or a Docker internal network, never on a public interface
2. **Use a VPN** if you need remote access (WireGuard, Tailscale, etc.)
3. **Set `DDNS_SESSION_SECRET`** (optional) — a random 32+ character string; without it, one is generated and kept in the data volume
4. **Enable 2FA** — protects against credential stuffing
5. **Use Docker Secrets** for sensitive values (`DDNS_SESSION_SECRET_FILE`, `DDNS_DB_PASS_FILE`)
6. **Restrict `/metrics`** — set `DDNS_METRICS_TOKEN` to require `Bearer` auth for Prometheus scraping

For full hardening guide, see **[Security](https://github.com/JoseManuelPedraja/dockerddns/wiki/Security)**.

---

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `DDNS_PORT` | `3000` | HTTP port |
| `DDNS_DATA_DIR` | `/app/data` | Persistent data directory |
| `DDNS_UPDATE_CHECK` | `true` | Look for new versions on GitHub every 6 hours. Set to `false` to turn it off |
| `DDNS_SESSION_SECRET` | auto-generated | Session signing key (kept in the data volume when not set) |
| `DDNS_DB_TYPE` | `sqlite` | `sqlite`, `mysql`, or `postgres` |
| `DDNS_DB_HOST` | `localhost` | Database host |
| `DDNS_DB_PORT` | auto | Database port |
| `DDNS_DB_USER` | `ddns` | Database user |
| `DDNS_DB_PASS` | — | Database password |
| `DDNS_DB_NAME` | `ddns_panel` | Database name |
| `DDNS_DB_URL` | — | Full connection URL (overrides above) |
| `DDNS_ENCRYPTION_KEY` | auto-generated | 64-char hex key for credential encryption |
| `DDNS_METRICS_TOKEN` | — | Bearer token to protect `/metrics` |
| `DDNS_DETECTION_TIMEOUT` | `8000` | IP detection timeout in ms |

All variables support Docker Secrets via `_FILE` suffix (e.g. `DDNS_SESSION_SECRET_FILE=/run/secrets/session`).

---

## Screenshots

1. **Dashboard** — Current IP, provider status, IP history, and recent activity
   <img width="1919" height="912" alt="Dashboard" src="https://github.com/user-attachments/assets/389c6370-1c90-4cb1-8460-46352adb10cb" />

2. **Providers** — Add and configure DDNS providers
   <img width="1919" height="924" alt="Providers" src="https://github.com/user-attachments/assets/031931f9-1ebe-4794-92d7-9cc1e79e6937" />

3. **Domains** — Manage domains, tags, DNS propagation check, SSL monitoring
   <img width="1919" height="922" alt="Domains" src="https://github.com/user-attachments/assets/e9e91049-715d-423d-b523-b4ca5e37341a" />

4. **Notifications** — Set up alerts via Telegram, Discord, email, etc.
   <img width="1919" height="919" alt="Notifications" src="https://github.com/user-attachments/assets/3ddf8a39-3fea-42dd-b538-07716d43ab87" />

---

## Documentation

Full documentation is available in the **[Wiki](https://github.com/JoseManuelPedraja/dockerddns/wiki)**:

- [Supported Providers](https://github.com/JoseManuelPedraja/dockerddns/wiki/Providers) — All 30 providers with auth details
- [Installation](https://github.com/JoseManuelPedraja/dockerddns/wiki/Installation) — Docker, Compose, OpenWrt
- [Configuration](https://github.com/JoseManuelPedraja/dockerddns/wiki/Configuration) — Environment variables & databases
- [Security](https://github.com/JoseManuelPedraja/dockerddns/wiki/Security) — Auth, 2FA, encryption, API tokens, hardening
- [Notifications](https://github.com/JoseManuelPedraja/dockerddns/wiki/Notifications) — 9 notification channels
- [API & Integrations](https://github.com/JoseManuelPedraja/dockerddns/wiki/API-&-Integrations) — REST API, Prometheus, Home Assistant
- [Features](https://github.com/JoseManuelPedraja/dockerddns/wiki/Features) — IP history, tags, SSL, status page, PWA
- [Development](https://github.com/JoseManuelPedraja/dockerddns/wiki/Development) — Local setup & contributing

---

## Changelog

### v1.2.1
- **Optimization**: Remove `node-fetch` dependency — use Node 20 built-in `fetch` (~1.5 MB saved)
- **Optimization**: Remove unused `prom-client` dependency (~2 MB saved)
- **Optimization**: SQLite pragmas for low-memory devices (`cache_size=2MB`, `synchronous=NORMAL`, `mmap_size=0`)
- **Optimization**: Skip `mysql2`/`pg` optional deps in Docker image (`--no-optional`)
- **Optimization**: Minified frontend JS/CSS via terser + csso in Docker build
- **Optimization**: Cache IP detection in dashboard (60s TTL) — no external HTTP calls on every page load
- **Optimization**: Log retention purge moved to daily timer instead of on every log insert
- **Feature**: Password visibility toggle (eye icon) on login, setup, change password, and disable 2FA forms
- **Fix**: Disable HSTS header when not behind a reverse proxy — allows plain HTTP on local networks
- **Fix**: Provider count badge visible on mobile (was clipped by overflow:hidden)
- **Fix**: Detect lost encryption key on startup and warn before overwriting provider credentials

### v1.2.0
- **Fix**: Rewrite DNS helper to use raw `https.request` instead of node-fetch — fixes ALL IP detection providers in Docker (ipify, icanhazip, ifconfig, seeip). Root cause: node-fetch v3 ignores the `agent` option for HTTPS
- **Fix**: Replace Quad9 DoH resolver with AdGuard DNS — Quad9 requires HTTP/2 (unsupported by node-fetch) and doesn't support dns-json format
- **Fix**: DNS propagation endpoint now uses centralized DoH resolver with c-ares DNS bypass
- **Feature**: `httpsGet` and `fetchResolved` helpers use native Node.js HTTPS with c-ares pre-resolution (8.8.8.8/1.1.1.1), bypassing Docker DNS relay entirely

### v1.1.9
- **Fix**: Remove broken dns.lookup monkey-patch that broke ALL DDNS updates (DuckDNS, Cloudflare, etc.)
- **Fix**: New `fetchResolved` helper — resolves DNS via c-ares (8.8.8.8/1.1.1.1) before each request, passes resolved IP via per-request HTTPS agent. Only affects IP detection and DoH queries, not DDNS provider connections
- **Cleanup**: Extracted DNS helper to `server/dnshelper.js`

### v1.1.8
- **Fix**: Bypass Docker DNS relay — monkey-patch `dns.lookup` to use c-ares resolver with public DNS servers (8.8.8.8, 1.1.1.1) for all outbound connections
- **Feature**: Diagnostic endpoint `GET /api/ip/test-all` returns detailed error per provider

### v1.1.7
- **Fix**: Global `dns.setDefaultResultOrder('ipv4first')` — fixes ALL outbound connections in Docker (IP detection, DoH, notifications)
- **Fix**: Added `--dns-result-order=ipv4first` Node.js flag in Dockerfile as double safety
- **Cleanup**: Removed custom HTTPS agents — no longer needed with global IPv4-first DNS

### v1.1.6
- **Fix**: Force IPv4 DNS resolution for ALL IP detection providers (not just ifconfig/seeip) — fixes Docker IPv6 timeout issue
- **Fix**: Force IPv4 DNS resolution for DoH propagation queries (Cloudflare, Google, Quad9) — fixes Quad9 timeout
- **Fix**: Increased DoH query timeout from 5s to 8s for reliability

### v1.1.5
- **Feature**: Configurable log retention (7d, 14d, 30d, 60d, 90d, 180d, 1 year, forever) in Settings
- **Fix**: Locale cache-busting — translations now reload on version update
- **Fix**: Quad9 DoH resolver port (5053 → 443) — DNS propagation check now works with Quad9

### v1.1.4
- **Fix**: IP detection — force DNS lookup family for ifconfig/seeip providers (fixes IPv6 returned for IPv4 requests)
- **Feature**: Test button shows fallback warning when selected provider fails and another was used
- **i18n**: Added fallback warning translations for all 8 languages

### v1.1.3
- **Security**: XSS protection — all user data escaped before rendering
- **Security**: Settings whitelist — only allowed keys accepted by the API
- **Security**: Prometheus label escaping for domain names
- **Security**: Gotify token sent via `X-Gotify-Key` header instead of URL parameter

### v1.1.2
- **Feature**: Global IP detection settings in Settings → IP Detection with live test button
- **Fix**: IPv6 card now shows "not available" instead of incorrect IPv4 address
- **Fix**: IP format validation prevents cross-family contamination on dual-stack networks

### v1.1.1
- **Feature**: Provider account name shown below badge in domains table

### v1.1.0
- **Feature**: DNS propagation check via server-side DoH (Cloudflare, Google, AdGuard)
- **Feature**: Integrated modals for DNS propagation and SSL certificate results
- **Feature**: Domain editing — modify domains inline without deleting/recreating
- **Feature**: Colored domain tags with live preview in domain modal
- **Feature**: Tag-based domain filtering
- **Fix**: Force IPv4/IPv6 DNS resolution for ifconfig and seeip providers

---

## License

[GPL-2.0](LICENSE)
