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

## Límite de esta declaración

Una IA no puede garantizar que su salida no se parezca a obras vistas durante su entrenamiento. Se afirma el proceso seguido (arriba), no la ausencia absoluta de parecido. Los esquemas de «figura de personaje con articulaciones» y de barra, mancuerna o banco son formas genéricas del dominio.

## Estado de verificación

En la sesión que hizo el rediseño v2 **no se pudo ejecutar nada** (el agente no tenía shell ni navegador): no se renderizó la maqueta, no se corrieron `construir.mjs`, `animaciones.mjs` ni `contraste.mjs`, y los contrastes y porcentajes de encuadre que figuran en `figura.md` son cálculos a mano. La sesión principal debe ejecutarlos y renderizar capturas antes de dar el material por bueno.

Los archivos `figura.svg`, `props.svg` y `ejemplos/*.svg` son de la v1, no coinciden con el rig actual y se proponen para borrar.

## Pendiente de revisión

- `legal`: licencia y titularidad (arriba), y el texto del crédito.
- `reviewer`: coherencia entre `rig.js`, `maqueta.html` y los datos de `ejemplos.js`.
- `accesibilidad`: contraste real de la figura, el halo y la iluminación con transparencia; movimiento reducido.
