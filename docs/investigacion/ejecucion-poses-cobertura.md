# Poses de Everkinetic: cobertura medida y tabla de emparejamiento (EJ-2a)

- Fecha: 2026-12-12. Autor: `integraciones`.
- Entradas: [ADR 0015](../adr/0015-ver-ejecucion.md) (D1, D2, D8), [investigación de GIF y vídeo](ejecucion-gif-video.md), [dictamen de `legal`](../legal/ejecucion.md) (borrador, §1 y §8).
- Archivos: `apps/web/src/assets/exercise-media/everkinetic-pairing.json` (tabla), `exercise-media.manifest.pending.json` (manifiesto de ejemplo, **no activo**) y `exercise-media.manifest.json` (activo, vacío).

## Resumen

| Dato | Valor |
|---|---|
| Ejercicios elegibles del catálogo (`isDemoEligible`) | 264 |
| Con pose emparejada | **88 (33 %)**: 68 de confianza `exact` y 20 de confianza `close` |
| Núcleo aprobado elegible con pose | **40 de 58** |
| Poses (archivos PNG) | 176 (2 por ejercicio) |
| Peso total medido | **7 355 872 bytes (7,36 MB)** de 25 MB de biblioteca |
| Peso por pose | mínimo 15 104, máximo 66 594, media 41 794 bytes (tope NF-22: 102 400) |
| Peso por ejercicio (dos poses) | máximo 128 678 bytes |
| Dimensiones | de 372 a 1075 px de ancho y de 166 a 1100 px de alto, en escala de grises |
| Manifiesto pendiente | 58 469 bytes (tope 153 600) |

Los números del script, con el manifiesto pendiente (`--check --manifest ...pending.json` falla a propósito por la revisión humana; la línea sale al generarlo con una aprobación de prueba):
`elegibles 264 | con poses 88 | con clip 0 (≤ 30) | núcleo elegible con demostración 40/58 | biblioteca 7.4 MB de 25`.

**Frente a la estimación del ADR (90 a 120):** quedó en 88, al borde inferior, porque solo se aceptaron coincidencias exactas o muy cercanas. **Frente al peso supuesto (unos 12 a 40 KB por pose):** la media real es 41,8 KB; el total de poses sigue lejos del presupuesto (≈ 13 MB estimados en el ADR para 264 × 2 × 25 KB; aquí, 7,4 MB para 88 ejercicios).

Por parte del cuerpo, con pose: brazos 26, piernas 25, pecho 14, espalda 12, abdomen 6, hombros 5. Hombros queda corto (5 de 28) porque Everkinetic agrupa muchos ejercicios de hombro sin PNG.

## Fuente y commit fijado

- Repositorio `everkinetic/data`, commit **`446bb9a3d0c3beb6b84f7c9d77dfc8af707a2ab6`** (rama `main`, 2022-02-20, «Update README»). `master` está en `6f3ce86…` (el commit citado por el dictamen de `legal`); `main` solo agrega 2 commits sobre `master` que tocan `README.md` y `.travis.yml`, así que los PNG de `dist/` son los mismos.
- Los PNG vienen de `dist/png/NNNN-relaxation.png` (posición 1, póster) y `dist/png/NNNN-tension.png` (posición 2). El mapeo id → archivo sale de `dist/exercises.json` (campo `png`).
- `LICENSE.md` del repositorio: sha256 `5049f48bb0fecbaa7974ac5d5f38ade23e829df637fa2f65c5fb3c74ec086a52`; es el texto de CC BY-SA 4.0 (la API de GitHub también reporta `CC-BY-SA-4.0`).
- Verificado con red el 2026-12-12: el script de descarga bajó los 176 PNG a un directorio temporal fuera del repositorio, comprobó bytes y sha256 de cada uno contra la tabla y la segunda ejecución no descargó nada (ya presentes). Los PNG no están en el repositorio (D-FV-12).

## Criterio de emparejamiento

