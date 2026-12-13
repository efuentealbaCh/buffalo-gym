# Plantillas de animación por patrón de movimiento (solo musculatura)

- Estado: propuesta de `ux`, **sin renderizar ni ejecutar** (este paso no tuvo shell). Complementa el [ADR 0016](../../adr/0016-animaciones-propias-por-patron.md) (que propone 30 patrones con 261 ejercicios) y sustituye su tabla en lo que toca al alcance: aquí se excluyen cardio, estiramientos y movilidad, halterofilia olímpica y pliometría, como pidió el usuario.
- Fecha: 2026-12-12.
- Fuente de los ejercicios: [consejos-tecnica.md §3](../../investigacion/consejos-tecnica.md) (52 patrones P01 a P52, 285 ejercicios, nombres `nombre_en` exactos). Cada ejercicio aparece **una sola vez**: en una plantilla o en la tabla de excluidos. `docs/ux/verificacion/animaciones.mjs` lo comprueba (cobertura, unicidad, conteos y que ningún P49 a P52 tenga plantilla).
- Una **plantilla** es un movimiento (poses clave por articulación, ciclo y fases) con **montajes** (equipo y posición) y **capas por ejercicio** (offset de ángulos, equipo, vista), como define el ADR 0016 D1. Las tres de referencia ya tienen datos: `T01` (press de banca), `T16` (curl) y `T18` (sentadilla); ver [herramientas/ejemplos.js](herramientas/ejemplos.js).
- Resultado: **30 plantillas, 237 ejercicios con animación, 48 excluidos** (237 + 48 = 285).

## Plantillas

La vista es la de la cámara (lateral por defecto; frontal donde el movimiento ocurre en el plano frontal). «Referencia» marca las tres con datos y encuadre calculado.

