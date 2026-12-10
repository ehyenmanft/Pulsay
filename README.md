# PulSay — Gestión Unificada de Cuentas Meta

Plataforma web de gestión unificada para **Meta Ads, Facebook Pages, Instagram Business, Threads y WhatsApp Business**, con modo estático/híbrido en **GitHub Pages**, sincronización cloud en **AWS Amplify** y backend **Node.js 24/7** listo para Render, Railway o Docker.

## Modos de Despliegue

### 1. Modo Híbrido (Frontend en GitHub Pages + Backend 24/7)
1. Despliega el backend incluido (`server/index.js`) en **Render** (`render.yaml`), **Railway** (`railway.json`) o mediante **Docker** (`Dockerfile`).
2. Configura en el servidor las variables de `.env.example` (`META_APP_ID`, `META_APP_SECRET`, `GEMINI_API_KEY`, `SESSION_SECRET`, `CLIENT_URL`, más `THREADS_APP_ID`/`THREADS_APP_SECRET` para Threads OAuth en 1 clic y `CLOUDINARY_*` o `S3_*` para multimedia permanente).
3. En tu repositorio de GitHub ve a **Settings → Secrets and variables → Actions** y agrega el secreto `VITE_BACKEND_URL` con la URL HTTPS pública del backend (ej. `https://pulsay-backend.onrender.com`) y opcionalmente `VITE_THREADS_APP_ID`.
4. Al hacer push a `main`, [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) compila `dist/` y lo publica en `gh-pages`.

### 2. Despliegue Unificado (AWS Amplify Hosting Compute o Servicio Node)
- **AWS Amplify Hosting (Frontend + Backend Serverless en Node 20):**
  1. Conecta este repositorio en **AWS Amplify** (la configuración está lista en [`amplify.yml`](amplify.yml) y [`scripts/build-amplify.mjs`](scripts/build-amplify.mjs)).
  2. Configura tus variables en Amplify (**Environment variables**): `SESSION_SECRET`, `META_APP_ID`, `META_APP_SECRET`, `GEMINI_API_KEY`, `THREADS_APP_ID`/`THREADS_APP_SECRET`, `CLOUDINARY_*` o `S3_*`, y opcionalmente `CRON_SECRET`.
  3. En Amplify el servidor corre en modo serverless (`AMPLIFY_COMPUTE=1`) en el puerto `3000` con sesiones cifradas sin estado (`AES-256-GCM`) y almacenamiento temporal en `/tmp/pulsay-data`.
  4. Para ejecutar publicaciones programadas y reglas automáticas en Amplify, agrega `VITE_BACKEND_URL` (y opcionalmente `CRON_SECRET`) en GitHub Secrets para que [`.github/workflows/cron-amplify.yml`](.github/workflows/cron-amplify.yml) dispare `/api/cron/tick` cada 10 minutos.
- **Render / Railway / Docker (`node server/index.js`):** sirve automáticamente los archivos compilados de `dist/` junto a todas las rutas `/api/*`, Webhooks (`/api/webhooks/meta`), subida multimedia (`/api/media/upload`), colas programadas y reglas automáticas 24/7.

## Desarrollo Local
```bash
npm install
# Solo frontend estático:
npm run dev:client
# Frontend + Backend Node completo:
npm run dev
```
