# MetaPulse AI — Dashboard Multi-Cuenta de Meta + Gemini (GitHub Pages Ready)

Dashboard 100% web pensado para alojarse directamente en **GitHub Pages**, con:
- **Pantalla de inicio de sesión multi-usuario** (OAuth 2.0 con Meta en navegador, Token directo o Modo Demo Multi-Usuario).
- **Visualización de todas tus cuentas** (Meta Ads, Facebook Pages e Instagram Business).
- **Toma de acciones** (pausar/activar campañas, ajustar presupuestos, publicar posts y responder comentarios).
- **Copiloto Gemini** conectado a tus métricas con *Function Calling* y confirmación humana antes de ejecutar cambios.

## Despliegue en GitHub Pages
1. Sube este proyecto a un repositorio en GitHub (rama `main`).
2. Ve a **Settings → Pages → Build and deployment → Source** y selecciona **GitHub Actions**.
3. El workflow `.github/workflows/deploy.yml` compilará (`npm run build`) y publicará automáticamente tu dashboard.

## Cómo conectar Meta y Gemini en la Web
1. En la pantalla de inicio de sesión, haz clic en el botón de **Configuración (⚙️)**.
2. Ingresa tu **Meta App ID** (de `https://developers.facebook.com/apps/`) y en Meta for Developers agrega la URL de tu GitHub Pages (`https://<tu-usuario>.github.io/<tu-repo>/`) como *Redirect URI* válida en **Facebook Login for Business**.
3. Ingresa tu **Gemini API Key** (de `https://aistudio.google.com/apikey`).
4. También puedes probar todo de inmediato usando los perfiles del **Modo Demo Multi-Usuario** sin configurar credenciales.

## Desarrollo local
```bash
npm install
npm run dev:client
```
