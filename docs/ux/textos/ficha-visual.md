# Textos de la ficha visual del ejercicio (es-CL, tratamiento «tú»)

Fuente: [requisitos de la ficha visual](../../requisitos/ficha-visual-ejercicios.md) (CA-86 a CA-101, CA-110, NF-20, D-FV-08 y D-FV-09). Mismo formato y convenciones que [textos-es-CL.md](textos-es-CL.md). Textos redactados desde cero para Buffalo Gym.

## Convenciones propias de este archivo

- **Variables:** `{ejercicio}` (nombre del ejercicio), `{principal}` (etiqueta de la taxonomía del músculo principal), `{secundarios}` (etiquetas de la taxonomía separadas por coma, la última con « y »), `{musculos}` (lista de etiquetas), `{n}` (cantidad de secundarios).
- **Etiquetas de músculos:** salen siempre de `packages/shared/src/taxonomy.ts` (una sola fuente de verdad, NF-20). Estos textos no las repiten.
- **Plurales:** formas `one` / `other` separadas por ` / `, igual que en `textos-es-CL.md`.
- **Estado de revisión:** `ficha.tips.notice` y las líneas de Créditos pasan por `legal` antes de publicarse (D-FV-09). Los demás textos no necesitan esa revisión.

## Títulos y leyenda del mapa

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `ficha.map.title` | Músculos que trabaja | Ficha, título de la sección del mapa | Máx. 30 caracteres |
| `ficha.map.view.front` | Vista frontal | Ficha, título visible sobre la figura de frente | CA-86 |
| `ficha.map.view.back` | Vista posterior | Ficha, título visible sobre la figura de espalda | CA-86 |
| `ficha.map.legend.primary` | Principal | Leyenda del mapa, junto a su muestra de color y patrón | CA-94: la muestra lleva patrón además de color. Máx. 12 caracteres |
| `ficha.map.legend.secondary` | Secundario | Leyenda del mapa, junto a su muestra de color y patrón | Misma nota. Máx. 12 caracteres |
| `ficha.map.legend.none` | Sin resaltar | Leyenda, solo si el resto del cuerpo se muestra como muestra | Opcional; el integrador decide si hace falta |

## Lista visible de músculos

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `ficha.muscles.primary` | Principal: {principal} | Ficha, lista de texto bajo el mapa | CA-93: la misma lista que lee el lector de pantalla |
| `ficha.muscles.secondary` | Secundario: {secundarios} / Secundarios: {secundarios} | Ficha, lista de texto bajo el mapa | Plural según `{n}` |
| `ficha.muscles.secondary.none` | Sin músculos secundarios registrados. | Ficha, en lugar de la línea de secundarios | CA-90. No hay sección vacía ni título suelto |
| `ficha.muscles.deep` | Es un músculo profundo: el mapa marca la zona visible más cercana. | Ficha, nota bajo la lista cuando el músculo es profundo | CA-88. Aplica a manguito rotador, psoas, braquial, sóleo y tibial anterior |

## Nombre accesible del mapa (CA-93)

El lector de pantalla lo anuncia una sola vez; el dibujo en sí queda oculto para la tecnología de apoyo.

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `ficha.map.a11y.name` | {ejercicio}. Principal: {principal}; Secundarios: {secundarios}. | Nombre accesible (`aria-label` del contenedor del mapa) | Formato fijo de CA-93. Con un solo secundario, el integrador usa `ficha.map.a11y.name.one` |
| `ficha.map.a11y.name.one` | {ejercicio}. Principal: {principal}; Secundario: {secundarios}. | Idem, con un solo músculo secundario | `{secundarios}` trae una sola etiqueta |
| `ficha.map.a11y.name.noSecondary` | {ejercicio}. Principal: {principal}; sin músculos secundarios. | Idem, sin secundarios | CA-90 |
| `ficha.map.a11y.name.undrawable` | {ejercicio}. Principal: {principal}. Este músculo no se marca en el mapa. | Idem, cuando el principal no es dibujable | CA-89. Sin lista de secundarios en el nombre; van en la lista visible |

## Músculo que no se puede dibujar (CA-89)

