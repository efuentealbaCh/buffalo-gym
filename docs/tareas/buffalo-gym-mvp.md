# Tareas: buffalo-gym-mvp

Objetivo: entregar el MVP de Buffalo Gym, sin desplegar.
Terminado (feature): tests en verde, revisión aprobada y docs actualizadas.
Estados: `pendiente`, `en curso`, `bloqueada`, `hecha`.

## Pasos

| # | Agente | Paso | Depende de | Aprobación previa | Estado | Último cambio |
|---|---|---|---|---|---|---|
| 0 | sesión principal | Instalar skill `ui-mockups` en las dos cuentas, clonar munch-mate y openGym en scratchpad, crear `.gitignore` | - | - | hecha | 2026-12-05 |
| 1 | scrum | Crear este archivo | 0 | - | hecha | 2026-12-05 |
| 2 | investigador | Funciones de openGym | 0 | - | hecha | 2026-12-05 |
| 3 | investigador | Contenido de ejercicios y licencias | - | - | hecha | 2026-12-05 |
| 4 | investigador | Stack de Munch Mate/Electron y hosting gratuito | 0 | - | hecha | 2026-12-05 |
| 5 | marketing | Logo (provisional) | - | - | hecha | 2026-12-05 |
| 6 | pm | Requisitos del MVP (borrador) | 2, 3 | - | hecha | 2026-12-05 |
| 7 | arquitecto | Arquitectura PROVISIONAL | 4, 6 | - | hecha | 2026-12-05 |
| 8 | ux | Flujos y 3 maquetas con `ui-mockups` | 5, 6 | - | hecha | 2026-12-05 |
| | **PARADA** | ✅requisitos y elección de dirección visual y logo | 7, 8 | usuario | en curso | 2026-12-05 |
| 9 | scrum | Actualizar este archivo | PARADA 1 | ✅requisitos | pendiente | 2026-12-05 |
| 10 | arquitecto | Arquitectura final, con esquema inicial | 9 | ✅requisitos | pendiente | 2026-12-05 |
| 11 | ux | Sistema de diseño | 9 | ✅requisitos, dirección visual y logo | pendiente | 2026-12-05 |
| | **PARADA** | ✅arquitectura (incluye esquema inicial) | 10, 11 | usuario | pendiente | 2026-12-05 |
| 12 | scrum | Actualizar este archivo | PARADA 2 | ✅arquitectura | pendiente | 2026-12-05 |
| 13 | devops | Monorepo y Postgres local | 12 | ✅arquitectura | pendiente | 2026-12-05 |
| 14 | dba | Esquema y migraciones iniciales | 13 | ✅arquitectura | pendiente | 2026-12-05 |
| 15 | backend | API y lógica del MVP | 14 | - | pendiente | 2026-12-05 |
| 16 | frontend | PWA | 11, 15 | - | pendiente | 2026-12-05 |
| 17 | qa | Tests del MVP | 16 | - | pendiente | 2026-12-05 |
| 18 | accesibilidad | Auditoría WCAG 2.2 AA | 17 | - | pendiente | 2026-12-05 |
| 19 | devops (esfuerzo high) | Preparar hosting, sin desplegar | 18 | - | pendiente | 2026-12-05 |
| 20 | reviewer | Revisión de código | 19 | - | pendiente | 2026-12-05 |
| 21 | seguridad | Auditoría de seguridad | 20 | - | pendiente | 2026-12-05 |
| 22 | documentador | Documentación (ver extensión de zona) | 21 | - | pendiente | 2026-12-05 |
| 23 | scrum | Cierre de estado | 22 | - | pendiente | 2026-12-05 |

✅producción: fuera de alcance; no se despliega.

## Criterio de terminado por paso

[Supuesto: criterios y comprobaciones propuestos por scrum; los comandos se fijan cuando exista el stack (pasos 10 y 13).]

| # | Zona o archivos | Terminado cuando | Verificación |
|---|---|---|---|
| 0 | skills de ambas cuentas, scratchpad, `.gitignore` | Skill instalada, repos clonados, `.gitignore` creado | Informado como hecho por la sesión principal; scrum no lo comprobó por separado |
| 1 | `docs/tareas/buffalo-gym-mvp.md` | Están los pasos 0 a 23 y las paradas | Leer este archivo |
| 2-4 | entrega del `investigador` | Hallazgos con fuentes; en 3, licencia de cada fuente de contenido | Revisar fuentes citadas |
| 5 | entrega de `marketing` | Logo provisional disponible para elegir | Abrir los archivos entregados |
| 6 | `docs/requisitos/` | Borrador con alcance MVP y criterios de aceptación | Revisión del usuario en la parada 1 |
| 7 | `docs/ARQUITECTURA.md` o existente `docs/architecture.md`, `docs/adr/` | Propuesta marcada como PROVISIONAL | Contrastar con requisitos |
| 8 | entrega de `ux` | Flujos y 3 maquetas exportadas | Abrir las maquetas |
| 9, 12, 23 | `docs/tareas/` | Estados reflejan la evidencia recibida | Leer este archivo |
| 10 | arquitectura y ADR | Arquitectura final con esquema inicial | Revisión del usuario en la parada 2 |
| 11 | documentos de diseño | Sistema de diseño según la dirección elegida | Revisión del usuario en la parada 2 |
| 13 | monorepo y entorno local | Instalación y Postgres local arrancan | Comando de arranque definido en el paso |
| 14 | esquema y migraciones | Migraciones aplican sobre una base local vacía | Comando de migración |
| 15 | backend | Contratos aprobados implementados | Tests y typecheck del backend |
| 16 | frontend | Flujos aprobados implementados como PWA | Build, tests y typecheck del frontend |
| 17 | tests | Suite en verde | Comando de tests, con salida real |
| 18 | solo lectura | Informe sin hallazgos bloqueantes abiertos | Informe de auditoría |
| 19 | configuración de hosting | Configuración preparada, nada desplegado | Validación local de la configuración |
| 20 | solo lectura | Revisión aprobada | Informe del `reviewer` |
| 21 | solo lectura | Sin hallazgos críticos o altos abiertos | Informe de `seguridad` |
| 22 | docs | Docs coherentes con el código | Seguir la skill `verify-buffalo-gym` |

Si 18, 20 o 21 piden cambios, vuelven al agente de desarrollo y se repite la verificación.

## Orden y paralelismo

- 2 a 5 en paralelo: no dependen entre sí; 6 espera a 2 y 3.
- 7 y 8 dependen de 6; pueden ir en paralelo si sus zonas de escritura son disjuntas.
- 13 a 16 en serie: sin worktrees ni commits locales.
- El resto sigue en serie para verificar sobre un estado estable. [Supuesto: dependencias de 9 a 23 derivadas del orden del plan.]

## Decisiones por defecto

- Sin commits locales ni worktrees.
- `arquitecto` en esfuerzo high.
- Paso 19 (`devops`) en esfuerzo high.
- Extensión de zona de `documentador` en el paso 22: `AGENTS.md`, `GLOSSARY.md`, `CODING_STANDARDS.md`, `DESIGN.md`, `NOTICE.md` y la skill `verify-buffalo-gym`.

## Riesgos

- Sin commits ni worktrees no hay puntos de retorno entre los pasos 13 y 16.
- `docs/pending.md` mantiene abiertos propósito, stack y comandos; corresponde resolverlos a `pm`, `arquitecto` y el usuario.
- El logo es provisional hasta la parada 1.