| # | Plantilla | Vista | Patrones (consejos-tecnica) | n | Ejercicios |
|---|---|---|---|---|---|
| 1 | `press-horizontal` | lateral | P01, P02, P03 | 16 | Barbell bench press; Incline barbell bench press; Decline barbell bench press; Close-grip bench press; Reverse-grip bench press; Dumbbell bench press; Incline dumbbell press; Decline dumbbell press; Dumbbell floor press; Stability ball dumbbell press; Machine chest press; Incline machine chest press; Smith machine bench press; Smith machine incline press; Smith machine close-grip press; Banded chest press |
| 2 | `fly` | frontal (cenital) | P04 | 6 | Dumbbell fly; Incline dumbbell fly; Cable fly; High-to-low cable crossover; Low-to-high cable crossover; Pec deck fly |
| 3 | `dip` | lateral | P05 | 5 | Chest dip; Bench dip; Triceps dip; Machine dip; Ring dip |
| 4 | `push-up` | lateral | P06 | 6 | Push-up; Decline push-up; Incline push-up; Diamond push-up; Rotational push-up; Ring push-up |
| 5 | `straight-arm` | lateral | P07, P11 | 3 | Dumbbell pullover; Cable pullover; Straight-arm pulldown |
| 6 | `overhead-press` | lateral | P08, P09 | 9 | Landmine press; Barbell overhead press; Seated barbell overhead press; Smith machine shoulder press; Dumbbell shoulder press; Seated dumbbell shoulder press; Arnold press; Machine shoulder press; Kettlebell press |
| 7 | `pull-up` | lateral | P10 | 6 | Pull-up; Chin-up; Neutral-grip pull-up; Assisted pull-up; Weighted pull-up; Ring pull-up |
| 8 | `pulldown` | lateral | P11 | 5 | Lat pulldown; Close-grip lat pulldown; Neutral-grip lat pulldown; Behind-the-neck lat pulldown; Banded pulldown |
| 9 | `row-bent` | lateral | P12, P13 | 11 | Barbell row; Pendlay row; T-bar row; Meadows row; Smith machine row; One-arm dumbbell row; Chest-supported dumbbell row; Two-arm dumbbell row; Dumbbell high row; Incline bench dumbbell row; Kettlebell row |
| 10 | `row-seated` | lateral | P14 | 7 | Seated cable row; Wide-grip seated cable row; Machine row; Chest-supported machine row; Inverted row; Banded row; Ring row |
| 11 | `deadlift` | lateral | P15 | 6 | Conventional deadlift; Sumo deadlift; Trap bar deadlift; Stiff-leg deadlift; Banded deadlift; Kettlebell deadlift |
| 12 | `hip-hinge` | lateral | P16, P17, P46 | 10 | Romanian deadlift; Dumbbell Romanian deadlift; Single-leg Romanian deadlift; Smith machine Romanian deadlift; Good morning; Banded good morning; Back extension; Reverse hyperextension; Superman; Kettlebell swing |
| 13 | `shrug` | lateral | P18 | 3 | Barbell shrug; Dumbbell shrug; Behind-the-back barbell shrug |
| 14 | `rear-delt` | frontal | P19, P20 | 9 | Face pull; Rear delt dumbbell raise; Reverse pec deck; Cable rear delt fly; Y raise; Banded face pull; Band pull-apart; Dumbbell external rotation; Cable external rotation |
| 15 | `raise` | frontal (lateral en la frontal) | P21, P22 | 8 | Dumbbell lateral raise; Cable lateral raise; Machine lateral raise; Banded lateral raise; Dumbbell front raise; Plate front raise; Upright row; Dumbbell upright row |
| 16 | `curl` (referencia) | lateral | P23, P24 | 21 | Barbell curl; EZ-bar curl; Dumbbell curl; Hammer curl; Cable rope hammer curl; Incline dumbbell curl; Concentration curl; Preacher curl; Dumbbell preacher curl; Machine preacher curl; Cable curl; Cable double biceps curl; Spider curl; Banded biceps curl; Zottman curl; 21s curl; Cable rope curl; Cross-body hammer curl; Reverse curl; Wrist curl; Reverse wrist curl |
| 17 | `elbow-extension` | lateral | P25, P26 | 13 | Cable rope pushdown; Cable bar pushdown; Single-arm cable pushdown; Triceps kickback; Machine triceps extension; Banded triceps pushdown; Reverse-grip pushdown; Skull crusher; Dumbbell skull crusher; Overhead dumbbell triceps extension; Overhead cable triceps extension; Tate press; Lying dumbbell triceps extension |
| 18 | `squat` (referencia) | lateral | P27, P28, P29, P31, P32 | 15 | Barbell back squat; Front squat; Smith machine squat; Pause squat; Box squat; Goblet squat; Dumbbell sumo squat; Bodyweight squat; Banded squat; Kettlebell squat; Medicine ball squat; Hack squat; Lever squat; Pistol squat; Sissy squat |
| 19 | `leg-press` | lateral | P30 | 4 | Leg press; 45-degree leg press; Horizontal leg press; Single-leg leg press |
| 20 | `lunge` | lateral (frontal en la lateral) | P31, P36 | 9 | Bulgarian split squat; Smith machine Bulgarian split squat; Dumbbell lunge; Walking lunge; Reverse lunge; Lateral lunge; Barbell lunge; Step-up; Slider lunge |
| 21 | `knee-isolation` | lateral | P32, P34, P35 | 9 | Leg extension; Lying leg curl; Seated leg curl; Standing leg curl; Single-leg extension; Single-leg curl; Slider leg curl; Stability ball leg curl; Nordic hamstring curl |
| 22 | `hip-thrust` | lateral | P37 | 7 | Glute bridge; Barbell hip thrust; Machine hip thrust; Single-leg hip thrust; Banded glute bridge; Single-leg glute bridge; Dumbbell hip thrust |
| 23 | `hip-kickback` | lateral | P38 | 3 | Cable glute kickback; Machine glute kickback; Donkey kick |
| 24 | `hip-abduction` | frontal | P38 | 6 | Machine hip abduction; Machine hip adduction; Cable hip abduction; Banded hip abduction; Banded lateral walk; Clam shell |
| 25 | `calf-raise` | lateral | P39 | 8 | Standing calf raise; Seated calf raise; Calf press; Dumbbell calf raise; Step calf raise; Smith machine calf raise; Tibialis raise; Single-leg calf raise |
| 26 | `hold` | lateral (frontal en la plancha lateral) | P24, P28, P40, P41 | 6 | Plank; Side plank; Stability ball plank; Hollow body hold; Dead hang; Deep squat hold |
| 27 | `core-stability` | lateral | P40, P41 | 7 | Plank leg raise; Plank shoulder tap; Plank drag; Ab wheel rollout; Pallof press; Dead bug; Bird dog |
| 28 | `crunch` | lateral | P42 | 9 | Crunch; Cable crunch; Machine crunch; Reverse crunch; Bicycle crunch; V-up; Stability ball crunch; Weighted crunch; Toe touch crunch |
| 29 | `leg-raise` | lateral | P43 | 6 | Lying leg raise; Hanging leg raise; Hanging knee raise; Captain's chair knee raise; Parallel bar leg raise; Ring leg raise |
| 30 | `trunk-rotation` | frontal | P44 | 4 | Russian twist; Cable wood chop; Dumbbell side bend; Cable torso rotation |

## Excluidos

Quedan fuera por pedido del usuario (cardio, estiramientos, movilidad, olímpicos y pliometría) o por no ser un patrón simple de musculatura. Siguen con su texto de consejos y con el estado «Sin demostración todavía».

