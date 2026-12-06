# Tareas: buffalo-gym-mvp

Objetivo: entregar el MVP de Buffalo Gym, sin desplegar. Requisitos: `docs/requisitos/buffalo-gym-mvp.md` (Aprobado, 2026-12-06).
Terminado (feature): tests en verde, revisión aprobada y docs actualizadas.
Estados: `pendiente`, `en curso`, `bloqueada`, `hecha`. Estimaciones cualitativas: S, M, L (sin horas).

## Estado al 2026-12-06

- Hecho: pasos 0 a 9; parada 1 (✅requisitos con cambios).
- En curso (en paralelo): 10 (`arquitecto`, xhigh por delegación del usuario) y 11 (`ux`, dirección A, logo C).
- Bloqueado: nada.
- Siguiente: parada 2 (✅arquitectura), luego 12 y el desarrollo (13 en adelante).
- Cambio de alcance: el MVP creció (CA-43 a CA-82, HU-14 a HU-20); el plan se amplía abajo con los pasos 11b, 11c, 14b, 15a-15e, 16a-16d y 24.

## Pasos

Rama: gitflow (`main`, `develop`, `feature/*`). Commits en ramas `feature/*` con conventional commits; nunca commit directo a `develop` ni `main`. Los commits y merges los confirma el usuario.

| # | Agente | Paso | Tam. | Rama | Depende de | Aprobación previa | Estado | Último cambio |
|---|---|---|---|---|---|---|---|---|
| 0 | sesión principal | Instalar skill `ui-mockups`, clonar munch-mate y openGym en scratchpad, crear `.gitignore` | - | main (bf5e3db) | - | - | hecha | 2026-12-05 |
| 1 | scrum | Crear este archivo | - | - | 0 | - | hecha | 2026-12-05 |
| 2 | investigador | Funciones de openGym | - | - | 0 | - | hecha | 2026-12-05 |
| 3 | investigador | Contenido de ejercicios y licencias | - | - | - | - | hecha | 2026-12-05 |
| 4 | investigador | Stack de Munch Mate/Electron y hosting gratuito | - | - | 0 | - | hecha | 2026-12-05 |
| 5 | marketing | Logo (provisional) | - | - | - | - | hecha | 2026-12-05 |
| 6 | pm | Requisitos del MVP (borrador) | - | - | 2, 3 | - | hecha | 2026-12-05 |
| 7 | arquitecto | Arquitectura PROVISIONAL | - | - | 4, 6 | - | hecha | 2026-12-05 |
| 8 | ux | Flujos y 3 maquetas con `ui-mockups` | - | - | 5, 6 | - | hecha | 2026-12-05 |
| | **PARADA 1** | ✅requisitos, dirección visual A y logo C | - | - | 7, 8 | usuario | hecha | 2026-12-06 |
| 9 | scrum | Actualizar este archivo | S | - | PARADA 1 | ✅requisitos | hecha | 2026-12-06 |
| 10 | arquitecto (xhigh, delegado por el usuario) | Arquitectura final con esquema inicial; revisar ADR 0002, 0003, 0005, 0006, 0007 con las decisiones nuevas | L | `feature/requirements-and-architecture` | 9 | ✅requisitos | en curso | 2026-12-06 |
| 11 | ux | Sistema de diseño (dirección A, logo C) y flujos nuevos (comparación, unidades, dispositivos, admin) | L | `feature/requirements-and-architecture` | 9 | ✅requisitos, dirección y logo | en curso | 2026-12-06 |
| 11b | redactor-ux | Textos es-CL de los flujos nuevos | S | `feature/requirements-and-architecture` | 11 | - | pendiente | 2026-12-06 |
| 11c | legal (propuesto) | Términos, aviso de privacidad, consentimiento de comparación, mayores de 18 (Ley 19.628 y 21.719); revisión humana obligatoria | M | `feature/legal-texts` | 9 | aprobación del usuario para incluir `legal` | pendiente | 2026-12-06 |
| | **PARADA 2** | ✅arquitectura (incluye esquema inicial) | - | - | 10, 11 | usuario | pendiente | 2026-12-06 |
| 12 | scrum | Actualizar este archivo | S | - | PARADA 2 | ✅arquitectura | pendiente | 2026-12-06 |
| 13 | devops | Monorepo (incluye `apps/desktop` vacío o reservado), Postgres local, convenciones gitflow y commits | M | `feature/monorepo-local` | 12 | ✅arquitectura | pendiente | 2026-12-06 |
| 14 | dba | Esquema y migraciones iniciales | M | `feature/db-schema` | 13 | ✅arquitectura | pendiente | 2026-12-06 |
| 14b | backend | Importador del catálogo propio (`catalog/own/nombres-ejercicios.csv`, 285 nombres; CAT-01 a CAT-09, CA-74) | S | `feature/catalog-importer` | 14 | - | pendiente | 2026-12-06 |
| 15a | backend | Cuentas, invitaciones, roles, administración (tope, restablecer contraseña, desactivar), límites de abuso, aceptación de términos | L | `feature/auth-invitations-admin` | 14, 11c | - | pendiente | 2026-12-06 |
| 15b | backend | Catálogo y personalización, rutinas, sesión, historial, exportar y borrar | L | `feature/api-core` | 14b, 15a | - | pendiente | 2026-12-06 |
| 15c | backend | Unidades kg/lb (almacenamiento canónico, conversión, incrementos) | S | `feature/units` | 15b | - | pendiente | 2026-12-06 |
| 15d | backend | Dispositivos y sincronización por dispositivo | M | `feature/devices-sync` | 15b | - | pendiente | 2026-12-06 |
| 15e | backend | Conexiones y comparación con consentimiento revocable (récords y constancia) | M | `feature/comparison` | 15b, 11c | - | pendiente | 2026-12-06 |
| 16a | frontend | PWA base: shell, instalación, cuentas, administración, términos | L | `feature/pwa-shell-auth` | 11, 11b, 15a | - | pendiente | 2026-12-06 |
| 16b | frontend | Catálogo, personalización, rutinas y sesión con almacenamiento local (sin conexión) | L | `feature/pwa-catalog-session` | 16a, 15b | - | pendiente | 2026-12-06 |
| 16c | frontend | Unidades, reconocimiento de dispositivo, guía de instalación, historial, exportar y borrar | M | `feature/pwa-units-devices-history` | 16b, 15c, 15d | - | pendiente | 2026-12-06 |
| 16d | frontend | Conexiones y comparación | M | `feature/pwa-comparison` | 16b, 15e | - | pendiente | 2026-12-06 |
| 17 | qa | Tests del MVP | L | `feature/mvp-tests` | 16c, 16d | - | pendiente | 2026-12-06 |
| 18 | accesibilidad | Auditoría WCAG 2.2 AA | S | - (solo lectura) | 17 | - | pendiente | 2026-12-06 |
| 19 | devops (esfuerzo high) | Preparar hosting, sin desplegar | M | `feature/hosting-prep` | 18 | - | pendiente | 2026-12-06 |
| 20 | reviewer | Revisión de código | M | - (solo lectura) | 19 | - | pendiente | 2026-12-06 |
| 21 | seguridad | Auditoría de seguridad | M | - (solo lectura) | 20 | - | pendiente | 2026-12-06 |
| 22 | documentador | Documentación (ver extensión de zona) | S | `feature/docs-mvp` | 21 | - | pendiente | 2026-12-06 |
| 23 | scrum | Cierre de estado | S | - | 22 | - | pendiente | 2026-12-06 |
| 24 | frontend, devops | App de escritorio con Electron (`apps/desktop`, HU-20, Should): fase aparte tras el MVP | M | `feature/desktop-electron` | 23, P-26 | decisión de prioridad del usuario | bloqueada | 2026-12-06 |

