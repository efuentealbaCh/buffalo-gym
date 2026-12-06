# 0007. Catálogo: importador independiente de la fuente y datos de terceros fuera del repo

- Estado: **Propuesto (PROVISIONAL)**. Pendiente de ✅requisitos y ✅arquitectura. Está condicionado a P-01: `investigador` verifica RepDB en paralelo y `legal` revisa la licencia. No es asesoría legal.
- Fecha: 2026-12-05
- Entradas: [contenido de ejercicios](../investigacion/contenido-ejercicios.md); requisitos CAT-01 a CAT-08, CA-08 a CA-11, CA-40 a CA-42, P-01, P-02 y P-10

## Contexto

La opción por defecto es RepDB free (708 ejercicios en español con ilustraciones), pero su licencia propia prohíbe republicar el dataset y exige un enlace de atribución visible. El repositorio se supone público y con licencia Apache-2.0 (P-02). Todavía no está confirmado que RepDB permita servir sus datos en una PWA y guardarlos sin conexión. Si no lo permite, el plan B es contenido propio (o una fuente abierta). La fuente final aún no está decidida, así que el diseño no puede depender de ella.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **A. Importador CLI con adaptadores por fuente; datos de terceros en `data/` (ignorado por git); catálogo servido por la API solo con sesión; imágenes en Postgres (elegida)** | Se cambia de fuente sin tocar el modelo ni la app. Nada restringido llega al repo ni a una URL pública. Un solo almacén y un solo respaldo | Las imágenes pasan por la API (Render), no por la CDN. El dueño ejecuta la carga desde su equipo |
| B. Catálogo como JSON e imágenes estáticas incluidos en el build de la web | Más simple; las imágenes salen de la CDN | Cualquiera podría descargar desde una URL pública el dataset que la licencia prohíbe republicar. Solo serviría para contenido propio o abierto |

## Decisión

**Flujo del importador** (`apps/api/src/catalog-import`, comando `pnpm catalog:import`):

```text
fuente (data/<fuente>/ fuera del repo, o catalog/own/ en el repo)
  -> adapter.read(path)      : AsyncIterable<RawRecord>
  -> adapter.map(raw)        : CatalogCandidate | MapError
       usa <fuente>.mapping.ts: valores de la fuente -> códigos de taxonomy.ts
  -> aplicar overrides       : catalog/overrides.json (propios) y data/overrides/<fuente>.json (derivados, privados)
  -> validate                : zod CatalogExerciseInput + reglas CAT
  -> plan                    : diferencias contra la base por (source_id, source_key)
  -> apply (una transacción) : upsert de catalog_sources, ejercicios, imágenes (deduplicadas por sha256) y nueva catalog_versions
  -> report                  : consola + data/reports/<fecha>-<fuente>.json (aceptados, rechazados con motivo, métricas CAT)
```

- **Contrato del adaptador:** `{ id, meta: { name, licenseName, licenseUrl, attributionText, attributionUrl, redistributable }, read(path), map(raw) }`. Lo que falte en la fuente se completa con overrides o el registro se rechaza. El núcleo no conoce ninguna fuente.
- **Adaptadores previstos:** `own` (lee directamente nuestro esquema desde `catalog/own/exercises/*.json` y `catalog/own/images/`) y `repdb`, que se escribe **cuando** `investigador` entregue el formato real y `legal` dé el visto bueno. Después podrían sumarse `wger` u `open-exercise-db` sin cambiar el núcleo.
- **Ids estables (CAT-07, CA-42):** `catalog_exercises.id` se asigna en la primera carga, y las siguientes actualizan por `(source_id, source_key)`. Lo que desaparece de la fuente se marca `retired` y no se borra. Al pasar de una fuente a otra, `replaced_by` apunta al ejercicio nuevo, y el cliente muestra el reemplazo sin tocar rutinas ni historial, que además guardan copia del nombre. El importador nunca escribe en tablas de usuarios.
- **Validación (CAT-01 a CAT-06, CA-40):** el importador rechaza registros sin los campos obligatorios, con menos de 3 pasos, con códigos fuera de la taxonomía, sin licencia o con imágenes de más de 300 KB o de tipo no permitido. `pnpm catalog:validate` mide sobre la base: al menos 300 publicables, 90 % o más con imagen, 100 % de nombre e instrucciones presentes, fuente y licencia en todos. Una heurística marca textos que no parecen español. Termina con código ≠ 0 si algo falla.
- **Lista núcleo (CAT-02):** `catalog/overrides.json` marca `is_core` y `text_reviewed` y guarda nombres y alias chilenos **escritos por nosotros**. Los textos revisados a partir de una fuente restringida son obra derivada: van en `data/overrides/` (privado), no en el repo.
- **Dónde viven los datos:**

  | Fuente | Archivos | Base | Servido |
  |---|---|---|---|
  | Restringida (RepDB) | Solo en `data/` del equipo del dueño | Local y Neon (la carga la ejecuta el dueño; en producción requiere ✅producción) | Solo con sesión: `GET /api/catalog` y `/api/catalog/images/:id` con `Cache-Control: private` |
  | Propia o abierta | `catalog/own/` en el repo | Igual | Igual (un solo camino) |

- **Atribución (CA-11):** `catalog_sources` guarda el texto y el enlace exigidos. La ficha muestra la fuente de cada ejercicio, y la pantalla «Créditos» lista todas las fuentes con su licencia. `documentador` crea `NOTICE.md` con las atribuciones del contenido incluido en el repo.
- **Plan B (P-01 falla):** se usa `own` para la lista núcleo (unos 60 ejercicios), con texto propio e ilustraciones propias o generadas con IA y revisadas (P-10), con su procedencia registrada. Después se añade una fuente abierta con su adaptador. Bajar la meta CAT-01 requiere aprobación del usuario.

## Consecuencias

- Un clon limpio no trae datos de terceros. CA-38 se cumple con `--source own`, y la guía explica cómo obtener la fuente restringida y dónde ponerla.
- El catálogo con imágenes pesa unos 40–60 MB en Neon (de 1 GB). Las imágenes salen de Render: con 2 usuarios y la caché del service worker, son unos pocos MB por dispositivo después de la primera carga.
- Los respaldos contienen datos restringidos y deben guardarse en privado.
- Supuesto pendiente de `legal` (AQ-01): servir los datos con sesión a 2 usuarios y guardarlos en el dispositivo es «uso dentro de la app» y no republicación.

## Revisar si

La licencia de RepDB no admite el uso descrito, el repositorio pasa a ser privado (podría reconsiderarse B) o se compran medios.
