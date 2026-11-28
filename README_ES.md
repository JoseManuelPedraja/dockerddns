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

> **[Read in English](README.md)**

---

## Características

- **30 proveedores DDNS** integrados:
  - ☁️ **Cloudflare** — API completa con importación de zonas/registros
  - 🦆 **DuckDNS** — DDNS gratuito
  - 🚫 **No-IP** — DDNS con usuario/contraseña
  - 🔄 **Dynu** — DDNS gratuito
  - 🆓 **FreeDNS** (afraid.org) — DDNS gratuito
  - 🔒 **deSEC.io** — DDNS seguro
  - 🏢 **GoDaddy** — API DNS
  - 💲 **Namecheap** — Dynamic DNS
  - 🇪🇺 **OVH** — DynHost
  - 🇪🇸 **DonDNS** (DonDominio) — DNS español
  - 🇩🇪 **Strato** — DynDNS alemán
  - 🇩🇪 **INWX** — DynDNS alemán
  - 🇨🇭 **Infomaniak** — DynDNS suizo
  - 🐷 **Porkbun** — API DNS
  - 🇩🇪 **Selfhost.de** — DynDNS alemán
  - 🔄 **ChangeIP** — DNS dinámico
  - 🌐 **Hurricane Electric** — DNS he.net
  - 🇫🇷 **Gandi** — API LiveDNS
  - 🟠 **AWS Route 53** — DNS de Amazon
  - 🌊 **DigitalOcean** — API DNS
  - 🇩🇪 **Hetzner** — API Cloud DNS
  - 🇩🇪 **Netcup** — API DNS
  - 🇳🇱 **TransIP** — API DNS (Países Bajos)
  - 📡 **nsupdate** — RFC 2136 / TSIG
  - ⚡ **PowerDNS** — API REST
  - 🇫🇷 **Scaleway** — API DNS (Francia)
  - ☁️ **Google Cloud DNS** — GCP DNS
  - 🔷 **NS1** — DNS gestionado
  - 🌙 **LuaDNS** — API DNS
  - 🔧 **Custom URL** — Cualquier proveedor compatible con URL de actualización

- **Detección de IP dual-stack (A+AAAA)**:
  - IPv4 e IPv6 simultáneamente con una sola entrada de dominio
  - 5 proveedores de detección con fallback automático (Cloudflare, ipify, icanhazip, ifconfig, seeip)

- **Interfaz web completa**:
  - Dashboard con estado en tiempo real
  - Gestión de proveedores, dominios y notificaciones
  - Importación automática de dominios desde Cloudflare, GoDaddy y deSEC
  - Modo oscuro/claro
  - 8 idiomas: 🇬🇧 Inglés, 🇪🇸 Español, 🇫🇷 Francés, 🇩🇪 Alemán, 🇵🇹 Portugués, 🇮🇹 Italiano, 🇨🇳 Chino, 🇯🇵 Japonés
  - Responsive (móvil y escritorio)
  - Actualizaciones en tiempo real vía WebSocket

- **9 canales de notificación**: Telegram, Discord, Slack, Email (SMTP), ntfy, Webhook, Gotify, Pushover, Matrix

- **Seguridad**:
  - Autenticación con bcrypt
  - 2FA (TOTP) opcional
  - Credenciales cifradas AES-256-GCM
  - Helmet CSP, rate limiting
  - Contenedor read-only, non-root
  - Registro de auditoría

- **Base de datos**: SQLite (por defecto), MariaDB/MySQL o PostgreSQL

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

---

## Despliegue en OpenWrt

DockerDDNS funciona perfectamente en dispositivos OpenWrt con soporte Docker (Dockerman), como NanoPi R5C, NanoPi R6S y routers ARM64 similares.

### Opción 1: Modo host (recomendado para OpenWrt)

El modo host evita problemas de resolución DNS dentro del contenedor y da acceso directo a la red del host:

```bash
docker run -d \
  --name ddns-panel \
  --network host \
  -v /opt/ddns-data:/app/data \
  ghcr.io/josemanuelpedraja/dockerddns:latest
```

El panel será accesible en el puerto `3000` de la IP del router (ej: `http://192.168.1.1:3000`).

### Opción 2: Modo bridge con DNS explícito

