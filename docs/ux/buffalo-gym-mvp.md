# UX de Buffalo Gym MVP

- Estado: **dirección A «Brasa» y logo C «Cuernos-barra» elegidos por el usuario (✅requisitos, 2026-12-06).** Las secciones 1 a 10 son la exploración original (provisional); la sección 11 y el [sistema de diseño](sistema-diseno.md) son las vigentes. Pantallas y textos siguen pendientes de revisión.
- Fecha: 2026-12-05 (actualizado 2026-12-06)
- Fuentes: [requisitos](../requisitos/buffalo-gym-mvp.md) (aprobados), [logo](../marketing/marca/logo.md) (logo C elegido), [sistema de diseño](sistema-diseno.md), [prototipo navegable](prototipos/buffalo-gym-prototipo.html).
- Sin referencias externas nuevas. Las maquetas son diseño e ilustración propios.

## 1. Maquetas

| Dirección | Archivo | Idea |
|---|---|---|
| A. Brasa | [variant-a-brasa.html](maquetas/variant-a-brasa.html) | Oscuro, modo foco, una acción grande abajo |
| B. Libreta | [variant-b-libreta.html](maquetas/variant-b-libreta.html) | Claro, tipográfico, todo el entreno en tablas |
| C. Pradera | [variant-c-pradera.html](maquetas/variant-c-pradera.html) | Bloques de color, redondeado, ilustración protagonista |

Cada archivo tiene 5 pantallas móviles de 390×844 (inicio, entrenamiento activo, catálogo, ficha, progreso), una ficha de la dirección y una vista de escritorio (A: Hoy; B: índice, ficha e historial; C: progreso). Todas usan los mismos datos de ejemplo (sábado 05-12-2026, rutina Empuje A). Las tipografías se cargan de Google Fonts; sin red caen a fuentes del sistema.

Render (no ejecutado por `ux`):

```bash
bash ~/.claude/skills/ui-mockups/scripts/render.sh /home/oem/Documentos/Repositorios/buffalo-gym/docs/ux/maquetas
```

## 2. Usuario y tarea principal

Una persona en el gimnasio, de pie, con una mano, a veces sin señal. Tarea principal: **registrar la serie hecha y saber qué toca**. Catálogo, rutinas e historial se usan más en casa o entre series.

## 3. Mapa y flujos

Navegación principal: Hoy, Ejercicios, Rutinas, Progreso. «Mis datos» y cuenta se abren desde Hoy (icono de perfil, **no dibujado en las maquetas**).

```
[Sin cuentas] -> Crear cuenta de dueño ----------\
[Invitación] -> Registro -> (error: inválida/usada/tope)
[Ingreso] ----------------------------------------> Hoy
Primer ingreso: Instalar app (guía iOS/Android) -> Marcar «Mi gimnasio» (saltable)
```

### F1. Entrenar (HU-08, HU-09)

```
Hoy -> [Empezar sesión] -> Sesión activa
Hoy -> [Entreno libre]  -> Sesión vacía -> Selector de ejercicio -> Sesión activa
Sesión activa:
  serie prellenada -> [Serie hecha] (1 toque, CA-19) -> Descanso (-15 / +15 / Saltar)
                   -> ajustar peso o reps | marcar calentamiento
  menú de ejercicio -> agregar / cambiar / quitar (no modifica la rutina)
  [Terminar] -> Resumen -> Historial
             -> [Descartar] -> confirmación
Cerrar o recargar -> Hoy muestra «Sesión en curso: continuar» (CA-22)
```

### F2. Buscar y personalizar (HU-04 a HU-06)

```
Ejercicios -> buscar / grupo / equipo / Mi gimnasio -> Ficha
Ficha -> favorito | nota | alias | historial | agregar a rutina
Sin resultados -> [Limpiar filtros] | [Crear ejercicio propio] -> formulario -> Ficha
```

### F3. Rutinas (HU-07)

