# Sistema de diseño de Buffalo Gym (dirección A «Brasa»)

- Estado: propuesta de `ux` para revisión. Dirección A y logo C ya elegidos por el usuario (✅requisitos, 2026-12-06). Los ratios y el prototipo **no se ejecutaron** en esta sesión (sin Bash): ver [Verificación](#12-verificación-y-qué-falta).
- Fecha: 2026-12-06
- Fuentes: [requisitos](../requisitos/buffalo-gym-mvp.md) (RP-06, CA-60 a CA-66, CA-75, CA-76, NF-05 a NF-07), [UX](buffalo-gym-mvp.md), [logo](../marketing/marca/logo.md), [maqueta A](maquetas/variant-a-brasa.html).
- Prototipo navegable (fuente de verdad de los componentes y del CSS): [buffalo-gym-prototipo.html](prototipos/buffalo-gym-prototipo.html). Prueba de iconos: [icono-prueba.html](prototipos/icono-prueba.html). Verificador de contraste: [contraste.mjs](verificacion/contraste.mjs).
- Sin referencias externas nuevas. Los umbrales son los de WCAG 2.2 AA (1.4.3 texto 4,5:1 y grande 3:1; 1.4.11 componentes 3:1; 2.4.11 y 2.4.13 foco; 2.5.8 objetivo mínimo 24 px).

## 1. Principios

1. **Una acción grande, abajo, al alcance del pulgar** (CA-19). Todo lo demás es secundario.
2. **Oscuro primero.** El tema oscuro es el principal (CA-76); el claro existe para luz fuerte y se elige en Ajustes.
3. **Brasa es escasa.** El naranja marca la acción principal, la serie actual y el estado activo. Si todo es naranja, nada lo es.
4. **Nunca solo color.** Cada estado lleva icono o texto (sincronización, error, récord, interruptores, barras de comparación).
5. **Cifras grandes y tabulares** (Barlow Condensed); texto en Barlow.
6. **Lo local manda.** La interfaz no espera al servidor para registrar; el estado de red se muestra, no se esconde.

## 2. Color

Los componentes usan solo `var(--token)`; ningún hex suelto. Tema oscuro en `:root`, claro en `[data-theme="light"]` (ver el bloque `:root` del prototipo).

| Token | Oscuro | Claro | Uso |
|---|---|---|---|
| `--bg` | `#1A1412` | `#F6F1E8` | Fondo de pantalla |
| `--surface` | `#2A211D` | `#FFFFFF` | Tarjetas, campos, hojas |
| `--raised` | `#362B25` | `#EDE5D8` | Miniaturas, pasos, fondo de etiquetas |
| `--text` | `#F6F1E8` | `#1A1412` | Texto principal |
| `--muted` | `#BFB2A6` | `#5E524B` | Texto secundario |
| `--primary` | `#F26A21` | `#A63D0F` | Acción principal, enlaces, estado activo |
| `--on-primary` | `#1A1412` | `#FFFFFF` | Texto sobre `--primary` |
| `--border` | `#8A7A6E` | `#857568` | Borde de controles (no decorativo) |
| `--line` | `#45372F` | `#DDD3C4` | Separadores decorativos (sin requisito de contraste) |
| `--focus` | `#7CC4FF` | `#1F6FB2` | Anillo de foco |
| `--ok` | `#7DD69A` | `#1E6B3A` | Éxito, sincronizado |
| `--warn` | `#F2C14E` | `#7A5200` | Aviso, sin conexión |
| `--warn-bg` | `#3B2E14` | `#FBE9C0` | Fondo de avisos y franja sin conexión |
| `--danger` | `#FF8A80` | `#B3261E` | Error, acciones destructivas |
| `--danger-bg` | `#3A1E1B` | `#FBE4E1` | Fondo de aviso de error |
| `--accent-text` | `#E9C9A0` (arena) | `#A63D0F` | Etiquetas, «Última: …», títulos de sección |
| `--accent-fill` | `#A63D0F` (óxido) | `#A63D0F` | Día entrenado, etiqueta de récord |
| `--on-accent-fill` | `#F6F1E8` | `#FFFFFF` | Texto sobre `--accent-fill` |
| `--disabled-bg` / `--disabled-fg` | `#362B25` / `#8A7A6E` | `#EDE5D8` / `#857568` | Controles inactivos |
| `--scrim` | `rgba(8,5,4,.72)` | `rgba(26,20,18,.55)` | Fondo tras hojas |

Los colores de marca (carbón, hueso, brasa, óxido, arena) son los de [logo.md](../marketing/marca/logo.md); `--warn`, `--danger`, `--focus`, `--ok` en ambos temas y los de claro vienen de su propuesta de tokens. Nuevos aquí: `raised` claro, `warn-bg`, `danger-bg`, `accent-*`, `disabled-*`.

### 2.1 Ratios de contraste (fórmula WCAG 2.x)

`L = 0,2126 R + 0,7152 G + 0,0722 B` con canales linealizados; ratio `(L1+0,05)/(L2+0,05)`. Calculados a mano (ver §12); los que ya figuraban en logo.md coinciden con ±0,01. Mínimo: 4,5 texto normal; 3 texto grande (24 px o 18,66 px en negrita) y componentes.

**Tema oscuro**

| Par (primer plano / fondo) | Ratio | Mín. | Resultado |
|---|---|---|---|
| `text` / `bg` · `surface` · `raised` | 16,19 · 14,00 · 12,21 | 4,5 | Cumple |
| `muted` / `bg` · `surface` · `raised` | 8,79 · 7,60 · 6,63 | 4,5 | Cumple |
| `primary` / `bg` · `surface` | 5,95 · 5,14 | 4,5 | Cumple (texto y enlaces) |
| `primary` / `raised` | **4,48** | 4,5 | **No cumple para texto normal**; solo iconos, texto grande o negrita ≥ 18,66 px |
| `on-primary` / `primary` | 5,95 | 4,5 | Cumple |
| `border` / `bg` · `surface` · `raised` | 4,42 · 3,82 · 3,33 | 3 | Cumple (componentes) |
| `focus` / `bg` · `surface` · `raised` | 9,71 · 8,39 · 7,32 | 3 | Cumple |
| `ok` / `bg` · `surface` · `raised` | 10,37 · 8,96 · 7,82 | 4,5 | Cumple |
| `warn` / `bg` · `surface` · `warn-bg` | 10,86 · 9,38 · 7,89 | 4,5 | Cumple |
| `danger` / `bg` · `surface` · `raised` · `danger-bg` | 7,98 · 6,90 · 6,02 · 6,66 | 4,5 | Cumple |
| `text` / `danger-bg` | 13,51 | 4,5 | Cumple |
| `accent-text` / `bg` · `surface` · `raised` | 11,56 · 9,99 · 8,71 | 4,5 | Cumple |
| `on-accent-fill` / `accent-fill` | 5,66 | 4,5 | Cumple |
| `disabled-fg` / `disabled-bg` | 3,33 | n/a | Informativo: WCAG exime los controles inactivos |

**Tema claro**

| Par (primer plano / fondo) | Ratio | Mín. | Resultado |
|---|---|---|---|
| `text` / `bg` · `surface` · `raised` | 16,19 · 18,22 · 14,57 | 4,5 | Cumple |
| `muted` / `bg` · `surface` · `raised` | 6,71 · 7,55 · 6,04 | 4,5 | Cumple |
| `primary` / `bg` · `surface` · `raised` | 5,66 · 6,37 · 5,10 | 4,5 | Cumple |
| `on-primary` / `primary` | 6,37 | 4,5 | Cumple |
| `border` / `bg` · `surface` · `raised` | 3,93 · 4,43 · 3,54 | 3 | Cumple |
| `focus` / `bg` · `surface` · `raised` | 4,70 · 5,28 · 4,23 | 3 | Cumple |
| `ok` / `bg` · `surface` · `raised` | 5,80 · 6,53 · 5,22 | 4,5 | Cumple |
| `warn` / `bg` · `surface` · `raised` · `warn-bg` | 6,15 · 6,92 · 5,54 · 5,77 | 4,5 | Cumple |
| `danger` / `bg` · `surface` · `raised` · `danger-bg` | 5,81 · 6,54 · 5,23 · 5,38 | 4,5 | Cumple |
| `text` / `danger-bg` | 15,0 | 4,5 | Cumple |
| `accent-text` (= `primary`) | ver `primary` | 4,5 | Cumple |
| `on-accent-fill` / `accent-fill` | 6,37 | 4,5 | Cumple |
| `disabled-fg` / `disabled-bg` | 3,54 | n/a | Informativo |

Pares no cubiertos o aproximados:
- Estado presionado del botón (`filter: brightness(.92)`): en oscuro `on-primary` / `primary` baja a ≈ 5,1 (estimado, no calculado); en claro sube. No hay estado «hover» en táctil; en escritorio se reutiliza el mismo filtro.
- Texto sobre fotografías o ilustraciones: no aplica (no hay fotos en el MVP).
- Tonos del mapa muscular (Could, posterior al MVP): siguen por auditar, ver [UX §6](buffalo-gym-mvp.md).
- Ratios medidos en el navegador (con transparencias, `filter`, capas): los verifica `accesibilidad`.

### 2.2 Estados transversales

| Estado | Señal visual (siempre más de un canal) | Contraste |
|---|---|---|
| **Foco** | Contorno de 3 px `--focus` con separación de 2 px, en todo elemento interactivo (`:focus-visible`); el campo de peso de la sesión conserva además su caja | `focus` / `bg` 9,71 oscuro y 4,70 claro (≥ 3 y, con 3 px, cumple 2.4.13) |
| **Error** | Borde de 2 px `--danger`, icono de advertencia y mensaje de texto bajo el campo (`role="alert"` en avisos); el campo lleva `aria-invalid` y apunta al mensaje | Borde / `surface` 6,90 oscuro y 6,54 claro; texto 4,5 o más |
| **Deshabilitado** | Relleno `--disabled-bg`, texto `--disabled-fg`, sin borde, cursor `not-allowed` y, cuando hay motivo, una línea de texto que lo explica («Desactivado: sin conexión»). Se usa `aria-disabled="true"` (sigue enfocable) | Informativo (3,33 / 3,54) |
| **Ocupado** | Mismo color que el estado normal, rueda giratoria a la izquierda y `aria-busy="true"`; no se aceptan más toques | n/a |
| **Éxito** | Icono de nube con visto o check + texto; toast breve de 2,6 s | `ok` / `bg` ≥ 5,80 |
| **Sin conexión** | Franja `--warn-bg` fija arriba con icono de nube tachada y contador | `warn` / `warn-bg` 7,89 oscuro y 5,77 claro |

## 3. Tipografía

Barlow Condensed (títulos y cifras) y Barlow (texto), de la maqueta A. En el prototipo se piden por nombre y caen a fuentes del sistema (`"Arial Narrow"`, `system-ui`): sin red o sin las fuentes instaladas, los títulos se ven más anchos. **Decisión pendiente (dependencia nueva):** servir Barlow y Barlow Condensed desde la propia app, en WOFF2 con el subconjunto latino, para cumplir NF-12 (sin terceros) y funcionar sin red. Ambas tienen licencia SIL OFL; confirmar y aprobar antes de añadir los archivos.

| Estilo | Familia · peso | Tamaño / interlineado | Uso |
|---|---|---|---|
| Display XL | Condensed 800, mayúsculas | 64 / 0,9 | Nombre de la rutina del día; solo en Hoy y escritorio |
| Título L | Condensed 800, mayúsculas | 34 / 1 | Título de pantalla de tab |
| Título M | Condensed 700, mayúsculas | 26 / 1,05 | Título de estado vacío, de hoja |
| Título S | Condensed 700, mayúsculas, +0,02 em | 20 / 1,1 | Barra superior, secciones |
| Cifra | Condensed 700 a 800, tabulares | 20 a 46 | Pesos, repeticiones, tiempo, estadísticas |
| Cuerpo | Barlow 500 | 16 / 1,4 | Texto general, campos |
| Pequeño | Barlow 500 a 600 | 14 / 1,4 | Ayudas, filas |
| Leyenda | Barlow 500 a 600 | 13 / 1,4 | **Mínimo absoluto**; etiquetas, pie |

Reglas: sin texto bajo 13 px; mayúsculas solo en la familia condensada; cifras siempre `font-variant-numeric: tabular-nums`; respetar el tamaño de texto del sistema (los contenedores crecen, no cortan); nombres de ejercicio hasta 2 líneas, luego elipsis con el nombre completo accesible.

## 4. Espaciado, radios, elevación y movimiento

| Categoría | Tokens |
|---|---|
| Espaciado | `--s1` 4 · `--s2` 8 · `--s3` 12 · `--s4` 16 · `--s5` 24 · `--s6` 32 · `--s7` 48. Margen lateral de pantalla 20 px; relleno de tarjeta 14 a 18 px |
| Radios | `--r-xs` 6 (etiquetas) · `--r-s` 10 (miniaturas, días) · `--r-m` 12 (botones pequeños, chips, avisos) · `--r-l` 16 (tarjetas) · `--r-xl` 20 (hero, serie actual) · `--r-full` 999 (interruptor) · botón grande 14 · hoja 24 arriba |
| Elevación | **Sin sombras en el tema oscuro** salvo hojas: la jerarquía es por superficie (`bg` → `surface` → `raised`). Hoja inferior: `--shadow-sheet` más fondo `--scrim`. Toast: `--shadow-pop`. En claro, las mismas sombras más suaves |
| Duración | `--dur-fast` 100 ms (presionado) · `--dur` 160 ms (interruptor, color) · `--dur-slow` 240 ms (hoja) |
| Curva | `--ease: cubic-bezier(.2, 0, 0, 1)` |
| Movimiento | Solo transiciones funcionales: presionado, hoja que sube, esqueleto, barra indeterminada, anillo de descanso. Con `prefers-reduced-motion: reduce` se eliminan animaciones y el esqueleto queda fijo |

## 5. Tamaños táctiles

| Elemento | Tamaño mínimo | Nota |
|---|---|---|
| Cualquier control táctil | 44 × 44 px | Requisito NF-06; supera el mínimo 24 px de WCAG 2.5.8 |
| Acción principal (Serie hecha, Empezar sesión) | alto 60 px, ancho completo | CA-19 |
| ± de peso y repeticiones | 56 × 56 px | Se usan con una mano y sudor |
| Campos de texto | alto 52 px | |
| Botón secundario ancho completo | alto 52 px (`m`) | |
| Botón pequeño de acción en fila | alto 44 px (`s`) | |
| Interruptor | pista 52 × 32 con área de 44 px de alto | Lleva etiqueta de texto y check |
| Tab inferior | 56 px de alto por destino | 4 destinos |
| Separación entre objetivos contiguos | 8 px o más | Evita toques erróneos |

Zonas seguras: `padding-bottom: env(safe-area-inset-bottom)` en la barra de tabs y en hojas; el teclado numérico no debe tapar el botón de la serie (la tarjeta de serie se desplaza).

## 6. Unidades kg y lb en la interfaz

Reglas de producto: CA-60 a CA-66 y NF-05. Aquí, cómo se muestran.

| Tema | Regla |
|---|---|
| Almacenamiento | kg canónico sin redondear; la unidad solo cambia la vista (CA-61). La interfaz nunca guarda el valor redondeado mostrado salvo que la persona lo haya editado (CA-62, CA-64) |
| Formato | Coma decimal, punto de miles (`17.235`), espacio fino sin salto entre número y unidad (`62,5 kg`). kg hasta 2 decimales, lb hasta 1; se quitan ceros finales; redondeo al más cercano con 0,5 hacia arriba (CA-61) |
| Etiqueta | Todo peso lleva su unidad al lado, también en cifras sueltas (`62,5 kg × 8`). En tablas y comparaciones puede ir en el encabezado («Peso en kg»). Los textos con unidad usan el marcador `{unit}` y no escriben «kg» a mano (por ejemplo «`{unit}` movidos») |
| Entrada | Campo `inputmode="decimal"`, acepta coma o punto, hasta 2 decimales en kg y 1 en lb. Rechaza valores no numéricos, negativos, cero (peso obligatorio) y mayores que 1.000 kg o 2.204,6 lb: mensaje bajo el campo, no se guarda (CA-66) |
| Pasos | Tres chips de paso sobre el campo: kg 1,25 · 2,5 · 5; lb 2,5 · 5 · 10 (CA-65). Por defecto el segundo |
| Prellenado | Muestra el valor de la última vez convertido (60 kg → 132,3 lb); si se marca la serie sin tocarlo, se guarda el mismo kg canónico (CA-64) |
| Cambio de unidad | Segmentado «kg / lb» en Cuenta y ajustes, con ayuda «100 kg = 220,5 lb. Tu historial no cambia». Aplica a todos los dispositivos (CA-60). No hay confirmación: es reversible y sin pérdida |
| Comparación | Los valores de la otra persona se muestran en la unidad de quien mira (CA-52) |
| Ejemplos de conversión (1 lb = 0,45359237 kg) | 62,5 kg = 137,8 lb · 65 kg = 143,3 lb · 100 kg = 220,5 lb · 60 kg = 132,3 lb · 135 lb = 61,23 kg |
| Ancho | Con lb los números son más largos (137,8 contra 62,5); los contenedores de cifra deben admitir 6 caracteres a 44 px sin cortar |

## 7. Componentes

Todos están construidos en el prototipo. «Estados» incluye foco visible en todos los interactivos.

| Componente | Variantes | Estados |
|---|---|---|
| Botón | Principal (brasa), secundario (contorno), texto (enlace), destructivo sólido, destructivo contorno; tamaños l (60), m (52), s (44) | Reposo, presionado, foco, deshabilitado, ocupado |
| Botón de icono | Relleno `surface`, transparente, en brasa (crear) | Reposo, presionado, foco, deshabilitado |
| Campo de texto | Texto, contraseña (con mostrar/ocultar), búsqueda, área de texto, selector | Reposo, foco, relleno, error, deshabilitado; con ayuda y contador |
| Casilla de consentimiento | Con enlace en el texto | Sin marcar (nunca premarcada), marcada, error |
| Chip / filtro | Alternable (`aria-pressed`), de paso, de equipamiento | Inactivo, activo, foco |
| Segmentado | Selección única (unidad, tema, tipo de registro), pestañas (`role="tab"`) | Seleccionado, no seleccionado, foco |
| Interruptor | Con etiqueta de texto «Compartido / No compartido» y check | Apagado, encendido, deshabilitado, foco |
| Etiqueta | Neutra, brasa (récord, rol), éxito, aviso, error | Estática |
| Aviso | Informativo, aviso, error, éxito; con acción | Estático; los de error usan `role="alert"` |
| Tarjeta | Superficie, héroe, serie actual (borde brasa 2 px), expandible | Reposo, foco (si es tocable) |
| Fila de lista | Simple, con miniatura, con acción, de menú, de dos columnas clave-valor | Reposo, presionado, foco |
| Cuadro de peso / reps | Entrada numérica con − y +; admite error | Reposo, foco, error, deshabilitado |
| Serie | Pendiente, actual, hecha, calentamiento, récord | Ver [UX §7](buffalo-gym-mvp.md) |
| Temporizador de descanso | Anillo con tiempo, −15 s, +15 s, saltar | Corriendo, ajustado, terminado, saltado |
| Barra de tabs | 4 destinos (Hoy, Ejercicios, Rutinas, Progreso) | Activo (`aria-current="page"`), inactivo, foco |
| Barra superior | Con volver; con acción a la derecha | Estática |
| Hoja inferior | Confirmación, formulario, lista de elección, clave de un solo uso | Abierta (enfoque atrapado, Esc cierra, fondo inerte) |
| Aviso breve (toast) | Un mensaje de 2,6 s | `role="status"` |
| Estado vacío | Ilustración genérica + título + cuerpo + 1 o 2 acciones | n/a |
| Esqueleto y progreso | Esqueleto de fila o tarjeta; barra indeterminada con texto | Animado; fijo con movimiento reducido |
| Indicador de sincronización | Sincronizado, pendiente con red, sin conexión, sesión caducada, fallo de envío, más de 7 días sin sincronizar | Icono + texto, nunca solo color |
| Franja sin conexión | Fija arriba, con contador | Visible solo sin conexión |
| Barras de comparación | Propia: sólida brasa. Otra persona: rayada en arena. Siempre con cifra y nombre | Estática |
| Clave de un solo uso | Cuadro con borde punteado y texto seleccionable de un toque | Con botón «Copiar» |
| Día de la semana | Entrenado (óxido), hoy (borde brasa), vacío | Estático |
| Mapa muscular | **Fuera del MVP** (Could) | n/a |

## 8. Reglas de uso

1. Una acción principal por pantalla, abajo; las secundarias son de contorno o de texto.
2. La brasa sobre `raised` no se usa para texto normal (ratio 4,48 en oscuro). Sobre `bg` y `surface` sí.
3. Los destructivos van en contorno; el sólido solo dentro de una hoja de confirmación. Toda acción destructiva se confirma y dice qué se pierde y qué no (historial, datos de otros).
4. No se desactiva un botón por validación pendiente: se deja activo y se explica el error al enviar. Se desactiva por falta de conexión o permisos, con el motivo escrito.
5. Un mensaje de error dice qué pasó y cómo seguir, sin culpar y sin detalles técnicos. Los textos los define `redactor-ux`.
6. Los datos de otras personas muestran siempre su nombre y se distinguen por forma (rayado), no solo por color.
7. Sin conexión: lo local sigue funcionando; lo que necesita red (ingreso inicial, registro, administración, conexiones, comparar, borrar cuenta) se desactiva con motivo.
8. Íconos de interfaz: trazo de 2 a 2,6 px, extremos redondeados, 24 px (18 y 32 como variantes); siempre con texto cercano o `aria-label`.
9. Imágenes del catálogo: ilustración genérica por grupo muscular con texto alternativo (CA-73); marco que tolere fondo claro y oscuro.
10. Tema claro: solo cambian los tokens. El logo se mantiene en su cuadrado carbón en ambos temas.
11. Navegación: 4 destinos fijos; Cuenta se abre desde el icono de perfil de Hoy. Durante la sesión activa no hay barra de tabs.
12. Prioridad de contenido en 360 px: nada se desplaza en horizontal; los chips se envuelven.

## 9. Logo, favicon e iconos de la app

Logo C «Cuernos-barra». Punto débil conocido: a 16 px se empasta.

| Uso | Archivo | Regla |
|---|---|---|
| Cabecera de la app (40 px), ingreso (88 px) | `logo-c-barra-favicon.svg` (simplificado, con cuadrado carbón de esquinas redondeadas) | Ya incluido como símbolo en el prototipo; sobre fondo claro se ve como un icono con cuadrado oscuro |
| Favicon 32 y 48 px | el mismo | Aceptable según logo.md |
| Favicon 16 px | **Propuesta «C-16»**: dos cuernos en U (hueso) sobre una barra con discos (brasa), sin cabeza | Archivo [ilustraciones/favicon-c16.svg](ilustraciones/favicon-c16.svg) y prueba en [icono-prueba.html](prototipos/icono-prueba.html); hueso / carbón 16,19 y brasa / carbón 5,95. Requiere que `marketing` lo adopte como archivo de marca |
| Icono PWA 192 y 512 | `logo-c-barra-maskable.svg` exportado a PNG | `purpose: "maskable"` y otra copia `any` con esquinas |
| `apple-touch-icon` 180 | Maskable exportado a 180 × 180, sin esquinas transparentes | iOS rellena de negro lo transparente |
| `theme_color` y `background_color` del manifiesto | `#1A1412` | Coincide con `--bg` oscuro |

**Comprobación del icono maskable (CA-75), por geometría y no por píxeles.** La zona segura es un círculo de radio 204,8 sobre 512. En `logo-c-barra-maskable.svg`: esquina superior externa de las placas del cuerno (74, 162) a 204,8 del centro (el redondeo de la esquina la deja más adentro, ≈ 203); esquina de la barra del cuerno (96, 128) a 204,9, también redondeada; punta de la barbilla a 198,2; punta del cuerno de hueso (70, 174) a 203,3. Conclusión: queda dentro del 80 % con 1 a 3 % de holgura; cualquier ampliación o desplazamiento lo saca. Además el dibujo está desplazado hacia abajo (margen superior ≈ 128, inferior ≈ 58), así que bajo una máscara muy redondeada se verá algo descentrado. **Falta verificarlo renderizado** con la página de prueba (círculo, cuadrado redondeado, squircle) y en un teléfono Android real.

## 10. Ilustraciones y mapa muscular

- Ilustración genérica por grupo muscular (CA-73): **dibujadas** (2026-12-06), ocho SVG propios en [ilustraciones/](ilustraciones/README.md), uno por `body_part` (`chest`, `back`, `shoulders`, `arms`, `legs`, `abs`, `full_body`, `cardio`). Trazo de hueso con el grupo en brasa y detalle en arena, sobre un fondo propio `#362B25` con disco `#2A211D`, por eso se leen igual en tema claro y oscuro (como el logo con su cuadrado carbón). 56 × 42 en listas y 236 × 177 en la ficha. Texto alternativo en el README de esa carpeta. Galería de prueba: [galeria.html](ilustraciones/galeria.html). Revisión visual y peso (<10 KB) pendientes de ejecutar.
- Favicon C-16 (CA-75): [ilustraciones/favicon-c16.svg](ilustraciones/favicon-c16.svg).
- Mapa muscular: diseñado para la ficha visual (2026-12-12), dos SVG propios y tokens `--mm-*` en [mapa-muscular/](mapa-muscular/ficha.md); contraste en `contraste.mjs`. Gráficos: posteriores al MVP.

## 11. Pantallas y estados

Los flujos y las tablas de estados de las pantallas nuevas (ingreso, registro con invitación, instalación, crear y editar rutina, crear ejercicio, resumen de sesión, cuenta y ajustes, dispositivos, administración, amigos, control de lo compartido y comparación) están en [UX §11](buffalo-gym-mvp.md#11-pantallas-completadas-prototipo-navegable). El prototipo las muestra con un control para forzar cada estado, el tema, la unidad, el rol y el dispositivo.

### Claves de texto pendientes (`redactor-ux`)

Cada texto relevante del prototipo lleva `data-key`. Con la casilla «Mostrar claves de texto» se ven entre llaves. Para extraer la lista completa:

```bash
grep -o 'data-key="[^"]*"' docs/ux/prototipos/buffalo-gym-prototipo.html | sort -u
```

Claves nuevas de la segunda entrega: `gym.*` (título, introducción, marcar/quitar todo, aviso de selección vacía, guardar, saltar, sin conexión, error), `exercise.art.caption`, `exercise.art.alt.<body_part>` (8, ver [ilustraciones/README.md](ilustraciones/README.md)), `exercise.history.empty`, `exercise.personal`, `exercise.save.personal`, `exercise.addToRoutine.title`, `exercise.notfound.*`, `exercise.offline.sheet`, `devices.edit*` (reemplaza `devices.rename` y `devices.fix`), `account.theme.{dark,light,system,hint}`, `account.gym*`, `account.delete.passwordLabel` y sus mensajes de error (vacía, incorrecta, fallo del servidor; reemplaza `account.delete.confirmLabel`) y `common.undo`; el mensaje «Rutina eliminada: {nombre}» y «Rutina restaurada: {nombre}» van sin clave en el prototipo y deben tenerla (`routines.delete.done`, `routines.delete.undone`).

Grupos nuevos respecto de [UX §8](buffalo-gym-mvp.md): `auth.*` (ingreso, registro, consentimientos, invitaciones inválida, usada, caducada, retirada y sin cupo; freno de intentos; cuenta de dueño), `install.*` (Android, iPhone, límites de iOS, navegador no compatible, ya instalada), `summary.*`, `exercise.new.*` y `exercise.error.*`, `routines.*` (nueva, editar, duplicar, eliminar con deshacer, límites), `account.*` (unidades con `{unit}`, tema, exportar, borrar con rol de dueño), `devices.*`, `privacy.*` y `legal.*` (los redacta `legal`), `admin.*` (invitaciones, clave temporal, tope, límites, traspaso, desactivar), `friends.*`, `friend.*`, `share.*`, `compare.*`, `picker.*`, `common.*`, `logout.*` y `sync.*`.

Marcadores con variables: `{unit}` (kg o lb), `{n}` (cantidad, con plural), `{v}` (versión legal), `{legal.*}` (texto legal de `legal`). Todo texto de relleno está en español de Chile con «tú».

## 12. Verificación y qué falta

**Hecho:** ratios calculados a mano con la fórmula, 12 de ellos coinciden con los de logo.md y la maqueta A (±0,01); lectura de las SVG del logo.

**Segunda entrega (2026-12-06, `ux` otra vez, también sin Bash):** tokens del tema claro revisados a mano contra el tema oscuro: están los mismos 24 tokens de color, `scrim`, `stage` y sombras (`bg`, `surface`, `raised`, `text`, `muted`, `primary`, `on-primary`, `border`, `line`, `focus`, `ok`, `warn`, `warn-bg`, `danger`, `danger-bg`, `accent-*`, `disabled-*`), sin huecos. Hallazgos corregidos: (1) los botones del selector de tema llevaban `data-theme="light"` y el selector CSS `[data-theme=light]` les aplicaba los tokens claros solo a ellos; ahora usan `data-th`. (2) El texto de los `placeholder` usaba el gris del navegador; ahora `::placeholder{color:var(--muted)}`. (3) Se añadió a `contraste.mjs` el par `warn` / `raised` (etiqueta de aviso: 8,19 oscuro calculado a mano, 5,54 claro de la tabla) y los colores fijos de las ilustraciones y del favicon. (4) La lista de selección de ejercicio (hoja) tenía una columna de 28 px para el nombre; corregida con `.menu.pick`. **Nada de esto se ejecutó**: sigue pendiente lo de abajo.

**No hecho (no hay Bash en este paso):**

- Ejecutar `node docs/ux/verificacion/contraste.mjs` y comparar con las tablas de §2.1 (salida esperada: ningún «FALLA»; el par `primary` / `raised` oscuro no está en la lista de texto porque se restringe por regla).
- Abrir el prototipo y comprobar: sin errores de consola, todas las pantallas y estados, teclado completo (Tab, Enter, Esc en hojas), ancho de 360 y 390 px, tema claro y oscuro, kg y lb. **El prototipo se escribió sin ejecutarlo**; es probable que aparezcan fallos menores de JavaScript o de diseño.
- Render de [icono-prueba.html](prototipos/icono-prueba.html) a 100 % y revisión del favicon a 16 px.
- Auditoría WCAG completa: `accesibilidad`.

## 13. Supuestos y decisiones por defecto

| # | Duda | Supuesto |
|---|---|---|
| S-01 | Cómo encuentra una persona a su amigo | Por nombre de usuario exacto; no hay lista de personas del grupo para miembros (protege la privacidad). Al dueño no se le muestra más que a los otros |
| S-02 | ¿Se ve el código de invitación después de crearla? | Solo al crearla; luego se muestra recortado («…X9mP») y su estado |
| S-03 | ¿Quién cambia el tope de cuentas? | El dueño, desde la app (sin conexión no). Si el `arquitecto` lo deja solo en configuración del servidor, el control pasa a solo lectura |
| S-04 | Límites por persona (200, 100, 1.000, 5) | Solo lectura en la app; se cambian en la configuración |
| S-05 | Exportar sin conexión | Permitido con los datos locales; si algo exige red, se avisa. Pendiente de `arquitecto` («exportar local por definir») |
| S-06 | Tema por defecto y «automático» | Oscuro por defecto; en Ajustes se elige oscuro, claro o «seguir al sistema» (decisión del usuario, 2026-12-06: entra desde el inicio; CA-84). Valor guardado: `user_settings.theme = dark \| light \| system`. El prototipo ya lo implementa: «sistema» resuelve con `prefers-color-scheme` y reacciona si el teléfono cambia de modo; `data-theme` en `<html>` siempre vale `dark` o `light` (resuelto) y `data-theme-pref` guarda la elección |
| S-07 | Tipografías | Barlow y Barlow Condensed servidas desde la app: dependencia por aprobar |
| S-08 | Borrar la cuenta | **Actualizado por AQ-25:** el miembro confirma con su **contraseña** (campo con mostrar/ocultar), no con el usuario. El botón siempre está activo (salvo sin conexión) y los errores se dicen al enviar: contraseña vacía, incorrecta o fallo del servidor, sin borrar nada. Dueño con otros miembros: primero traspasar el rol (CA-45). Dueño sin otros miembros: mismo flujo de contraseña (no dibujado aparte) |
| S-09 | Aceptar una conexión | No comparte nada hasta que cada persona lo active; la hoja lo dice con tres puntos (qué podrá ver, qué nunca, estado por defecto) |
| S-10 | Selección de «Mi gimnasio» tras instalar | Paso saltable, **dibujado** en el prototipo (pantalla `gym`): 10 chips de equipamiento con check además del color, «Marcar todo» / «Quitar todo», contador, «Saltar por ahora» y «Guardar». También se abre desde Cuenta y ajustes. Selección vacía = el filtro «Mi gimnasio» no filtra y se avisa. Por defecto marcados: barra, mancuernas, peso corporal, anillas y banco (datos de ejemplo). La lista de equipamiento real la define el catálogo (`pm`/`arquitecto`) |
| S-11 | Quitar o cerrar sesión de otro dispositivo | No en el MVP (RD-02 es Should); «Mis dispositivos» solo informa y corrige tipo y nombre |
| S-12 | Maquetas `variant-*.html` adicionales | No se crean: el prototipo navegable cubre las pantallas con más fidelidad y no duplica trabajo |
| S-13 | Tema claro del logo | El logo mantiene su cuadrado carbón; no se usa `logo-c-barra-color.svg` en la app |
| S-14 | Editar nombre y tipo de dispositivo | Un solo botón «Editar nombre y tipo» abre una hoja (nombre hasta 40 caracteres, obligatorio; tipo Teléfono, Tablet o Computador). Guardar necesita conexión (se escribe en el servidor); sin conexión queda desactivado con motivo. Corregir el tipo quita la marca «mal reconocido» |
| S-15 | Deshacer al eliminar una rutina | Tras confirmar, barra inferior «Rutina eliminada: X» con botón «Deshacer» durante **10 s** (se detiene el plazo mientras el foco está en la barra y se da 4 s extra al salir). Es una eliminación diferida: la rutina vuelve a su lugar. El foco pasa al título de Rutinas. Una segunda eliminación confirma la primera. El texto de la hoja ya avisa del plazo |
| S-16 | Ficha de ejercicio | Pantalla nueva (`exercise`) que se abre al tocar el nombre en la lista: ilustración genérica grande con pie de foto, etiquetas de grupo y equipo, historial (3 filas de ejemplo), nota y alias, favorito y «Agregar a una rutina» como acción principal. Sin historial: texto de vacío. Ejercicio inexistente: aviso y volver |

## 14. Handoff

Para `frontend` (y `mobile` si hubiera app nativa; no aplica al MVP):

- El prototipo es referencia visual y de comportamiento, **no código de producción**: tiene JavaScript de demostración, datos ficticios y medidas pensadas para un marco de 390 px.
- Tokens: copiar las variables CSS de `:root` y `[data-theme="light"]`; los componentes solo usan `var(--...)`. Cambiar tema con `data-theme` en `<html>` y guardar la elección en la cuenta.
- Unidades: un solo módulo de formato (`formatWeight(kg, unit)`) y uno de lectura (`parseWeight(texto, unit)`), con pruebas de CA-61 a CA-66; nada de `toFixed` suelto.
- Descanso: calcular desde la hora de término y anunciar el fin una vez (`role="status"`), no cada segundo (CA-25).
- Hojas: enfoque atrapado, `Esc`, fondo inerte, devolver el foco al elemento que la abrió.
- Conexión: los botones que necesitan red se marcan `aria-disabled` con la razón en texto visible; nunca se ocultan.
- Datos de otras personas: no se guardan en el dispositivo (CA-57); la pantalla de comparación no se cachea.
- Casos borde: nombres largos (2 líneas), pesos de 4 dígitos en lb, ejercicios solo de reps, tiempo o distancia (la fila de serie cambia), texto del sistema ampliado, 360 px, muchas series, 10 usuarios y 4 tipos de estado de invitación.
- Cerrado en esta entrega: ilustraciones genéricas (8 SVG), «Mi gimnasio», ficha con ilustración, edición de nombre y tipo de dispositivo, deshacer al eliminar una rutina, borrar cuenta con contraseña (AQ-25), selector de tema de tres opciones y favicon C-16. Ver S-06, S-08, S-10 y S-14 a S-16.
- Tema `system`: aplicar `data-theme` antes del primer pintado (script en línea en `<head>` que lea la preferencia guardada y `prefers-color-scheme`) para evitar un parpadeo oscuro-claro; escuchar el cambio de `prefers-color-scheme` mientras la preferencia sea `system`. Actualizar también `<meta name="theme-color">`.
- Hojas con errores propios (dispositivo, borrar cuenta): el error se muestra dentro de la hoja con `role="alert"` y la hoja no se cierra.
- `accesibilidad` puede auditar el prototipo y, después, la implementación. Puntos a mirar: interruptores con etiqueta, pestañas con teclado de flechas (el prototipo solo responde a Tab y Enter), orden de foco al cambiar de pantalla (se mueve al `h1`), gráficos de comparación con alternativa de texto.
