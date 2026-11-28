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

> **[Leer en Español](README_ES.md)**

---

## Features

- **30 DDNS providers** built-in:
  - ☁️ **Cloudflare** — Full API with zone/record import
  - 🦆 **DuckDNS** — Free DDNS
  - 🚫 **No-IP** — DDNS with username/password
  - 🔄 **Dynu** — Free DDNS
  - 🆓 **FreeDNS** (afraid.org) — Free DDNS
  - 🔒 **deSEC.io** — Secure DDNS
  - 🏢 **GoDaddy** — DNS API
  - 💲 **Namecheap** — Dynamic DNS
  - 🇪🇺 **OVH** — DynHost
  - 🇪🇸 **DonDNS** (DonDominio) — Spanish DNS
  - 🇩🇪 **Strato** — German DynDNS
  - 🇩🇪 **INWX** — German DynDNS
  - 🇨🇭 **Infomaniak** — Swiss DynDNS
  - 🐷 **Porkbun** — DNS API
  - 🇩🇪 **Selfhost.de** — German DynDNS
  - 🔄 **ChangeIP** — Dynamic DNS
  - 🌐 **Hurricane Electric** — he.net DNS
  - 🇫🇷 **Gandi** — LiveDNS API
  - 🟠 **AWS Route 53** — Amazon DNS
  - 🌊 **DigitalOcean** — DNS API
  - 🇩🇪 **Hetzner** — Cloud DNS API
  - 🇩🇪 **Netcup** — DNS API
  - 🇳🇱 **TransIP** — DNS API (Netherlands)
  - 📡 **nsupdate** — RFC 2136 / TSIG
  - ⚡ **PowerDNS** — REST API
  - 🇫🇷 **Scaleway** — DNS API (France)
  - ☁️ **Google Cloud DNS** — GCP DNS
  - 🔷 **NS1** — Managed DNS
  - 🌙 **LuaDNS** — DNS API
  - 🔧 **Custom URL** — Any provider compatible with an update URL

- **Dual-stack IP detection (A+AAAA)**:
  - Simultaneous IPv4 and IPv6 with a single domain entry
  - 5 detection providers with automatic fallback (Cloudflare, ipify, icanhazip, ifconfig, seeip)

- **Full web interface**:
  - Dashboard with real-time status
  - Provider, domain, and notification management
  - Automatic domain import from Cloudflare, GoDaddy, and deSEC
  - Dark/light mode
  - 8 languages: 🇬🇧 English, 🇪🇸 Spanish, 🇫🇷 French, 🇩🇪 German, 🇵🇹 Portuguese, 🇮🇹 Italian, 🇨🇳 Chinese, 🇯🇵 Japanese
  - Responsive (mobile and desktop)
  - Real-time updates via WebSocket

- **9 notification channels**: Telegram, Discord, Slack, Email (SMTP), ntfy, Webhook, Gotify, Pushover, Matrix

- **Security**:
  - bcrypt authentication
  - Optional 2FA (TOTP)
  - AES-256-GCM encrypted credentials
  - Helmet CSP, rate limiting
  - Read-only, non-root container
  - Audit log

- **Database**: SQLite (default), MariaDB/MySQL, or PostgreSQL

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

---

## Deployment on OpenWrt

DockerDDNS runs perfectly on OpenWrt devices with Docker support (Dockerman), such as NanoPi R5C, NanoPi R6S, and similar ARM64 routers.

### Option 1: Host network mode (recommended for OpenWrt)

Host mode avoids DNS resolution issues inside the container and gives direct access to the host network:

```bash
docker run -d \
  --name ddns-panel \
  --network host \
  -v /opt/ddns-data:/app/data \
  ghcr.io/josemanuelpedraja/dockerddns:latest
```

The panel will be accessible on port `3000` of the router's IP (e.g., `http://192.168.1.1:3000`).

### Option 2: Bridge mode with explicit DNS

If you prefer bridge mode with port mapping, you must specify DNS servers because OpenWrt's local resolver (`127.0.0.1:53`) is not reachable from inside Docker containers:

```bash
docker run -d \
  --name ddns-panel \
  --dns 8.8.8.8 \
  --dns 1.1.1.1 \
  -p 3000:3000 \
  -v /opt/ddns-data:/app/data \
  ghcr.io/josemanuelpedraja/dockerddns:latest
```

### File permissions

The container runs as a non-root user (`ddns`, UID 1001). Set the correct ownership on the data directory:

