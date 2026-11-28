<p align="center">
  <img src="public/img/logo.png" alt="DockerDDNS" width="300">
</p>

<h1 align="center">DockerDDNS</h1>

<p align="center">Panel web completo para gestionar DNS dinámico con múltiples proveedores.<br>Diseñado para ejecutarse en Docker sobre dispositivos de bajo consumo como NanoPi, Raspberry Pi, routers OpenWrt y servidores.</p>

<p align="center">
  <img src="https://img.shields.io/badge/docker-ready-blue?logo=docker" alt="Docker">
  <img src="https://img.shields.io/badge/platforms-amd64%20%7C%20arm64-green" alt="Plataformas">
  <img src="https://img.shields.io/badge/license-GPL--2.0-blue" alt="Licencia">
  <img src="https://img.shields.io/badge/RAM-~37MB-brightgreen" alt="RAM">
  <img src="https://img.shields.io/badge/CPU-~0.04%25-brightgreen" alt="CPU">
</p>

<p align="center">
  <a href="README.md"><strong>Read in English</strong></a> · <a href="https://github.com/JoseManuelPedraja/dockerddns/wiki"><strong>Wiki / Docs</strong></a>
</p>

---

## Características

- **30 proveedores DDNS** integrados — Cloudflare, DuckDNS, No-IP, Dynu, FreeDNS, deSEC, GoDaddy, Namecheap, OVH, DonDNS, Strato, INWX, Infomaniak, Porkbun, Selfhost.de, ChangeIP, Hurricane Electric, Gandi, AWS Route 53, DigitalOcean, Hetzner, Netcup, TransIP, nsupdate, PowerDNS, Scaleway, Google Cloud DNS, NS1, LuaDNS y Custom URL. [Lista completa →](https://github.com/JoseManuelPedraja/dockerddns/wiki/Providers)
- **Detección dual-stack (A+AAAA)** — IPv4 e IPv6 simultáneamente con 5 proveedores de detección y fallback automático
- **Interfaz web completa** — Dashboard, gestión de proveedores/dominios/notificaciones, modo oscuro/claro, 8 idiomas, responsive, actualizaciones en tiempo real vía WebSocket
- **9 canales de notificación** — Telegram, Discord, Slack, Email, ntfy, Webhook, Gotify, Pushover, Matrix
- **Seguridad** — Auth bcrypt, 2FA (TOTP) opcional, credenciales cifradas AES-256-GCM, Helmet CSP, rate limiting, contenedor non-root, registro de auditoría
- **Base de datos** — SQLite (por defecto), MariaDB/MySQL o PostgreSQL

---

## Inicio Rápido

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

Abre `http://tu-ip:3000` y completa el asistente de configuración.

> Para OpenWrt, MariaDB/PostgreSQL, reverse proxy y opciones avanzadas, consulta la **[Wiki](https://github.com/JoseManuelPedraja/dockerddns/wiki/Installation)**.

---

## Capturas

1. **Dashboard** — IP actual, estado de proveedores y actividad reciente
   <img width="1919" height="912" alt="Dashboard" src="https://github.com/user-attachments/assets/389c6370-1c90-4cb1-8460-46352adb10cb" />

2. **Proveedores** — Añadir y configurar proveedores DDNS
   <img width="1919" height="924" alt="Proveedores" src="https://github.com/user-attachments/assets/031931f9-1ebe-4794-92d7-9cc1e79e6937" />

3. **Dominios** — Gestionar dominios e importar automáticamente desde la API del proveedor
   <img width="1919" height="922" alt="Dominios" src="https://github.com/user-attachments/assets/e9e91049-715d-423d-b523-b4ca5e37341a" />

4. **Notificaciones** — Configurar alertas por Telegram, Discord, email, etc.
   <img width="1919" height="919" alt="Notificaciones" src="https://github.com/user-attachments/assets/3ddf8a39-3fea-42dd-b538-07716d43ab87" />

---

## Documentación

La documentación completa está en la **[Wiki](https://github.com/JoseManuelPedraja/dockerddns/wiki)**:

- [Proveedores](https://github.com/JoseManuelPedraja/dockerddns/wiki/Providers) — Los 30 proveedores con detalles de autenticación
- [Instalación](https://github.com/JoseManuelPedraja/dockerddns/wiki/Installation) — Docker, Compose, OpenWrt
- [Configuración](https://github.com/JoseManuelPedraja/dockerddns/wiki/Configuration) — Variables de entorno y bases de datos
- [Reverse Proxy](https://github.com/JoseManuelPedraja/dockerddns/wiki/Reverse-Proxy) — Nginx, Traefik, Caddy, Cloudflare Tunnel
- [Seguridad](https://github.com/JoseManuelPedraja/dockerddns/wiki/Security) — Auth, 2FA, cifrado, hardening
- [Notificaciones](https://github.com/JoseManuelPedraja/dockerddns/wiki/Notifications) — 9 canales de notificación
- [Desarrollo](https://github.com/JoseManuelPedraja/dockerddns/wiki/Development) — Configuración local y contribuciones

---

## Licencia

[GPL-2.0](LICENSE)
