# Tareas: buffalo-gym-mvp

Objetivo: entregar el MVP de Buffalo Gym, sin desplegar. Requisitos: `docs/requisitos/buffalo-gym-mvp.md` (Aprobado, 2026-12-06). Arquitectura: `docs/architecture.md` y ADR (Aprobada, 2026-12-06).
Terminado (feature): tests en verde, revisión aprobada y docs actualizadas.
Estados: `pendiente`, `listo para iniciar`, `en curso`, `bloqueada`, `hecha`. Tamaños cualitativos S, M, L (sin horas).

## Estado al 2026-12-08 (`develop` en 89df791)

**M2 alcanzado.** Todo el MVP está fusionado en `develop` con CI verde. No se ha desplegado nada (✅producción pendiente).

- Hecho: pasos 0 a 23, PARADA 1 y 2, Olas 1 a 9. PR: Olas 1-3 (#2 a #11); 15b (#16); 16b (#17, M0); 15e (#18); board (#19); 16c (#20, M1); 16d (#21); fix deadlock sync push vs `DELETE /me` (#22); 17a (#23); textos finales (#24); fixes API y web del MVP (#25, #26); 17b (#27, E2E completos).
- Auditorías 18, 20 y 21 hechas y corregidas: infra (#28: TLS verify-full, restore, cuota de Workers); API (#29: frenos de clave S-01/S-02/S-06, topes de volumen S-03, limitador IPv6 S-08, entorno de producción S-09, logs S-11, nosniff); ADR 0013 (#30); migración 0003 contador de sync por usuario S-04 (#31); web de 18/20/21 (#32: aislamiento entre cuentas, integridad de datos, WCAG 2.2 AA, cabeceras); restore por usuario (#33); reset de clave exige clave del dueño S-07 (#34 API, #36 web); aislamiento del cursor y tope de `POST /connections` S-15 (#35).
- Paso 22 (documentación y README): #37.
- En curso: nada. Bloqueado: nada.
- Siguiente fase (post-M2): paso 24 Electron (`apps/desktop`, ADR 0008) y los paquetes de `docs/investigacion/funciones-app-fitness.md`, primero «Esencial de gimnasio» y «Constancia», cada uno con `pm` y su ✅requisitos propio.
- La ficha visual de ejercicios va antes de Electron (D-FV-13): ver [tablero ficha-visual-ejercicios](ficha-visual-ejercicios.md).

### Pendientes (usuario o fase siguiente)

- Revisión humana de textos legales (CA-85) antes de invitar a personas reales.
- Pruebas manuales en Android e iPhone (CA-01, CA-02).
- Decisión sobre la cuota de Workers.
- Cifrado de respaldos.
- 4 vulnerabilidades moderadas de desarrollo (minimatch/glob): override propuesto, requiere aprobación.
- Lápidas sin tope.
- Activar el escaneo de secretos en GitHub.
- `DEFAULT_MAX_ACCOUNTS=10` frente a Q-09.
- Catálogo de 285 ejercicios frente al mínimo de 300 (Q-16).
- ✅producción antes de aplicar la migración 0003 o desplegar.
- Deuda de docs: ADR 0006 línea ~145 (`setval`, sustituido por el ADR 0013) y `CODING_STANDARDS.md` como «propuesta pendiente».
- Chunk de web mayor de 500 kB.
- Heredado: lista núcleo y tipos de registro dudosos del catálogo (`catalog/own/overrides.csv`).

Hitos: M0 (16b), M1 (16c) y M2 (23) alcanzados. Absorbidos: 15c y 15d dentro de 14, 14a, 15a y 15b.

## Reglas de ejecución

- Gitflow: ramas `feature/*` desde `develop`; conventional commits. Cada paso en su worktree `.worktrees/<agente>-<paso>` (D-8).
- D-8: los agentes commitean en su rama `feature/*`; push, PR y merge los hace la sesión principal, con OK del usuario por ola.
- Paralelo solo con zonas de escritura disjuntas (ver «Solapes»).
- No se marca «hecha» sin evidencia de verificación entregada por la sesión principal.
- ✅producción: no aplica (no se despliega).

## Pasos

Aprobación: «✅arq» = ✅arquitectura (dada 2026-12-06). «Rev.» = además del reviewer final, `reviewer` revisa el PR (D-7).

| # | Agente | Paso | Rama | Worktree | Ola | Depende de | Aprobación | Estado | Tam. |
|---|---|---|---|---|---|---|---|---|---|
| 0 | sesión principal | Instalar `ui-mockups`, clonar referencias, `.gitignore`; aprobar arquitectura | main | - | - | - | - | hecha | S |
| 1 | scrum | Crear este archivo | - | - | - | 0 | - | hecha | S |
| 2 | investigador | Funciones de openGym | - | - | - | 0 | - | hecha | S |
| 3 | investigador | Contenido de ejercicios y licencias | - | - | - | - | - | hecha | S |
| 4 | investigador | Stack de Munch Mate/Electron y hosting gratuito | - | - | - | 0 | - | hecha | S |
| 5 | marketing | Logo (provisional) | - | - | - | - | - | hecha | S |
| 6 | pm | Requisitos del MVP | - | - | - | 2, 3 | - | hecha | M |
| 7 | arquitecto | Arquitectura provisional | - | - | - | 4, 6 | - | hecha | M |
| 8 | ux | Flujos y 3 maquetas | - | - | - | 5, 6 | - | hecha | M |
| - | PARADA 1 | ✅requisitos, dirección A, logo C | - | - | - | 7, 8 | usuario | hecha | - |
| 9 | scrum | Actualizar este archivo | - | - | - | PARADA 1 | ✅req | hecha | S |
| 10 | arquitecto (xhigh) | Arquitectura final, esquema inicial, ADR | feature/requirements-and-architecture | - | - | 9 | ✅req | hecha | L |
| 11 | ux | Sistema de diseño Brasa y prototipo navegable | feature/requirements-and-architecture | - | - | 9 | ✅req | hecha | L |
| - | PARADA 2 | ✅arquitectura (architecture.md y ADR; esquema solo en local) | - | - | - | 10, 11 | usuario | hecha | - |
| 12 | scrum | Plan de construcción en olas (este archivo) | - | - | - | PARADA 2 | ✅arq | hecha | S |
| 13 | devops | Monorepo con TODAS las deps del MVP, scripts raíz, compose con puertos configurables, CI, higiene, esqueletos con `/api/healthz` | feature/monorepo-local | .worktrees/devops-13 | 1 | 12 | ✅arq | hecha | M |
| 11b | redactor-ux | Textos es-CL de claves `data-key` y códigos de error | feature/ux-texts | .worktrees/redactor-ux-11b | 1 | 11 | - | hecha | S |
| 11d | ux | 8 ilustraciones por `body_part`, Mi gimnasio, editar dispositivo, borrar cuenta con contraseña, deshacer eliminar rutina, favicon C-16, tema sistema | feature/ux-mvp-gaps | .worktrees/ux-11d | 1 | 11 | - | hecha | M |
| 11c | legal | Términos, privacidad, consentimiento de comparar, mayoría de edad (Ley 19.628 y 21.719); revisión humana obligatoria | feature/legal-texts | .worktrees/legal-11c | 1 | 12 | D-2 | hecha | M |
| 14 | dba | `0001_init.sql` con 22 tablas y migraciones; Rev. | feature/db-schema | .worktrees/dba-14 | 2 | 13 | ✅arq; punto de control de esquema | hecha | M |
| 14a | backend | `packages/shared` (contratos, esquemas compartidos) | feature/shared-contracts | .worktrees/backend-14a | 2 | 13 | - | hecha | M |
| 14b | backend | Importador del catálogo propio (285 nombres; CAT-01 a CAT-09, CA-74) | feature/catalog-importer | .worktrees/backend-14b | 3 | 14, 14a | - | hecha | S |
| 15a | backend | Cuentas, invitaciones, roles, administración, CLI reset-password del dueño, límites de abuso, aceptación de términos; Rev. | feature/auth-invitations-admin | .worktrees/backend-15a | 3 | 14, 14a, 11c | - | hecha | L |
| 16a | frontend | PWA base: shell, instalación, cuentas, tema dark/light/system, administración, términos (fase 1 sin API; cierre en Ola 4 contra 15a) | feature/pwa-shell-auth | .worktrees/frontend-16a | 3-4 | 11b, 11d, 14a, (cierre: 15a) | - | hecha (cierre contra 15a fusionado) | L |
| 19 | devops (high) | Preparar hosting, sin desplegar (adelantado, D-5) | feature/hosting-prep | .worktrees/devops-19 | 3 | 13 | D-5 | hecha | M |
| 15b | backend | Catálogo y personalización, rutinas, sesión, historial, unidades kg/lb, dispositivos y sync, exportar y borrar, `GET /catalog`, `/devices` (GET, PATCH, DELETE), validar invitación antes de registrar y código recortado en `GET /invitations`; Rev. | feature/sync-api | .worktrees/backend-15b | 4 | 14b, 15a | - | hecha (PR #16) | L |
| 16b | frontend | Catálogo, personalización, rutinas y sesión con almacenamiento local (M0 al terminar) | feature/pwa-catalog-session | .worktrees/frontend-16b | 4-5 | 16a (cerrada), 15b (contratos) | - | hecha (PR #17, M0) | L |
| 15e | backend | Conexiones y comparación con consentimiento revocable (récords y constancia); Rev. | feature/comparison | .worktrees/backend-15e | 5 | 15b, 11c | - | hecha (PR #18) | M |
| 16c | frontend | Unidades, dispositivos, Mi gimnasio, guía de instalación, historial, exportar, borrar cuenta (M1) | feature/pwa-sync-devices-account | .worktrees/frontend-16c | 6 | 16b, 15b | - | hecha (PR #20, M1) | M |
| 16d | frontend | Conexiones y comparación | feature/pwa-comparison | .worktrees/frontend-16d | 6 | 16b, 15e | - | hecha (PR #21) | M |
| 17a | qa | Tests del MVP, parte 1 (empieza con 16c en `develop`) | feature/mvp-tests | .worktrees/qa-17a | 6 | 16c | - | hecha (PR #23; textos finales #24; fixes #25, #26) | M |
| 17b | qa | Tests del MVP, parte 2 (comparación y E2E completos) | feature/mvp-tests | .worktrees/qa-17b | 7 | 17a, 16d | - | hecha (PR #27) | M |
| 18 | accesibilidad | Auditoría WCAG 2.2 AA (solo lectura) | - | - | 8 | 17b | - | hecha (correcciones en PR #32) | S |
| 20 | reviewer | Revisión final de código (solo lectura) | - | - | 8 | 17b | - | hecha (correcciones en PR #32) | M |
| 21 | seguridad | Auditoría de seguridad (solo lectura) | - | - | 8 | 17b | - | hecha (correcciones en PR #28 a #31, #33 a #36) | M |
| F | agentes de desarrollo | Correcciones de 18, 20, 21 | feature/fix-<tema> | .worktrees/<agente>-F | 8 | 18, 20, 21 | - | hecha (PR #28 a #36) | M |
| S | backend, web | Pasos adicionales de seguridad: S-04 contador de sync por usuario (migración 0003, ADR 0013; #30, #31), S-07 reset de clave exige clave del dueño (#34 API, #36 web), S-15 aislamiento del cursor y tope de `POST /connections` (#35). Migración 0003 pendiente de ✅producción | feature/fix-<tema> | - | 8 | 21 | punto de control de esquema (0003) | hecha (PR #30, #31, #34, #35, #36) | M |
| 22 | documentador | Documentación | feature/docs-mvp | .worktrees/documentador-22 | 9 | F | - | hecha (PR #37) | S |
| 23 | scrum | Cierre de estado (M2) | chore/board-m2 | .worktrees/scrum-23 | 9 | 22 | - | hecha (M2) | S |
| 24 | frontend, devops | Electron (`apps/desktop`, ADR 0008): Must de la fase inmediatamente posterior a M2 | feature/desktop-electron | .worktrees/<agente>-24 | post-M2 | 23 | usuario inicia la fase | pendiente | M |

## Olas

| Ola | Pasos | Notas |
|---|---|---|
| 1 | 13 ∥ 11b ∥ 11d ∥ 11c | Zonas disjuntas: monorepo, textos, diseño, legal |
| 2 | 14 ∥ 14a | Esquema (`db`) y `packages/shared`; reviewer revisa PR de 14 |
| 3 | 14b ∥ 15a ∥ 16a (fase 1) ∥ 19 | 15a con revisión del reviewer |
| 4 | 15b ∥ cierre de 16a, luego 16b | 15b con revisión del reviewer; M0 al terminar 16b |
| 5 | 15e ∥ 16b | 15e con revisión del reviewer |
| 6 | 16c (M1) ∥ 16d; 17a al estar 16c en `develop` | |
| 7 | 17b | |
| 8 | 18 ∥ 20 ∥ 21, luego F | D-4: auditorías en paralelo |
| 9 | 22, 23 (M2) | |
| Post-M2 | 24 Electron; paquetes de `docs/investigacion/funciones-app-fitness.md` | Primero «Esencial de gimnasio» y «Constancia», con `pm` y ✅requisitos propio |

## Puntos de control (paran la ejecución)

1. Merge a `develop` de cada ola: OK del usuario.
2. Cambios de esquema tras 14 (vuelven a `dba`).
3. Dependencias nuevas fuera de las instaladas en 13.
4. Antes de invitar a una persona real: textos de 11c revisados por humano.
5. Pruebas manuales en Android e iPhone (CA-01, CA-02), antes de cerrar M1/M2.
6. ✅producción: no aplica.

## Decisiones del usuario

Anteriores (2026-12-06): dirección visual A, logo C; catálogo con 285 nombres propios primero, imágenes en fase 2; repositorio público; comparar con amigos en el MVP; unos 10 usuarios; kg y lb; Android e iPhone con distinción de dispositivo; gitflow y conventional commits (primer commit `bf5e3db`, `develop` creada).

Nuevas (2026-12-06):

| ID | Decisión |
|---|---|
| ✅arq | Arquitectura y ADR aprobados; esquema inicial solo en local. Permiso para construir el MVP |
| D-2 | `legal` entra ahora (11c) |
| D-3 | Dependencias complementarias aprobadas (todas se instalan en 13) |
| D-4 | Auditorías 18, 20 y 21 en paralelo |
| D-5 | Paso 19 adelantado (Ola 3), esfuerzo high, sin desplegar |
| D-6 | No se difiere nada: tema dark/light/system desde el inicio; CLI reset-password del dueño incluida (15a) |
| D-7 | `reviewer` revisa cada PR de 14, 15a, 15b y 15e, además de la revisión final (20) |
| D-8 | Los agentes commitean en su rama `feature/*`; push, PR y merge los hace la sesión principal |
| D-9 | Electron (24) sube a Must, planificado tras M2 |

## Decisiones pendientes (valor asumido)

| ID | Pregunta | Valor asumido | Afecta a |
|---|---|---|---|
| P-24 | ¿Fichas con instrucciones en el MVP? | No; fase 2 | 14b, 16b |
| P-25 | Imágenes fase 2: RepDB (licencia) o SVG propios | Decidir antes de fase 2; ilustración por `body_part` (11d) mientras tanto | fase 2 |
| P-26 | Electron: Should o Must | Resuelta: Must tras M2 (D-9) | 24 |
| P-27 | Qué se compara | Récords y constancia; sin peso corporal ni notas | 15e, 16d |
| P-28 | Menores entre invitados | No; la invitación declara mayoría de 18; revisa humano con 11c | 11c, 15a |

## Criterio de terminado por paso

[Supuesto: propuestos por scrum; los comandos exactos los fija el paso 13 y `verify-buffalo-gym`.]

| # | Terminado cuando | Verificación |
|---|---|---|
| 13 | Instalación, Postgres local por compose (puertos configurables), CI y `/api/healthz` de los esqueletos arrancan | Comandos raíz definidos en el paso, con salida real |
| 11b, 11d | Textos es-CL y diseño de huecos entregados según dirección A y logo C | Revisión del usuario |
| 11c | Términos, privacidad, consentimiento y mayoría de edad redactados | Revisión humana (obligatoria) |
| 14 | `0001_init.sql` (22 tablas) aplica sobre base local vacía; reviewer aprueba PR | Comando de migración |
| 14a | Contratos compartidos compilan y los consumen backend y frontend | Typecheck y build |
| 14b | Cargan los 285 nombres sin duplicados ni errores (CA-74) | Importador y conteo |
| 15a, 15b, 15e | CA correspondientes implementados; reviewer aprueba el PR | Tests y typecheck del backend |
| 16a-16d | Flujos aprobados implementados como PWA | Build, tests y typecheck del frontend |
| 17a, 17b | Suite en verde | Comando de tests, salida real |
| 18, 20, 21 | Sin hallazgos bloqueantes, críticos ni altos abiertos | Informe del agente |
| 19 | Configuración de hosting preparada, nada desplegado | Validación local |
| 22 | Docs coherentes con el código | Skill `verify-buffalo-gym` |
| 24 | Ventana de escritorio abre la PWA sin perder funciones | Comando de arranque de Electron |

Si 18, 20 o 21 piden cambios, vuelven al agente de desarrollo (F) y se repite la verificación.

## Solapes de zona a vigilar

- 14 y 14a vs 13: ambos parten del monorepo de 13; no empezar antes de su merge a `develop`.
- 15a, 15b, 15e (backend) comparten rutas y esquema; por eso van en olas distintas. 14b y 15a en Ola 3 deben tocar carpetas distintas (importador vs auth).
- 16a, 16b, 16c, 16d comparten `apps/web`; 16b corre en la Ola 5 junto con 15e (zonas distintas) y 16c con 16d (rutas distintas): acordar carpetas por pantalla antes de lanzar.
- 17a y 17b comparten la rama `feature/mvp-tests`; 17b parte de 17a ya integrada.
- Cualquier cambio de esquema posterior a 14 vuelve a `dba` y requiere punto de control.

## Decisiones por defecto y supuestos

- Zona de `documentador` en 22: `AGENTS.md`, `GLOSSARY.md`, `CODING_STANDARDS.md`, `DESIGN.md`, `NOTICE.md` y la skill `verify-buffalo-gym`.
- `arquitecto` en high salvo xhigh en el paso 10 (hecho).
- [Supuesto] 17b usa la misma rama que 17a, tras integrar 17a.
- [Supuesto] 16b arranca en Ola 4 sobre los contratos de 14a y 15b en curso; si 15b cambia contratos, se coordina por `packages/shared`.
- [Supuesto] 11d no bloquea 13 ni 14; sí a 16a (ilustraciones, tema sistema y favicon).
- [Supuesto] La CLI reset-password del dueño vive en 15a y se cubre en 17a.
- [Supuesto] Nombres de rama y worktree según el encargo; el usuario puede ajustarlos.

## Riesgos

- 15a y 15b son L y están en el camino crítico; un retraso mueve todo el frontend.
- 16b depende de contratos aún en construcción (15b): riesgo de retrabajo.
- Textos legales sin revisión humana no pueden usarse con personas reales.
- Repositorio público: sin secretos ni datos reales; `seguridad` lo revisa en 21.
- Hosting gratuito con unas 10 cuentas: límites de abuso (15a) y primer acceso lento (P-15).
- `docs/pending.md` mantiene abiertos propósito, stack y comandos hasta que 13 los fije.
- Pruebas manuales en Android e iPhone requieren dispositivos reales del usuario.
- (a) Deadlock preexistente entre sync push y `DELETE /me` (`sync/push.ts:116` vs `auth/me.ts`): tarea para `backend`, aplicando la regla de orden de candados de `apps/api/src/admin/connections.ts`.
- (b) 62 textos provisionales de 16b (`redactor-ux`) y auditoría de accesibilidad de ficha y sesión (`accesibilidad`, antes o dentro de 18).
- (c) Tests de componentes web sensibles a la carga: vigilar intermitencias (`qa`, 17a).
- (d) `docs/architecture.md` marca el ADR 0009 como «Propuesto» y el ADR dice «Aprobado»; además precisar en el ADR 0009 el filtro de ocultos en constancia (`arquitecto`).
- (e) Resuelto: el contador de sync es por usuario (ADR 0013, migración 0003, #31) y el restore es por usuario (#33); ya no se usa `setval` de `change_seq`. Queda la deuda de docs en ADR 0006 línea ~145.
- (f) Riesgos abiertos tras M2: ver «Pendientes» en el estado (legales, pruebas en dispositivos, ✅producción de la migración 0003, cuota de Workers).

## Historial

- 2026-12-05: pasos 0 a 8.
- 2026-12-06: PARADA 1; paso 9; pasos 10 y 11 hechos; PARADA 2 (✅arquitectura); paso 12: plan reescrito en 9 olas, 15c/15d absorbidos, 11d y 17a/17b añadidos, 19 adelantado, Electron a Must post-M2.
- 2026-12-06 (tarde): Olas 1 a 3 fusionadas (PR #2 a #11). Decisión del usuario: la CLI del dueño pide la clave por stdin (el ADR 0005 manda sobre CA-83); `/devices` pasa de 15a a 15b.
- 2026-12-07: 15b (PR #16), 16b (PR #17, M0) y 15e (PR #18) hechas y fusionadas; 16c en curso; 16d desbloqueado; riesgos (a) a (e) añadidos.
- 2026-12-08: 16c (#20, M1), 16d (#21), 17a (#23), 17b (#27), auditorías 18, 20 y 21 con sus correcciones (#28 a #36), documentación (#37) y paso 23: M2 alcanzado. Pendientes y siguiente fase (24 Electron, paquetes de funciones) en «Estado».
