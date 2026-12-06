import { z } from 'zod';

// La CSP de producción no permite `eval` (`default-src 'self'`). Zod 4 prueba `new Function()` para compilar
// validadores; sin permiso lanza una violación de CSP en consola aunque luego use el camino lento.
// Debe importarse antes que cualquier esquema (primer import de main.tsx).
z.config({ jitless: true });
