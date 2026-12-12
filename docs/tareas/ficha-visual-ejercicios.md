# Tareas: ficha-visual-ejercicios

Objetivo: ficha visual de ejercicios (mapa muscular SVG propio, lista de músculos, consejos de técnica y, en fase 2, imágenes con licencia), sin desplegar. Requisitos: [borrador](../requisitos/ficha-visual-ejercicios.md) (NO aprobado). Investigación: [imágenes y licencias](../investigacion/imagenes-ejercicios-licencias.md). Arquitectura: pendiente (ADR 0014 por hacer, paso 4).
Terminado (feature): tests en verde, revisión aprobada y docs actualizadas.
Estados: `pendiente`, `listo para iniciar`, `en curso`, `bloqueada`, `hecha`. Tamaños cualitativos S, M, L (sin horas). Fase 1 L, fase 2 M.

## Estado al 2026-12-12

- Aprobaciones: **✅requisitos NO dado. ✅arquitectura NO dado.** Hasta la PARADA A no se ejecuta nada desde el paso 3 en adelante.
- Aceptadas por el usuario el 2026-12-12: D-FV-02 («sin IA») y D-FV-15 (redactor-ux sonnet/medium para consejos).
- Hecho: paso 0 (commit 048ac4e en `feature/ficha-visual-docs`, `check:repo` verde).
- En curso: paso 1 (este tablero) y paso 2 (pm, requisitos y núcleo).
- Bloqueado: nada. Siguiente: PARADA A (decide el usuario).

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
| 1 | scrum (sonnet/low) | Este tablero | chore/board-ficha-visual | .worktrees/scrum-1 | 0 | OK plan (dado) | en curso | S |
| 2 | pm (sonnet/medium) | Pasar D-FV a requisitos, proponer núcleo (~60), marcar cambios al MVP | feature/ficha-visual-docs | - | 0 | - | en curso | M |
| A | PARADA | ✅requisitos y lista núcleo | - | - | 1, 2 | usuario | pendiente | - |
| 3 | scrum | Registrar aprobación | - | - | A | ✅requisitos | pendiente | S |
| 4 | arquitecto (opus/high) | ADR 0014, `architecture.md`, nota en ADR 0007 | feature/ficha-visual-docs | - | A | ✅requisitos | pendiente | M |
| 5 | ux (sonnet/medium) | Mapa SVG 2 vistas (≤40 KB), `regiones.md` (34 códigos), `PROCEDENCIA.md`, `ficha.md`, `contraste.mjs` | feature/ficha-visual-docs | - | A | ✅requisitos | pendiente | M |
| 6 | redactor-ux (sonnet/medium) | Textos de la ficha y muestra de 10 consejos | feature/ficha-visual-docs | - | A | ✅requisitos | pendiente | S |
| 7 | pm (sonnet/medium) | Secundarios de los 285 (tabla para `overrides.csv`) y casos raros | feature/ficha-visual-docs | - | A | ✅requisitos | pendiente | M |
| B | PARADA | ✅arquitectura, muestra de consejos, secundarios del núcleo, OK fusionar docs | - | - | 4, 5, 6, 7 | usuario | pendiente | - |
| C1 | dba (sonnet/high), condicional | Migración 0004 solo si el ADR 0014 la pide (solo local) | feature/<tema> | - | B | punto de control de esquema | pendiente | S |
| 8 | scrum | Registrar ✅arquitectura | - | - | B | ✅arquitectura | pendiente | S |
| 9 | legal (opus/high) | Dictamen `docs/legal/ficha-visual.md` (aviso, procedencia del mapa, Créditos, licencias fase 2) | feature/ficha-visual-legal | .worktrees/legal-9 | 5, 6 | revisión humana | pendiente | M |
| 10 | redactor-ux (sonnet/medium) | Consejos del resto del núcleo (~50) | feature/ficha-visual-consejos | .worktrees/redactor-ux-10 | B | - | pendiente | M |
| 11 | backend (sonnet/medium) | `shared`, importador, `tecnica.csv`, `overrides.csv`, informe CA-92 | feature/ficha-visual-backend | .worktrees/backend-11 | B | ✅arquitectura | pendiente | M |
| 12 | frontend (sonnet/medium) | Ficha: mapa, lista, leyenda, consejos, aviso, Créditos | feature/ficha-visual-web | .worktrees/frontend-12 | B | ✅arquitectura | pendiente | L |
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

1. A: ✅requisitos y lista núcleo.
2. B: ✅arquitectura, muestra de consejos, secundarios del núcleo y fusión de docs a `develop`.
3. Esquema: solo si el ADR 0014 pide migración 0004 (C1; solo local).
4. Paso 9: revisión humana legal obligatoria.
5. C: revisión humana del dictamen legal y de ~50 consejos.
6. D, H: fusión de fase 1 y fase 2 a `develop`, sin desplegar.
7. E: continuar o no con imágenes. F: ✅arquitectura de fase 2. G: calidad de la muestra de imágenes.
8. ✅producción: no aplica.

