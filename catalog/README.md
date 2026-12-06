# Catálogo de ejercicios

Datos fuente del catálogo (ADR 0007, fase 1). Los carga el importador de `apps/api/src/catalog-import`.

## Archivos de `catalog/own/`

| Archivo | Contenido |
|---|---|
| `nombres-ejercicios.csv` | Los 285 nombres propios. Separador `;`, listas con `\|`, UTF-8, cabecera exacta: `nombre;nombre_en;parte_cuerpo;musculo_principal;equipamiento;alias` |
| `overrides.csv` | Lo que el CSV no trae: `nombre_en;tipo_registro;nucleo;musculos_secundarios;revisado` |
| `reemplazos.csv` | `clave_vieja;clave_nueva`: para corregir un `nombre_en` sin perder rutinas ni historial |

Agregar un ejercicio es agregar una fila con las mismas 6 columnas (CAT-09). Los valores se escriben en español y se llevan a la taxonomía cerrada de `packages/shared/src/taxonomy.ts`.

- **Clave estable:** el slug de `nombre_en` (`Barbell bench press` da `barbell-bench-press`). **No se edita un `nombre_en` ya publicado**: si hay que corregirlo, agrega `clave_vieja;clave_nueva` a `reemplazos.csv`. La clave vieja queda `retired` y apunta a la nueva.
- **`overrides.csv`:** `tipo_registro` es `peso_reps`, `reps`, `tiempo` o `distancia_tiempo` (vacío = `peso_reps`); `nucleo` y `revisado` son `si` o `no`; `musculos_secundarios` es una lista con `|`. Una celda vacía no cambia nada. Un override inválido rechaza también al ejercicio.
- Una fila sin mapeo, con nombre repetido o fuera de los límites se rechaza con su archivo, fila, campo y motivo; las demás se cargan.

## Comandos (desde la raíz)

```bash
pnpm catalog:check                        # lee, mapea y valida sin base; código 1 si algo se rechaza o falla una regla CAT
pnpm catalog:import -- --source own       # aplica sobre la base (idempotente); --dry-run solo simula
pnpm catalog:validate                     # mide CAT-01, CAT-04, CAT-05 y CAT-06 sobre la base
```

`catalog:import` necesita `DATABASE_URL` y deja el informe en `data/reports/<fecha>-own.json` (ignorado por git). `catalog:check` imprime además dos listas de revisión: posibles ejercicios de tiempo o distancia y de solo reps, para pasarlos a `overrides.csv`.