```
Rutinas -> [Nueva] -> nombre -> agregar ejercicios (selector: favoritos y usados primero)
        -> series, reps o tiempo, descanso -> reordenar -> Guardar
Rutina -> editar | duplicar | eliminar (confirmación; el historial no cambia)
```

### F4. Historial y datos (HU-11, HU-12)

```
Progreso -> sesión -> detalle -> corregir | eliminar (confirmación)
Ficha -> Tu historial -> series por fecha y récords
Cuenta -> Exportar (JSON, CSV) | Cerrar sesión (aviso si hay pendientes) | Borrar cuenta (confirmación)
Cuenta (dueño) -> Invitar
```

Antes sin maqueta, ahora en el prototipo (sección 11): ingreso y registro, crear y editar rutina, crear ejercicio, resumen de sesión, cuenta y ajustes, dispositivos, administración, guía de instalación y comparación con amigos.

## 4. Estados

`{clave}` indica texto pendiente de `redactor-ux`.

| Pantalla | Carga | Vacío | Error | Sin conexión | Éxito |
|---|---|---|---|---|---|
| Ingreso y registro | Botón ocupado; aviso si el servidor tarda (hasta 60 s) `{auth.server.waking}` | n/a | Credenciales sin revelar si la cuenta existe; invitación inválida, usada o tope; freno tras 10 intentos | Primer ingreso requiere red `{auth.offline.first}` | Entra a Hoy |
| Hoy | Esqueleto solo en el primer arranque; después, datos locales al instante | Sin rutinas: crear rutina o entreno libre `{home.empty}` | Falla el envío: indicador con reintento | Normal, con contador de pendientes | Sincronizado y hora |
| Sesión activa | Ninguna: todo es local | Entreno libre sin ejercicios `{session.empty}` | Valor negativo o no numérico: mensaje bajo el campo, no se guarda. Almacenamiento lleno o bloqueado: alerta persistente `{session.error.storage}` | Franja fija «N cambios por sincronizar» | Serie marcada, descanso parte; récord señalado |
| Catálogo | Esqueleto de filas en la primera descarga, con progreso `{catalog.downloading}` | Sin resultados: limpiar o crear | Descarga incompleta: reintentar | Funciona completo; imagen no guardada: marcador «sin imagen» | Resultados en menos de 500 ms |
| Ficha | Marcador de imagen | Sin imagen, sin nota, sin historial | Ejercicio inexistente o ajeno: «no encontrado» | Texto disponible; imagen si está guardada | Nota o alias guardado |
| Rutinas | Local | Sin rutinas `{routines.empty}` | Falta nombre o ejercicios | Editable; queda pendiente | Rutina guardada, con deshacer al eliminar si es posible |
| Progreso | Local | Sin sesiones: invitar a entrenar `{progress.empty}` | No se pudo traer lo nuevo | Muestra lo local | Récords y sesiones |
| Cuenta | Exportación en curso | n/a | Falló exportar o borrar | Borrar cuenta requiere red; exportar local por definir | Archivo descargado |

Estados transversales de sincronización:

| Estado | Señal (icono y texto, nunca solo color) |
|---|---|
| Sincronizado | Nube con visto |
| Pendiente con red | Contador y «enviando» |
| Sin conexión | Nube tachada y contador |
| Sesión caducada | Aviso con [Ingresar]; nada se pierde (CA-28) |
| Fallo de envío | Contador y [Reintentar] |
| Más de 7 días sin sincronizar | Aviso destacado (CA-31) |

Wireframe del estado vacío del catálogo (válido para las tres direcciones):

```
+----------------------------------+
| {catalog.title}             [+]  |
| [ buscar: "remo anillas"       ] |
| [Mi gimnasio] [Espalda] [Equipo] |
|                                  |
|        (ilustración propia)      |
|     {catalog.empty.title}        |
|     {catalog.empty.body}         |
|   [ {catalog.empty.clear} ]      |
|   [ {catalog.empty.create} ]     |
+----------------------------------+
```