✅producción: fuera de alcance; no se despliega.

## Decisiones del usuario (2026-12-06)

Dirección visual A, logo C. Catálogo: primero nombres (285 propios en `catalog/own/nombres-ejercicios.csv`), imágenes después (fase 2). Repositorio público. Comparar con amigos en el MVP. Unos 10 usuarios. kg y lb. Android e iPhone con distinción de dispositivo. Electron incluido como Should (`apps/desktop`). Gitflow y conventional commits. Primer commit en `main` hecho (bf5e3db); `develop` creada.

## Decisiones pendientes del usuario

Todas con valor por defecto asumido; se confirman sin urgencia (ver requisitos).

| ID | Pregunta | Valor asumido | Afecta a |
|---|---|---|---|
| P-24 | ¿Fichas con instrucciones en el MVP? | No; van en la fase 2 | 14b, 16b |
| P-25 | Imágenes de la fase 2: RepDB (consultar licencia a support@repdb.co) o SVG propios | Decidir antes de la fase 2; ilustración genérica por grupo muscular mientras tanto | fase 2 |
| P-26 | Electron: Should o Must | Should, después del MVP | 24 |
| P-27 | Qué se compara | Récords y constancia; sin peso corporal ni notas | 15e, 16d |
| P-28 | Menores entre invitados | No; la invitación declara mayoría de 18; revisar con legal | 11c, 15a |
| - | Incluir `legal` en el plan (agente de negocio, no está en el flujo por defecto) | Se propone en 11c; sin OK del usuario queda `pendiente` | 11c, 15a, 15e |

