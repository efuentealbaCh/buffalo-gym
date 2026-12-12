# Ficha visual: datos de núcleo y músculos secundarios

- Estado: Borrador (datos propuestos por `pm`; pendiente de revisión del usuario)
- Fecha: 2026-12-12
- Requisitos de origen: [ficha-visual-ejercicios](ficha-visual-ejercicios.md) (D-FV-03, D-FV-04, CA-91, CA-92 y anexo de la lista núcleo, Q-17). ✅requisitos dado por el usuario el 2026-12-12; ✅arquitectura no dado.

## Objetivo

Entregar, listos para pasar a `catalog/own/overrides.csv`, la marca `nucleo` y los `musculos_secundarios` de los 285 ejercicios de `catalog/own/nombres-ejercicios.csv`. Usuario afectado: quien abre la ficha de un ejercicio y ve el mapa de músculos; el usuario del producto revisa el núcleo y los casos raros antes de publicar.

## Criterio aplicado

- Fuente: conocimiento de anatomía y el CSV propio. No se usó contenido de otros catálogos ni sitios de ejercicios.
- Solo sinérgicos bien establecidos (músculos que ayudan de forma clara en el movimiento), con un máximo de 4 por ejercicio. Los estabilizadores se incluyen solo si el ejercicio es isométrico o de core (por ejemplo `core` en planchas y flexiones de suelo).
- Una celda vacía significa que no hay un sinérgico claro (por ejemplo, aislamientos de tríceps o extensión de cuádriceps). No es un olvido.
- Valores solo en español, de los 34 músculos canónicos de `packages/shared/src/taxonomy.ts` (no se usa el alias `hombros`; se escribe `deltoides`). Ningún secundario repite el principal ni se repite dentro de una fila.
- `nucleo=si` solo para los 60 del anexo «Lista núcleo propuesta (Q-17)» de `ficha-visual-ejercicios.md`; el resto `no`.
- El orden de las filas es el del CSV.

## Cómo pasarlo a `overrides.csv`

La tabla tiene 3 columnas (`nombre_en;nucleo;musculos_secundarios`). `overrides.csv` tiene 5 (`nombre_en;tipo_registro;nucleo;musculos_secundarios;revisado`): deja `tipo_registro` y `revisado` vacíos (una celda vacía no cambia nada). Cada fila queda como `Nombre;;si;bíceps|braquial;`. Esto lo hace `backend` en la pieza de importación; `pm` no toca `catalog/`.

## Tabla