Confirmación al cerrar sesión con pendientes (CA-29): hoja inferior con `{logout.pending.title}`, cantidad, acción principal `{logout.pending.keep}` y secundaria destructiva `{logout.pending.discard}`.

## 5. Comparación y recomendación

Valoración de diseño sin pruebas con usuarios ni render revisado.

| Criterio | A. Brasa | B. Libreta | C. Pradera |
|---|---|---|---|
| Registrar con una mano | Muy bueno | Regular: celdas chicas | Bueno |
| Ver y corregir todo el entreno | Regular | Muy bueno | Regular |
| Recorrer el catálogo | Bueno | Bueno por texto | Muy bueno si hay buenas imágenes |
| Dependencia de la calidad de imágenes | Media | Baja | Alta |
| Coherencia con el logo A y sus tokens | Alta | Alta | Baja: logo en una tinta, paleta nueva |
| Luz fuerte | Regular | Muy bueno | Bueno |
| Escritorio | Correcto | Muy bueno | Bueno |
| Esfuerzo de implementación | Medio | Bajo a medio | Medio a alto |

**Recomendación: A (Brasa)**, con dos préstamos de B: una vista «todas las series» en tabla dentro de la sesión (para corregir y ver lo que viene) y, más adelante, un tema claro con los tokens claros del logo. A prioriza la tarea principal (CA-19, objetivos de 44 px o más), usa la marca propuesta y no depende de tener cientos de ilustraciones excelentes. Elegir B si pesa más la densidad y el escritorio; C solo si la fuente del catálogo asegura imágenes consistentes.

Aviso sobre la fuente de imágenes (P-01): las ilustraciones de las maquetas son bocetos propios. Con RepDB u otra fuente, el estilo cambiará y los marcos deben tolerar fondo claro en las tres direcciones.

## 6. Tokens

Ratios por fórmula WCAG 2.x. Los de A y B vienen de [logo.md](../marketing/marca/logo.md); el resto son cálculos manuales aproximados. Verificación final: `accesibilidad`.

### A. Brasa

| Texto / fondo | Ratio |
|---|---|
| `#F6F1E8` sobre `#1A1412` / `#2A211D` | 16,19 / 14,00 |
| `#BFB2A6` sobre `#1A1412` / `#2A211D` | 8,79 / 7,60 |
| `#F26A21` sobre `#1A1412` / `#2A211D` | 5,95 / 5,14 |
| `#1A1412` sobre `#F26A21` | 5,95 |
| `#7DD69A` / `#F2C14E` sobre `#1A1412` | 10,37 / 10,86 |
| `#F6F1E8` sobre `#A63D0F` (día entrenado) | 5,66 |
| Borde de control `#8A7A6E` sobre `#1A1412` / `#2A211D` | 4,42 / 3,82 |

Por auditar: `#E9C9A0` sobre `#362B25`, `#F2C14E` sobre `#3B2E14`, tonos del mapa muscular sobre `#4A3D35` (los bajos pueden no llegar a 3:1; los valores se repiten en texto en la leyenda).

Tipografía: Barlow Condensed (títulos y cifras, 18 a 64 px), Barlow (texto, 13 a 16 px). Radios 10, 14, 16, 20.

### B. Libreta

| Texto / fondo | Ratio |
|---|---|
| `#1A1412` sobre `#F6F1E8` / `#FFFFFF` | 16,19 / 18,22 |
| `#5E524B` sobre `#F6F1E8` / `#FFFFFF` / `#FBE7D3` | 6,70 / 7,54 / 6,27 |
| `#A63D0F` sobre `#F6F1E8` / `#FBE7D3` | 5,66 / 5,30 |
| `#FFFFFF` sobre `#A63D0F` | 6,37 |
| `#1E6B3A` sobre `#F6F1E8` | 5,80 |
| Borde de control `#857568` sobre `#F6F1E8` / `#FFFFFF` | 3,94 / 4,43 |

Por auditar: `#4D3400` sobre `#F4E4BC`. La línea `#DDD3C4` es decorativa. Tipografía: Newsreader, IBM Plex Sans, IBM Plex Mono. Radios 4 y 6.

