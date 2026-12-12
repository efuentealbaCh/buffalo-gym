# Catálogo de ejercicios

Datos fuente del catálogo (ADR 0007, fase 1). Los carga el importador de `apps/api/src/catalog-import`.

## Archivos de `catalog/own/`

| Archivo | Contenido |
|---|---|
| `nombres-ejercicios.csv` | Los 285 nombres propios. Separador `;`, listas con `\|`, UTF-8, cabecera exacta: `nombre;nombre_en;parte_cuerpo;musculo_principal;equipamiento;alias` |
| `overrides.csv` | Lo que el CSV no trae: `nombre_en;tipo_registro;nucleo;musculos_secundarios;revisado` |
| `tecnica.csv` | Consejos de técnica (ADR 0014): `nombre_en;posicion_inicial;ejecucion;errores_comunes;respiracion;revisado` |
| `reemplazos.csv` | `clave_vieja;clave_nueva`: para corregir un `nombre_en` sin perder rutinas ni historial |

Agregar un ejercicio es agregar una fila con las mismas 6 columnas (CAT-09). Los valores se escriben en español y se llevan a la taxonomía cerrada de `packages/shared/src/taxonomy.ts`.

- **Clave estable:** el slug de `nombre_en` (`Barbell bench press` da `barbell-bench-press`). **No se edita un `nombre_en` ya publicado**: si hay que corregirlo, agrega `clave_vieja;clave_nueva` a `reemplazos.csv`. La clave vieja queda `retired` y apunta a la nueva.
- **`overrides.csv`:** `tipo_registro` es `peso_reps`, `reps`, `tiempo` o `distancia_tiempo` (vacío = `peso_reps`); `nucleo` y `revisado` son `si` o `no`; `musculos_secundarios` es una lista con `|`. Una celda vacía no cambia nada. Un override inválido rechaza también al ejercicio.
- Una fila sin mapeo, con nombre repetido o fuera de los límites se rechaza con su archivo, fila, campo y motivo; las demás se cargan.

## Consejos de técnica (`tecnica.csv`)

Opcional. Mismo formato que los demás (UTF-8, `;`, sin comillas, líneas en blanco ignoradas) y cabecera exacta `nombre_en;posicion_inicial;ejecucion;errores_comunes;respiracion;revisado`. Un texto no puede llevar `;` ni saltos de línea. Todo lo que está en `catalog/own/` es propio (fuente `own`, Apache-2.0): la procedencia la da el archivo.

- `nombre_en` debe existir en `nombres-ejercicios.csv` y aparecer una sola vez.
- `revisado` es `si` o `no` (obligatorio). Es de los **consejos**; no se confunde con `revisado` de `overrides.csv`, que es del nombre.
- Límites (CA-98, `packages/shared/src/technique.ts`): cada texto de 1 a 200 caracteres, sin caracteres de control, termina en `.`, `!`, `?` o `…`, y ninguna frase pasa de 20 palabras; las cuatro secciones suman 700 caracteres como máximo.
- Qué se publica: `revisado=si` válido llega a `instructions` como `[posicion_inicial, ejecucion, errores_comunes, respiracion]`. `revisado=no` no se publica (el ejercicio queda con `instructions = []`); si incumple los límites solo da una advertencia. Se rechazan con archivo, fila, campo y motivo: una fila `revisado=si` inválida, un `revisado` inválido, un `nombre_en` desconocido o repetido y un número de columnas distinto. Las dos primeras rechazan también el ejercicio (no se actualiza, se omite el retiro general y `catalog:check` sale con 1).
- Para retirar los consejos de un ejercicio basta con poner `revisado=no` o quitar la fila: `instructions` vuelve a `[]` y nace una versión nueva del catálogo.
- `GET /catalog` no cambia de forma: `instructions` es `[]` o la tupla de 4 textos en ese orden.

## Informe del mapa y de los consejos

`pnpm catalog:check` agrega al informe: CA-91 (los 34 códigos de músculo tienen región o son no dibujables), CA-92 (cuántos ejercicios tienen mapa resaltado, no dibujables, sin secundarios y con principal profundo, y la lista «Revisar mapa») y CA-102 (consejos publicados y por revisar, cobertura sobre el total y núcleo con consejos). CA-102 es informativo mientras `TECHNIQUE_REQUIRED_FOR_CORE` (`apps/api/src/catalog-import/core/pipeline.ts`) sea `false`; con `true` falla si algún ejercicio del núcleo no tiene consejos publicados.

## Comandos (desde la raíz)

```bash
pnpm catalog:check                        # lee, mapea y valida sin base; código 1 si algo se rechaza o falla una regla CAT
pnpm catalog:import -- --source own       # aplica sobre la base (idempotente); --dry-run solo simula
pnpm catalog:validate                     # mide CAT-01, CAT-04, CAT-05 y CAT-06 sobre la base
```

`catalog:import` necesita `DATABASE_URL` y deja el informe en `data/reports/<fecha>-own.json` (ignorado por git). `catalog:check` imprime además dos listas de revisión: posibles ejercicios de tiempo o distancia y de solo reps, para pasarlos a `overrides.csv`.