No se resalta nada. El texto explica el motivo y la lista de músculos sigue visible.

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `ficha.undrawable.title` | Sin zona que marcar | Ficha, título del aviso que reemplaza al resalte | Máx. 30 caracteres |
| `ficha.undrawable.body` | Este ejercicio trabaja sobre todo {principal}, que no se puede marcar en el mapa. Abajo ves los músculos que participan. | Ficha, bajo el título | `{principal}` en minúscula inicial, tal como viene de la taxonomía (p. ej. «sistema cardiovascular»). Aplica a cardiovascular, columna torácica y tobillo |
| `ficha.core.note` | Trabaja la zona central: abdomen, oblicuos y lumbar. | Ficha, nota bajo el mapa si el principal es core | D-FV-08. Se resaltan esas tres zonas |
| `ficha.fullBody.note` | Trabaja todo el cuerpo, por eso se resalta la figura completa. | Ficha, nota bajo el mapa si el principal es cuerpo completo | D-FV-08 |

## Aclaraciones de términos poco conocidos (NF-20)

Se muestran como texto breve junto al nombre del músculo (descripción desplegable o línea de apoyo, a decisión de `frontend`). Textos cortos, de una línea o dos a 360 px.

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `ficha.gloss.hip_flexors` | Psoas: músculo profundo de la cadera que sube el muslo hacia el tronco. | Junto a «Flexores de cadera (psoas)» | Código `hip_flexors` |
| `ficha.gloss.brachioradialis` | Braquiorradial: músculo del antebrazo que ayuda a doblar el codo. | Junto a «Braquiorradial» | Código `brachioradialis` |
| `ficha.gloss.soleus` | Sóleo: músculo profundo de la pantorrilla, bajo el gemelo. | Junto a «Sóleo» | Código `soleus` |

## Consejos de técnica: títulos, aviso y estado vacío

Los textos de cada ejercicio están en [consejos-tecnica.md](consejos-tecnica.md).

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `ficha.tips.title` | Consejos de técnica | Ficha, título de la sección | Reemplaza a `exercise.howTo` en los ejercicios con consejos revisados |
| `ficha.tips.start` | Posición inicial | Ficha, título de la subsección 1 | CA-97 |
| `ficha.tips.move` | Ejecución | Ficha, título de la subsección 2 | CA-97 |
| `ficha.tips.mistakes` | Errores comunes | Ficha, título de la subsección 3 | CA-97 |
| `ficha.tips.breath` | Respiración | Ficha, título de la subsección 4 | CA-97 |
| `ficha.tips.notice` | Consejos orientativos. No reemplazan la guía de un profesional. | Ficha, aviso fijo bajo los consejos | CA-100. Sin promesas de salud ni consejo médico. Pasa por `legal` (D-FV-09) |
| `ficha.tips.empty` | Aún no hay consejos de técnica para este ejercicio. | Ficha, en lugar de la sección de consejos | CA-101. No se muestran títulos vacíos; la nota y los alias personales siguen visibles |

## Créditos (CA-110)

Se agregan a `credits.own` de [textos-es-CL.md](textos-es-CL.md). Pasan por `legal`. La lista de fuentes de imágenes (fase 2) usa `credits.license`, `credits.source.link` y `credits.license.link` que ya existen.

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `credits.map` | El mapa de músculos es un dibujo propio de Buffalo Gym. | Créditos, línea 1 de la sección de la ficha visual | D-FV-01. La procedencia detallada vive en `PROCEDENCIA.md` |
| `credits.tips` | Los consejos de técnica son textos propios de Buffalo Gym. | Créditos, línea 2 | CA-99 |
| `credits.images.none` | Por ahora la ficha no usa imágenes de terceros. | Créditos, mientras no haya fuentes de imágenes (fase 1) | Se oculta cuando exista la primera fuente de la fase 2 |

## Pendientes

- `ficha.map.legend.none`: confirmar con `ux` si la leyenda lleva la muestra «sin resaltar».
- `ficha.undrawable.body`: depende de que la taxonomía entregue la etiqueta del principal en minúscula inicial; si no, `frontend` debe ajustarla.
- `credits.map`: D-FV-02 pide que `PROCEDENCIA.md` diga que lo escribió un agente. Decidir con `legal` si Créditos también lo dice; hoy el texto solo dice «propio».
- Todo texto de aviso o créditos queda sujeto a la revisión de `legal` más revisión humana.