1. Un ejercicio del catálogo se empareja con un ejercicio de Everkinetic solo si es el mismo movimiento con el mismo equipo.
   - `exact`: mismo ejercicio con otro nombre (`Bench Press: Barbell` ↔ `Barbell bench press`).
   - `close`: variante mínima que no cambia el patrón (`Body Row` ↔ `Inverted row`, `Preacher Curl: Barbell` ↔ `Preacher curl` con barra Z).
2. Uno a uno: una pose de Everkinetic no sirve a dos ejercicios (si no, dos ejercicios compartirían archivo y R10 lo rechazaría).
3. Solo ejercicios con los dos PNG en `dist/png/` y solo los elegibles (nada de cardio, movilidad ni estiramientos).
4. Se miraron a ojo dos imágenes dudosas (`Body Row`, aceptada como `close`; la elevación posterior apoyada en banco, descartada). Las demás se emparejaron por título, equipo y descripción, sin ver la imagen.

Confianza `close` (20), para revisar en PC-5: Machine chest press, Decline push-up, Neutral-grip lat pulldown, Inverted row, Back extension, Seated barbell overhead press, Incline dumbbell curl, Preacher curl, Dumbbell preacher curl, Cable curl, Skull crusher, Lying dumbbell triceps extension, Cable bar pushdown, Sissy squat, Box squat, Glute bridge, Cable glute kickback, Banded squat, Cable crunch y Lying leg raise.

## Emparejamientos dudosos descartados (ejemplos)

| Ejercicio del catálogo | Candidato en Everkinetic | Motivo del descarte |
|---|---|---|
| Rear delt dumbbell raise (de pie, inclinado) | `0032` Bent Over Rear Deltoid Raise With Head On Bench | La imagen muestra el torso apoyado en un banco inclinado: otro ejercicio y otro equipo (se vio la imagen) |
| Cable fly | `0057` Flat Bench Cable Flys | Se hace tumbado en banco; el catálogo es de pie en polea |
| Dumbbell pullover | `0046` Bent Arm / `0079` Straight Arm Dumbbell Pullover | Son dos variantes distintas y el catálogo no dice cuál |
| Barbell row | `0026` Reverse Grips Bent Over Barbell Rows | Es el agarre supino, otra variante |
| Dumbbell sumo squat | `0152` «Pile Squat with Dumbbell» | Probablemente «plié» mal escrito, pero no se pudo confirmar |
| Pistol squat | `0147` One Leg Squat with Barbell | Pistol es peso corporal y a una pierna; este lleva barra |
| Reverse curl (barra Z) | `0257` Biceps Curl: Dumbbell (Reverse) | Cambia el equipo (mancuerna) |
| Smith machine calf raise | `0280` Smith Machine Reverse Calf Raises | «Reverse» no es el movimiento del catálogo |
| Overhead dumbbell triceps extension | `0192`/`0198` Triceps Extension: Dumbbell (Seated/Standing) | Dos variantes y el catálogo no distingue |
| Arnold press, Dumbbell shoulder press, Machine shoulder press, Incline machine chest press, Chin-up, Lat pulldown (barra ancha) | títulos exactos o casi exactos (`0006`, `0012`, `0003`, `0084`, `0089`, `0097`) | El ejercicio existe en `exercises.json`, pero **no tiene PNG en `dist/png/`** (lista `png` vacía). Es lo que más cobertura quita (varios del núcleo caen por esto) |

Núcleo elegible sin pose (18): Cable fly, Chin-up, Lat pulldown, Barbell row, One-arm dumbbell row, Barbell overhead press, Dumbbell shoulder press, Machine shoulder press, Face pull, Reverse pec deck, Overhead dumbbell triceps extension, Goblet squat, Bulgarian split squat, Barbell hip thrust, Plank, Hanging leg raise, Russian twist y Kettlebell swing. Son los candidatos naturales para los clips de EJ-2b.

