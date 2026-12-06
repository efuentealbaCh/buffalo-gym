# Observaciones pendientes

Preguntas y decisiones por confirmar. Que un punto esté aquí no prueba el estado real: contrástalo con el código y el entorno antes de darlo por resuelto. Al resolverlo, pásalo al documento que corresponda y bórralo de aquí.

## Producto
- Propósito de Buffalo Gym en una o dos frases (usuario). Actualizar AGENTS.md, GLOSSARY.md y product.md.
- Confirmar el nombre visible «Buffalo Gym» (derivado del nombre del repositorio).
- Actores, flujos principales y límites del producto (usuario / `pm`).
- Términos del dominio para el glosario e invariantes para domain.md (usuario / `pm`).

## Técnica
- Stack y gestor de paquetes (usuario / `arquitecto`). Al definirlo, añadir a AGENTS.md la línea de stack con los comandos de test y typecheck.
- ¿Tiene interfaz? Si sí, crear DESIGN.md y enlazarlo en AGENTS.md, development-guide.md y la skill de verificación.
- ¿Usa React? Si sí, añadir React Doctor a AGENTS.md y a la skill de verificación.
- ¿Usa GitHub Actions? Si sí, crear `.github/paths-filter.yml`.
- Regla invariante crítica (aislamiento de datos, autorización) y regla de validación de entradas, errores y logs para AGENTS.md.
- Confirmar o ajustar la propuesta de CODING_STANDARDS.md y las herramientas de prueba de integración.
- Componentes, límites y restricciones de la arquitectura (`arquitecto`).
- No hay pruebas todavía: completar el mapa de cobertura de verify-buffalo-gym y el comando para ejecutar un archivo de prueba.

## Operación
- Comandos de instalación, arranque y pruebas.
- Destino de despliegue, comprobaciones previas, respaldos y restauración.

## Dudas consolidadas (2026-12-05, parada ✅requisitos)
Cada una tiene un valor por defecto, que se asume mientras no haya respuesta. El detalle está en [requisitos](requisitos/buffalo-gym-mvp.md), [arquitectura](architecture.md), [UX](ux/buffalo-gym-mvp.md), [logo](marketing/marca/logo.md) y [RepDB](investigacion/catalogo-repdb.md).

### Deciden el avance
| ID | Pregunta | Por defecto |
|---|---|---|
| Q-01 | ¿Se aprueban los requisitos del MVP? | Sin defecto: requiere ✅requisitos |
| Q-02 | Dirección visual: A Brasa, B Libreta o C Pradera | A, con la tabla de series de B |
| Q-03 | Logo: A Embiste, B Monograma, C Cuernos-barra o D Emblema | A |
| Q-04 | Fuente del catálogo (P-01) | RepDB free, sin publicar los datos en el repo; plan B contenido propio |
| Q-05 | ¿Escribir a support@repdb.co (API propia, offline, corrección de textos, IA)? | Sí, lo envía el usuario; mientras, prototipo local |
| Q-06 | ¿El repo será público? | Sí |
| Q-07 | ¿Comparar con el amigo entra en el MVP? | No, va justo después |
| Q-08 | ¿Registro sin conexión obligatorio? | Sí |
| Q-09 | ¿Quién puede registrarse? | Dueño e invitado, máximo 2 cuentas |
| Q-10 | ¿Subir arquitecto a xhigh para la arquitectura final? | No, high |
| Q-11 | ¿Dependencias dexie, dexie-react-hooks y vite-plugin-pwa? | Sí |
| Q-12 | ¿Sin Electron en el repo? (usar Responsively App y React DevTools aparte) | Sí |
| Q-13 | Hosting: Cloudflare + Render Free + Neon Free (EE. UU.), sin tarjeta | Sí; cerca de 1 min de arranque en frío |
| Q-14 | ¿Commits locales, para tener puntos de retorno y usar worktrees? | No |

### No urgentes
| ID | Pregunta | Por defecto |
|---|---|---|
| Q-15 | ¿Uso no comercial, sin tiendas ni dominio propio? | Sí |
| Q-16 | ¿Bastan imágenes fijas? ¿Cuántos ejercicios? | Sí; mínimo 300 |
| Q-17 | ¿Quién revisa la lista núcleo (unos 60) con vocabulario de Chile? | El usuario |
| Q-18 | ¿Qué teléfonos usan tú y tu amigo? ¿Reloj? | Android o iPhone, sin reloj |
| Q-19 | ¿Hay historial que importar (Hevy, Strong, etc.)? | No |
| Q-20 | ¿Peso corporal o medidas en el MVP? | No; revisar con legal |
| Q-21 | ¿Recuperación de contraseña sin correo? ¿Solo kg? | La restablece el dueño; solo kg |
| Q-22 | ¿El búfalo es un bisonte americano? | Sí |
| Q-23 | ¿Revisión legal de licencias del catálogo y datos personales? | Recomendada antes de publicar o invitar al amigo |

## Catálogo propio (2026-12-06)
- [catalog/own/nombres-ejercicios.csv](../catalog/own/nombres-ejercicios.csv): 285 nombres escritos por Claude, sin copiar de ninguna base. Falta mapear músculos y equipamiento a la taxonomía (`taxonomy.ts`), añadir instrucciones (mínimo 3 pasos) e imágenes, y la revisión del usuario de los nombres y alias chilenos (Q-17).

## Decisiones del usuario para la construcción (2026-12-06)
Sustituyen a las dudas Q-01 a Q-23 de arriba cuando se contradicen. Detalle del plan: el orquestador (olas 0 a 9, hitos M0, M1, M2).

| ID | Decisión |
|---|---|
| D-1 | ✅arquitectura dada, incluido el esquema inicial solo en la base local, con AQ-01 a AQ-25 por defecto |
| D-1b | Permiso para construir la primera versión completa del producto (MVP) |
| D-E | Electron: mejora inmediatamente posterior al MVP; se deja en la planificación como Must de la fase siguiente (paso 24) para empezar la conversión al terminar M2 |
| D-F | Tipografías Barlow servidas desde la propia app (`@fontsource`, licencia OFL) |
| D-2 | `legal` entra ahora (paso 11c); sus textos pasan por revisión humana antes de invitar a una persona real |
| D-3 | Dependencias complementarias aprobadas (Tailwind, Base UI, Testcontainers, jsdom, etc.) |
| D-4 | Auditorías 18, 20 y 21 en paralelo |
| D-5 | Paso 19 (hosting preparado, sin desplegar) adelantado, con esfuerzo high por la regla de producción |
| D-6 | No se difiere nada: tema oscuro, claro y «seguir al sistema» desde el inicio (`user_settings.theme` admite `dark`, `light` y `system`); la CLI de restablecer contraseña del dueño entra para poder probarla |
| D-7 | `reviewer` revisa cada PR de 14, 15a, 15b y 15e, además de la revisión final |
| D-8 | Los agentes pueden hacer commits en su propia rama `feature/*`; push, PR y merge los hace la sesión principal |