## Decisiones delegadas pendientes de ✅

D-FV-02 y D-FV-15 fueron aceptadas por el usuario el 2026-12-12. Las demás quedan pendientes de ✅requisitos o ✅arquitectura. Detalle en el borrador de requisitos.

| ID | Decisión delegada | Estado |
|---|---|---|
| D-FV-01 | Mapa: SVG propio (Apache-2.0), figura estilizada, 2 vistas, regiones para los 34 códigos de `taxonomy.ts`; ids estables (NF-24). Descartados SVG de wger (BY-SA, 15 músculos) y librerías MIT sin autor claro | pendiente de ✅ |
| D-FV-02 | «Sin IA»: ni modelos generadores de imagen ni calco; `ux` escribe el SVG a mano; `PROCEDENCIA.md` declara que lo escribió un agente. Si no convence, lo dibuja una persona con los mismos ids | **aceptada 2026-12-12** |
| D-FV-03 | Secundarios de los 285 en `catalog/own/overrides.csv` (borrador de pm); el usuario revisa núcleo y casos raros del informe CA-92 (P-32) | pendiente de ✅ |
| D-FV-04 | pm propone la lista núcleo (~60) y el usuario la aprueba con ✅requisitos (Q-17) | pendiente de ✅ |
| D-FV-05 | Consejos solo del núcleo: muestra de 10 para calibrar CA-98, luego ~50; los 225 restantes después, por lotes (P-33) | pendiente de ✅ |
| D-FV-06 | Consejos en `catalog/own/tecnica.csv` cargados en `instructions text[]` (tupla fija de 4); solo filas `revisado=si`; sin migración ni cambio de versión Dexie; sincroniza por `catalog_versions` (CA-103). Lo confirma `arquitecto` | pendiente de ✅ |
| D-FV-07 | En la ficha el mapa reemplaza la ilustración genérica; en las listas se mantiene (cambia CA-73) (P-35) | pendiente de ✅ |
| D-FV-08 | Core: abdomen, oblicuos y lumbar. Cuerpo completo: toda la figura. Cardiovascular, columna torácica y tobillo: sin resaltar, con texto. Nunca resaltar algo falso (P-36) | pendiente de ✅ |
| D-FV-09 | Aviso fijo («orientativo…») redactado por redactor-ux y revisado por `legal` más revisión humana; textos conservadores (CA-99) (P-37) | pendiente de ✅ |
| D-FV-10 | Fase 2: solo Everkinetic (CC BY-SA), imágenes fijas sin modificar salvo lo que `legal` admita; licencia y manifiesto por imagen; crédito en ficha, Créditos y `NOTICE.md` (P-34) | pendiente de ✅ |
| D-FV-11 | ~60 % sin imagen: el mapa es la imagen principal; CAT-03 pasa a «100 % con mapa o texto de no dibujable; imágenes informativas» | pendiente de ✅ |
| D-FV-12 | Imágenes fuera del historial git: descarga al compilar con commit fijo y sha256; en el repo solo el manifiesto; sin precache (caché en ejecución con límite, NF-22) | pendiente de ✅ |
| D-FV-13 | Fase 1 antes de Electron (paso 24 de [buffalo-gym-mvp](buffalo-gym-mvp.md)); Electron después o en paralelo con fase 2 (P-39) | pendiente de ✅ |
| D-FV-14 | Una sola revisión de `legal` para ambas fases, al inicio y en paralelo | pendiente de ✅ |
| D-FV-15 | redactor-ux con sonnet/medium para consejos (pasos 6 y 10); `arquitecto` en high, sin xhigh | **aceptada 2026-12-12** |
| D-FV-16 | Se saltan seguridad en fase 1 (entra en fase 2), performance, release, dba (salvo C1), investigador, mobile, datos-ia y negocio | pendiente de ✅ |

## Cambios al MVP (los marca pm; scrum los registra con ✅requisitos)

Mapa muscular de Could a fase 2 de la ficha; CA-73; CA-10; P-24; CAT-03; P-25. Ninguno se aplica hasta el ✅requisitos.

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
- Si el ADR 0014 pide migración 0004, vuelve el punto de control de esquema.
- Peso del mapa (≤40 KB) y de la caché de imágenes frente a NF-22.

## Historial

- 2026-12-12: paso 0 hecho (048ac4e). Pasos 1 y 2 en curso. Aceptadas D-FV-02 y D-FV-15. Tablero creado; ✅requisitos y ✅arquitectura sin dar.
