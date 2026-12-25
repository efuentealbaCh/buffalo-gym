# Tareas: animaciones-ejercicios

Objetivo: animaciones de ejecución propias por patrón de movimiento (figura vectorial con rig 2D, sin terceros, sin conexión, pausables, con descripción textual). Requisitos: [docs/requisitos/animaciones-ejercicios.md](../requisitos/animaciones-ejercicios.md). Arquitectura: [ADR 0016](../adr/0016-animaciones-propias-por-patron.md) (revisa el [ADR 0015](../adr/0015-ver-ejecucion.md)). Rama de trabajo: `feature/animaciones-calidad`.
Terminado (feature): tests en verde, revisión aprobada y docs actualizadas.
Estados: `pendiente`, `listo para iniciar`, `en curso`, `bloqueada`, `hecha`. Tamaños cualitativos S, M, L (sin horas).

## Estado al 2026-12-25

- Aprobaciones: **✅requisitos DADO el 2026-12-25** para las animaciones (AN-3b, activación con `active` y `reviewedAt`). **✅arquitectura DADO el 2026-12-25** (ADR 0015 y 0016 a «Aceptado»). Decisión PR-1: sí.
- Pendiente de `pm`: el archivo de requisitos sigue en «Borrador pendiente de ✅requisitos». Hay que registrar la aprobación en el documento.
- Pendiente de `arquitecto`: el ADR 0016 sigue en «Propuesto» en el archivo leído. Hay que pasarlo a «Aceptado».
- Hecho: ola 1 y figura v2 (ver tabla).
- En curso: nada informado por la sesión principal. No se marca ninguna ola como en curso sin evidencia.
- Bloqueado: nada informado.
- Siguiente: Ola 0 (PR-1); luego A (PR-2), B (PR-3); C (PR-4) y D (PR-5) en paralelo.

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
| H2 | figura v2 | ux (diseño) y frontend (implementación) | Figura v2: diseño en `docs/ux/animaciones/figura-v2.md`, implementación (commits acee7aa y 262851c en la rama), hojas antes/después en `docs/ux/animaciones/antes-despues/` | - | - | hecha |
| 0.1 | 0 (PR-1) | ux (sonnet/medium) | Tokens de contraste `contraste.mjs` v2 | - | - | pendiente |
| 0.2 | 0 (PR-1) | arquitecto (opus/high) | ADR 0015 y 0016 a «Aceptado» | - | ✅arquitectura (dado 2026-12-25) | pendiente |
| 0.3 | 0 (PR-1) | qa (sonnet/medium) | Tests y comprobación de peso | 0.1, 0.2 | - | pendiente |
| 0.4 | 0 (PR-1) | accesibilidad (sonnet/medium) | Auditoría en claro, oscuro y forced-colors (solo lectura) | 0.1 | - | pendiente |
| 0.5 | 0 (PR-1) | reviewer (opus/high) | Revisión del diff (solo lectura) | 0.3, 0.4 | - | pendiente |
| 0.6 | 0 (PR-1) | agente dueño | Correcciones bloqueantes de 0.4 y 0.5 | 0.5 | - | pendiente |
| A | PR-2 | ux, frontend, qa | Dibujo compartido: cabeza frontal con rasgos; regla de secundarios (trama recargada); tono único del músculo y mini mapa (≥3:1 en oscuro; hoy 2,71); escala mínima de cámara (plancha, press por encima de la cabeza); orden de capas del equipo cercano en tumbado (banca); pierna cercana del puente de glúteo (contorno vacío); discos de la sentadilla a la altura de la cara | 0 | - | pendiente |
| A-r | PR-2 | accesibilidad, reviewer | Revisión de la ola A (solo lectura) | A | - | pendiente |
| A-v | PR-2 | usuario | Revisión visual de la ola A (PC-4a) | A-r | usuario | pendiente |
| B1 | PR-3 | ux, redactor-ux, backend | Datos ola 1: horizontal-press (fase baja), vertical-pull (piernas en X), row y squat (brazo que abraza, barra en la cara), overhead-press, leg-raise (pie como placa), hip-thrust, hold, hip-abduction (figura de pie en máquina sentada) | A | - | pendiente |
| B2 | PR-3 | legal (opus/high) | Textos de crédito IA (revisión humana obligatoria) | B1 | revisión humana | pendiente |
| B3 | PR-3 | backend o frontend | Activación AN-3b (`active` y `reviewedAt`) | B1, B2 | ✅requisitos (dado 2026-12-25) | pendiente |
| B4 | PR-3 | qa (sonnet/medium) | E2E `execution-animation.spec.ts` y comprobación de peso | B3 | - | pendiente |
| B5 | PR-3 | accesibilidad y reviewer | Revisión de la ola B (solo lectura) | B4 | - | pendiente |
| B6 | PR-3 | documentador (haiku/low) | AN-6: GLOSSARY, development-guide, NOTICE | B5 | - | pendiente |
| B-v | PR-3 | usuario | Revisión visual de la ola B (PC-4b) | B6 | usuario | pendiente |
| C1 | PR-4 | ux, redactor-ux, frontend | Ola 2: 7 patrones (dip, lateral-lunge, hip-extension, plank-dynamic, olympic-lift, jump, loaded-locomotion) | B | - | pendiente |
| C2 | PR-4 | ux, redactor-ux | PC-6: Turkish get-up, Child's pose y Cat-cow fuera de la demo | C1 | - | pendiente |
| C3 | PR-4 | qa y reviewer | Pruebas y revisión de la ola C | C2 | - | pendiente |
| C-v | PR-4 | usuario | Revisión visual de la ola C (PC-4a y PC-4b) | C3 | usuario | pendiente |
| D1 | PR-5 | debugger (sonnet/high) | Test intermitente `session-a11y.spec.ts:91` | - | - | pendiente |
| D2 | PR-5 | seguridad y accesibilidad (solo lectura) | Hallazgos del PR #45, incluido S-01 (caché del SW guarda HTML como pose) | - | - | pendiente |
| D3 | PR-5 | agente dueño | Arreglos de D1 y D2 | D1, D2 | - | pendiente |
| D4 | PR-5 | reviewer | Revisión de D3 (solo lectura) | D3 | - | pendiente |