### C. Pradera

| Texto / fondo | Ratio |
|---|---|
| `#14231D` sobre `#F3EEDF` / `#FFFFFF` | 14,05 / 16,3 |
| `#4C5F56` sobre `#F3EEDF` / `#FFFFFF` | 5,88 / 6,82 |
| `#F3EEDF` sobre `#123B2F` | 10,70 |
| `#CDEB5A` sobre `#123B2F` | 9,23 |
| `#A9C4B8` sobre `#123B2F` | 6,67 |
| `#14231D` sobre lima / coral / cielo / lila | 12,13 / 9,57 / 11,8 / 11,1 |
| Borde de control `#7A8A80` sobre `#F3EEDF` / `#FFFFFF` | 3,13 / 3,63 |

Regla: sobre coral solo texto `#14231D` (`#4C5F56` queda cerca de 4,0). Tipografía: Bricolage Grotesque y Figtree. Radios 18 a 34.

### Comunes

Espaciado 4, 8, 12, 16, 24, 32, 48. Objetivo táctil mínimo 44×44 px; acción principal de la sesión 56 a 60 px. Cifras tabulares. Foco visible de 2 px (en A usar `#7CC4FF`; en B `#1F6FB2`; en C `#123B2F` sobre claro y `#CDEB5A` sobre oscuro).

## 7. Componentes

| Componente | Variantes y estados |
|---|---|
| Botón | principal, secundario, texto, destructivo; normal, presionado, foco, deshabilitado, ocupado |
| Navegación | móvil (4 destinos; C añade botón central), escritorio (riel o barra) |
| Fila o tarjeta de ejercicio | con imagen, sin imagen, favorito, propio, con alias |
| Filtro | chip o celda; inactivo, activo; interruptor «Mi gimnasio» |
| Fila de serie | pendiente, actual, hecha, calentamiento, récord, error |
| Entrada numérica | peso, reps, tiempo, distancia; pasos y teclado numérico; coma o punto |
| Temporizador de descanso | corriendo, ajustado, terminado, saltado |
| Indicador de sincronización | los 6 estados de la sección 4 |
| Hoja de confirmación | descartar sesión, eliminar, cerrar sesión, borrar cuenta |
| Estado vacío y esqueleto | catálogo, rutinas, historial |
| Mapa muscular | Could, fuera del MVP |

## 8. Textos pendientes (`redactor-ux`)

Las maquetas llevan texto es-CL de relleno, provisional. Claves:

`nav.today`, `nav.exercises`, `nav.routines`, `nav.progress`, `home.greeting`, `home.next.label`, `home.start`, `home.freeSession`, `home.resume`, `home.empty`, `session.finish`, `session.discard.confirm`, `session.rest.title`, `session.rest.skip`, `session.set.label`, `session.set.done`, `session.set.warmup`, `session.set.add`, `session.exercise.swap`, `session.last`, `session.record`, `session.empty`, `session.error.invalidNumber`, `session.error.storage`, `sync.ok`, `sync.sending`, `sync.offline.pending` (plural), `sync.failed`, `sync.expired`, `sync.stale7days`, `catalog.title`, `catalog.search.placeholder`, `catalog.myGym`, `catalog.clear`, `catalog.count` (plural), `catalog.downloading`, `catalog.empty.title`, `catalog.empty.body`, `catalog.empty.clear`, `catalog.empty.create`, `exercise.howTo`, `exercise.history`, `exercise.note`, `exercise.addToRoutine`, `exercise.noImage`, `exercise.attribution`, `exercise.steps.*` (contenido del catálogo), `routines.empty`, `progress.empty`, `progress.records`, `progress.history`, `auth.*` (incluye `auth.server.waking`, `auth.offline.first`, errores de invitación), `logout.pending.*`, `account.export`, `account.delete.confirm`, `install.guide.*`, `storage.persist.*`.

## 9. Handoff para `frontend` (tras elegir dirección)