```csv
nombre_en;nucleo;musculos_secundarios
Barbell bench press;si;deltoides anterior|tríceps
Incline barbell bench press;si;deltoides anterior|tríceps
Decline barbell bench press;no;tríceps|deltoides anterior
Dumbbell bench press;si;deltoides anterior|tríceps
Incline dumbbell press;si;deltoides anterior|tríceps
Decline dumbbell press;no;tríceps|deltoides anterior
Machine chest press;si;deltoides anterior|tríceps
Incline machine chest press;no;deltoides anterior|tríceps
Dumbbell fly;si;deltoides anterior
Incline dumbbell fly;no;deltoides anterior
Cable fly;si;deltoides anterior
High-to-low cable crossover;no;deltoides anterior
Low-to-high cable crossover;no;deltoides anterior
Pec deck fly;no;deltoides anterior
Chest dip;no;tríceps|deltoides anterior
Push-up;si;deltoides anterior|tríceps|core
Decline push-up;no;deltoides anterior|tríceps|core
Incline push-up;no;deltoides anterior|tríceps
Diamond push-up;no;pectoral|deltoides anterior
Clap push-up;no;deltoides anterior|tríceps
Dumbbell pullover;no;dorsal ancho|tríceps
Cable pullover;no;tríceps
Close-grip bench press;si;pectoral|deltoides anterior
Dumbbell floor press;no;tríceps|deltoides anterior
Landmine press;no;deltoides anterior|tríceps
Pull-up;si;bíceps|braquial|trapecio medio
Chin-up;si;bíceps|braquial|trapecio medio
Neutral-grip pull-up;no;bíceps|braquial|trapecio medio
Assisted pull-up;no;bíceps|braquial|trapecio medio
Weighted pull-up;no;bíceps|braquial|trapecio medio
Lat pulldown;si;bíceps|braquial|trapecio medio
Close-grip lat pulldown;no;bíceps|braquial|trapecio medio
Neutral-grip lat pulldown;no;bíceps|braquial|trapecio medio
Behind-the-neck lat pulldown;no;bíceps|trapecio medio|deltoides posterior
Straight-arm pulldown;no;tríceps
Barbell row;si;trapecio medio|deltoides posterior|bíceps|erectores
Pendlay row;no;trapecio medio|deltoides posterior|bíceps|erectores
One-arm dumbbell row;si;trapecio medio|deltoides posterior|bíceps
Chest-supported dumbbell row;no;trapecio medio|deltoides posterior|bíceps
Seated cable row;si;trapecio medio|deltoides posterior|bíceps
Wide-grip seated cable row;no;dorsal ancho|deltoides posterior|bíceps
Machine row;no;trapecio medio|deltoides posterior|bíceps
Chest-supported machine row;no;trapecio medio|deltoides posterior|bíceps
T-bar row;si;trapecio medio|deltoides posterior|bíceps|erectores
Inverted row;no;trapecio medio|deltoides posterior|bíceps
Meadows row;no;trapecio medio|deltoides posterior|bíceps
Conventional deadlift;si;glúteos|isquiotibiales|cuádriceps|trapecio
Sumo deadlift;no;cuádriceps|aductores|isquiotibiales|erectores
Romanian deadlift;si;glúteos|erectores
Dumbbell Romanian deadlift;no;glúteos|erectores
Single-leg Romanian deadlift;no;glúteos|erectores|glúteo medio
Trap bar deadlift;no;glúteos|isquiotibiales|erectores|trapecio
Stiff-leg deadlift;no;glúteos|erectores
Good morning;no;glúteos|isquiotibiales
Back extension;si;glúteos|isquiotibiales
Superman;no;glúteos
Barbell shrug;si;antebrazo
Dumbbell shrug;no;antebrazo
Face pull;si;trapecio medio|manguito rotador
Rear delt dumbbell raise;no;trapecio medio
Reverse pec deck;si;trapecio medio
Cable rear delt fly;no;trapecio medio
Barbell overhead press;si;deltoides lateral|tríceps|pectoral superior|trapecio
Seated barbell overhead press;no;deltoides lateral|tríceps|pectoral superior|trapecio
Dumbbell shoulder press;si;deltoides lateral|tríceps|pectoral superior|trapecio
Seated dumbbell shoulder press;no;deltoides lateral|tríceps|pectoral superior|trapecio
Arnold press;no;tríceps|pectoral superior|trapecio
Machine shoulder press;si;deltoides lateral|tríceps|pectoral superior
Push press;no;deltoides lateral|tríceps|cuádriceps|glúteos
Dumbbell lateral raise;si;trapecio
Cable lateral raise;no;trapecio
Machine lateral raise;no;trapecio
Dumbbell front raise;si;pectoral superior|deltoides lateral
Plate front raise;no;pectoral superior|deltoides lateral
Upright row;no;trapecio|deltoides anterior|bíceps
Dumbbell upright row;no;trapecio|deltoides anterior|bíceps
Dumbbell external rotation;no;deltoides posterior
Cable external rotation;no;deltoides posterior
Y raise;no;deltoides lateral|trapecio
Barbell curl;si;braquial|braquiorradial|antebrazo
EZ-bar curl;no;braquial|braquiorradial|antebrazo
Dumbbell curl;si;braquial|braquiorradial|antebrazo
Hammer curl;si;bíceps|braquiorradial|antebrazo
Cable rope hammer curl;no;bíceps|braquiorradial|antebrazo
Incline dumbbell curl;no;braquial|braquiorradial|antebrazo
Concentration curl;no;braquial|braquiorradial
Preacher curl;si;braquial|braquiorradial
Dumbbell preacher curl;no;braquial|braquiorradial
Machine preacher curl;no;braquial
Cable curl;si;braquial|braquiorradial|antebrazo
Cable double biceps curl;no;braquial|braquiorradial
Spider curl;no;braquial|braquiorradial
Reverse curl;no;bíceps|braquial|antebrazo
Wrist curl;no;
Reverse wrist curl;no;
Farmer's walk;no;trapecio|core|glúteos
Skull crusher;si;
Dumbbell skull crusher;no;
Cable rope pushdown;si;
Cable bar pushdown;no;
Single-arm cable pushdown;no;
Overhead dumbbell triceps extension;si;
Overhead cable triceps extension;no;
Triceps kickback;no;
Bench dip;no;pectoral|deltoides anterior
Triceps dip;no;pectoral inferior|deltoides anterior
Machine dip;no;pectoral inferior|deltoides anterior
Machine triceps extension;no;
Barbell back squat;si;glúteos|aductores|erectores
Front squat;no;glúteos|aductores|core
Smith machine squat;si;glúteos|aductores
Goblet squat;si;glúteos|aductores|core
Hack squat;si;glúteos|aductores
Bulgarian split squat;si;glúteos|aductores|glúteo medio
Smith machine Bulgarian split squat;no;glúteos|aductores
Jump squat;no;glúteos|pantorrillas
Dumbbell sumo squat;no;cuádriceps|glúteos
Pistol squat;no;glúteos|glúteo medio|core
Pause squat;no;glúteos|aductores|erectores
Sissy squat;no;
Box squat;no;cuádriceps|aductores|isquiotibiales|erectores
Bodyweight squat;no;glúteos|aductores
Leg press;si;glúteos|aductores
45-degree leg press;no;glúteos|aductores
Horizontal leg press;no;glúteos|aductores
Leg extension;si;
Lying leg curl;si;pantorrillas
Seated leg curl;si;pantorrillas
Standing leg curl;no;pantorrillas
Nordic hamstring curl;no;glúteos|pantorrillas
Dumbbell lunge;si;glúteos|aductores|glúteo medio
Walking lunge;si;glúteos|aductores|glúteo medio
Reverse lunge;no;cuádriceps|isquiotibiales|aductores
Lateral lunge;no;cuádriceps|glúteos
Barbell lunge;no;glúteos|aductores|glúteo medio
Step-up;no;glúteos|glúteo medio
Glute bridge;si;isquiotibiales
Barbell hip thrust;si;isquiotibiales
Machine hip thrust;no;isquiotibiales
Single-leg hip thrust;no;isquiotibiales|glúteo medio
Cable glute kickback;no;isquiotibiales
Machine glute kickback;no;isquiotibiales
Donkey kick;no;isquiotibiales
Machine hip abduction;si;glúteos
Machine hip adduction;no;
Cable hip abduction;no;glúteos
Banded hip abduction;no;glúteos
Banded lateral walk;no;glúteos
Clam shell;no;glúteos
Banded good morning;no;glúteos|isquiotibiales
Standing calf raise;si;sóleo
Seated calf raise;si;pantorrillas
Calf press;no;sóleo
Dumbbell calf raise;no;sóleo
Step calf raise;no;sóleo
Smith machine calf raise;no;sóleo
Tibialis raise;no;
Plank;si;oblicuos|core
Side plank;si;glúteo medio|core
Plank leg raise;no;oblicuos|glúteos|core
Plank shoulder tap;no;oblicuos|deltoides anterior|core
Crunch;si;oblicuos
Cable crunch;si;oblicuos
Machine crunch;no;oblicuos
Reverse crunch;no;oblicuos
Bicycle crunch;no;recto abdominal|psoas
Lying leg raise;no;psoas|recto abdominal
Hanging leg raise;si;psoas|recto abdominal|antebrazo
Hanging knee raise;no;psoas|recto abdominal|antebrazo
Captain's chair knee raise;no;psoas|recto abdominal
Ab wheel rollout;no;oblicuos|dorsal ancho|core
V-up;no;psoas|recto abdominal inferior
Russian twist;si;recto abdominal
Cable wood chop;no;recto abdominal|deltoides anterior
Pallof press;no;core
Mountain climber;no;psoas|oblicuos|deltoides anterior
Dead bug;no;oblicuos|core
Hollow body hold;no;recto abdominal inferior|psoas
Dumbbell side bend;no;
Stability ball crunch;no;oblicuos
Power clean;no;cuádriceps|glúteos|isquiotibiales|erectores
Snatch;no;trapecio|glúteos|cuádriceps|tríceps
Clean and jerk;no;glúteos|deltoides anterior|tríceps|trapecio
Kettlebell swing;si;isquiotibiales|erectores|core
Turkish get-up;no;deltoides anterior|glúteos|oblicuos
Dumbbell thruster;no;glúteos|deltoides anterior|tríceps
Burpee;no;
Box jump;no;glúteos|pantorrillas
Medicine ball slam;no;dorsal ancho|deltoides anterior|tríceps
Battle ropes;no;core|antebrazo
Sled push;no;glúteos|pantorrillas
Sled pull;no;glúteos|cuádriceps
Treadmill run;si;cuádriceps|isquiotibiales|glúteos|pantorrillas
Incline treadmill walk;no;glúteos|isquiotibiales|pantorrillas|cuádriceps
Stationary bike;si;cuádriceps|glúteos|isquiotibiales|pantorrillas
Spin bike;no;cuádriceps|glúteos|isquiotibiales|pantorrillas
Elliptical;no;cuádriceps|glúteos|isquiotibiales|pantorrillas
Rowing machine;no;dorsal ancho|cuádriceps|glúteos|isquiotibiales
Stair climber;no;glúteos|cuádriceps|pantorrillas
Jump rope;no;pantorrillas|antebrazo
Jumping jacks;no;pantorrillas|deltoides lateral
High knees;no;psoas|cuádriceps|pantorrillas
Jog in place;no;cuádriceps|pantorrillas
Swimming;no;dorsal ancho|deltoides anterior|tríceps|core
Walking;no;cuádriceps|glúteos|isquiotibiales|pantorrillas
Outdoor run;no;cuádriceps|glúteos|isquiotibiales|pantorrillas
Outdoor cycling;no;cuádriceps|glúteos|isquiotibiales|pantorrillas
Reverse-grip bench press;no;deltoides anterior|tríceps
Smith machine bench press;no;deltoides anterior|tríceps
Smith machine incline press;no;deltoides anterior|tríceps
Smith machine shoulder press;no;deltoides lateral|tríceps|pectoral superior
Smith machine row;no;trapecio medio|deltoides posterior|bíceps
Smith machine Romanian deadlift;no;glúteos|erectores
Two-arm dumbbell row;no;trapecio medio|deltoides posterior|bíceps
Banded row;no;trapecio medio|deltoides posterior|bíceps
Banded pulldown;no;bíceps|braquial|trapecio medio
Banded chest press;no;deltoides anterior|tríceps
Banded biceps curl;no;braquial|braquiorradial
Banded triceps pushdown;no;
Banded lateral raise;no;trapecio
Banded face pull;no;trapecio medio|manguito rotador
Banded squat;no;glúteos|aductores
Banded deadlift;no;isquiotibiales|erectores|cuádriceps
Band pull-apart;no;trapecio medio|manguito rotador
Band shoulder dislocate;no;deltoides anterior|deltoides posterior
Tate press;no;
Zottman curl;no;braquial|braquiorradial|antebrazo
21s curl;no;braquial|braquiorradial
Cable rope curl;no;braquial|braquiorradial
Cross-body hammer curl;no;bíceps|braquiorradial
Reverse-grip pushdown;no;
Lying dumbbell triceps extension;no;
Smith machine close-grip press;no;pectoral|deltoides anterior
Behind-the-back barbell shrug;no;antebrazo
Dumbbell high row;no;dorsal ancho|deltoides posterior|bíceps
Incline bench dumbbell row;no;dorsal ancho|deltoides posterior|bíceps
Single-leg calf raise;no;sóleo
Lever squat;no;glúteos|aductores
Single-leg leg press;no;glúteos|aductores
Single-leg extension;no;
Single-leg curl;no;pantorrillas
Jump lunge;no;glúteos|pantorrillas
Lateral bound;no;glúteos|cuádriceps
Slider lunge;no;glúteos|aductores
Slider leg curl;no;glúteos|pantorrillas
Banded glute bridge;no;isquiotibiales
Single-leg glute bridge;no;isquiotibiales
Dumbbell hip thrust;no;isquiotibiales
Reverse hyperextension;no;isquiotibiales|erectores
Cable torso rotation;no;recto abdominal
Parallel bar leg raise;no;psoas|recto abdominal
Plank drag;no;oblicuos|core
Weighted crunch;no;oblicuos
Toe touch crunch;no;oblicuos
Bird dog;no;glúteos|core
Bear crawl;no;deltoides anterior|tríceps|cuádriceps
Rotational push-up;no;deltoides anterior|tríceps|core
Ring push-up;no;deltoides anterior|tríceps|core
Ring dip;no;tríceps|deltoides anterior
Ring pull-up;no;bíceps|braquial|trapecio medio
Ring row;no;trapecio medio|deltoides posterior|bíceps
Muscle-up;no;bíceps|tríceps|pectoral|deltoides anterior
Ring leg raise;no;psoas|recto abdominal
Kettlebell squat;no;glúteos|aductores|core
Kettlebell press;no;deltoides lateral|tríceps|pectoral superior
Kettlebell row;no;trapecio medio|deltoides posterior|bíceps
Kettlebell deadlift;no;isquiotibiales|erectores|cuádriceps
Kettlebell clean;no;isquiotibiales|trapecio|erectores
Kettlebell snatch;no;isquiotibiales|erectores|trapecio|deltoides anterior
Kettlebell halo;no;manguito rotador|core
Medicine ball squat;no;glúteos|aductores
Rotational medicine ball throw;no;recto abdominal|glúteos
Stability ball dumbbell press;no;deltoides anterior|tríceps|core
Stability ball leg curl;no;glúteos|pantorrillas|core
Stability ball plank;no;oblicuos|core
Hamstring stretch;no;
Quad stretch;no;psoas
Doorway chest stretch;no;deltoides anterior
Child's pose;no;dorsal ancho
Cat-cow;no;recto abdominal|columna torácica
Hip flexor stretch;no;cuádriceps
Thoracic rotation;no;oblicuos
Ankle mobility drill;no;sóleo|pantorrillas
Deep squat hold;no;glúteos|aductores|tobillo
Dead hang;no;dorsal ancho
```

