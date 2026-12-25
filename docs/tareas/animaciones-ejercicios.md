# Tareas: animaciones-ejercicios

Objetivo: animaciones de ejecución propias por patrón de movimiento (figura vectorial con rig 2D, sin terceros, sin conexión, pausables, con descripción textual). Requisitos: [docs/requisitos/animaciones-ejercicios.md](../requisitos/animaciones-ejercicios.md). Arquitectura: [ADR 0016](../adr/0016-animaciones-propias-por-patron.md) (revisa el [ADR 0015](../adr/0015-ver-ejecucion.md)). Rama de trabajo: `feature/animaciones-calidad`.
Terminado (feature): tests en verde, revisión aprobada y docs actualizadas.
Estados: `pendiente`, `listo para iniciar`, `en curso`, `bloqueada`, `hecha`. Tamaños cualitativos S, M, L (sin horas).

## Estado al 2026-12-25

- Aprobaciones: **✅requisitos DADO el 2026-12-25** para las animaciones (AN-3b, activación con `active` y `reviewedAt`). **✅arquitectura DADO el 2026-12-25**. ADR 0015 y 0016 pasan a «Aceptado» (commit fe836f9). Decisión PR-1: sí.
- Pendiente de `pm`: registrar la ✅requisitos en el documento de requisitos (sigue «Borrador pendiente de ✅requisitos» en el archivo).
- Pendiente de `arquitecto`: actualizar `docs/architecture.md` (estados «propuesto») con la zona ampliada.
- Hecho: ola 1, figura v2, Ola 0 salvo correcciones del reviewer (0.1 a 0.5), dictamen legal (B2), diagnóstico y arreglo del test intermitente (D1) y hallazgos de seguridad (D2).
- En curso: correcciones bloqueantes del reviewer (0.6); arreglo de D1 en la rama `fix/session-a11y-flaky` (D3, pendiente de integrar); D2 sin arreglar.
- Bloqueado: nada informado.
- Siguiente: cerrar 0.6 y las correcciones de accesibilidad de PR-1; luego A (PR-2), B (PR-3); C (PR-4) y D (PR-5) en paralelo.

## Reglas de ejecución

- Gitflow y conventional commits. Los agentes commitean en su rama; push, PR y merge los hace la sesión principal con OK del usuario.
- Fusiones a `develop` solo con OK del usuario. Promoción a `main`: no pedida, no se hace.
- Paralelo solo con zonas de escritura disjuntas.
- No se marca «hecha» sin evidencia de verificación entregada por la sesión principal.
- ✅producción: no aplica (no se despliega).
- Textos legales y consejos: no se publican sin revisión humana.

## Pasos