**Posible mejora no hecha:** el repositorio guarda además `src/images-web/` (512 archivos) y `src/images-png-unknown/`, que podrían cubrir los títulos sin PNG en `dist/`. No se usaron: las rutas, la nomenclatura y la procedencia son distintas y el dictamen de `legal` solo describió `dist/`. Si se quiere subir la cobertura, es trabajo aparte con su revisión.

## Cómo queda cada ejercicio en el manifiesto

- `nameEn`: el del catálogo, sin editar.
- Archivo: `<slug>-pose1.<sha256[0:12]>.png` y `<slug>-pose2.<sha256[0:12]>.png`; la ruta upstream queda en `upstreamPath`.
- Crédito común `everkinetic`: autor «Everkinetic», CC BY-SA 4.0 con su URL, origen `https://github.com/everkinetic/data`, cambios «Sin cambios en las imágenes; se muestran alternadas (posición 1 y 2)» (lo pide el dictamen de `legal`, §1.4).
- `legalApproval` de la fuente: **no hay aprobación todavía**. El manifiesto activo sigue vacío. El de ejemplo (`…manifest.pending.json`) lleva `humanReviewer: "PENDIENTE"` y fecha `1970-01-01`, y `--check` lo rechaza por eso, a propósito.

Para activarlas, cuando el usuario dé la revisión humana del dictamen (PC-4):

```sh
node apps/web/scripts/fetch-exercise-media.ts --build-manifest \
  --approval-ref docs/legal/ejecucion.md --approved-at AAAA-MM-DD --reviewer "<nombre de quien revisó>"
node apps/web/scripts/fetch-exercise-media.ts --check
node apps/web/scripts/fetch-exercise-media.ts
```

`--build-manifest` rechaza un revisor vacío o «PENDIENTE», valida el resultado con `--check` antes de escribir y conserva lo que no sea de Everkinetic.

## Riesgos

1. **Licencia 3.0 vs 4.0.** El repositorio `everkinetic/data` declara CC BY-SA 4.0 y su `LICENSE.md` es el texto 4.0; las versiones de estas imágenes en Wikimedia Commons figuran como CC BY-SA 3.0 (investigación, §A1). Se acreditó 4.0 porque es lo que declara el repositorio del que se descargan; no se pudo comprobar que quien lo publica sea el titular de los derechos ni que la 4.0 sea válida para obras publicadas antes bajo la 3.0. Pedir a `legal` que confirme cuál acreditar (o si conviene nombrar las dos).
2. **Procedencia.** El repositorio es una reedición de datos (de Greg Priday / everkinetic.com, sitio original caído). El trazo es de alto contraste y podría ser un calco de fotografías (S2 de `legal`, sin confirmar). No hay contacto verificable del autor.
3. **Pose en dos archivos y «adaptación».** Mostrarlas alternadas sin modificarlas probablemente no es adaptación (dictamen §1), pero el dictamen sigue en borrador y sin revisión humana. Hasta entonces ningún archivo entra al manifiesto activo.
4. **Calidad de la coincidencia.** Las 20 `close` y la correspondencia de equipo (por ejemplo barra recta frente a barra Z) las debe mirar el usuario en la muestra (PC-5), que todavía no existe para poses: la hoja de muestra del ADR está pensada para el repositorio de medios de los clips.
5. **Dependencia de un commit en GitHub.** Si `everkinetic/data` desaparece o reescribe el historial, `media:fetch` falla y la app compila sin poses (el sha256 impide que cambie el contenido). Un espejo propio de las 88 imágenes pesaría 7,4 MB y exigiría decidir dónde alojarlo (PC-2).
6. **Peso por imagen.** Las poses miden hasta 1075 × 1100 px: muy grandes para una hoja móvil. Se sirven sin recomprimir porque el dictamen no admite modificarlas (S1); si `legal` aceptara una recompresión sin pérdida de píxeles de las que ya cumplen NF-22, el peso bajaría, pero cambiaría el sha256 y la procedencia pasaría a «adaptación».