- No copiar el HTML de las maquetas como código de producción: tienen medidas fijas, sin semántica interactiva completa ni foco.
- Teléfono primero; sin desplazamiento horizontal a 360 px (las maquetas son de 390; **revisar chips, tabla de series y fila de pasos a 360**).
- Respetar áreas seguras (`env(safe-area-inset-*)`) y teclado numérico (`inputmode="decimal"`).
- Registrar serie responde en menos de 200 ms desde el almacenamiento local.
- Descanso calculado desde la hora de término, no con un contador acumulado (CA-25). Anunciar el fin a lectores de pantalla sin leer cada segundo.
- Fuentes e iconos servidos desde la propia app (funcionar sin red y sin terceros, NF-12). Añadir fuentes propias es una dependencia por aprobar.
- Casos borde: nombres largos (2 líneas), pesos de 3 dígitos con decimales, ejercicio solo reps, tiempo o distancia (la fila de serie cambia de columnas), sin historial (se prellena con el objetivo), muchas series, texto del sistema ampliado.
- Mapa muscular y gráficos están marcados como posteriores al MVP; en el MVP, Progreso es resumen semanal, récords e historial.
- `accesibilidad` puede auditar la dirección elegida y el resultado.

## 10. Supuestos y dudas (decididas por defecto)

| # | Duda | Por defecto asumido |
|---|---|---|
| U-01 | Mapa muscular es Could pero se pidió explorarlo | Aparece en A y C con etiqueta «posterior al MVP»; B muestra barras de series, con la misma etiqueta |
| U-02 | Gráfico por ejercicio es Should | Solo en escritorio de B y C, etiquetado |
| U-03 | Los días de semana o rotación son Should | «Hoy» propone la siguiente rutina; la regla para elegirla queda por definir (`pm`) |
| U-04 | «kg movidos» y «series por músculo» no están en los requisitos | Incluidos como propuesta; `pm` decide y define el cálculo (calentamientos, músculos secundarios) |
| U-05 | Prellenado tras cambiar el peso en una serie | La maqueta mantiene el valor de la última vez en las series siguientes (CA-18); alternativa: arrastrar el último peso usado |
| U-06 | Tema claro u oscuro | **Resuelta (2026-12-06):** oscuro principal y claro opcional, ambos con tokens y ratios en el [sistema de diseño](sistema-diseno.md) |
| U-07 | Nombre de usuario y datos | «Nico» y cifras inventadas; ejercicios, pasos y atribución son de ejemplo |
| U-08 | Tuteo | Español de Chile neutro con «tú»; `redactor-ux` confirma |
| U-09 | Logo en C | **Obsoleta:** el usuario eligió el logo C «Cuernos-barra» y la dirección A (D-02, D-03). Ver [sistema de diseño §9](sistema-diseno.md) para favicon, maskable y la propuesta «C-16» |

## 11. Pantallas completadas (prototipo navegable)

Prototipo: [prototipos/buffalo-gym-prototipo.html](prototipos/buffalo-gym-prototipo.html) (un archivo, sin red, abre con doble clic; panel lateral para forzar pantalla, estado, tema, unidad, rol y dispositivo, y mostrar las claves de texto). Sistema visual: [sistema-diseno.md](sistema-diseno.md). Datos ficticios; textos de relleno `{clave}` para `redactor-ux`. **No se ejecutó** en esta sesión: pendiente de renderizar y revisar.

Decisión tomada: se desarrolla A «Brasa» y no se crean más `variant-*.html` (S-12 del sistema de diseño). Las tres maquetas originales quedan como historia.

### Flujos nuevos