Si prefieres el modo bridge con mapeo de puertos, debes especificar servidores DNS porque el resolver local de OpenWrt (`127.0.0.1:53`) no es accesible desde dentro de los contenedores Docker:

```bash
docker run -d \
  --name ddns-panel \
  --dns 8.8.8.8 \
  --dns 1.1.1.1 \
  -p 3000:3000 \
  -v /opt/ddns-data:/app/data \
  ghcr.io/josemanuelpedraja/dockerddns:latest
```

### Permisos de archivos

El contenedor se ejecuta como usuario no-root (`ddns`, UID 1001). Establece los permisos correctos en el directorio de datos:

```bash
mkdir -p /opt/ddns-data
chown -R 1001:1001 /opt/ddns-data
```

### Auto-inicio al arrancar

Si usas Dockerman (LuCI → Docker), el contenedor se reiniciará automáticamente con la flag `--restart unless-stopped`. También puedes añadirlo manualmente:

```bash
docker update --restart unless-stopped ddns-panel
```

### Consumo de recursos

DockerDDNS es extremadamente ligero — ideal para routers y SBCs:

| Recurso | Consumo |
|---|---|
| **CPU** | ~0.04% |
| **RAM** | ~37 MB |
| **Disco** | ~180 MB (imagen) |

---

## Variables de Entorno

| Variable | Por defecto | Descripción |
|---|---|---|
| `DDNS_PORT` | `3000` | Puerto del servidor web |
| `DDNS_DATA_DIR` | `/app/data` | Directorio de datos |
| `DDNS_SESSION_SECRET` | auto-generado | Secreto de sesión (cámbialo!) |
| `DDNS_TRUST_PROXY` | `false` | Activar si usas reverse proxy |
| `DDNS_DB_TYPE` | `sqlite` | `sqlite`, `mariadb`, `mysql` o `postgres` |
| `DDNS_DB_HOST` | `localhost` | Host de la base de datos |
| `DDNS_DB_PORT` | `3306`/`5432` | Puerto de la base de datos |
| `DDNS_DB_USER` | `ddns` | Usuario de la base de datos |
| `DDNS_DB_PASS` | - | Contraseña de la base de datos |
| `DDNS_DB_NAME` | `ddns_panel` | Nombre de la base de datos |
| `DDNS_ENCRYPTION_KEY` | auto-generado | Clave AES-256 en hex (64 chars) |
| `DDNS_DETECTION_TIMEOUT` | `8000` | Timeout de detección de IP (ms) |

---

## Docker Compose con MariaDB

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
      - DDNS_SESSION_SECRET=tu-secreto-aqui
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

## Detrás de un Reverse Proxy

### Nginx

```nginx
server {
    listen 80;
    server_name ddns.tudominio.com;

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

Recuerda activar `DDNS_TRUST_PROXY=true`.

---

## Desarrollo Local

```bash
git clone https://github.com/JoseManuelPedraja/dockerddns.git
cd dockerddns
npm install
DDNS_DATA_DIR=./data npm run dev
```

Requiere Node.js 20+.

---

## Capturas

La primera vez que accedas verás el asistente de configuración para crear tu cuenta de administrador. Después podrás:

1. **Dashboard** — Ver tu IP actual, estado de proveedores y actividad reciente
   <img width="1919" height="912" alt="Dashboard" src="https://github.com/user-attachments/assets/389c6370-1c90-4cb1-8460-46352adb10cb" />

2. **Proveedores** — Añadir y configurar proveedores DDNS
   <img width="1919" height="924" alt="Proveedores" src="https://github.com/user-attachments/assets/031931f9-1ebe-4794-92d7-9cc1e79e6937" />

3. **Dominios** — Gestionar dominios e importar automáticamente desde la API del proveedor
   <img width="1919" height="922" alt="Dominios" src="https://github.com/user-attachments/assets/e9e91049-715d-423d-b523-b4ca5e37341a" />

4. **Notificaciones** — Configurar alertas por Telegram, Discord, email, etc.
   <img width="1919" height="919" alt="Notificaciones" src="https://github.com/user-attachments/assets/3ddf8a39-3fea-42dd-b538-07716d43ab87" />

5. **Registros** — Ver historial de actualizaciones

6. **Ajustes** — Cuenta, 2FA, tema e idioma

---

## Licencia

[GPL-2.0](LICENSE)