Sin número asignado: la tabla de pasos de la ola C y D, y las dependencias B→C y 0→A, son supuestos de orden de este tablero. La sesión principal los confirma.

## Puntos de control (paran la ejecución)

1. Ola 0: ✅arquitectura dado (2026-12-25). Pendiente de registrar en el ADR 0016.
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
| Legal en paralelo; lo muy legal queda pendiente hasta que el repositorio sea público | vigente |
| R1 a R7 basta su revisión; fuera Child's pose, Cat-cow y Turkish get-up | vigente |
| Ola D en paralelo con C | vigente |

## Pendientes del usuario

- Revisión visual de PC-4a y PC-4b por ola.
- Fusiones a `develop`.
- Promoción a `main`: no pedida.
- Revisión humana de textos legales y de los 60 consejos (`revisado=no`).

## Solapes de zona a vigilar

- Ola C y Ola D van en paralelo: confirmar zonas disjuntas antes de lanzar (C toca datos de patrones y pruebas; D toca `session-a11y.spec.ts` y el service worker).
- B3 (activación) y C1 escriben en los mismos archivos de datos de patrón: van en secuencia.

## Riesgos

- Dibujo sin revisión biomecánica experta: revisión visual del usuario por ola.
- Textos legales y consejos sin revisión humana no pueden publicarse.
- Conteo inconsistente: los datos indican 264 elegibles y 261 cubiertos tras excluir 3 (ADR 0016, PC-6), pero el informe de la ola C habla de 262. Confirmar con `pm` antes de cerrar la cobertura.
- Los requisitos y el ADR 0016 aún dicen «Borrador» y «Propuesto» en el archivo: riesgo de contradicción hasta que `pm` y `arquitecto` actualicen.
- Hallazgo S-01 (caché del SW con HTML como pose): riesgo de seguridad y de fallo visual en producción hasta el arreglo de D3.

## Historial

- 2026-12-25: tablero creado a partir del estado informado por la sesión principal. ✅requisitos (animaciones) y ✅arquitectura (ADR 0015 y 0016) dados por el usuario. Ola 1 y figura v2 hechas. Olas 0, A, B, C y D pendientes. Sin commit.
