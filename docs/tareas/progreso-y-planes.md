# Tareas: progreso-y-planes

Objetivo: gráficos de progreso, estados vacíos con ilustraciones, planes y progresión, peso corporal e importación CSV, con datos demo para verlos sin conexión a la API real.
Terminado (feature): tests en verde, revisión aprobada y docs actualizadas.
Estados: `pendiente`, `listo para iniciar`, `en curso`, `bloqueada`, `hecho`.
Tamaño: S, M o L. [Supuesto: tamaños propuestos por scrum; los confirma quien ejecuta el paso.]

## Pasos

| # | Agente | Paso | Depende de | Aprobación previa | Estado | Tamaño | Último cambio |
|---|---|---|---|---|---|---|---|
| 0 | scrum | Tablero (este archivo) | - | - | hecho | S | 2026-12-09 |
| 1 | backend | `seed:demo`: cuentas demo, ~16 semanas de sesiones, amigos; idempotente; se niega en producción o con host no local | 0 | - | hecho | M | 2026-12-09 |
| 2 | frontend | Datos demo en API simulada con `VITE_API_MOCK` | 0 | - | hecho | M | 2026-12-09 |
| 3 | investigador | Formatos CSV de Strong, Hevy y FitNotes; revalidar licencia y origen de MuscleMap y open-exercise-illustrations | 0 | - | hecho | M | 2026-12-09 |
| 4 | pm | Requisitos | 3 | - | listo para iniciar | M | 2026-12-09 |
| 5 | ux | Gráficos, estados vacíos, planes, importación, ilustraciones | 4 | - | pendiente | L | 2026-12-09 |
| 6 | redactor-ux | Textos es-CL | 5 | - | pendiente | S | 2026-12-09 |
| 7 | arquitecto | ADR: `bodyWeight`, progression, plantillas, importación, gráficos SVG | 4 | - | pendiente | M | 2026-12-09 |
| 8 | dba | Migración `0004_body_weights` | 7 | - | pendiente | S | 2026-12-09 |
| 9 | backend | `packages/shared`: contratos, dominio e1RM/progresión, plantillas | 7 | - | pendiente | L | 2026-12-09 |
| 10 | backend | API `bodyWeight` y ampliar seed | 8, 9 | - | pendiente | M | 2026-12-09 |
| 11 | frontend | Ilustraciones y estados vacíos | 5, 6 | - | pendiente | M | 2026-12-09 |
| 12 | frontend | Gráficos SVG con tabla alternativa | 9, 11 | - | pendiente | L | 2026-12-09 |
| 13 | frontend | Peso corporal | 10, 12 | dictamen del agente legal | pendiente | M | 2026-12-09 |
| 14 | frontend | Planes y progresión | 9, 13 | - | pendiente | L | 2026-12-09 |
| 15 | frontend | Importar CSV | 9, 14 | CSV real de Strong, Hevy o FitNotes | bloqueada | L | 2026-12-09 |
| 16 | qa | E2E | 10 a 15 | - | pendiente | L | 2026-12-09 |
| 17 | accesibilidad | Auditoría | 16 | - | pendiente | M | 2026-12-09 |
| 18 | reviewer | Revisión de código | 16 | - | pendiente | M | 2026-12-09 |
| 19 | seguridad | Auditoría de seguridad | 16 | - | pendiente | M | 2026-12-09 |
| 20 | documentador | Documentación | 17 a 19 | - | pendiente | M | 2026-12-09 |

Evidencia de los pasos 1 a 3: `typecheck`, `test`, `test:int`, `test:e2e` y `build` en verde sobre la rama `feature/progreso-demo`. `pnpm seed:demo` solo se ejercitó con sus pruebas, no contra una base de desarrollo.

## Decisiones del usuario (2026-12-09)

- Q-19 (importar historial) y Q-20 (peso corporal) se reabren; antes tenían por defecto «No».
- Peso corporal: SÍ, pero un agente legal debe dictaminar antes de implementarlo (aprobación del paso 13; también conviene antes del 7 y el 8, ver riesgos).
- Ilustraciones: solo SVG propios, incluido el mapa muscular (paso 5, `ux`). MuscleMap queda descartado: el repo es público y el paso 3 no pudo demostrar el origen de sus dibujos.
- Importación CSV (paso 15): en pausa hasta tener un CSV real de alguna de las tres apps; los formatos no están confirmados ([investigación](../investigacion/importacion-csv.md)). Q-19 sigue abierta.
- Gráficos: SVG propios, sin librería.
- No copiar nada de openGym (AGPL, media ajena).
- Orden: Ola A (pasos 1, 2, 9, 11, 12, 14) primero; Ola B (8, 10, 13, 15) después.

## Orden y paralelismo

- 1, 2 y 3 en paralelo: zonas disjuntas (`apps/api`, `apps/web`, `docs/`).
- Ola A: 1, 2, 9, 11, 12, 14. Ola B: 8, 10, 13, 15. Los pasos 4 a 7 y 16 a 20 son prerrequisitos o cierre de ambas olas.
- Los pasos 11 a 15 tocan `apps/web`: en serie, sin solapes. 9 y 10 tocan `packages/shared` y `apps/api`: 10 va después de 9.

## Bloqueos y conflictos a resolver

- El paso 14 (Ola A) depende del 13 (Ola B), que espera al dictamen legal. Con las dependencias dadas, el 14 no puede ir en la Ola A. Propuesta para `pm`/usuario: quitar la dependencia 14 a 13 si planes y progresión no necesitan peso corporal, o mover el 14 a la Ola B. No lo cambio yo.
- El paso 12 (Ola A) depende del 9 y el 11; el 13 depende del 12 y del 10 (Ola B): sin problema.
- El paso 9 depende del ADR (7), por lo que la Ola A empieza de verdad tras los pasos 4 a 7.
- El paso 7 (ADR con `bodyWeight`) y el 8 (migración) podrían adelantarse al dictamen legal. Decidir si el diseño espera al legal o solo la implementación (paso 13).
- Falta definir quién es el agente legal y en qué paso se lanza; no figura en la lista de pasos.

## Riesgos

- El mapa muscular propio agrega trabajo de dibujo a los pasos 5 y 11.
- Aprobaciones: ninguna ✅ de requisitos ni arquitectura consta para esta feature; se piden en su momento.