| Motivo | n | Ejercicios |
|---|---|---|
| Pliometría y potencia balística | 7 | Jump squat; Box jump; Jump lunge; Lateral bound; Clap push-up; Medicine ball slam; Rotational medicine ball throw |
| Halterofilia olímpica, derivados y complejos | 9 | Power clean; Snatch; Clean and jerk; Push press; Dumbbell thruster; Kettlebell clean; Kettlebell snatch; Turkish get-up; Muscle-up |
| Acondicionamiento y locomoción con carga | 7 | Burpee; Battle ropes; Sled push; Sled pull; Farmer's walk; Mountain climber; Bear crawl |
| Movilidad de hombro | 2 | Band shoulder dislocate; Kettlebell halo |
| Cardio | 15 | Treadmill run; Incline treadmill walk; Stationary bike; Spin bike; Elliptical; Rowing machine; Stair climber; Jump rope; Jumping jacks; High knees; Jog in place; Swimming; Walking; Outdoor run; Outdoor cycling |
| Estiramientos y movilidad | 8 | Hamstring stretch; Quad stretch; Doorway chest stretch; Child's pose; Cat-cow; Hip flexor stretch; Thoracic rotation; Ankle mobility drill |

## Montajes y notas por plantilla

Las variaciones de equipo y de posición son montajes (`setups` del ADR 0016); lo que cambia un ejercicio dentro de un montaje es una capa pequeña (`offset`, ángulos por fotograma, vista).

- **1 `press-horizontal`:** banco plano, inclinado y declinado (cambia `t`); barra, mancuernas, Smith, máquina (palanca), banda y balón; suelo (sin banco). Agarre cerrado: `r` mayor abajo. Ref.: `ejemplos.js`, clave `press-banca`.
- **2 `fly`:** vista frontal cenital; mancuernas, poleas (media, alta-baja, baja-alta) y pec deck.
- **3 `dip`:** paralelas, banco, máquina y anillas; ancla en las manos.
- **4 `push-up`:** suelo, pies o manos en banco, diamante, anillas y rotación (cambia `t` y `r`).
- **5 `straight-arm`:** polea alta con brazos rectos y pullover en banco; ancla en los pies o la cadera.
- **6 `overhead-press`:** de pie y sentado; barra, mancuernas, Smith, máquina, kettlebell, landmine; Arnold agrega un giro en `S`.
- **7 `pull-up`, 8 `pulldown`:** mismas poses con ancla distinta (manos fijas en la barra o cadera fija en el asiento).
- **9 `row-bent`, 10 `row-seated`:** tronco inclinado (barra, T, Smith, mancuernas, kettlebell) o sentado (polea, máquina, banda); remo invertido y en anillas con ancla en las manos.
- **11 `deadlift`, 12 `hip-hinge`:** misma bisagra con distinta profundidad; el balanceo de kettlebell lleva los brazos en `S`; hiperextensión con ancla en los pies sobre el banco.
- **13 `shrug`:** solo cambia la elevación del hombro; el rig necesita un canal de elevación escapular (`esc`) antes de dibujarla.
- **14 `rear-delt`, 15 `raise`:** vista frontal; la elevación frontal y el remo al mentón usan la vista lateral por capa de ejercicio.
- **16 `curl` (ref.):** barra, barra Z, mancuernas, martillo, polea, predicador (cambia `S`), concentración; muñeca y muñeca inversa solo cambian la muñeca. Ref.: clave `curl`.
- **17 `elbow-extension`:** jalón en polea, sobre la cabeza, tumbado y patada.
- **18 `squat` (ref.):** barra atrás y delante, Smith, copa, peso corporal, hack y palanca (respaldo), a una pierna y sissy. Ref.: clave `sentadilla`.
- **19 `leg-press`, 20 `lunge`, 21 `knee-isolation`, 22 `hip-thrust`, 23 `hip-kickback`, 24 `hip-abduction`, 25 `calf-raise`:** una articulación manda; el resto va fijo sobre el asiento, el banco o el suelo.
- **26 `hold`:** una sola pose con «respiración» del músculo; con movimiento reducido es una imagen fija.
- **27 `core-stability`, 28 `crunch`, 29 `leg-raise`, 30 `trunk-rotation`:** suelo, polea, banco, barra fija o silla romana; la rotación de tronco se dibuja en vista frontal.

## Orden de producción propuesto

1. **Ya (referencia):** `press-horizontal`, `curl`, `squat`; revisar la figura sobre capturas antes de seguir.
2. **Ola 1 (núcleo):** `overhead-press`, `pulldown`, `row-bent`, `row-seated`, `deadlift`, `hip-hinge`, `raise`, `elbow-extension`, `leg-press`, `lunge`, `knee-isolation`, `hip-thrust`, `calf-raise`, `crunch`, `leg-raise`, `hold`, `push-up`, `fly`, `pull-up`, `rear-delt`, `shrug` (ver cobertura del núcleo en [patrones.md](patrones.md) §3).
3. **Ola 2:** `dip`, `straight-arm`, `hip-kickback`, `hip-abduction`, `core-stability`, `trunk-rotation`.
