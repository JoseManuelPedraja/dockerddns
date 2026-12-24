# DockerDDNS

Full-featured web panel for managing Dynamic DNS with multiple providers.

Designed to run in Docker on low-power devices: NanoPi, Raspberry Pi, OpenWrt routers, and servers.

**30 providers** | **8 languages** | **~37 MB RAM** | **Multi-arch (amd64 + arm64)**

[![GitHub](https://img.shields.io/badge/GitHub-Source-181717?logo=github)](https://github.com/JoseManuelPedraja/dockerddns)
[![License: GPL-2.0](https://img.shields.io/badge/License-GPL--2.0-blue.svg)](https://github.com/JoseManuelPedraja/dockerddns/blob/main/LICENSE)

---

## Quick Start

```bash
docker pull harlekesp/dockerddns:latest
```

### Docker Run

```bash
docker run -d \
  --name ddns-panel \
  -p 3000:3000 \
  -v ddns-data:/app/data \
  -e DDNS_SESSION_SECRET=$(openssl rand -hex 32) \
  harlekesp/dockerddns:latest
```

### Docker Compose

```yaml
services:
  ddns:
    image: harlekesp/dockerddns:latest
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

---

## Features

- **30 built-in DDNS providers** — Cloudflare, DuckDNS, No-IP, Dynu, FreeDNS, deSEC, GoDaddy, Namecheap, OVH, DonDNS, Strato, INWX, Infomaniak, Porkbun, Selfhost.de, ChangeIP, Hurricane Electric, Gandi, AWS Route 53, DigitalOcean, Hetzner, Netcup, TransIP, nsupdate, PowerDNS, Scaleway, Google Cloud DNS, NS1, LuaDNS, and Custom URL
- **Dual-stack IP detection** — Simultaneous IPv4 and IPv6 with automatic fallback
- **Web interface** — Dashboard, IP history, DNS propagation check, SSL certificate monitoring, dark/light mode, 8 languages (EN, ES, FR, DE, PT, IT, ZH, JA), responsive, real-time WebSocket updates
- **9 notification channels** — Telegram, Discord, Slack, Email (SMTP), ntfy, Webhook, Gotify, Pushover, Matrix
- **REST API & Prometheus metrics** — Bearer token auth, OpenMetrics at `/metrics`
- **Backup & restore** — Export/import all configuration
- **Public status page** — Optional page at `/status`
- **PWA** — Installable on mobile and desktop
- **Security** — bcrypt auth, 2FA (TOTP), AES-256-GCM encryption, rate limiting, non-root container
- **Multi-DB** — SQLite (default), MariaDB/MySQL, PostgreSQL
- **Docker Secrets** — Native support via `_FILE` suffix

---

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `DDNS_PORT` | `3000` | Web panel port |
| `DDNS_SESSION_SECRET` | auto-generated | Session signing secret (kept in the data volume when not set) |
| `DDNS_DATA_DIR` | `/app/data` | Data directory path |
| `DDNS_UPDATE_CHECK` | `true` | Look for new versions every 6 hours. `false` turns it off |
| `DDNS_DB_TYPE` | `sqlite` | Database: `sqlite`, `mysql`, `postgres` |

---

## Supported Architectures

| Architecture | Tag |
|:---:|---|
| x86-64 | `amd64` |
| ARM64 | `arm64` |

Multi-arch manifest — works on Raspberry Pi, NanoPi, and x86 servers.

---

## Security Notice

**DockerDDNS is designed for private/internal network use only.** Do not expose the panel to the public internet. Access it via your local network or through a VPN.

---

## Documentation

Full documentation at the [Wiki](https://github.com/JoseManuelPedraja/dockerddns/wiki).

## Source Code

[https://github.com/JoseManuelPedraja/dockerddns](https://github.com/JoseManuelPedraja/dockerddns)

## License

GPL-2.0