| # | Ola | Agente (modelo/esfuerzo) | Paso | Depende de | Aprobación | Estado |
|---|---|---|---|---|---|---|
| H1 | 1 | sesión principal | Ola 1: 23 patrones, 232 ejercicios en draft (PR #49, fusionado) | - | - | hecha |
| H2 | figura v2 | ux (diseño) y frontend (implementación) | Figura v2: diseño en `docs/ux/animaciones/figura-v2.md`, implementación (commits acee7aa y 262851c), hojas antes/después en `docs/ux/animaciones/antes-despues/` | - | - | hecha |
| 0.1 | 0 (PR-1) | ux (sonnet/medium) | Tokens de contraste `contraste.mjs` v2 (exit 0). Pendiente de Ola A: tono único figura/mini mapa en oscuro | - | - | hecha |
| 0.2 | 0 (PR-1) | arquitecto (opus/high) | ADR 0015 y 0016 a «Aceptado» | - | ✅arquitectura (dado 2026-12-25) | hecha |
| 0.3 | 0 (PR-1) | qa (sonnet/medium) | Tests y peso: E2E `execution-animation.spec.ts` (8 pruebas, 80/80 con repeat 5); precache +9,30 KiB vs develop; biblioteca 151 405 B de 163 840 B | 0.1, 0.2 | - | hecha |
| 0.4 | 0 (PR-1) | accesibilidad (sonnet/medium) | Auditoría en claro, oscuro y forced-colors (solo lectura). Sin críticos. Altos: H1 forced-colors (arreglo en curso en PR-1), H2 mini mapa tapa figura (Ola A) | 0.1 | - | hecha |
| 0.5 | 0 (PR-1) | reviewer (opus/high) | Revisión del diff (solo lectura). Cambios requeridos: I1 push-up, pies resbalan 3,4 u; I2 CAV-04 falla en 12/232 (pasa a Ola B con excepciones explícitas, ejercicios en draft); I3 ADR y figura v2 dicen que no cambian JSON; I4 tablero; M1-M6 | 0.3, 0.4 | - | hecha |
| 0.6 | 0 (PR-1) | agente dueño | Correcciones bloqueantes de 0.4 y 0.5 (I1 a I4, H1) | 0.5 | - | en curso |
| A | PR-2 | ux, frontend, qa | Dibujo compartido: cabeza frontal con rasgos; regla de secundarios (trama recargada); tono único del músculo y mini mapa (≥3:1 en oscuro; hoy 2,71); escala mínima de cámara (plancha, press por encima de la cabeza); orden de capas del equipo cercano en tumbado (banca); pierna cercana del puente de glúteo (contorno vacío); discos de la sentadilla a la altura de la cara | 0 | - | pendiente |
| A-r | PR-2 | accesibilidad, reviewer | Revisión de la ola A (solo lectura) | A | - | pendiente |
| A-v | PR-2 | usuario | Revisión visual de la ola A (PC-4a) | A-r | usuario | pendiente |
| B1 | PR-3 | ux, redactor-ux, backend | Datos ola 1: horizontal-press (fase baja), vertical-pull (piernas en X), row y squat (brazo que abraza, barra en la cara), overhead-press, leg-raise (pie como placa), hip-thrust, hold, hip-abduction (figura de pie en máquina sentada) | A | - | pendiente |
| B2 | PR-3 | legal (opus/high) | Textos de crédito IA: dictamen actualizado. Revisión humana pendiente (H-01 a H-09) | B1 | revisión humana | hecha (dictamen); revisión humana pendiente |
| B3 | PR-3 | backend o frontend | Activación AN-3b (`active` y `reviewedAt`) | B1, B2 | ✅requisitos (dado 2026-12-25) | pendiente |
| B4 | PR-3 | qa (sonnet/medium) | E2E `execution-animation.spec.ts` y comprobación de peso (el archivo ya existe desde 0.3; ampliar en B4) | B3 | - | pendiente |
| B5 | PR-3 | accesibilidad y reviewer | Revisión de la ola B (solo lectura) | B4 | - | pendiente |
| B6 | PR-3 | documentador (haiku/low) | AN-6: GLOSSARY, development-guide, NOTICE | B5 | - | pendiente |
| B-v | PR-3 | usuario | Revisión visual de la ola B (PC-4b) | B6 | usuario | pendiente |
| C1 | PR-4 | ux, redactor-ux, frontend | Ola 2: 7 patrones (dip, lateral-lunge, hip-extension, plank-dynamic, olympic-lift, jump, loaded-locomotion) | B | - | pendiente |
| C2 | PR-4 | ux, redactor-ux | PC-6: Turkish get-up, Child's pose y Cat-cow fuera de la demo | C1 | - | pendiente |
| C3 | PR-4 | qa y reviewer | Pruebas y revisión de la ola C | C2 | - | pendiente |
| C-v | PR-4 | usuario | Revisión visual de la ola C (PC-4a y PC-4b) | C3 | usuario | pendiente |
| D1 | PR-5 | debugger (sonnet/high) | Test intermitente `session-a11y.spec.ts:91`: causa en el test; arreglado con `page.clock` en `fix/session-a11y-flaky`, 40/40 con 12 workers | - | - | hecha |
| D2 | PR-5 | seguridad y accesibilidad (solo lectura) | Hallazgos del PR #45, incluido S-01. Sin críticos ni altos. N-01 medio latente (`immutable` en `/exercise-media/*`, decisión del usuario pendiente); N-02 galería y borradores en build de producción; N-03 E2E CSP cubierto por qa; N-04 revisar captura en `docs/entregables` antes de versionar | - | - | hecha |
| D3 | PR-5 | agente dueño | Arreglos de D1 (en rama `fix/session-a11y-flaky`, pendiente de integrar) y D2 (pendiente) | D1, D2 | - | en curso |
| D4 | PR-5 | reviewer | Revisión de D3 (solo lectura) | D3 | - | pendiente |

Nota de numeración: la sesión principal informó «0.6 reviewer hecho» y «0.7 en curso». Según el contenido, reviewer es 0.5 y las correcciones son 0.6 en esta tabla; se usa esa correspondencia. Confirmar. El «tablero» informado como 0.1 es este archivo, no una fila.

Sin número asignado: la tabla de pasos de la ola C y D, y las dependencias B→C y 0→A, son supuestos de orden de este tablero. La sesión principal los confirma.

## Puntos de control (paran la ejecución)

1. Ola 0: ✅arquitectura dado (2026-12-25) y ADR 0015 y 0016 aceptados. Registrar en `docs/architecture.md` pendiente.
2. Ola B: ✅requisitos dado para la activación AN-3b (2026-12-25). Pendiente de registrar en los requisitos.
3. Revisión visual por ola (PC-4a y PC-4b): usuario, antes de fusionar.
4. Textos legales (B2 y crédito de la ola C): revisión humana antes de publicar.
5. 60 consejos con `revisado=no`: revisión humana antes de cargar.
6. Fusiones a `develop` por PR: OK del usuario.
7. Plantillas nuevas o cambios de alcance: proponer a `pm`, no decidirlos aquí.
8. ✅producción: no aplica.

## Decisiones del usuario (2026-12-25)

| Decisión | Estado |
|---|---|
| PR-1 sí | aplicada a la Ola 0 |
| ✅requisitos de las animaciones | dado; registro pendiente en el documento de `pm` |
| ✅arquitectura (ADR 0015 y 0016) | dado; ADR aceptados |
| Legal en paralelo; lo muy legal queda pendiente hasta que el repositorio sea público | vigente |
| R1 a R7 basta su revisión; fuera Child's pose, Cat-cow y Turkish get-up | vigente |
| Ola D en paralelo con C | vigente |

## Pendientes del usuario

- Revisión visual de PC-4a y PC-4b por ola.
- Fusiones a `develop`.
- Promoción a `main`: no pedida.
- Revisión humana de textos legales (H-01 a H-09) y de los 60 consejos (`revisado=no`).
- Decisión sobre N-01 (`immutable` en `/exercise-media/*`).

## Riesgos y decisiones abiertas

- **Presupuesto de la biblioteca para la Ola C**: 170 331 B estimados frente a 163 840 B. Hoy 151 405 B. Margen: `row.json` 49 B, `elbow-flexion.json` 79 B. Opciones: dividir por patrón y cargar bajo demanda (recomendada), compactar o subir el límite. **Decide el usuario.**
- **NF-25 / CA-122**: requisitos dicen 150 KB y el ADR 160 KiB. Fijar una cifra (`pm` y `arquitecto`).
- **Plazo de «Deshacer» sin pausa con foco**: relacionado con WCAG 2.2.1. Decisión de producto (`pm` y usuario).
- **Cifra de elegibles**: 264, 262 o 261 según el documento. Confirmar con `pm`.
- **`docs/architecture.md`**: `arquitecto` debe actualizarlo (estados «propuesto») con la zona ampliada.
- **ADR 0014** sigue «Propuesto». El usuario no lo nombró; confirmar si se acepta o se deja.
- **Ola A (H2 de accesibilidad)**: mini mapa tapa la figura y tono único en oscuro (2,71, objetivo ≥3:1).
- **CAV-04** falla en 12/232. Pasa a Ola B con excepciones explícitas; ejercicios en draft.
- **H1 forced-colors** en PR-1: arreglo en curso (0.6).
- **N-02 y N-04**: galería y borradores en build de producción; captura en `docs/entregables` a revisar antes de versionar.
- **Hallazgo S-01** (caché del SW con HTML como pose): riesgo de seguridad y de fallo visual en producción hasta el arreglo de D3.
- **Dibujo sin revisión biomecánica experta**: revisión visual del usuario por ola.
- **Textos legales y consejos sin revisión humana** no pueden publicarse.
- **Requisitos**: el archivo sigue «Borrador» hasta que `pm` registre la ✅. El ADR 0016 ya no está en «Propuesto».

## Historial

- 2026-12-25: tablero creado a partir del estado informado por la sesión principal. ✅requisitos (animaciones) y ✅arquitectura (ADR 0015 y 0016) dados por el usuario. Ola 1 y figura v2 hechas. Olas 0, A, B, C y D pendientes. Sin commit.
- 2026-12-25: actualización según hechos de la rama. ADR 0015 y 0016 aceptados (fe836f9). Ola 0: 0.1 a 0.5 hechos; 0.6 en curso. B2 dictamen hecho. D1 y D2 hechos; D3 en curso. Riesgos y decisiones abiertas añadidos. Sin commit.