```
Ingreso -> Hoy                         Ingreso -> [Tengo una invitación] -> Registro -> Guía de instalación -> Hoy
Ingreso -> [Primera vez] -> Cuenta de dueño -> Guía de instalación -> Hoy
Hoy -> perfil -> Cuenta y ajustes -> Unidad kg/lb | Tema | Amigos | Instalar | Dispositivos | Exportar
                                   | Privacidad y términos | Administración (solo dueño) | Cerrar sesión | Borrar cuenta
Sesión -> [Terminar] -> Resumen -> [Guardar] -> Progreso        Resumen -> [Corregir series] -> Sesión
Rutinas -> [Nueva] o fila -> Crear/editar rutina -> selector de ejercicio -> Guardar
Ejercicios -> [+] -> Crear ejercicio propio -> Ejercicios
Progreso o Cuenta -> Amigos -> invitar (por usuario) | revisar solicitud -> Amigo (control de lo que ve) -> Comparar
Amigo -> [Dejar de compartir o eliminar la conexión] (hoja de confirmación)
Cuenta (dueño) -> Administración: Invitaciones | Usuarios | Límites -> hojas: nueva invitación, restablecer, desactivar, traspasar
```

### Estados por pantalla

`n` normal, `c` carga, `v` vacío, `e` error, `s` sin conexión. Todas las pantallas del prototipo responden a los cinco estados; esta tabla dice qué se ve.

| Pantalla | Carga | Vacío | Error | Sin conexión |
|---|---|---|---|---|
| Ingreso | Botón ocupado; aviso de servidor despertando (hasta 60 s) con barra | n/a (igual que normal) | Credenciales incorrectas sin revelar si la cuenta existe; freno tras 10 intentos | Aviso: el primer ingreso requiere red; botón desactivado con motivo |
| Registro e invitación | Esqueleto: «revisando la invitación» | n/a | Invitación inválida, usada, caducada, retirada o sin cupo; volver a ingresar | Desactivado con motivo. Validación local: nombre, tres casillas sin premarcar |
| Cuenta de dueño | Igual que registro | n/a | Igual que registro | Igual que registro |
| Guía de instalación | «Reconociendo tu dispositivo» | Ya instalada: no se muestra la guía (CA-68) | iPhone fuera de Safari: copiar enlace; Android sin ventana: menú de Chrome | La guía se ve; instalar necesita señal |
| Hoy | Esqueleto | Sin rutinas: crear o entreno libre | Falló el envío, con reintento; lo local sigue | Franja y contador |
| Sesión activa | Igual que normal (todo es local) | Entreno libre sin ejercicios | Peso inválido bajo el campo, sin guardar; almacenamiento lleno | Franja fija |
| Resumen de sesión | «Guardando…» | Sin series registradas: volver o descartar | No se pudo guardar en el teléfono: reintentar o exportar | «Guardada aquí; se enviará después» |
| Ejercicios | Descarga con progreso y esqueleto | Sin resultados | Descarga incompleta, reintentar | Funciona completo |
| Crear ejercicio | Botón ocupado | n/a | Límite de 200 propios; faltan nombre, músculo o equipamiento | Se crea y queda pendiente |
| Rutinas | Esqueleto | Sin rutinas | No se pudo traer lo nuevo; límite de 100 | Funciona completo |
| Crear / editar rutina | Botón ocupado | Rutina sin ejercicios | Falta nombre o ejercicio; límite | Editable, queda pendiente |
| Progreso | Esqueleto | Sin sesiones | No se pudo traer lo nuevo | Muestra lo local |
| Cuenta y ajustes | Esqueleto | n/a | No se pudo guardar el cambio; vuelve al valor anterior | Ajustes locales; borrar cuenta desactivado |
| Dispositivos | Esqueleto | n/a | Lista incompleta | Solo este teléfono |
| Privacidad y términos | n/a | n/a | n/a | n/a (texto estático de `legal`) |
| Administración | Esqueleto | Sin invitaciones; sin otros usuarios | No se pudo cargar | Todo desactivado con motivo; miembro: «solo el dueño» |
| Amigos | Esqueleto | Sin conexiones: invitar | No se pudo traer | Requiere red; este teléfono no guarda datos ajenos |
| Control de lo que ve el amigo | Esqueleto | No compartes nada con él | No se pudo guardar el cambio | Interruptores desactivados con motivo |
| Comparar | «Consultando lo que compartió» | Sin datos; no distingue entre «no registró» y «ocultó» (CA-53) | Falló la consulta; o «dejó de compartir» (CA-55) | Requiere conexión (CA-57) |

