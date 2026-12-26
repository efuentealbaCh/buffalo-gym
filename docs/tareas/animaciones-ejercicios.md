# Tareas: animaciones-ejercicios

Objetivo: animaciones de ejecución propias por patrón de movimiento (figura vectorial con rig 2D, sin terceros, sin conexión, pausables, con descripción textual). Requisitos: [docs/requisitos/animaciones-ejercicios.md](../requisitos/animaciones-ejercicios.md). Arquitectura: [ADR 0016](../adr/0016-animaciones-propias-por-patron.md) (revisa el [ADR 0015](../adr/0015-ver-ejecucion.md)). Rama de trabajo: `feature/animaciones-calidad`.
Terminado (feature): tests en verde, revisión aprobada y docs actualizadas.
Estados: `pendiente`, `listo para iniciar`, `en curso`, `bloqueada`, `hecha`. Tamaños cualitativos S, M, L (sin horas).

## Estado al 2026-12-26

- Aprobaciones: **✅requisitos DADO el 2026-12-25** para las animaciones (AN-3b, activación con `active` y `reviewedAt`). **✅arquitectura DADO el 2026-12-25**. ADR 0015 y 0016 «Aceptado» (commit fe836f9). Decisión PR-1: sí.
- Fusionado en `develop`: PR #50 (correcciones 0.6, PR-1), PR #51 (D1, test intermitente) y PR #52 (Ola A, fila A y A-r; 1039 tests web, build y E2E en verde, CI 6/6; `develop` en 0dd7094).
- Hecho: ola 1, figura v2, Ola 0 completa, Ola A y su revisión (A-r), dictamen legal (B2), D1.
- En curso: D3 (arreglo de D2 pendiente; D1 ya fusionado) y D2 sin arreglar.
- Pendiente de revisión: A-v (revisión visual del usuario, PC-4a).
- Pendiente de `pm`: registrar la ✅requisitos en el documento de requisitos (sigue «Borrador»).
- Pendiente de `arquitecto`: actualizar `docs/architecture.md` (estados «propuesto») con la zona ampliada.
- Bloqueado: nada informado (A-v espera al usuario, no bloquea B1).
- Siguiente: **Ola B (B1)**: datos de la ola 1 (horizontal-press, vertical-pull, row, squat, overhead-press, leg-raise, hip-thrust, hold, hip-abduction), CAV-28 y CAV-29, y 25 excepciones de CAV-26 con ejercicios en draft.

## Reglas de ejecución

- Gitflow y conventional commits. Los agentes commitean en su rama; push, PR y merge los hace la sesión principal.
- Fusiones a `develop`: la sesión principal puede fusionar un PR a `develop` cuando su CI esté en verde (autorizado por el usuario el 2026-12-26). Fuera de ese caso, no se fusiona sin OK. Promoción a `main`: no pedida, no se hace.
- Paralelo solo con zonas de escritura disjuntas.
- No se marca «hecha» sin evidencia de verificación entregada por la sesión principal.
- ✅producción: no aplica (no se despliega).
- Textos legales y consejos: no se publican sin revisión humana.

## Pasos

