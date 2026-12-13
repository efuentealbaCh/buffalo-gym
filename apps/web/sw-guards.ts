/**
 * Guarda de la caché de imágenes del service worker (S-01): solo se guarda lo que de verdad es una imagen.
 * Sin esto, un `200` con HTML (el fallback de la SPA o una página de error de un proxy) quedaría como «poses» durante meses.
 *
 * Workbox serializa esta función dentro de `sw.js`: debe ser autocontenida (sin referencias al resto del módulo).
 */
export const imageOnlyCacheWillUpdate = async ({ response }: { response: Response }): Promise<Response | null> => (/^image\//iu.test((response.headers.get('Content-Type') ?? '').trim()) ? response : null);
