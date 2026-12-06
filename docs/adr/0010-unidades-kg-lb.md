# 0010. Unidades kg/lb: se guarda lo ingresado y el kg canónico es exacto

- Estado: **Propuesto**, pendiente de ✅arquitectura.
- Fecha: 2026-12-06
- Entradas: requisitos RU-01 (Must, P-22), HU-16, CA-20, CA-36, CA-52, CA-60 a CA-66 y NF-05

## Contexto

Cada usuario elige kg o lb (kg por defecto), y la preferencia aplica en todos sus dispositivos. Los requisitos fijan estas reglas:

- El peso se guarda en kg canónico, sin redondear (CA-61). Factor exacto: 1 lb = 0,45359237 kg.
- Un valor ingresado en lb se vuelve a ver igual (135 lb, CA-62).
- Prellenar con la última vez y marcar la serie sin editarla no altera el peso guardado (CA-64).
- Una conversión nunca hace ganar ni perder un récord (CA-63).
- Al mostrar, kg lleva hasta 2 decimales y lb hasta 1, con redondeo al más cercano y 0,5 hacia arriba.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **A. Guardar el valor y la unidad tal como se ingresaron, y derivar de ahí el kg canónico exacto: columna generada `numeric` en la base y entero exacto en el cliente (elegida)** | La serie conserva lo que se tecleó, así que 135 lb sigue siendo 135 lb. El prellenado copia el par sin convertir, sin deriva. El kg canónico es exacto: en Postgres, `numeric × numeric` no redondea (135 lb = 61,23496995 kg). Los récords se comparan sobre ese valor | Dos columnas más una generada, y el cliente necesita aritmética entera (no flotantes) |
| B. Guardar solo `weight_kg`, convertido en el cliente | Una sola columna | En coma flotante, `135 × 0,45359237` no es exacto: hay que redondear al guardar, lo que contradice CA-61, o arrastrar el error. Mostrar de nuevo en lb depende de ese redondeo. Se pierde qué unidad usó la persona, y el prellenado vuelve a convertir |

## Decisión

Se elige la opción A.

**Base (`workout_sets`):**

| Columna | Definición |
|---|---|
| `weight_value` | `numeric(6,2)`, `> 0` |
| `weight_unit` | `'kg'` o `'lb'` |
| `weight_kg` | `numeric GENERATED ALWAYS AS (CASE weight_unit WHEN 'kg' THEN weight_value WHEN 'lb' THEN weight_value * 0.45359237 END) STORED` |

- Hay que escribir `STORED` explícito, porque en PostgreSQL 18 las columnas generadas son `VIRTUAL` por defecto.
- `weight_value` y `weight_unit` van los dos nulos o los dos presentes.
- Las restricciones se escriben sobre `weight_value` y `weight_unit`, no sobre la columna generada:
  - en kg, hasta 1.000 con 2 decimales;
  - en lb, hasta 2.204,6 con 1 decimal (`weight_value = trunc(weight_value, 1)`).

**Contrato:** `weight: { amount: number, unit: "kg" | "lb" } | null`. zod valida los decimales permitidos por unidad, que el valor sea mayor que 0 y el tope (CA-66). El servidor nunca recibe un kg calculado por el cliente.

**Cálculo exacto (`packages/shared/src/domain/units.ts`, con pruebas):**

- `toNanoKg({amount, unit})` devuelve un entero:
  - kg: centésimas × 10.000.000;
  - lb: décimas × 45.359.237.
- 1.000 kg son 10¹² nanokilogramos, por debajo de 2⁵³, así que el cálculo es exacto con `number`.
- Récords, «la última vez» y la comparación usan este entero (CA-63).
- `formatWeight(nanoKg, unit)` divide de forma entera con redondeo de 0,5 hacia arriba. En kg muestra hasta 2 decimales y en lb hasta 1, con coma decimal (NF-05).
- Ejemplos que se convierten en pruebas:

  | Ingresado | Se muestra en kg | Se muestra en lb | Requisito |
  |---|---|---|---|
  | 100 kg | 100 | 220,5 | CA-61 |
  | 135 lb | 61,23 | 135 | CA-62 |
  | 60 kg | 60 | 132,3 | CA-64 |

- `parseWeightInput(texto, unidad)` acepta coma o punto y rechaza lo que no cumple CA-66.

**Preferencia:** `user_settings.weight_unit` (`'kg'` por defecto). Es parte de los datos sincronizados, así que aplica en todos los dispositivos (CA-60). Cambiarla no reescribe ninguna serie.

**Prellenado y edición:**

- La serie nueva copia `{amount, unit}` de la anterior.
- Solo si el usuario cambia el valor, se guarda el par nuevo en su unidad actual.
- Los botones de ajuste parten del valor mostrado (CA-64).
- Corregir una serie pasada guarda el par nuevo. Nunca se convierten series en bloque.

**Pasos y discos (CA-65):** son constantes en `units.ts`.

| Unidad | Pasos | Discos |
|---|---|---|
| kg | 1,25, 2,5 y 5 | 1,25, 2,5, 5, 10, 15, 20 y 25 |
| lb | 2,5, 5 y 10 | 2,5, 5, 10, 25, 35 y 45 |

**Exportación (CA-36):** cada serie lleva `weightKg` como texto decimal exacto, tomado de la base o de `toNanoKg`, y además `weightEntered: {amount, unit}`. El archivo indica la unidad preferida.

**Distancia:** se guarda en metros, sin conversión a millas en el MVP. [Supuesto: P-22 solo habla de peso]

## Consecuencias

- La comparación entre personas devuelve `{amount, unit}`, y quien mira lo ve en su unidad (CA-52).
- Un récord se decide en nanokilogramos. Por ejemplo, 220,5 lb (100,0171 kg) supera a 100 kg, porque es un peso real distinto.
- `formatWeight` y `toNanoKg` son el único lugar donde se convierte. No se usan `toFixed` ni flotantes para pesos.

## Revisar si

Se piden distancias en millas o kilómetros por usuario, o pesos con más decimales.