| # | Ola | Agente (modelo/esfuerzo) | Paso | Depende de | Aprobación | Estado |
|---|---|---|---|---|---|---|
| H1 | 1 | sesión principal | Ola 1: 23 patrones, 232 ejercicios en draft (PR #49, fusionado) | - | - | hecha |
| H2 | figura v2 | ux (diseño) y frontend (implementación) | Figura v2: diseño en `docs/ux/animaciones/figura-v2.md`, implementación (commits acee7aa y 262851c), hojas antes/después en `docs/ux/animaciones/antes-despues/` | - | - | hecha |
| 0.1 | 0 (PR-1) | ux (sonnet/medium) | Tokens de contraste `contraste.mjs` v2 (exit 0) | - | - | hecha |
| 0.2 | 0 (PR-1) | arquitecto (opus/high) | ADR 0015 y 0016 a «Aceptado» | - | ✅arquitectura (dado 2026-12-25) | hecha |
| 0.3 | 0 (PR-1) | qa (sonnet/medium) | Tests y peso: E2E `execution-animation.spec.ts`; precache +9,30 KiB vs develop; biblioteca 151 405 B de 163 840 B | 0.1, 0.2 | - | hecha |
| 0.4 | 0 (PR-1) | accesibilidad (sonnet/medium) | Auditoría en claro, oscuro y forced-colors. Sin críticos | 0.1 | - | hecha |
| 0.5 | 0 (PR-1) | reviewer (opus/high) | Revisión del diff (I1 a I4, M1 a M6) | 0.3, 0.4 | - | hecha |
| 0.6 | 0 (PR-1) | agente dueño | Correcciones bloqueantes de 0.4 y 0.5. Fusionado en PR #50 | 0.5 | - | hecha |
| A | PR-2 | ux, frontend, qa | Dibujo compartido: cabeza frontal, regla de secundarios, tono único del músculo y mini mapa, escala mínima de cámara, orden de capas, pierna del puente, discos de la sentadilla. Fusionado en PR #52 | 0 | - | hecha |
| A-r | PR-2 | accesibilidad, reviewer | Revisión de la ola A (solo lectura); hallazgos corregidos. CI 6/6 | A | - | hecha |
| A-v | PR-2 | usuario | Revisión visual de la ola A (PC-4a) | A-r | usuario | pendiente |
| B1 | PR-3 | ux, redactor-ux, backend | Datos ola 1: horizontal-press (fase baja), vertical-pull (piernas en X), row y squat (brazo que abraza, barra en la cara), overhead-press, leg-raise (pie como placa), hip-thrust, hold, hip-abduction (figura de pie en máquina sentada). Incluye CAV-28 y CAV-29, y 25 excepciones de CAV-26 | A | - | listo para iniciar |
| B2 | PR-3 | legal (opus/high) | Textos de crédito IA: dictamen actualizado. Revisión humana pendiente (H-01 a H-09) | B1 | revisión humana | hecha (dictamen); revisión humana pendiente |
| B3 | PR-3 | backend o frontend | Activación AN-3b (`active` y `reviewedAt`) | B1, B2 | ✅requisitos (dado 2026-12-25) | pendiente |
| B4 | PR-3 | qa (sonnet/medium) | E2E `execution-animation.spec.ts` y comprobación de peso (ampliar en B4) | B3 | - | pendiente |
| B5 | PR-3 | accesibilidad y reviewer | Revisión de la ola B (solo lectura) | B4 | - | pendiente |
| B6 | PR-3 | documentador (haiku/low) | AN-6: GLOSSARY, development-guide, NOTICE | B5 | - | pendiente |
| B-v | PR-3 | usuario | Revisión visual de la ola B (PC-4b) | B6 | usuario | pendiente |
| C1 | PR-4 | ux, redactor-ux, frontend | Ola 2: 7 patrones (dip, lateral-lunge, hip-extension, plank-dynamic, olympic-lift, jump, loaded-locomotion) | B | - | pendiente |
| C2 | PR-4 | ux, redactor-ux | PC-6: Turkish get-up, Child's pose y Cat-cow fuera de la demo | C1 | - | pendiente |
| C3 | PR-4 | qa y reviewer | Pruebas y revisión de la ola C | C2 | - | pendiente |
| C-v | PR-4 | usuario | Revisión visual de la ola C (PC-4a y PC-4b) | C3 | usuario | pendiente |
| D1 | PR-5 | debugger (sonnet/high) | Test intermitente `session-a11y.spec.ts:91` arreglado con `page.clock`. Fusionado en PR #51 | - | - | hecha |
| D2 | PR-5 | seguridad y accesibilidad (solo lectura) | Hallazgos del PR #45, incluido S-01. Sin críticos ni altos. N-01 medio latente (decisión del usuario pendiente); N-02 galería y borradores en build de producción; N-03 cubierto por qa; N-04 revisar captura en `docs/entregables` antes de versionar | - | - | hecha |
| D3 | PR-5 | agente dueño | Arreglo de D2 (pendiente) | D2 | - | en curso |
| D4 | PR-5 | reviewer | Revisión de D3 (solo lectura) | D3 | - | pendiente |

Sin número asignado: la tabla de pasos de la ola C y D, y las dependencias B→C y 0→A, son supuestos de orden de este tablero. La sesión principal los confirma.

## Puntos de control (paran la ejecución)

1. Ola 0: ✅arquitectura dado (2026-12-25) y ADR 0015 y 0016 aceptados. Registro en `docs/architecture.md` pendiente de `arquitecto`.
2. Ola B: ✅requisitos dado para la activación AN-3b (2026-12-25). Pendiente de registrar en los requisitos.
3. Revisión visual por ola (PC-4a y PC-4b): usuario, antes de fusionar.
4. Textos legales (B2 y crédito de la ola C): revisión humana antes de publicar.
5. 60 consejos con `revisado=no`: revisión humana antes de cargar.
6. Fusiones a `develop` por PR: solo con CI en verde, según la regla de ejecución.
7. Plantillas nuevas o cambios de alcance: proponer a `pm`, no decidirlos aquí.
8. ✅producción: no aplica.

## Decisiones del usuario

| Decisión | Estado |
|---|---|
| PR-1 sí | aplicada a la Ola 0 |
| ✅requisitos de las animaciones (2026-12-25) | dado; registro pendiente en el documento de `pm` |
| ✅arquitectura (ADR 0015 y 0016, 2026-12-25) | dado; ADR aceptados |
| Legal en paralelo; lo muy legal queda pendiente hasta que el repositorio sea público | vigente |
| R1 a R7 basta su revisión; fuera Child's pose, Cat-cow y Turkish get-up | vigente |
| Ola D en paralelo con C | vigente |
| Fusionar a `develop` los PR con CI en verde (2026-12-26) | vigente |

## Pendientes del usuario

- Revisión visual de PC-4a (A-v) y PC-4b (B-v).
- Revisión humana de textos legales (H-01 a H-09) y de los 60 consejos (`revisado=no`).
- Decisión sobre N-01 (`immutable` en `/exercise-media/*`).
- Decisión sobre la galería de desarrollo: viaja como chunk en el build de producción (N-02).
- Promoción a `main`: no pedida.

## Pendientes técnicos (anotados 2026-12-26)

- Prueba intermitente `SavedDemosCard.test.tsx` bajo carga.
- `.playwright-output/` fuera de `.gitignore`.
- D2/N-01 sin arreglar (D3).

## Riesgos y decisiones abiertas

- **Presupuesto de la biblioteca para la Ola C**: 170 331 B estimados frente a 163 840 B. Hoy 151 405 B. Opciones: dividir por patrón y cargar bajo demanda (recomendada), compactar o subir el límite. **Decide el usuario.**
- **NF-25 / CA-122**: requisitos dicen 150 KB y el ADR 160 KiB. Fijar una cifra (`pm` y `arquitecto`).
- **Plazo de «Deshacer» sin pausa con foco**: relacionado con WCAG 2.2.1. Decisión de producto (`pm` y usuario).
- **Cifra de elegibles**: 264, 262 o 261 según el documento. Confirmar con `pm`.
- **`docs/architecture.md`**: `arquitecto` debe actualizarlo (estados «propuesto») con la zona ampliada.
- **ADR 0014** sigue «Propuesto». Confirmar si se acepta o se deja.
- **CAV-04** falla en 12/232. Pasa a Ola B con excepciones explícitas; ejercicios en draft.
- **Hallazgo S-01** (caché del SW con HTML como pose): mitigado por D1/D2 en `develop`; verificar el arreglo de D3.
- **Dibujo sin revisión biomecánica experta**: revisión visual del usuario por ola.
- **Textos legales y consejos sin revisión humana** no pueden publicarse.
- **Requisitos**: el archivo sigue «Borrador» hasta que `pm` registre la ✅.

## Historial

- 2026-12-25: tablero creado a partir del estado informado por la sesión principal. ✅requisitos (animaciones) y ✅arquitectura (ADR 0015 y 0016) dados por el usuario. Ola 1 y figura v2 hechas. Sin commit.
- 2026-12-25: actualización según hechos de la rama. ADR 0015 y 0016 aceptados (fe836f9). Ola 0: 0.1 a 0.5 hechos; 0.6 en curso. B2 dictamen hecho. D1 y D2 hechos; D3 en curso. Sin commit.
- 2026-12-26: PR #50, #51 y #52 fusionados en `develop` (0dd7094). Ola 0 y A hechas; A-r hecha; A-v pendiente. Siguiente: B1. Regla de fusión a `develop` con CI en verde autorizada por el usuario. Sin commit.