## Casos raros para revisión

Lo que el informe de CA-92 debe poder listar; `pm` los marca desde ya para que el usuario decida.

**Secundario igual al principal.** Ninguno. El importador lo rechazaría (`un secundario no puede ser el musculo principal`) y la tabla se contrastó contra el CSV (ver verificación en el reporte).

**Secundario de otro grupo sin razón evidente** (los más discutibles; conviene mirar o dejar vacío):

| nombre_en | Principal | Secundarios propuestos | Duda |
|---|---|---|---|
| Sled pull | isquiotibiales | glúteos, cuádriceps | Depende de si se arrastra de frente o hacia atrás |
| Swimming | sistema cardiovascular | dorsal ancho, deltoides anterior, tríceps, core | Varía con el estilo |
| Jump rope | sistema cardiovascular | pantorrillas, antebrazo | Antebrazo poco evidente |
| Jumping jacks | sistema cardiovascular | pantorrillas, deltoides lateral | Evidencia baja |
| Battle ropes | deltoides | core, antebrazo | Principal «hombros» y parte «cuerpo completo» |
| Kettlebell halo | deltoides | manguito rotador, core | Principal genérico |
| Band shoulder dislocate | manguito rotador | deltoides anterior, deltoides posterior | Ejercicio de movilidad |
| Cable wood chop | oblicuos | recto abdominal, deltoides anterior | Deltoides discutible |
| Mountain climber | recto abdominal | psoas, oblicuos, deltoides anterior | Deltoides isométrico |
| Bird dog | erectores | glúteos, core | Parte «abdomen» con principal de espalda |
| Farmer's walk | antebrazo | trapecio, core, glúteos | Glúteos discutibles |
| Plank shoulder tap | recto abdominal | oblicuos, deltoides anterior, core | Deltoides isométrico |
| Cat-cow | erectores | recto abdominal, columna torácica | Ejercicio de movilidad |
| Dead hang | antebrazo | dorsal ancho | Principal discutible (ver más abajo) |
| Barbell shrug, Dumbbell shrug, Behind-the-back barbell shrug | trapecio | antebrazo | Solo agarre |