```bash
mkdir -p /opt/ddns-data
chown -R 1001:1001 /opt/ddns-data
```

### Auto-start on boot

If using Dockerman (LuCI → Docker), the container will restart automatically with the `--restart unless-stopped` flag. You can also add it manually:

```bash
docker update --restart unless-stopped ddns-panel
```

### Resource usage

DockerDDNS is extremely lightweight — ideal for routers and SBCs:

| Resource | Usage |
|---|---|
| **CPU** | ~0.04% |
| **RAM** | ~37 MB |
| **Disk** | ~180 MB (image) |

---

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `DDNS_PORT` | `3000` | Web server port |
| `DDNS_DATA_DIR` | `/app/data` | Data directory |
| `DDNS_SESSION_SECRET` | auto-generated | Session secret (change it!) |
| `DDNS_TRUST_PROXY` | `false` | Enable if using a reverse proxy |
| `DDNS_DB_TYPE` | `sqlite` | `sqlite`, `mariadb`, `mysql`, or `postgres` |
| `DDNS_DB_HOST` | `localhost` | Database host |
| `DDNS_DB_PORT` | `3306`/`5432` | Database port |
| `DDNS_DB_USER` | `ddns` | Database user |
| `DDNS_DB_PASS` | - | Database password |
| `DDNS_DB_NAME` | `ddns_panel` | Database name |
| `DDNS_ENCRYPTION_KEY` | auto-generated | AES-256 key in hex (64 chars) |
| `DDNS_DETECTION_TIMEOUT` | `8000` | IP detection timeout (ms) |

---

## Docker Compose with MariaDB

```yaml
services:
  ddns-panel:
    image: ghcr.io/josemanuelpedraja/dockerddns:latest
    container_name: ddns-panel
    restart: unless-stopped
    ports:
      - "3000:3000"
    volumes:
      - ddns-data:/app/data
    environment:
      - DDNS_SESSION_SECRET=your-secret-here
      - DDNS_DB_TYPE=mariadb
      - DDNS_DB_HOST=ddns-db
      - DDNS_DB_PORT=3306
      - DDNS_DB_USER=ddns
      - DDNS_DB_PASS=ddns_password
      - DDNS_DB_NAME=ddns_panel
    depends_on:
      ddns-db:
        condition: service_healthy
    security_opt:
      - no-new-privileges:true
    cap_drop:
      - ALL

  ddns-db:
    image: mariadb:11
    container_name: ddns-db
    restart: unless-stopped
    volumes:
      - ddns-db-data:/var/lib/mysql
    environment:
      - MYSQL_ROOT_PASSWORD=root_password
      - MYSQL_DATABASE=ddns_panel
      - MYSQL_USER=ddns
      - MYSQL_PASSWORD=ddns_password
    healthcheck:
      test: ["CMD", "healthcheck.sh", "--connect", "--innodb_initialized"]
      interval: 10s
      timeout: 5s
      retries: 5

volumes:
  ddns-data:
  ddns-db-data:
```

---

## Behind a Reverse Proxy

### Nginx

```nginx
server {
    listen 80;
    server_name ddns.yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

Remember to set `DDNS_TRUST_PROXY=true`.

---

## Local Development

```bash
git clone https://github.com/JoseManuelPedraja/dockerddns.git
cd dockerddns
npm install
DDNS_DATA_DIR=./data npm run dev
```

Requires Node.js 20+.

---

## Screenshots

On first access you will see the setup wizard to create your admin account. After that you can:

1. **Dashboard** — View your current IP, provider status, and recent activity
   <img width="1919" height="912" alt="Dashboard" src="https://github.com/user-attachments/assets/389c6370-1c90-4cb1-8460-46352adb10cb" />

2. **Providers** — Add and configure DDNS providers
   <img width="1919" height="924" alt="Providers" src="https://github.com/user-attachments/assets/031931f9-1ebe-4794-92d7-9cc1e79e6937" />

3. **Domains** — Manage domains and auto-import from the provider API
   <img width="1919" height="922" alt="Domains" src="https://github.com/user-attachments/assets/e9e91049-715d-423d-b523-b4ca5e37341a" />

4. **Notifications** — Set up alerts via Telegram, Discord, email, etc.
   <img width="1919" height="919" alt="Notifications" src="https://github.com/user-attachments/assets/3ddf8a39-3fea-42dd-b538-07716d43ab87" />

5. **Logs** — View update history

6. **Settings** — Account, 2FA, theme, and language

---

## License

[GPL-2.0](LICENSE)
