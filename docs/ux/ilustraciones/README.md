# Ilustraciones genéricas por grupo muscular (CA-73) y favicon C-16 (CA-75)

- Estado: propuesta de `ux`, 2026-12-06. Diseño propio; sin fuentes externas. **No se renderizaron en esta sesión** (sin Bash): ver [galeria.html](galeria.html).
- Uso: una por valor de `body_part` del ejercicio. Si el ejercicio no trae imagen del catálogo, se muestra esta. Tamaños: 56 × 42 en listas y 236 × 177 en la ficha (misma proporción 4:3, sin recorte).
- Instalación en la app: `src/assets/illustrations/<body_part>.svg` (carpeta de `frontend`, tarea 16b). El prototipo trae una copia en su sprite.

## Estilo y color

Figura esquemática de trazo redondeado, con el grupo muscular resaltado en brasa. Cada archivo lleva su **propio fondo** (rectángulo `#362B25` con disco `#2A211D`), igual que el logo conserva su cuadrado carbón: se leen igual en tema oscuro y claro y no dependen de variables CSS. Solo usan colores de marca de los tokens Brasa.

| Uso | Color | Contra | Ratio (fórmula WCAG) | Mínimo |
|---|---|---|---|---|
| Contorno de la figura | hueso `#F6F1E8` | disco `#2A211D` / fondo `#362B25` | 14,00 / 12,21 | 3 (gráfico) |
| Grupo resaltado | brasa `#F26A21` | disco `#2A211D` / fondo `#362B25` | 5,14 / 4,48 | 3 (gráfico) |
| Detalle de espalda (columna, trapecio) | arena `#E9C9A0` | disco `#2A211D` | 9,99 | 3 (gráfico) |

Los ratios vienen de la tabla de [sistema-diseno.md §2.1](../sistema-diseno.md); `verificacion/contraste.mjs` los recalcula en el bloque «Colores fijos» (no ejecutado en esta sesión). Son gráficos informativos, no texto. El grupo se distingue también por la forma (zona resaltada), no solo por el color.

## Texto alternativo (es-CL)

Cada SVG lleva además `<title>` con una versión corta. En la app, el texto alternativo va en el `alt` o `aria-label` de quien la usa, con esta redacción (la revisa `redactor-ux`; clave `exercise.art.alt.<body_part>`). En una lista donde el nombre del ejercicio ya está al lado, `accesibilidad` puede decidir marcarla como decorativa (`alt=""`); en la ficha va siempre.

| Archivo | `body_part` | Texto alternativo |
|---|---|---|
| `chest.svg` | `chest` | Ilustración genérica de pecho: figura de frente con el pectoral resaltado. |
| `back.svg` | `back` | Ilustración genérica de espalda: figura de espaldas con los dorsales resaltados y la columna marcada. |
| `shoulders.svg` | `shoulders` | Ilustración genérica de hombros: figura de frente con los deltoides resaltados. |
| `arms.svg` | `arms` | Ilustración genérica de brazos: figura de frente con los brazos resaltados. |
| `legs.svg` | `legs` | Ilustración genérica de piernas: dos piernas con muslos y rodillas resaltados. |
| `abs.svg` | `abs` | Ilustración genérica de abdomen: figura de frente con los abdominales resaltados. |
| `full_body.svg` | `full_body` | Ilustración genérica de cuerpo completo: figura en salto de tijera con todo el cuerpo resaltado. |
| `cardio.svg` | `cardio` | Ilustración genérica de cardio: corazón con una línea de pulso. |

Cuando el catálogo traiga una ilustración o foto propia del ejercicio, el texto alternativo es el nombre del ejercicio y la ilustración genérica deja de mostrarse (CA-73).

## Tamaño

Cada archivo pesa alrededor de 1 KB (límite del encargo: 10 KB). Medir con `wc -c docs/ux/ilustraciones/*.svg`; **no se midió** en esta sesión.

## Favicon C-16 (CA-75)

- Archivo: [favicon-c16.svg](favicon-c16.svg). Mismo dibujo que la sección 2 de [icono-prueba.html](../prototipos/icono-prueba.html): dos cuernos en U (hueso) sobre una barra con discos (brasa), sin cabeza, sobre cuadrado carbón de esquinas redondeadas.
- Contraste del glifo: hueso / carbón 16,19; brasa / carbón 5,95 (gráfico, mínimo 3).
- Uso previsto: `<link rel="icon" type="image/svg+xml" href="/favicon-c16.svg">` y un `.ico` o PNG de 32 px de respaldo para navegadores sin SVG. A 16 px el trazo del cuerno mide 2,1 px.
- Pendiente: que `marketing` lo adopte como archivo de marca en `docs/marketing/marca/` (fuera de la zona de `ux`) y revisar el render a 16 px en una pestaña real.