### Notas de diseño por criterio

- **CA-04, CA-49:** las casillas de términos, privacidad y mayoría de edad nacen sin marcar; el error de consentimiento se lista junto a ellas.
- **CA-44, CA-46, CA-47:** invitaciones con 4 estados; lista de usuarios con rol, estado, alta y cantidad de dispositivos, sin datos de entrenamiento; la clave temporal se muestra una sola vez y avisa que se cierran sus sesiones.
- **CA-51 a CA-56:** la hoja de aceptación enumera tres cosas (qué podrá ver, qué nunca, estado por defecto «nada»); cada categoría y cada ejercicio es un interruptor con texto; el cambio avisa «hasta 60 s»; revocar tiene dos niveles (dejar de compartir todo, eliminar la conexión).
- **CA-60 a CA-66:** segmentado kg/lb en Cuenta, ayuda con ejemplo de conversión, pasos distintos por unidad, entrada con validación (ver [sistema de diseño §6](sistema-diseno.md)).
- **CA-67 a CA-71:** guía diferenciada por dispositivo (Android: botón y pasos del menú; iPhone: Compartir, «Agregar a inicio» y aviso de límites de iOS), «Mis dispositivos» con nombre, tipo, sistema, instalada, última sincronización, pendientes y corrección.

### Pendiente de diseño

Resuelto el 2026-12-06 (segunda entrega, sin ejecutar: ver [sistema-diseno.md §12](sistema-diseno.md)): selección de «Mi gimnasio» tras instalar (pantalla `gym`, saltable; S-10); ficha de ejercicio con ilustración genérica (pantalla `exercise`; S-16); edición del nombre y tipo de dispositivo (hoja; S-14); deshacer al eliminar una rutina (barra de 10 s; S-15); [8 ilustraciones](ilustraciones/README.md) por grupo; borrar la cuenta con contraseña (AQ-25; S-08); selector de tema oscuro / claro / «seguir al sistema» (CA-84; S-06); favicon C-16 ([archivo](ilustraciones/favicon-c16.svg)).

Pendiente: mapa muscular (posterior al MVP).

Flujos añadidos:

```
Guía de instalación -> [Seguir: marcar «Mi gimnasio»] -> Mi gimnasio -> [Guardar] o [Saltar por ahora] -> Hoy
Cuenta y ajustes -> Mi gimnasio -> Guardar -> (volver)
Ejercicios -> tocar el nombre -> Ficha (ilustración, historial, nota y alias, favorito, agregar a rutina)
Mis dispositivos -> [Editar nombre y tipo] -> hoja -> Guardar
Rutinas -> menú de la rutina -> Eliminar -> hoja de confirmación -> barra «Rutina eliminada · Deshacer» (10 s)
Cuenta -> Borrar mi cuenta -> hoja con contraseña -> (error en la hoja | cuenta borrada -> Ingreso)
Cuenta -> Apariencia: Oscuro | Claro | Seguir al sistema
```

Estados de las pantallas nuevas: **Mi gimnasio** carga (esqueleto), vacío (n/a: una selección vacía muestra un aviso), error (no se guardó, queda la anterior), sin conexión (se guarda aquí y se envía después). **Ficha** carga (esqueleto), vacío (sin historial), error (ejercicio no encontrado), sin conexión (nota se envía después). **Hoja de dispositivo**: error de nombre vacío bajo el campo; error de guardado dentro de la hoja; sin conexión, «Guardar» desactivado con motivo. **Borrar cuenta**: contraseña vacía, incorrecta o fallo del servidor, siempre dentro de la hoja y sin borrar nada.

### Textos pendientes de `redactor-ux`

Además de los de la sección 8, ver los grupos de claves en [sistema-diseno.md §11](sistema-diseno.md). Los textos legales (`privacy.*`, `legal.*`, consentimientos) los redacta `legal`.
