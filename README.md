<p align="center">
  <img src="public/img/logo.png" alt="DockerDDNS" width="300">
</p>

<h1 align="center">DockerDDNS</h1>

<p align="center">Full-featured web panel for managing Dynamic DNS with multiple providers.<br>Designed to run in Docker on low-power devices such as NanoPi, Raspberry Pi, OpenWrt routers, and servers.</p>

<p align="center">
  <img src="https://img.shields.io/badge/docker-ready-blue?logo=docker" alt="Docker">
  <img src="https://img.shields.io/badge/platforms-amd64%20%7C%20arm64-green" alt="Platforms">
  <img src="https://img.shields.io/badge/license-GPL--2.0-blue" alt="License">
  <img src="https://img.shields.io/badge/RAM-~37MB-brightgreen" alt="RAM">
  <img src="https://img.shields.io/badge/CPU-~0.04%25-brightgreen" alt="CPU">
</p>

<p align="center">
  <a href="README_ES.md"><strong>Leer en Español</strong></a> · <a href="https://github.com/JoseManuelPedraja/dockerddns/wiki"><strong>Wiki / Docs</strong></a>
</p>

---

## Features

- **30 built-in DDNS providers** — Cloudflare, DuckDNS, No-IP, Dynu, FreeDNS, deSEC, GoDaddy, Namecheap, OVH, DonDNS, Strato, INWX, Infomaniak, Porkbun, Selfhost.de, ChangeIP, Hurricane Electric, Gandi, AWS Route 53, DigitalOcean, Hetzner, Netcup, TransIP, nsupdate, PowerDNS, Scaleway, Google Cloud DNS, NS1, LuaDNS, and Custom URL. [Full list →](https://github.com/JoseManuelPedraja/dockerddns/wiki/Providers)
- **Dual-stack IP detection (A+AAAA)** — Simultaneous IPv4 and IPv6 with 5 detection providers and automatic fallback
- **Full web interface** — Dashboard, provider/domain/notification management, dark/light mode, 8 languages, responsive, real-time WebSocket updates
- **9 notification channels** — Telegram, Discord, Slack, Email, ntfy, Webhook, Gotify, Pushover, Matrix
- **Security** — bcrypt auth, optional 2FA (TOTP), AES-256-GCM encrypted credentials, Helmet CSP, rate limiting, non-root container, audit log
- **Database** — SQLite (default), MariaDB/MySQL, or PostgreSQL

---

## Quick Start

### Docker Run

```bash
docker run -d \
  --name ddns-panel \
  -p 3000:3000 \
  -v ddns-data:/app/data \
  ghcr.io/josemanuelpedraja/dockerddns:latest
```

### Docker Compose

```bash
curl -O https://raw.githubusercontent.com/JoseManuelPedraja/dockerddns/main/docker-compose.yml
docker compose up -d
```

Open `http://your-ip:3000` and complete the setup wizard.

> For OpenWrt, MariaDB/PostgreSQL, reverse proxy, and advanced deployment options, see the **[Wiki](https://github.com/JoseManuelPedraja/dockerddns/wiki/Installation)**.

---

## Screenshots

1. **Dashboard** — Current IP, provider status, and recent activity
   <img width="1919" height="912" alt="Dashboard" src="https://github.com/user-attachments/assets/389c6370-1c90-4cb1-8460-46352adb10cb" />

2. **Providers** — Add and configure DDNS providers
   <img width="1919" height="924" alt="Providers" src="https://github.com/user-attachments/assets/031931f9-1ebe-4794-92d7-9cc1e79e6937" />

3. **Domains** — Manage domains and auto-import from the provider API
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
- [Security](https://github.com/JoseManuelPedraja/dockerddns/wiki/Security) — Auth, 2FA, encryption, hardening
- [Notifications](https://github.com/JoseManuelPedraja/dockerddns/wiki/Notifications) — 9 notification channels
- [Development](https://github.com/JoseManuelPedraja/dockerddns/wiki/Development) — Local setup & contributing

---

## License

[GPL-2.0](LICENSE)
