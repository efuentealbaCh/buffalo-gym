# Logo de Buffalo Gym (PROVISIONAL)

Estado: borrador para elegir una dirección. Nada de esto está aprobado, publicado ni integrado en la app.

## Brief y supuestos

- Objetivo: identidad para una PWA de gimnasio de uso personal.
- Público: quien la usa a diario en el teléfono (**supuesto**).
- Acción principal: elegir una de las 4 propuestas.
- Nombre visible: «Buffalo Gym», **por confirmar** (ver `docs/pending.md`).
- «Buffalo» se dibuja como bisonte americano (joroba, melena, barba, cuernos curvos), no como búfalo de agua. **Por confirmar**.
- Tono: fuerza, energía, directo. Paleta cálida (brasa sobre carbón). **Supuesto**.
- Rotulación: letras propias dibujadas como trazos SVG; no dependen de ninguna fuente instalada ni de terceros.
- SEO, formularios y datos personales: no aplican a esta pieza.

## Propuestas

| | Concepto |
|---|---|
| A. Embiste | Cabeza frontal facetada: melena, cuernos en media luna, hocico y barba. La mirada inclinada transmite empuje. |
| B. Monograma BG | Letras B y G macizas bajo una cornamenta con copete. En tamaños pequeños se quita el copete. |
| C. Cuernos-barra | Los cuernos se prolongan en una barra con discos, sobre una cabeza compacta. Une animal y gimnasio. |
| D. Emblema | Bisonte de perfil, con la joroba dominante, en un sello circular con el nombre. En lockup y tamaños pequeños se usa el bisonte sin sello. |

Vista comparativa: [preview/png/board.png](preview/png/board.png).

## Comparativa

Valoración visual del diseñador sobre los renders; no se probó con usuarios.

| Criterio | A. Embiste | B. Monograma | C. Cuernos-barra | D. Emblema |
|---|---|---|---|---|
| Se reconoce el búfalo | Alto | Bajo (solo cuernos) | Medio | Alto |
| Se entiende «gimnasio» sin el nombre | Bajo | Bajo | Alto | Bajo |
| Lectura a 48 px | Buena | Buena | Aceptable (detalle fino) | Buena (sin sello) |
| Lectura a 16 px | Aceptable: cabeza con cuernos | Buena: «BG» legible, cuernos tenues | Débil: discos y cabeza se empastan | Aceptable: silueta con joroba, cuerno tenue |
| Icono maskable | Muy bueno, llena el círculo | Bueno | Aceptable, deja aire abajo y arriba | El texto del sello no se lee a 48 px |
| Riesgo | Muchas puntas; puede recordar estética deportiva genérica | Poco distintivo; en lockup repite la inicial | El más complejo; la cabeza queda pequeña | Dos composiciones distintas que mantener |

**Recomendación:** A como icono y marca principal, por reconocimiento y presencia en el círculo. D es la alternativa si se prefiere una silueta de animal entero.

## Archivos

Prefijos: `logo-a-embiste`, `logo-b-monograma`, `logo-c-barra`, `logo-d-emblema`.

| Sufijo | Uso |
|---|---|
| `-color.svg` | Marca a color sobre fondo claro |
| `-color-dark.svg` | Marca a color sobre fondo oscuro |
| `-mono.svg` | Una tinta (negro); cambiar `#000` para invertir |
| `-lockup.svg`, `-lockup-dark.svg`, `-lockup-mono.svg` | Marca con nombre, horizontal |
| `-maskable.svg` | Icono PWA 512×512, fondo a sangre, `purpose: "maskable"` |
| `-favicon.svg` | Versión simplificada y ampliada para 16 a 48 px, esquinas redondeadas |

Los SVG monocromos usan máscaras para los calados, así que el fondo se ve a través de ojos y separaciones.

## Reglas de uso (provisionales)