## Criterio de terminado por paso

[Supuesto: criterios y comprobaciones propuestos por scrum; los comandos se fijan cuando exista el stack (pasos 10 y 13).]

| # | Zona o archivos | Terminado cuando | Verificación |
|---|---|---|---|
| 0 | skills, scratchpad, `.gitignore` | Skill instalada, repos clonados, `.gitignore` creado | Informado por la sesión principal; scrum no lo comprobó por separado |
| 1, 9, 12, 23 | `docs/tareas/` | Estados reflejan la evidencia recibida | Leer este archivo |
| 2-4 | entrega del `investigador` | Hallazgos con fuentes; en 3, licencia de cada fuente | Revisar fuentes citadas |
| 5 | entrega de `marketing` | Logo disponible | Abrir los archivos |
| 6 | `docs/requisitos/` | Alcance MVP y criterios de aceptación | Estado «Aprobado» |
| 7, 10 | `docs/architecture.md` o `docs/ARQUITECTURA.md`, `docs/adr/` | 10: arquitectura final con esquema inicial, sin marca PROVISIONAL | Revisión del usuario en la parada 2 |
| 8, 11, 11b | entrega de `ux` y `redactor-ux` | Sistema de diseño y flujos según dirección A y logo C; textos es-CL | Revisión del usuario en la parada 2 |
| 11c | textos legales | Términos, privacidad y consentimiento redactados | Revisión humana (obligatoria) |
| 13 | monorepo y entorno local | Instalación y Postgres local arrancan | Comando de arranque definido en el paso |
| 14 | esquema y migraciones | Migraciones aplican sobre una base local vacía | Comando de migración |
| 14b | importador | Cargan los 285 nombres sin duplicados ni errores (CA-74) | Comando del importador y conteo |
| 15a-15e | backend | Contratos y CA correspondientes implementados | Tests y typecheck del backend |
| 16a-16d | frontend | Flujos aprobados implementados como PWA | Build, tests y typecheck del frontend |
| 17 | tests | Suite en verde | Comando de tests, con salida real |
| 18, 20, 21 | solo lectura | Sin hallazgos bloqueantes, críticos ni altos abiertos | Informe del agente |
| 19 | configuración de hosting | Configuración preparada, nada desplegado | Validación local |
| 22 | docs | Docs coherentes con el código | Skill `verify-buffalo-gym` |
| 24 | `apps/desktop` | Ventana de escritorio abre la PWA sin perder funciones | Comando de arranque de Electron |

Si 18, 20 o 21 piden cambios, vuelven al agente de desarrollo y se repite la verificación.

## Orden y paralelismo

- 10 y 11 en paralelo (zonas disjuntas: arquitectura y diseño). 11c puede ir en paralelo con ambos.
- 13, 14, 14b y 15a a 15e en serie: comparten la zona de backend y de esquema. 15c, 15d y 15e podrían ir en paralelo solo con worktrees en `.worktrees/` y tras 15b; por defecto, en serie.
- 16a a 16d en serie en el mismo frontend; 16a puede empezar cuando 15a esté lista.
- 17 en adelante en serie, para verificar sobre un estado estable.
- Solape a vigilar: 15b toca tablas de 14; cualquier cambio de esquema posterior vuelve a `dba` y requiere punto de control.
- Cada rama `feature/*` se integra a `develop` por PR, a decisión del usuario.

## Decisiones por defecto

- Sustituye la regla anterior «sin commits ni worktrees»: ahora hay commits en ramas `feature/*` (gitflow); worktrees solo si hay paralelo de código.
- `arquitecto` en xhigh solo en el paso 10, por delegación del usuario; el resto, high.
- Paso 19 (`devops`) en esfuerzo high.
- Extensión de zona de `documentador` en el paso 22: `AGENTS.md`, `GLOSSARY.md`, `CODING_STANDARDS.md`, `DESIGN.md`, `NOTICE.md` y la skill `verify-buffalo-gym`.
- Estimaciones S/M/L son del scrum, cualitativas y sujetas a lo que decida el arquitecto en el paso 10.

## Riesgos

- Alcance mayor: 15a y 15b son L; un retraso ahí mueve todo el frontend.
- Datos de terceros y repositorio público: no subir secretos ni datos reales (`legal` y `seguridad` lo revisan).
- Hosting gratuito con unas 10 cuentas: límites de abuso (15a) y primer acceso lento (P-15).
- `docs/pending.md` mantiene abiertos propósito, stack y comandos hasta cerrar el paso 10.
- Los nombres de rama son propuestos; el arquitecto o el usuario pueden ajustarlos.
