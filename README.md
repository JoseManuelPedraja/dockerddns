<p align="center">
  <img src="public/img/logo.png" alt="DockerDDNS" width="300">
</p>

<h1 align="center">DockerDDNS</h1>

<p align="center">Full-featured web panel for managing Dynamic DNS with multiple providers.<br>Designed to run in Docker on low-power devices such as NanoPi, Raspberry Pi, OpenWrt routers, and servers.</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.0.5-blue" alt="Version">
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
- **Dual-stack IP detection (A+AAAA)** — Simultaneous IPv4 and IPv6 with 5 detection providers and automatic fallback
- **Full web interface** — Dashboard with IP history, provider/domain/notification management, domain tags, DNS propagation check, SSL certificate monitoring, dark/light mode, 8 languages (EN, ES, FR, DE, PT, IT, ZH, JA), responsive, real-time WebSocket updates
- **9 notification channels** — Telegram, Discord, Slack, Email (SMTP), ntfy, Webhook, Gotify, Pushover, Matrix
- **REST API & Prometheus metrics** — Bearer token auth, OpenMetrics format at `/metrics`, Home Assistant integration ready
- **Backup & restore** — Export/import all providers, domains, notifications and settings
- **Public status page** — Optional public page at `/status` showing domain health
- **PWA support** — Installable as a Progressive Web App on mobile and desktop
- **Security** — bcrypt auth, optional 2FA (TOTP), AES-256-GCM encrypted credentials, Helmet CSP, rate limiting, non-root container, audit log, API tokens with hashed storage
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
      - DDNS_TRUST_PROXY=true  # if behind a reverse proxy

volumes:
  ddns-data:
```

Open `http://your-ip:3000` and complete the setup wizard.

> For OpenWrt, MariaDB/PostgreSQL, reverse proxy, and advanced deployment, see the **[Wiki](https://github.com/JoseManuelPedraja/dockerddns/wiki/Installation)**.

---

## Security Notice

> **DockerDDNS is designed for private/internal network use.** Do not expose the panel directly to the public internet without a reverse proxy with HTTPS.

Recommended deployment:

1. **Always use a reverse proxy** (Nginx, Traefik, Caddy) with TLS termination
2. **Set `DDNS_SESSION_SECRET`** — a random 32+ character string; without it, sessions reset on every restart
3. **Set `DDNS_TRUST_PROXY=true`** — enables secure cookies when behind a reverse proxy
4. **Enable 2FA** — protects against credential stuffing
5. **Use Docker Secrets** for sensitive values (`DDNS_SESSION_SECRET_FILE`, `DDNS_DB_PASS_FILE`)
6. **Restrict `/metrics`** — set `DDNS_METRICS_TOKEN` to require `Bearer` auth for Prometheus scraping
7. **Keep the port internal** — bind to `127.0.0.1:3000` or a Docker network, never `0.0.0.0:3000` on a public server

For full hardening guide, see **[Security](https://github.com/JoseManuelPedraja/dockerddns/wiki/Security)**.

---

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `DDNS_PORT` | `3000` | HTTP port |
| `DDNS_DATA_DIR` | `/app/data` | Persistent data directory |
| `DDNS_SESSION_SECRET` | auto-generated | Session signing key (set this!) |
| `DDNS_TRUST_PROXY` | `false` | Enable when behind a reverse proxy |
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
- [Reverse Proxy](https://github.com/JoseManuelPedraja/dockerddns/wiki/Reverse-Proxy) — Nginx, Traefik, Caddy, Cloudflare Tunnel
- [Security](https://github.com/JoseManuelPedraja/dockerddns/wiki/Security) — Auth, 2FA, encryption, API tokens, hardening
- [Notifications](https://github.com/JoseManuelPedraja/dockerddns/wiki/Notifications) — 9 notification channels
- [API & Integrations](https://github.com/JoseManuelPedraja/dockerddns/wiki/API-&-Integrations) — REST API, Prometheus, Home Assistant
- [Features](https://github.com/JoseManuelPedraja/dockerddns/wiki/Features) — IP history, tags, SSL, status page, PWA
- [Development](https://github.com/JoseManuelPedraja/dockerddns/wiki/Development) — Local setup & contributing

---

## License

[GPL-2.0](LICENSE)
