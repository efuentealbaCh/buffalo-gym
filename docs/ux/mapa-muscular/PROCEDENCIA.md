# Procedencia del mapa muscular

Registro exigido por CA-109 y NF-21 de la [ficha visual](../../requisitos/ficha-visual-ejercicios.md). Cubre `mapa-frontal.svg` y `mapa-posterior.svg` y sus ids de región.

| Dato | Valor |
|---|---|
| Quién | El agente `ux` del equipo de Buffalo Gym, un asistente de IA (Claude, modelo Sonnet 5.5, vía Claude Code), por encargo del dueño del proyecto |
| Cuándo | 2026-12-12 |
| Con qué herramienta | Escritura directa de coordenadas SVG (rectas `L` y curvas `Q`) con la herramienta de escritura de archivos del agente. No se usó software de dibujo, editor vectorial, vectorizador ni script generador. El espejo derecho de cada región es un `<use>` con una transformación, escrito a mano |
| Licencia | Apache-2.0, la del repositorio (D-FV-01). Sin atribución obligatoria |
| Ids de región | Inventados para este proyecto (`pectoral-upper`, `lower-back`, etc.), en inglés kebab-case; no siguen la nomenclatura de ninguna librería |

## Qué se declara

1. **Lo escribió un agente de IA, a mano, como geometría.** Hay que decirlo sin rodeos: el dibujo no lo hizo una persona. D-FV-02 lo permite con esta declaración y el usuario aceptó esa condición el 2026-12-12. Si no convence, una persona puede redibujarlo conservando los ids de `regiones.md`.
2. **Sin modelos de imagen.** No se generó ninguna imagen con un modelo generador, ni de manera parcial ni como boceto. El agente es un modelo de lenguaje que escribió texto SVG.
3. **Sin calco.** No se abrió, descargó, trazó ni vectorizó ninguna imagen. No se partió de un SVG ajeno ni se modificó uno.
4. **No se miraron las fuentes prohibidas.** No se consultó, para este dibujo, contenido de Hevy, RepCount, openGym, Gym visual, MuscleMap, react-body-highlighter (ni react-native-body-highlighter), wger, free-exercise-db, ExerciseDB, RepDB ni resultados de Google Imágenes u otros buscadores de imágenes. El dibujo no deriva de ninguno.
5. **Láminas de Gray's: ninguna.** No se consultó ninguna lámina de *Gray's Anatomy* ni de otra obra, así que no hay láminas que citar ni calcar.
6. **De dónde salen las proporciones y la ubicación de los músculos:** del conocimiento general del agente sobre anatomía de superficie, aplicado a una figura estilizada (cabeza, cuello, tronco, brazos y piernas simples). No se tomaron medidas de ninguna imagen concreta.

## Límite de esta declaración

El agente no puede garantizar que su conocimiento general no refleje, de forma lejana, dibujos que vio durante su entrenamiento; solo puede afirmar que no consultó ni copió ninguno para esta tarea. Por eso la figura es deliberadamente simple (polígonos y curvas cuadráticas) y los límites entre músculos son aproximados. `legal` y `reviewer` deben confirmar la compatibilidad con Apache-2.0 y la ausencia de parecido evidente con obras ajenas (riesgo anotado en los requisitos).

## Verificación hecha y pendiente

- Hecho: el contenido de los SVG fue escrito y releído por el agente; los ids se cruzan con la taxonomía con `node docs/ux/verificacion/mapa.mjs`.
- No hecho en este paso: **no se renderizó el dibujo** (el entorno del agente no tenía Bash ni navegador). La forma, los solapes de regiones y el aspecto en claro y oscuro deben revisarse a ojo antes de aprobar el diseño.
- Pendiente: revisión humana del dibujo; revisión de `legal` (D-FV-14) y de `reviewer` (CA-109).

## Cómo comprobarlo (CA-109)

1. Leer este archivo y confirmar que no hay otros archivos del mapa en el repositorio (`git log --follow docs/ux/mapa-muscular/` debe mostrar solo commits propios del proyecto).
2. Abrir cada SVG: son pocas formas con coordenadas enteras y sin metadatos de ningún programa de dibujo (no hay `inkscape:`, `sodipodi:`, `<metadata>` ni imágenes incrustadas).
3. Si en el futuro se reemplaza el dibujo por uno hecho por una persona o con otra herramienta, actualizar la tabla de arriba antes de integrarlo.
