# Tareas: ficha-visual-ejercicios

Objetivo: ficha visual de ejercicios (mapa muscular SVG propio, lista de músculos, consejos de técnica y, en fase 2, imágenes con licencia), sin desplegar. Requisitos: [aprobados (✅requisitos 2026-12-12)](../requisitos/ficha-visual-ejercicios.md). Investigación: [imágenes y licencias](../investigacion/imagenes-ejercicios-licencias.md). Arquitectura: [ADR 0014](../adr/0014-ficha-visual-mapa-consejos-imagenes.md) (✅arquitectura dado el 2026-12-12).
Terminado (feature): tests en verde, revisión aprobada y docs actualizadas.
Estados: `pendiente`, `listo para iniciar`, `en curso`, `bloqueada`, `hecha`. Tamaños cualitativos S, M, L (sin horas). Fase 1 L, fase 2 M.

## Estado al 2026-12-12

- Aprobaciones: **✅requisitos DADO el 2026-12-12** (núcleo de 60 y D-FV-01 a D-FV-16, con D-FV-02 y D-FV-15 aceptadas). **✅arquitectura DADO el 2026-12-12** (ADR 0014).
- PARADAS A y B: cumplidas. Docs fusionados en `develop` (PR #39).
- Hecho: pasos 0 a 8.
- En curso: 9 (legal, `.worktrees/legal-9`), 10 (redactor-ux, `.worktrees/redactor-ux-10`) y 11 (backend, `.worktrees/backend-11`). El 12 (frontend, `.worktrees/frontend-12`) se lanza cuando el 11 termine los contratos de `packages/shared`.
- Respuestas del usuario en la PARADA B: ejercicio no dibujable, no se resalta nada y solo se muestra texto (CA-89 literal); los secundarios de cardio se dejan como piernas.
- Recordatorios: (1) CA-88 llama «profundo» al tibial anterior pero `ux` lo trata como directo; manda `regiones.md` y `pm` debe ajustar CA-88. (2) El ADR 0014 no requiere migración: C1 no aplica. (3) La muestra de 10 consejos sigue `revisado=no`: el usuario aún no la validó, no se cargan.
- Bloqueado: nada. Siguiente: terminar 9, 10 y 11; luego 12; después PARADA C.

## Reglas de ejecución

- Gitflow y conventional commits. Pasos 1 a 10 parten de `feature/ficha-visual-docs`; del 11 en adelante parten de `develop`, tras fusionar los docs en la PARADA B. Worktrees `.worktrees/<agente>-<paso>`.
- Los agentes commitean en su rama; push, PR y merge los hace la sesión principal con OK del usuario.
- Paralelo solo con zonas de escritura disjuntas.
- No se marca «hecha» sin evidencia de verificación entregada por la sesión principal.
- ✅producción: no aplica (no se despliega).

## Pasos

| # | Agente (modelo/esfuerzo) | Paso | Rama | Worktree | Depende de | Aprobación | Estado | Tam. |
|---|---|---|---|---|---|---|---|---|
| 0 | sesión principal | Rama con los 2 borradores (requisitos e investigación) | feature/ficha-visual-docs | - | - | OK usuario | hecha (048ac4e) | S |
| 1 | scrum (sonnet/low) | Este tablero | chore/board-ficha-visual | .worktrees/scrum-1 | 0 | OK plan (dado) | hecha | S |
| 2 | pm (sonnet/medium) | Pasar D-FV a requisitos, proponer núcleo (~60), marcar cambios al MVP | feature/ficha-visual-docs | - | 0 | - | hecha | M |
| A | PARADA | ✅requisitos y lista núcleo | - | - | 1, 2 | usuario | cumplida (2026-12-12) | - |
| 3 | scrum | Registrar aprobación | chore/board-fv-a | .worktrees/scrum-3 | A | ✅requisitos | hecha | S |
| 4 | arquitecto (opus/high) | ADR 0014, `architecture.md`, nota en ADR 0007 | feature/ficha-visual-docs | .worktrees/arquitecto-4 | A | ✅requisitos (dado) | hecha (PR #39) | M |
| 5 | ux (sonnet/medium) | Mapa SVG 2 vistas (≤40 KB), `regiones.md` (34 códigos), `PROCEDENCIA.md`, `ficha.md`, `contraste.mjs` | feature/ficha-visual-docs | .worktrees/ux-5 | A | ✅requisitos (dado) | hecha (PR #39) | M |
| 6 | redactor-ux (sonnet/medium) | Textos de la ficha y muestra de 10 consejos | feature/ficha-visual-docs | .worktrees/redactor-ux-6 | A | ✅requisitos (dado) | hecha (PR #39); muestra de 10 consejos `revisado=no` | S |
| 7 | pm (sonnet/medium) | Secundarios de los 285 (tabla para `overrides.csv`) y casos raros | feature/ficha-visual-docs | .worktrees/pm-7 | A | ✅requisitos (dado) | hecha (PR #39) | M |
| B | PARADA | ✅arquitectura, muestra de consejos, secundarios del núcleo, OK fusionar docs | - | - | 4, 5, 6, 7 | usuario | cumplida (2026-12-12) | - |
| C1 | ~~dba (sonnet/high), condicional~~ | ~~Migración 0004 solo si el ADR 0014 la pide~~ | - | - | B | - | no aplica (ADR 0014 sin migración) | - |
| 8 | scrum | Registrar ✅arquitectura | chore/board-fv-b | .worktrees/scrum-8 | B | ✅arquitectura (dado) | hecha | S |
| 9 | legal (opus/high) | Dictamen `docs/legal/ficha-visual.md` (aviso, procedencia del mapa, Créditos, licencias fase 2) | feature/ficha-visual-legal | .worktrees/legal-9 | 5, 6 | revisión humana | en curso | M |
| 10 | redactor-ux (sonnet/medium) | Consejos del resto del núcleo (~50) | feature/ficha-visual-consejos | .worktrees/redactor-ux-10 | B | - | en curso | M |
| 11 | backend (sonnet/medium) | `shared`, importador, `tecnica.csv`, `overrides.csv`, informe CA-92 | feature/ficha-visual-backend | .worktrees/backend-11 | B | ✅arquitectura (dado) | en curso | M |
| 12 | frontend (sonnet/medium) | Ficha: mapa, lista, leyenda, consejos, aviso, Créditos | feature/ficha-visual-web | .worktrees/frontend-12 | B; contratos de `shared` del 11 | ✅arquitectura (dado) | pendiente (se lanza al terminar los contratos del 11) | L |
| C | PARADA | Revisión humana legal y de ~50 consejos | - | - | 9, 10 | usuario | pendiente | - |
| 13 | backend | Cargar consejos revisados del núcleo | feature/ficha-visual-consejos-carga | .worktrees/backend-13 | 11, C | - | pendiente | S |
| 14 | qa | Pruebas fase 1 (CA-86 a 103, 108 a 110; NF-17, NF-18) | feature/ficha-visual-tests | .worktrees/qa-14 | 11, 12, 13 | - | pendiente | M |
| 15 | accesibilidad | Auditoría WCAG de la ficha (solo lectura) | - | - | 14 | - | pendiente | S |
| 16 | reviewer (opus/high) | Revisión del diff de fase 1 (solo lectura) | - | - | 14 | - | pendiente | M |
| 17 | agente dueño | Correcciones de 15 y 16 | feature/fix-<tema> | .worktrees/<agente>-17 | 15, 16 | - | pendiente | M |
| 18 | documentador (haiku/low) | NOTICE, GLOSSARY, domain, guía de desarrollo, coverage | feature/ficha-visual-docs-final | .worktrees/documentador-18 | 17 | - | pendiente | S |
| 19 | scrum | Cerrar fase 1 | chore/board-ficha-visual | - | 18 | - | pendiente | S |
| D | PARADA | OK de fusión de fase 1 a `develop` (sin desplegar) | - | - | 19 | usuario | pendiente | - |
| E | PARADA | Seguir o no con imágenes (fase 2), según dictamen legal revisado | - | - | 9 revisado | usuario | pendiente | - |
| 20 | arquitecto | Ajustar la fase 2 del ADR al dictamen legal | feature/ficha-visual-adr-f2 | .worktrees/arquitecto-20 | E | - | pendiente | S |
| F | PARADA | ✅arquitectura fase 2 | - | - | 20 | usuario | pendiente | - |
| 21 | integraciones | Script de descarga Everkinetic (commit fijo, sha256), manifiesto, hoja de muestra | feature/ficha-visual-imagenes | .worktrees/integraciones-21 | F | - | pendiente | M |
| G | PARADA | El usuario revisa calidad de la muestra y emparejamiento | - | - | 21 | usuario | pendiente | - |
| 22 | devops | CI: descarga y sha256 antes del build; `.gitignore`; regla de higiene | feature/ficha-visual-ci | .worktrees/devops-22 | G | - | pendiente | S |
| 23 | frontend | Imagen en ficha, crédito, Créditos desde manifiesto, caché con límite, `globIgnores` | feature/ficha-visual-web-f2 | .worktrees/frontend-23 | F | - | pendiente | M |
| 24 | qa | Pruebas fase 2 (CA-104 a 107, 110) | feature/ficha-visual-tests-f2 | .worktrees/qa-24 | 21, 22, 23 | - | pendiente | S |
| 25 | accesibilidad | Auditoría fase 2 (solo lectura) | - | - | 24 | - | pendiente | S |
| 26 | reviewer | Revisión fase 2 (solo lectura) | - | - | 24 | - | pendiente | S |
| 27 | seguridad (opus/high) | Cadena de suministro, CSP, script (solo lectura) | - | - | 24 | - | pendiente | S |
| 28 | agente dueño | Correcciones de 25, 26 y 27 | feature/fix-<tema> | .worktrees/<agente>-28 | 25, 26, 27 | - | pendiente | S |
| 29 | documentador | NOTICE Everkinetic y guía | feature/ficha-visual-docs-f2 | .worktrees/documentador-29 | 28 | - | pendiente | S |
| 30 | scrum | Cerrar fase 2 | chore/board-ficha-visual | - | 29 | - | pendiente | S |
| H | PARADA | OK de fusión de fase 2 (sin desplegar) | - | - | 30 | usuario | pendiente | - |

Los nombres de rama de los pasos 9 en adelante son propuestos por scrum; la sesión principal puede ajustarlos.

## Puntos de control (paran la ejecución)

1. A: ✅requisitos y lista núcleo (cumplida el 2026-12-12).
2. B: ✅arquitectura, muestra de consejos, secundarios del núcleo y fusión de docs a `develop` (cumplida el 2026-12-12).
3. Esquema: no aplica (el ADR 0014 no pide migración; C1 tachado).
4. Paso 9: revisión humana legal obligatoria.
5. C: revisión humana del dictamen legal y de ~50 consejos.
6. D, H: fusión de fase 1 y fase 2 a `develop`, sin desplegar.
7. E: continuar o no con imágenes. F: ✅arquitectura de fase 2. G: calidad de la muestra de imágenes.
8. ✅producción: no aplica.

## Decisiones delegadas

El usuario dio ✅requisitos el 2026-12-12 con D-FV-01 a D-FV-16 y la lista núcleo de 60 tal cual (D-FV-02 y D-FV-15 aceptadas expresamente). Las que dependen del arquitecto (D-FV-06, D-FV-12) quedan sujetas a la confirmación del ADR 0014 y al ✅arquitectura. Detalle en los requisitos.

| ID | Decisión delegada | Estado |
|---|---|---|
| D-FV-01 | Mapa: SVG propio (Apache-2.0), figura estilizada, 2 vistas, regiones para los 34 códigos de `taxonomy.ts`; ids estables (NF-24). Descartados SVG de wger (BY-SA, 15 músculos) y librerías MIT sin autor claro | aprobada con ✅requisitos 2026-12-12 |
| D-FV-02 | «Sin IA»: ni modelos generadores de imagen ni calco; `ux` escribe el SVG a mano; `PROCEDENCIA.md` declara que lo escribió un agente. Si no convence, lo dibuja una persona con los mismos ids | **aceptada 2026-12-12** |
| D-FV-03 | Secundarios de los 285 en `catalog/own/overrides.csv` (borrador de pm); el usuario revisa núcleo y casos raros del informe CA-92 (P-32) | aprobada con ✅requisitos 2026-12-12 |
| D-FV-04 | pm propone la lista núcleo (~60) y el usuario la aprueba con ✅requisitos (Q-17) | aprobada con ✅requisitos 2026-12-12 |
| D-FV-05 | Consejos solo del núcleo: muestra de 10 para calibrar CA-98, luego ~50; los 225 restantes después, por lotes (P-33) | aprobada con ✅requisitos 2026-12-12 |
| D-FV-06 | Consejos en `catalog/own/tecnica.csv` cargados en `instructions text[]` (tupla fija de 4); solo filas `revisado=si`; sin migración ni cambio de versión Dexie; sincroniza por `catalog_versions` (CA-103). Lo confirma `arquitecto` | aprobada con ✅requisitos 2026-12-12 |
| D-FV-07 | En la ficha el mapa reemplaza la ilustración genérica; en las listas se mantiene (cambia CA-73) (P-35) | aprobada con ✅requisitos 2026-12-12 |
| D-FV-08 | Core: abdomen, oblicuos y lumbar. Cuerpo completo: toda la figura. Cardiovascular, columna torácica y tobillo: sin resaltar, con texto. Nunca resaltar algo falso (P-36) | aprobada con ✅requisitos 2026-12-12 |
| D-FV-09 | Aviso fijo («orientativo…») redactado por redactor-ux y revisado por `legal` más revisión humana; textos conservadores (CA-99) (P-37) | aprobada con ✅requisitos 2026-12-12 |
| D-FV-10 | Fase 2: solo Everkinetic (CC BY-SA), imágenes fijas sin modificar salvo lo que `legal` admita; licencia y manifiesto por imagen; crédito en ficha, Créditos y `NOTICE.md` (P-34) | aprobada con ✅requisitos 2026-12-12 |
| D-FV-11 | ~60 % sin imagen: el mapa es la imagen principal; CAT-03 pasa a «100 % con mapa o texto de no dibujable; imágenes informativas» | aprobada con ✅requisitos 2026-12-12 |
| D-FV-12 | Imágenes fuera del historial git: descarga al compilar con commit fijo y sha256; en el repo solo el manifiesto; sin precache (caché en ejecución con límite, NF-22) | aprobada con ✅requisitos 2026-12-12 |
| D-FV-13 | Fase 1 antes de Electron (paso 24 de [buffalo-gym-mvp](buffalo-gym-mvp.md)); Electron después o en paralelo con fase 2 (P-39) | aprobada con ✅requisitos 2026-12-12 |
| D-FV-14 | Una sola revisión de `legal` para ambas fases, al inicio y en paralelo | aprobada con ✅requisitos 2026-12-12 |
| D-FV-15 | redactor-ux con sonnet/medium para consejos (pasos 6 y 10); `arquitecto` en high, sin xhigh | **aceptada 2026-12-12** |
| D-FV-16 | Se saltan seguridad en fase 1 (entra en fase 2), performance, release, dba (salvo C1), investigador, mobile, datos-ia y negocio | aprobada con ✅requisitos 2026-12-12 |

## Cambios al MVP (los marca pm; scrum los registra con ✅requisitos)

Mapa muscular de Could a fase 2 de la ficha; CA-73; CA-10; P-24; CAT-03; P-25. ✅requisitos dado el 2026-12-12: quedan aprobados como cambios de alcance. Este tablero no edita `buffalo-gym-mvp.md`; su actualización es de pm.

## Solapes de zona a vigilar

- 11 (`packages/shared`, importador, `catalog/own/`) y 12 (`apps/web`): zonas disjuntas, pueden ir en paralelo; el contrato de la ficha sale del ADR 0014.
- 11 y 13 comparten `catalog/own/`; van en secuencia.
- 5 (ux) y 6 (redactor-ux) escriben en `docs/` distintos; coordinar el archivo `ficha.md`.
- 21, 22 y 23: scripts y CI (21, 22) frente a `apps/web` (23); mantener separadas.

## Riesgos

- Dictamen legal y consejos sin revisión humana no pueden publicarse (paso 9 y PARADA C).
- Aviso y consejos de técnica: riesgo de sobreprometer; textos conservadores (CA-99).
- Calidad del SVG dibujado por un agente: puede no convencer (D-FV-02); plan B, persona con los mismos ids.
- Fase 2 depende de la licencia CC BY-SA (mismo origen) y del dictamen legal; puede no continuar (PARADA E).
- CA-88 desalineado con `regiones.md` (tibial anterior): pm debe ajustarlo; hasta entonces manda `regiones.md`.
- La muestra de 10 consejos no está validada por el usuario (`revisado=no`): no cargar.
- Peso del mapa (≤40 KB) y de la caché de imágenes frente a NF-22.

## Historial

- 2026-12-12: paso 0 hecho (048ac4e). Pasos 1 y 2 en curso. Aceptadas D-FV-02 y D-FV-15. Tablero creado; ✅requisitos y ✅arquitectura sin dar.
- 2026-12-12: ✅requisitos dado (núcleo de 60 y D-FV-01 a 16, con D-FV-02 y D-FV-15 aceptadas). PARADA A cumplida. Pasos 1, 2 y 3 hechos. Pasos 4, 5, 6 y 7 en curso en paralelo (arquitecto-4, ux-5, redactor-ux-6, pm-7). ✅arquitectura sin dar.
- 2026-12-12: ✅arquitectura dado (ADR 0014). PARADA B cumplida; pasos 4 a 8 hechos; docs fusionados en `develop` (PR #39). Respuestas: no dibujable ⇒ solo texto (CA-89 literal); secundarios de cardio como piernas. C1 no aplica (sin migración). Pendiente: pm ajusta CA-88 (tibial anterior). Muestra de 10 consejos `revisado=no`. En curso: 9, 10 y 11; el 12 al terminar los contratos de `shared` del 11.
