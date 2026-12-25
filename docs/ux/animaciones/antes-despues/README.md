# Animaciones: antes y después

Hojas de contacto PNG para comparar la calidad visual de las animaciones propias (ADR 0016) antes y después de mejorarlas.

## Qué muestra cada hoja

- Una fila por ejercicio: el primer ejercicio de cada uno de los 23 patrones y 4 ejercicios extra con equipo (barra y cajón, mancuernas y banco, máquina de palanca, poleas y cables). En total, 27 filas repartidas en 7 hojas (`hoja-01.png` … `hoja-07.png`), 4 filas por hoja.
- En cada fila, 4 instantes del ciclo (0 %, 25 %, 50 % y 75 %) en tema oscuro, más el instante del 50 % en tema claro (el recuadro blanco). Bajo cada recuadro aparecen el instante y la fase del motor (`rest`, `eccentric`, `concentric`, `isometric`).
- El título de la fila indica el patrón, el ejercicio, la preparación (`setup`), la vista y por qué está en la hoja.
- Los músculos (husos naranjas: lleno el principal y rayado el secundario) salen del catálogo propio (`catalog/own/nombres-ejercicios.csv` y `overrides.csv`), como en la app.

La figura se dibuja con el render real (`buildLayers` de `figure.ts` y `FigureSvg`) y con los estilos de la app (`theme.css` y `features.css`). Los patrones siguen en borrador.

## Carpetas

- `antes/`: capturadas en `develop` a la altura de 1770fab, antes de mejorar la calidad visual.
- `despues/`: destino por defecto del comando; se regeneran cuando cambie la figura o un patrón.

## Regenerar

Desde la raíz del repositorio:

```sh
pnpm --filter @app/shared build
pnpm --filter @app/web animations:sheet               # escribe en despues/
pnpm --filter @app/web animations:sheet /tmp/hojas     # escribe en otra carpeta
```

El script (`apps/web/scripts/animation-contact-sheet.ts`) no abre puertos: carga `contact-sheet.tsx` con Vite en modo middleware y hace la captura con el Chromium de Playwright (`pnpm --filter @app/web exec playwright install chromium` si falta). Solo reemplaza los `hoja-NN.png` de la carpeta de destino y rechaza `antes/` como destino: es la referencia original y ya no se puede regenerar. La lógica de las hojas está cubierta por `contact-sheet.test.tsx`.