- Área de respeto: al menos 1/8 del ancho de la marca por cada lado.
- Tamaño mínimo: lockup 160 px de ancho. Bajo 64 px usar `-favicon.svg`. El sello de D, desde 128 px.
- No deformar, rotar, añadir sombras ni cambiar colores fuera de la paleta.
- Sobre fotos o fondos de color, usar la versión monocroma.
- Maskable: todo el dibujo queda dentro del círculo central de radio 204,8 sobre 512 (80 % del diámetro). Medido por píxeles: A 202,7; B 204,4; C 202,6; D 203,6. El margen es ajustado; no ampliar la marca.
- Antes de integrar: exportar PNG de 192 y 512 px (maskable y normal) y `apple-touch-icon` de 180 px. No generados aún.

```json
{ "src": "logo-a-embiste-maskable.svg", "sizes": "any", "type": "image/svg+xml", "purpose": "maskable" }
```

## Colores de marca

| Nombre | Hex | Uso |
|---|---|---|
| Carbón | `#1A1412` | Fondo oscuro, texto, fondo del icono |
| Hueso | `#F6F1E8` | Fondo claro, texto sobre oscuro |
| Brasa | `#F26A21` | Color principal de la marca |
| Óxido | `#A63D0F` | Melena; acento de texto sobre claro |
| Arena | `#E9C9A0` | Hocico sobre fondo oscuro |

Límites de contraste:

- Brasa sobre hueso da 2,72:1. No usarlo para texto ni controles sobre fondo claro; ahí se usa óxido (5,66:1). En el logo a color sí aparece (WCAG exime a los logotipos).
- Óxido sobre carbón da 2,86:1. En el logo es un plano secundario (melena, copete); no usarlo como texto sobre oscuro.

## Tokens de interfaz (propuesta)

Ratios calculados con la fórmula WCAG 2.x. Mínimo 4,5:1 en texto y 3:1 en componentes.

| Token | Claro | Par (claro) | Ratio | Oscuro | Par (oscuro) | Ratio |
|---|---|---|---|---|---|---|
| `--color-bg` | `#F6F1E8` | base | n/a | `#1A1412` | base | n/a |
| `--color-surface` | `#FFFFFF` | base | n/a | `#2A211D` | base | n/a |
| `--color-text` | `#1A1412` | bg / surface | 16,19 / 18,22 | `#F6F1E8` | bg / surface | 16,19 / 14,00 |
| `--color-text-muted` | `#5E524B` | bg / surface | 6,70 / 7,54 | `#BFB2A6` | bg / surface | 8,79 / 7,60 |
| `--color-primary` | `#A63D0F` | bg / surface | 5,66 / 6,37 | `#F26A21` | bg / surface | 5,95 / 5,14 |
| `--color-primary-contrast` | `#FFFFFF` | primary | 6,37 | `#1A1412` | primary | 5,95 |
| `--color-border` | `#857568` | bg / surface | 3,94 / 4,43 | `#8A7A6E` | bg / surface | 4,42 / 3,82 |
| `--color-focus` | `#1F6FB2` | bg | 4,70 | `#7CC4FF` | bg | 9,71 |
| `--color-success` | `#1E6B3A` | bg | 5,80 | `#7DD69A` | bg | 10,37 |
| `--color-warning` | `#7A5200` | bg | 6,15 | `#F2C14E` | bg | 10,86 |
| `--color-danger` | `#B3261E` | bg | 5,81 | `#FF8A80` | bg | 7,98 |

No verificados: `focus`, `success`, `warning` y `danger` sobre `surface`. Los estados deben acompañarse de icono o texto.

Tipografía de interfaz: `system-ui, sans-serif`; escala 13, 16, 20, 25, 31 px; pesos 400 y 700; interlineado 1,5 en texto y 1,2 en títulos. Espaciado: 4, 8, 12, 16, 24, 32, 48. Radios: 8 y 16.

## Pendientes y por confirmar

- Elegir propuesta.
- Confirmar nombre, bisonte frente a búfalo de agua y paleta.
- Originalidad: los dibujos se hicieron desde cero, sin medios de terceros, pero **no se buscaron marcas similares ni registros**. Si el nombre o el logo se usan en público o comercialmente, revisar disponibilidad de marca (`legal`).
- Probar el icono instalado en un dispositivo real (Android e iOS).
