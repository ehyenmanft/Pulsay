// Configuración del propietario del servicio (el usuario final NO ve ni edita esto).
// Para habilitar "Continuar con Meta" en 1 clic para todos tus usuarios:
// 1. Crea tu App en https://developers.facebook.com/apps/
// 2. Pega aquí tu Meta App ID (es público, no es un secreto) o usa VITE_META_APP_ID al compilar.
// 3. (Opcional) Si despliegas el backend proxy con tu GEMINI_API_KEY, coloca su URL en BACKEND_URL.

export const APP_CONFIG = {
  META_APP_ID: import.meta.env.VITE_META_APP_ID || '1620753846754399',
  BACKEND_URL: import.meta.env.VITE_BACKEND_URL || '',
};