Los ejercicios de cardio con secundarios de piernas (treadmill, bikes, elíptica, remo, escaladora, caminata, trote, ciclismo) son consistentes con el mapa, pero el principal es `sistema cardiovascular` (no dibujable): si prefieres mapa vacío para cardio, bastaría vaciar esas celdas.

**Principal incoherente con la parte del cuerpo o discutible** (el dato del CSV, no lo cambia esta tabla; sujeto a P-36):

| nombre_en | Parte | Principal en el CSV | Observación |
|---|---|---|---|
| Diamond push-up, Close-grip bench press | pecho | tríceps | Parte pecho, principal tríceps (válido, pero el mapa resalta brazos) |
| Landmine press | pecho | pectoral superior | Suele clasificarse como hombros |
| Wide-grip seated cable row, Dumbbell high row, Incline bench dumbbell row | espalda | trapecio medio | El dorsal ancho también trabaja con fuerza |
| Dead hang | espalda | antebrazo | Parte espalda, principal antebrazo |
| Bird dog | abdomen | erectores | Parte abdomen, principal de espalda |
| Power clean | cuerpo completo | trapecio | Principal parcial de un movimiento total |
| Snatch | cuerpo completo | deltoides | Ídem |
| Clean and jerk | cuerpo completo | cuádriceps | Ídem |
| Battle ropes | cuerpo completo | deltoides (`hombros`) | Principal parcial |
| Medicine ball slam, Turkish get-up, Bear crawl | cuerpo completo | core | Aceptable; mapa solo del core |
| Burpee | cuerpo completo | cuerpo completo | Sin región evidente; sin secundarios |
| Trap bar deadlift | piernas | cuádriceps | Suele describirse como mixto (piernas y espalda baja) |
| Sumo deadlift | piernas | glúteos | Mixto con erectores; los secundarios lo cubren |
| Reverse hyperextension | piernas | glúteos | Ejercicio de cadena posterior |
| Nombre «Candelabro (elevación al techo)» (Toe touch crunch) | abdomen | recto abdominal | El nombre en español describe otro movimiento que el inglés; revisar nombre, no el dato |

