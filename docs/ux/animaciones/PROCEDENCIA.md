# Procedencia de las animaciones de ejecución

Declaración honesta de cómo se hizo este material, para que `legal` y `reviewer` la revisen. No es un dictamen jurídico. **Escrito a mano por un agente** (`ux`), no generado por un script.

## Quién y cuándo

- Autor: el agente `ux` (una IA: Claude Sonnet 5.5, vía Claude Code), el 2026-12-12, por encargo del propietario del proyecto. Primera versión (v1) y rediseño (v2) en la misma fecha.
- Licencia prevista: Apache-2.0, como el resto del repositorio. **Pendiente de `legal`**: la titularidad de una obra hecha por IA y su compatibilidad con esa licencia; el texto del crédito es `execution.credit.ai` o `execution.credit.own` según su dictamen.

## Cómo se hizo

1. **Geometría escrita a mano.** El rig (`herramientas/rig.js`), las proporciones del personaje (cabeza, tronco, pelvis, miembros), los largos y grosores, la cámara por plantilla, los husos de los músculos y los contornos del equipo (barra, mancuerna, banco) los escribió el agente como números, fórmulas y trazos SVG, sin partir de ningún dibujo ajeno.
2. **Poses calculadas con cinemática propia.** Cada pose sale de ángulos de articulación (`dir(phi) = (sin phi, cos phi)`) y de los largos de segmento de `figura.md`. Las comprobaciones de ejemplo (altura de la barra sobre el pecho, posición de la cadera en el fondo de la sentadilla) se hicieron a mano con esa fórmula.
3. **Ángulos plausibles.** Los rangos de `LIMITES` y los ángulos de cada pose se eligieron por conocimiento general de biomecánica del ejercicio, sin copiar una fuente. No son medidas de una persona real ni un dato clínico.
4. **Estilo.** Personaje estilizado de formas simples (círculos y trazos gruesos con contorno), tokens `--an-*` ligados al sistema de diseño, músculo en huso con halo, equipo en perspectiva oblicua.
5. **Plantillas.** La lista de 30 plantillas y la asignación de ejercicios (`plantillas.md`) se hicieron a mano sobre los 285 nombres de `docs/investigacion/consejos-tecnica.md`; un script (`docs/ux/verificacion/animaciones.mjs`) comprueba que cada ejercicio queda en una sola plantilla o en la tabla de excluidos.
6. **La maqueta** (`maqueta.html`) se escribió a mano con copias de `rig.js` y `ejemplos.js` entre marcadores; `herramientas/construir.mjs` la regenera exactamente desde esos archivos y `animaciones.mjs` comprueba que son idénticas byte a byte.

## Qué NO se hizo

- No se usó ningún modelo de imagen ni de video: ninguna imagen, textura ni animación sale de un generador.
- No se calcó, vectorizó ni copió ninguna animación, imagen o captura de otras apps o bancos de ejercicios (Hevy, RepCount, Pump, MuscleWiki, openGym, Everkinetic y similares). No se abrieron ni consultaron sus animaciones para esta tarea.
- No se descargó ningún activo externo; no hay fuentes ni librerías de animación nuevas ni dependencias npm.

## Figura v2 de la app (ilustración plana, 2026-12-25)

- **Dibujo:** las siluetas de la figura v2 (22 piezas, lateral y frontal), sus sombras, la tabla de músculos por región y el restyle del equipo los dibujó **a mano el agente `ux`** como coordenadas en el marco del rig del ADR 0016, con proporciones de canon genéricas (cabezas). Sin calco, sin imágenes de referencia, sin IA generativa de imagen y sin consultar animaciones de otras apps. Especificación y lámina: [figura-v2.md](figura-v2.md) y [figura-v2.svg](figura-v2.svg).
- **Implementación:** el agente `frontend` copió esas cadenas `d` tal cual en `apps/web/src/features/execution/animation/figure.ts`. Cambios propios, también escritos a mano como coordenadas: la sombra de flanco del abdomen frontal (`f-ab-s`, borde interior curvo) y una sombra de flanco nueva para la pelvis frontal (`f-pv-s`), para que el sombreado lateral sea continuo; las formas del equipo (kettlebell, asa, cuerda) y el ajuste de datos del patrón `push-up` (muñeca y giro del cuerpo para que la mano abierta apoye plana).
- **Modelo:** en esta fase, `ux` y `frontend` usaron Claude Opus 5.5.
- **Everkinetic:** en la figura v2 **no se abrieron ni se usaron** las poses de Everkinetic.
- **Verificación:** `ux` dibujó la v2 sin Bash (no pudo ejecutar ni renderizar nada); `frontend` la implementó y la renderizó, y ahí sí se ejecutó: pruebas de geometría (CAV-01 a CAV-14 automatizables), contraste de los tokens `--an-*` reales (`figure-tokens.test.ts`) y hojas de contacto renderizadas con el código de la app en [antes-despues/despues/](antes-despues/despues/).

## Límite de esta declaración

Una IA no puede garantizar que su salida no se parezca a obras vistas durante su entrenamiento. Se afirma el proceso seguido (arriba), no la ausencia absoluta de parecido. Los esquemas de «figura de personaje con articulaciones» y de barra, mancuerna o banco son formas genéricas del dominio.

## Estado de verificación

Esta sección se refiere a la maqueta (rediseño v2 del 2026-12-12), no a la figura v2 de la app (arriba). En la sesión que hizo aquel rediseño **no se pudo ejecutar nada** (el agente no tenía shell ni navegador): no se renderizó la maqueta, no se corrieron `construir.mjs`, `animaciones.mjs` ni `contraste.mjs`, y los contrastes y porcentajes de encuadre que figuran en `figura.md` son cálculos a mano. La sesión principal debe ejecutarlos y renderizar capturas antes de dar el material por bueno.

## SVG obsoletos (v1)

**Recomendación de `ux`: borrar** `figura.svg`, `props.svg` y `ejemplos/*.svg` (10 archivos). Pendiente de la aprobación del propietario; no se ha borrado nada.

- No coinciden con el rig ni con la figura v2; conservarlos con una cabecera «obsoleto» no evita que alguien los tome como referencia.
- El historial de git los conserva, así que la procedencia descrita arriba sigue siendo comprobable.
- La app no los usa. `animaciones.mjs` (bloque 6) solo los revisa si la carpeta `ejemplos/` existe.
- Al borrarlos quedan menciones en texto (no enlaces) en `figura.md`, `patrones.md`, `props.md` y `figura-v2.md`; se entienden como referencias históricas.
- `figura-v2.svg` **no** es obsoleto: es la fuente de las siluetas.

## Pendiente de revisión

- `legal`: licencia y titularidad (arriba), y el texto del crédito.
- `reviewer`: coherencia entre `rig.js`, `maqueta.html` y los datos de `ejemplos.js`.
- `accesibilidad`: contraste real de la figura, el halo y la iluminación con transparencia; movimiento reducido.