Sin secundarios (celda vacía) hay 23 ejercicios: 13 de aislamiento de tríceps (press francés, extensiones y jalones en polea o banda, patada, press de tríceps en máquina, Tate press, extensión tumbado), 2 de cuádriceps (Leg extension, Single-leg extension), Sissy squat, Machine hip adduction, Tibialis raise, Dumbbell side bend, Wrist curl, Reverse wrist curl, Burpee y Hamstring stretch. El conteo oficial lo da el informe de CA-92.

## Revisión sugerida del núcleo

Los 60 del anexo, con principal (del CSV) y secundarios propuestos, para validarlos de un vistazo. Responde «ok» o indica los números a cambiar.

| # | nombre_en | Principal | Secundarios propuestos |
|---|---|---|---|
| 1 | Barbell bench press | pectoral | deltoides anterior, tríceps |
| 2 | Incline barbell bench press | pectoral superior | deltoides anterior, tríceps |
| 3 | Dumbbell bench press | pectoral | deltoides anterior, tríceps |
| 4 | Incline dumbbell press | pectoral superior | deltoides anterior, tríceps |
| 5 | Machine chest press | pectoral | deltoides anterior, tríceps |
| 6 | Dumbbell fly | pectoral | deltoides anterior |
| 7 | Cable fly | pectoral | deltoides anterior |
| 8 | Push-up | pectoral | deltoides anterior, tríceps, core |
| 9 | Pull-up | dorsal ancho | bíceps, braquial, trapecio medio |
| 10 | Chin-up | dorsal ancho | bíceps, braquial, trapecio medio |
| 11 | Lat pulldown | dorsal ancho | bíceps, braquial, trapecio medio |
| 12 | Barbell row | dorsal ancho | trapecio medio, deltoides posterior, bíceps, erectores |
| 13 | One-arm dumbbell row | dorsal ancho | trapecio medio, deltoides posterior, bíceps |
| 14 | Seated cable row | dorsal ancho | trapecio medio, deltoides posterior, bíceps |
| 15 | T-bar row | dorsal ancho | trapecio medio, deltoides posterior, bíceps, erectores |
| 16 | Conventional deadlift | erectores | glúteos, isquiotibiales, cuádriceps, trapecio |
| 17 | Back extension | erectores | glúteos, isquiotibiales |
| 18 | Barbell shrug | trapecio | antebrazo |
| 19 | Barbell overhead press | deltoides anterior | deltoides lateral, tríceps, pectoral superior, trapecio |
| 20 | Dumbbell shoulder press | deltoides anterior | deltoides lateral, tríceps, pectoral superior, trapecio |
| 21 | Machine shoulder press | deltoides anterior | deltoides lateral, tríceps, pectoral superior |
| 22 | Dumbbell lateral raise | deltoides lateral | trapecio |
| 23 | Dumbbell front raise | deltoides anterior | pectoral superior, deltoides lateral |
| 24 | Face pull | deltoides posterior | trapecio medio, manguito rotador |
| 25 | Reverse pec deck | deltoides posterior | trapecio medio |
| 26 | Barbell curl | bíceps | braquial, braquiorradial, antebrazo |
| 27 | Dumbbell curl | bíceps | braquial, braquiorradial, antebrazo |
| 28 | Hammer curl | braquial | bíceps, braquiorradial, antebrazo |
| 29 | Preacher curl | bíceps | braquial, braquiorradial |
| 30 | Cable curl | bíceps | braquial, braquiorradial, antebrazo |
| 31 | Skull crusher | tríceps | (vacío) |
| 32 | Cable rope pushdown | tríceps | (vacío) |
| 33 | Overhead dumbbell triceps extension | tríceps | (vacío) |
| 34 | Close-grip bench press | tríceps | pectoral, deltoides anterior |
| 35 | Barbell back squat | cuádriceps | glúteos, aductores, erectores |
| 36 | Goblet squat | cuádriceps | glúteos, aductores, core |
| 37 | Smith machine squat | cuádriceps | glúteos, aductores |
| 38 | Bulgarian split squat | cuádriceps | glúteos, aductores, glúteo medio |
| 39 | Leg press | cuádriceps | glúteos, aductores |
| 40 | Hack squat | cuádriceps | glúteos, aductores |
| 41 | Leg extension | cuádriceps | (vacío) |
| 42 | Lying leg curl | isquiotibiales | pantorrillas |
| 43 | Seated leg curl | isquiotibiales | pantorrillas |
| 44 | Romanian deadlift | isquiotibiales | glúteos, erectores |
| 45 | Dumbbell lunge | cuádriceps | glúteos, aductores, glúteo medio |
| 46 | Walking lunge | cuádriceps | glúteos, aductores, glúteo medio |
| 47 | Barbell hip thrust | glúteos | isquiotibiales |
| 48 | Glute bridge | glúteos | isquiotibiales |
| 49 | Standing calf raise | pantorrillas | sóleo |
| 50 | Seated calf raise | sóleo | pantorrillas |
| 51 | Machine hip abduction | glúteo medio | glúteos |
| 52 | Plank | recto abdominal | oblicuos, core |
| 53 | Side plank | oblicuos | glúteo medio, core |
| 54 | Crunch | recto abdominal | oblicuos |
| 55 | Cable crunch | recto abdominal | oblicuos |
| 56 | Hanging leg raise | recto abdominal inferior | psoas, recto abdominal, antebrazo |
| 57 | Russian twist | oblicuos | recto abdominal |
| 58 | Kettlebell swing | glúteos | isquiotibiales, erectores, core |
| 59 | Treadmill run | sistema cardiovascular | cuádriceps, isquiotibiales, glúteos, pantorrillas |
| 60 | Stationary bike | sistema cardiovascular | cuádriceps, glúteos, isquiotibiales, pantorrillas |

## Pendientes y decisiones

- Usuario: revisar los 60 del núcleo (sección anterior) y los casos raros; responder «ok» o los números a cambiar. Hasta entonces la tabla sigue en Borrador.
- Usuario: decidir si el cardio lleva secundarios de piernas o se deja vacío (ver casos raros).
- Usuario (P-36): confirmar o corregir los principales incoherentes con la parte del cuerpo; este documento no modifica `nombres-ejercicios.csv`.
- `backend`: pasar la tabla a `catalog/own/overrides.csv` (5 columnas) y ejecutar `pnpm catalog:check` cuando el usuario la apruebe. Requiere que el informe de CA-92 liste los casos raros.
- Los datos no usan ni citan fuentes externas; son criterio anatómico de `pm`, por lo que la revisión humana es la validación.
