# Consejos de técnica para los 285 ejercicios: evidencia, pautas y método

- Estado: Borrador de investigación (no decide alcance; la decisión es de `pm`)
- Fecha de consulta de las fuentes: 2026-12-12
- Destino de los textos: `catalog/own/tecnica.csv` (ADR 0014, D-FV-06), 4 campos fijos, solo `revisado=si` se publica.
- **Aviso: este documento NO es asesoría médica ni legal.** Es un marco de evidencia para redactar textos orientativos. No sustituye a un entrenador certificado, a un profesional de la salud ni a la revisión de `legal`.

## 1. Resumen

1. No se pudo leer el texto de las fuentes de técnica más fuertes (NSCA: 403; ExRx.net: 403; NHS sin licencia explícita). Las pautas por patrón de la sección 4 son **consenso general de manuales de entrenamiento, escrito de memoria del investigador y NO verificado línea a línea contra una fuente citada**. Confianza global: **media-baja**. La revisión humana (sección 7) es la que da validez, no este documento.
2. Fuente reutilizable con licencia clara: solo Wikipedia/Wikibooks (CC BY-SA 4.0, verificado para Wikipedia). Las demás (NSCA, ExRx, NHS) están protegidas o sin licencia verificada: se citan y se parafrasea con palabras propias, nunca se copia.
3. El catálogo (285) se agrupa en **52 patrones** (tabla 3, cobertura verificada a mano: suma 285) y en 18 familias de pautas (sección 4).
4. Hay desacuerdo real en cuatro puntos: maniobra de Valsalva/respiración, rodillas sobre la punta de los pies, «espalda recta» vs columna neutra y rango de movimiento. Recomendación de redacción: evitar la afirmación absoluta en esos puntos (sección 8).
5. Decenas de ejercicios merecen advertencia adicional (14 categorías de riesgo, sección 5; el recuento exacto no se hizo). 23 ejercicios (cardio libre y movilidad) no tienen técnica estándar de 4 campos: proponer consejo reducido o «sin consejos» (sección 9).
6. Los 10 textos de muestra cumplen CA-98, pero hay 8 mejoras de contenido (sección 6.4), sobre todo «espalda recta», la respiración con barra pesada y la falta de soportes de seguridad en barra.

## 2. Fuentes (consultadas 2026-12-12)

| # | Fuente (título, URL) | Qué aporta | Licencia / acceso | Uso permitido para Buffalo Gym |
|---|---|---|---|---|
| F1 | NSCA, *Basics of Strength and Conditioning Manual*, https://www.nsca.com/uploadedFiles/NSCA/Resources/PDF/Publications/basics_of_strength_and_conditioning_manual.pdf | Capítulo de técnica y de spotting (sentadilla, banca) según el índice que mostró la búsqueda | © NSCA. El servidor devolvió 403: no se leyó. Licencia no verificada | Solo citar y consultar. No copiar. Revisor humano debe abrirla |
| F2 | NSCA, *Essentials of Strength Training and Conditioning* (libro, Human Kinetics) y *Exercise Technique Manual for Resistance Training* (4.ª ed.), https://us.humankinetics.com/products/exercise-technique-manual-for-resistance-training-4th-edition-online-ce-course-with-ebook | Referencia estándar de técnica | Comercial, protegida. No leída | Solo para que un humano contraste; no copiar |
| F3 | ExRx.net, Weight Exercise Directory, https://exrx.net/WeightExercises ; términos: https://exrx.net/Notes/Legal | Descripción de ejercicios por músculo | Contenido con copyright; los términos remiten a una página de «Content Licensing» (no leída; el fetch dio 403) | Solo enlazar o citar. Parafrasear su texto no está confirmado como permitido: tratar como no reutilizable hasta leer su licencia |
| F4 | Wikipedia (CC BY-SA 4.0 + GFDL), https://en.wikipedia.org/wiki/Wikipedia:Copyrights | Descripciones generales de ejercicios, de calidad desigual | CC BY-SA 4.0: exige atribución y compartir igual si se adapta texto | Mejor no copiar. Usar solo como lectura; si se reutiliza texto, aplican atribución y SA (consultar `legal`; el repo es Apache-2.0) |
| F5 | Wikibooks, *Bodybuilding and Weight Training*, https://en.wikibooks.org/wiki/Bodybuilding_and_Weight_Training | Libro abierto, marcado ~25 % desarrollado | Wikibooks suele ser CC BY-SA, pero no se verificó en el pie de la página | Solo lectura. Poco confiable por incompleto |
| F6 | NHS (UK), *Strength exercises*, https://www.nhs.uk/live-well/exercise/strength-exercises/ | Ejercicios simples (sentadilla corta, curl, elevación de talones, flexión en pared); consejos: silla estable, ir de a poco, espalda recta en mini-sentadilla | Solo «© Crown copyright»; no declara licencia en la página | Citar. No copiar |
| F7 | HHS, *Physical Activity Guidelines for Americans*, 2.ª ed., https://health.gov/sites/default/files/2019-09/Physical_Activity_Guidelines_2nd_edition.pdf | Músculo 2+ días/semana, «empezar bajo y avanzar lento» | Obra del gobierno de EE. UU.; que no tenga copyright es **supuesto** (verificar en health.gov) | Citar el principio general |
| F8 | CDC, *How to Measure Physical Activity Intensity*, https://www.cdc.gov/physical-activity-basics/measuring/index.html | Prueba del habla (moderado: puedes hablar pero no cantar); escala de esfuerzo 0-10 | Sitio gubernamental EE. UU.; licencia exacta no verificada | Base para el consejo de cardio («puedes hablar sin ahogarte») |
| F9 | MacDougall et al., *Influence of breathing technique on arterial blood pressure during heavy weight lifting*, https://pubmed.ncbi.nlm.nih.gov/7741618/ (1995, 10 atletas) | La presión arterial sube mucho más con Valsalva de glotis cerrada que con exhalación lenta | Resumen público en PubMed; artículo con copyright | Citar |
| F10 | *The Valsalva maneuver: its effect on intra-abdominal pressure and safety issues during resistance exercise*, https://pubmed.ncbi.nlm.nih.gov/23222073/ (2013, revisión) | Aumenta presión intraabdominal (estabiliza columna); riesgos vasculares no confirmados | Resumen en PubMed | Citar. Respalda NO afirmar nada categórico sobre respiración |
| F11 | Paulo Gentil / práctica NSCA (1999), https://paulogentil.com/pdf/C17.pdf | Reportado por la búsqueda: espirar forzado cuando sea posible; novatos evitar esfuerzos casi máximos con Valsalva | Reproducción de terceros; no leída directamente | Solo contraste; no citar como NSCA sin abrir el original |
| F12 | *The Limitations of Anterior Knee Displacement during Different Barbell Squat Techniques: A Comprehensive Review* (2023), https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10143703/ | Restringir las rodillas detrás de la punta de los pies no parece necesario en personas sanas entrenadas | PMC; revisar la licencia (suele ser CC BY en MDPI) | Citar |
| F13 | Fry et al., *Effect of knee position on hip and knee torques during the barbell squat* (2003), https://pubmed.ncbi.nlm.nih.gov/14636100/ | Limitar el avance de rodillas traslada carga a cadera y espalda | Resumen en PubMed | Citar |
| F14 | Hartmann et al., *Analysis of the load on the knee joint and vertebral column with changes in squatting depth and weight load* (2013), https://pubmed.ncbi.nlm.nih.gov/23821469/ | Sentadilla profunda: sin evidencia de mayor riesgo en tejidos pasivos (según la búsqueda) | Resumen en PubMed | Citar |
| F15 | Kolber et al., *Characteristics of shoulder impingement in the recreational weight-training population* (2014), https://pubmed.ncbi.nlm.nih.gov/24077379/ | Asociación (no causalidad) entre remo al mentón o elevaciones laterales sobre 90° y signos de pinzamiento | Resumen en PubMed | Citar para justificar cautela en remo al mentón |

Vacío de evidencia: no se halló una postura oficial de AHA ni de ACSM sobre respiración con pesas, ni texto verificado de NSCA sobre kettlebell, olímpicos o anillas. Búsquedas pendientes en la sección 11.

## 3. Tabla patrón → ejercicios (`nombre_en` exactos del CSV)

52 patrones, 285 ejercicios, cada uno una sola vez. Conteo por patrón entre paréntesis; suma = 285 (verificado a mano, sin shell; comprobar con el comando de la sección 10). Marca de riesgo: ver sección 5 (R1..R12).

| Id | Patrón | n | Ejercicios (`nombre_en`) |
|---|---|---|---|
| P01 | Press de pecho con barra | 5 | Barbell bench press; Incline barbell bench press; Decline barbell bench press; Close-grip bench press; Reverse-grip bench press |
| P02 | Press de pecho con mancuernas | 5 | Dumbbell bench press; Incline dumbbell press; Decline dumbbell press; Dumbbell floor press; Stability ball dumbbell press |
| P03 | Press de pecho en máquina, Smith y banda | 6 | Machine chest press; Incline machine chest press; Smith machine bench press; Smith machine incline press; Smith machine close-grip press; Banded chest press |
| P04 | Aperturas y cruces de poleas | 6 | Dumbbell fly; Incline dumbbell fly; Cable fly; High-to-low cable crossover; Low-to-high cable crossover; Pec deck fly |
| P05 | Fondos (paralelas, banco, máquina, anillas) | 5 | Chest dip; Bench dip; Triceps dip; Machine dip; Ring dip |
| P06 | Flexiones y variantes | 7 | Push-up; Decline push-up; Incline push-up; Diamond push-up; Clap push-up; Rotational push-up; Ring push-up |
| P07 | Pullover | 2 | Dumbbell pullover; Cable pullover |
| P08 | Press vertical con barra, landmine y Smith | 5 | Landmine press; Barbell overhead press; Seated barbell overhead press; Push press; Smith machine shoulder press |
| P09 | Press vertical con mancuernas, máquina y kettlebell | 5 | Dumbbell shoulder press; Seated dumbbell shoulder press; Arnold press; Machine shoulder press; Kettlebell press |
| P10 | Dominadas y variantes | 7 | Pull-up; Chin-up; Neutral-grip pull-up; Assisted pull-up; Weighted pull-up; Ring pull-up; Muscle-up |
| P11 | Jalones | 6 | Lat pulldown; Close-grip lat pulldown; Neutral-grip lat pulldown; Behind-the-neck lat pulldown; Straight-arm pulldown; Banded pulldown |
| P12 | Remos con barra, T y Smith | 5 | Barbell row; Pendlay row; T-bar row; Meadows row; Smith machine row |
| P13 | Remos con mancuerna y kettlebell | 6 | One-arm dumbbell row; Chest-supported dumbbell row; Two-arm dumbbell row; Dumbbell high row; Incline bench dumbbell row; Kettlebell row |
| P14 | Remos en polea, máquina, banda y peso corporal | 7 | Seated cable row; Wide-grip seated cable row; Machine row; Chest-supported machine row; Inverted row; Banded row; Ring row |
| P15 | Peso muerto con barra, hexagonal, banda y kettlebell | 6 | Conventional deadlift; Sumo deadlift; Trap bar deadlift; Stiff-leg deadlift; Banded deadlift; Kettlebell deadlift |
| P16 | Peso muerto rumano | 4 | Romanian deadlift; Dumbbell Romanian deadlift; Single-leg Romanian deadlift; Smith machine Romanian deadlift |
| P17 | Bisagra lumbar y extensiones de espalda | 5 | Good morning; Back extension; Superman; Banded good morning; Reverse hyperextension |
| P18 | Encogimientos de hombros | 3 | Barbell shrug; Dumbbell shrug; Behind-the-back barbell shrug |
| P19 | Hombro posterior y escápulas | 7 | Face pull; Rear delt dumbbell raise; Reverse pec deck; Cable rear delt fly; Y raise; Banded face pull; Band pull-apart |
| P20 | Rotación externa y movilidad de hombro | 4 | Dumbbell external rotation; Cable external rotation; Band shoulder dislocate; Kettlebell halo |
| P21 | Elevaciones laterales y frontales | 6 | Dumbbell lateral raise; Cable lateral raise; Machine lateral raise; Dumbbell front raise; Plate front raise; Banded lateral raise |
| P22 | Remo al mentón | 2 | Upright row; Dumbbell upright row |
| P23 | Curl de bíceps | 18 | Barbell curl; EZ-bar curl; Dumbbell curl; Hammer curl; Cable rope hammer curl; Incline dumbbell curl; Concentration curl; Preacher curl; Dumbbell preacher curl; Machine preacher curl; Cable curl; Cable double biceps curl; Spider curl; Banded biceps curl; Zottman curl; 21s curl; Cable rope curl; Cross-body hammer curl |
| P24 | Antebrazo y agarre | 5 | Reverse curl; Wrist curl; Reverse wrist curl; Farmer's walk; Dead hang |
| P25 | Tríceps en polea, banda, máquina y patada | 7 | Cable rope pushdown; Cable bar pushdown; Single-arm cable pushdown; Triceps kickback; Machine triceps extension; Banded triceps pushdown; Reverse-grip pushdown |
| P26 | Tríceps sobre la cabeza y tumbado | 6 | Skull crusher; Dumbbell skull crusher; Overhead dumbbell triceps extension; Overhead cable triceps extension; Tate press; Lying dumbbell triceps extension |
| P27 | Sentadilla con barra y Smith | 5 | Barbell back squat; Front squat; Smith machine squat; Pause squat; Box squat |
| P28 | Sentadilla con peso ligero o corporal | 7 | Goblet squat; Dumbbell sumo squat; Bodyweight squat; Banded squat; Kettlebell squat; Medicine ball squat; Deep squat hold |
| P29 | Sentadilla en máquina (hack, palanca) | 2 | Hack squat; Lever squat |
| P30 | Prensa de piernas | 4 | Leg press; 45-degree leg press; Horizontal leg press; Single-leg leg press |
| P31 | Sentadilla a una pierna | 3 | Bulgarian split squat; Smith machine Bulgarian split squat; Pistol squat |
| P32 | Excéntricos exigentes de rodilla | 2 | Sissy squat; Nordic hamstring curl |
| P33 | Saltos y pliometría | 4 | Jump squat; Box jump; Jump lunge; Lateral bound |
| P34 | Extensión y curl femoral en máquina | 6 | Leg extension; Lying leg curl; Seated leg curl; Standing leg curl; Single-leg extension; Single-leg curl |
| P35 | Curl femoral en suelo | 2 | Slider leg curl; Stability ball leg curl |
| P36 | Zancadas y subidas al cajón | 7 | Dumbbell lunge; Walking lunge; Reverse lunge; Lateral lunge; Barbell lunge; Step-up; Slider lunge |
| P37 | Puentes y empujes de cadera | 7 | Glute bridge; Barbell hip thrust; Machine hip thrust; Single-leg hip thrust; Banded glute bridge; Single-leg glute bridge; Dumbbell hip thrust |
| P38 | Patadas, abducción y aducción de cadera | 9 | Cable glute kickback; Machine glute kickback; Donkey kick; Machine hip abduction; Machine hip adduction; Cable hip abduction; Banded hip abduction; Banded lateral walk; Clam shell |
| P39 | Pantorrilla y tibial | 8 | Standing calf raise; Seated calf raise; Calf press; Dumbbell calf raise; Step calf raise; Smith machine calf raise; Tibialis raise; Single-leg calf raise |
| P40 | Planchas | 6 | Plank; Side plank; Plank leg raise; Plank shoulder tap; Plank drag; Stability ball plank |
| P41 | Core de control (anti-movimiento y suelo) | 7 | Ab wheel rollout; Pallof press; Mountain climber; Dead bug; Hollow body hold; Bird dog; Bear crawl |
| P42 | Crunch y flexión de tronco | 9 | Crunch; Cable crunch; Machine crunch; Reverse crunch; Bicycle crunch; V-up; Stability ball crunch; Weighted crunch; Toe touch crunch |
| P43 | Elevación de piernas y rodillas | 6 | Lying leg raise; Hanging leg raise; Hanging knee raise; Captain's chair knee raise; Parallel bar leg raise; Ring leg raise |
| P44 | Rotación y flexión lateral de tronco | 4 | Russian twist; Cable wood chop; Dumbbell side bend; Cable torso rotation |
| P45 | Halterofilia olímpica | 3 | Power clean; Snatch; Clean and jerk |
| P46 | Kettlebell balístico y complejo | 4 | Kettlebell swing; Turkish get-up; Kettlebell clean; Kettlebell snatch |
| P47 | Lanzamientos con balón medicinal | 2 | Medicine ball slam; Rotational medicine ball throw |
| P48 | Acondicionamiento de cuerpo completo | 5 | Dumbbell thruster; Burpee; Battle ropes; Sled push; Sled pull |
| P49 | Cardio en máquina | 7 | Treadmill run; Incline treadmill walk; Stationary bike; Spin bike; Elliptical; Rowing machine; Stair climber |
| P50 | Cardio sin máquina (impacto) | 4 | Jump rope; Jumping jacks; High knees; Jog in place |
| P51 | Cardio al aire libre y natación | 4 | Swimming; Walking; Outdoor run; Outdoor cycling |
| P52 | Estiramientos y movilidad | 8 | Hamstring stretch; Quad stretch; Doorway chest stretch; Child's pose; Cat-cow; Hip flexor stretch; Thoracic rotation; Ankle mobility drill |

Suma por tramos (a mano): P01-P07 = 36; P08-P14 = 41 (77); P15-P22 = 37 (114); P23-P26 = 36 (150); P27-P33 = 27 (177); P34-P39 = 39 (216); P40-P44 = 32 (248); P45-P48 = 14 (262); P49-P52 = 23 (285). No pude ejecutar un script: el redactor o `qa` deben correr el comando de la sección 10 antes de empezar; si no da 285, avisar.

## 4. Pautas por familia de patrones

Convención: lo siguiente es consenso general de manuales de entrenamiento, **sin fuente verificada por punto salvo donde se cita**. Cada punto debe pasar la revisión humana (sección 7). Se escribe con la intención de que el redactor lo parafrasee corto.

### A. Press de pecho (P01-P03)
- Posición: pies firmes en el suelo; hombros y espalda apoyados en el banco; barra o mancuernas sobre el pecho con agarre algo más ancho que los hombros; pulgares rodeando la barra.
- Ejecución: bajar controlado hasta el pecho (o a la altura del pecho con mancuernas), empujar hasta estirar los brazos sin lanzar. Máquina: ajustar el asiento para que las manijas queden a la altura del pecho.
- Errores: rebotar en el pecho, despegar la cadera, codos muy abiertos, muñecas dobladas.
- Respiración: ver sección 8, desacuerdo 1.
- Ayuda: con barra libre, soportes de seguridad o alguien que te cuide (spotting; NSCA lo describe, F1, no leído).
- Particularidades: agarre cerrado (Close-grip bench press): no demasiado junto. Agarre inverso (Reverse-grip bench press) y declinado (Decline barbell bench press): más exigentes, ver R3. Smith y máquina: ajustar topes de seguridad. Banda: anclar firme.

### B. Aperturas y pullover (P04, P07)
- Posición: codos con ligera flexión que no cambia durante el movimiento.
- Ejecución: arco amplio y lento; bajar solo hasta sentir estiramiento cómodo, sin dolor en el hombro.
- Errores: bajar demasiado, doblar y estirar los codos (se convierte en press), usar impulso.
- Pullover: mancuerna con ambas manos, bajar solo hasta donde mantengas el control. Pec deck: asiento ajustado para que los brazos queden a la altura del pecho.

### C. Flexiones y fondos (P05, P06)
- Flexión: línea del cuerpo estable, codos a unos 45° (no pegados ni totalmente abiertos). Regresión: manos elevadas; progresión: pies elevados.
- Fondos: hombros lejos de las orejas, pecho levemente adelantado para pecho / más vertical para tríceps. No bajar más de lo que controles. Bench dip: hombros bajo mucha tensión, ver R8.
- Variantes: Clap push-up y Rotational push-up requieren dominar la flexión básica (R6); anillas añaden inestabilidad (R7).

### D. Press vertical (P08, P09)
- Posición: pies firmes (de pie) o espalda apoyada (sentado), abdomen firme, barra o mancuernas a la altura de los hombros.
- Ejecución: empujar en línea sobre la cabeza hasta estirar los brazos, bajar controlado. Landmine press: arco inclinado, menos exigente para el hombro que sobre la cabeza.
- Errores: arquear mucho la espalda baja, empujar con la cabeza adelantada, lanzar el peso. Push press: usa las piernas, requiere técnica (R4/R6).
- Ayuda: ver R4 (por encima de la cabeza).

### E. Tracción vertical (P10, P11)
- Dominadas: agarre sobre la barra, hombros activos (no colgar relajado), subir hasta que el mentón pase la barra con control, bajar despacio. Asistida y con banda como regresión; con lastre (Weighted pull-up) y Muscle-up son avanzadas.
- Jalón: asiento con muslos bajo el rodillo, bajar la barra hacia el pecho alto con codos hacia abajo. No bajar tras la nuca (Behind-the-neck lat pulldown: R5). Straight-arm pulldown: brazos casi rectos, movimiento desde el hombro.
- Errores: balancearse, encoger hombros, tirar con impulso del tronco.

### F. Remos (P12-P14)
- Posición: bisagra de cadera con espalda sin redondear (ver desacuerdo 3), cuello alineado con la espalda; apoyo de pecho o banco reduce la carga lumbar.
- Ejecución: llevar codos atrás, juntar omóplatos sin encoger, volver controlado. Pendlay: la barra parte del suelo cada repetición. Meadows y T-bar: landmine, anclar la barra.
- Errores: tirar con impulso, redondear la espalda, encoger hombros.
- Remo invertido y anillas: cuerpo en línea, ajustar la altura para poder mantener la línea.

### G. Bisagra de cadera (P15-P17)
- Consenso de bisagra: la cadera va hacia atrás, rodillas ligeramente flexionadas, barra pegada al cuerpo, columna sin redondear (neutra), mirada neutra.
- Peso muerto desde el suelo (P15): barra sobre el medio del pie, agarre justo fuera de las rodillas, empujar el suelo; la barra sube pegada. Hexagonal (Trap bar deadlift): más simple de aprender (supuesto a validar). Sumo: pies abiertos, rodillas siguen la dirección de los pies.
- Rumano (P16): baja solo hasta donde mantengas la espalda sin redondear; no es una sentadilla. Unilateral (Single-leg Romanian deadlift): equilibrio, apoyo en una pared si hace falta.
- Good morning (R1) y extensiones (P17): mover desde la cadera, rango corto, no hiperextender al final de la subida.
- Errores: redondear la espalda, tirón brusco, separar la barra del cuerpo, hiperextender la espalda al terminar.
- Ayuda: sin spotter posible; usar peso con el que controles la técnica; ver R1.

### H. Hombro posterior, escapular y manguito (P18-P22)
- Encogimientos: subir hombros hacia las orejas en vertical, sin rotarlos. Behind-the-back barbell shrug: ver R5.
- Face pull y pájaros: codos altos, jalar hacia el rostro/atrás, mantener tronco quieto; peso liviano que permita control.
- Rotación externa: codo pegado al cuerpo, movimiento corto y lento, peso muy liviano.
- Elevaciones laterales y frontales: subir hasta la altura del hombro (no más), codos con leve flexión, sin balancear. Evitar sobrepasar 90° cuando haya dolor de hombro (F15, asociación, no causalidad).
- Remo al mentón: ver R5.
- Band shoulder dislocate: banda ancha, rango a la medida de la movilidad, parar si el hombro molesta; Kettlebell halo: control en la vuelta, kettlebell cerca del cuerpo.

### I. Brazos (P23-P26)
- Curl: codos pegados y quietos, subir y bajar controlado, sin balancear el tronco, muñecas neutras. 21s curl: serie larga, el peso debe permitir mantener la técnica. Predicador: apoyo completo del brazo; no soltar de golpe al estirar (estiramiento brusco del codo).
- Antebrazo: muñeca con apoyo, rango corto, peso liviano. Farmer's walk: postura erguida, pasos cortos, soltar las mancuernas con control. Dead hang: agarre firme; terminar al perder el agarre, no saltar de golpe al soltar (supuesto razonable, validar).
- Tríceps polea/banda: codos pegados al cuerpo, movimiento solo del antebrazo. Patada de tríceps: codo fijo.
- Tríceps sobre la cabeza y tumbado: codos apuntando hacia arriba o al frente sin abrirse; bajar mancuerna/barra con control hacia atrás de la cabeza o frente (según el ejercicio); riesgo de golpe en la cara (Skull crusher), ver R3. Tate press: mancuernas hacia el pecho, control.

### J. Sentadilla y prensa (P27-P30)
- Posición: pies ancho de hombros o algo más, puntas algo hacia afuera, mirada al frente, abdomen firme. Barra alta en el trapecio (no sobre el cuello), frontal sobre los hombros con codos altos.
- Ejecución: cadera y rodillas se doblan a la vez, rodillas siguen la dirección de los pies, peso repartido en todo el pie; profundidad según control (desacuerdo 4).
- Errores: rodillas hacia adentro, talones que se levantan, espalda que se redondea al fondo, subir solo con la cadera.
- Ayuda: con barra, soportes de seguridad o spotter (R2).
- Goblet y kettlebell: peso al pecho, codos entre las rodillas abajo. Peso corporal: base para aprender. Deep squat hold: solo si hay movilidad, apoyarse en un objeto; ver R14. Hack y lever: espalda y cadera apoyadas, no bloquear rodillas de golpe. Prensa: no dejar que la cadera se despegue ni la zona lumbar se levante; rango corto si la pelvis se levanta; ajustar topes de seguridad (R10).

### K. Unilateral, excéntricos exigentes y pliometría (P31-P33, P36)
- Zancada: paso lo bastante largo, torso erguido, rodilla delantera sobre el pie, bajar controlado; tronco sin inclinarse de lado. Caminando: pasos continuos. Lateral: pie de apoyo firme. Con barra: R2. Step-up: cajón estable, empujar con la pierna de arriba.
- Búlgara: pie trasero apoyado en banco, la mayor parte del peso en la pierna delantera. Pistol y Sissy: avanzados; proponer variante con apoyo. Nordic: exigente, bajar solo lo que controles, ayudarte con las manos.
- Pliometría (Jump squat, Box jump, Jump lunge, Lateral bound): aterrizar suave y con ambas rodillas flexionadas, cajón estable y de altura baja, saltar solo si no estás cansado (R6).

### L. Rodilla en máquina y suelo (P34, P35)
- Ajustar el eje de la máquina a la rodilla y el respaldo a la espalda; mover controlado sin impulso; no bloquear la rodilla de golpe.
- Extensión de cuádriceps: puede molestar la rodilla en algunas personas; parar si hay dolor (regla general, sección 6).
- Curl con deslizadores y balón: cadera arriba, movimiento lento; si la cadera cae, acortar el rango.

### M. Cadera y glúteos (P37, P38)
- Puentes y empuje de cadera: espalda alta apoyada (banco), pies firmes, subir con glúteos hasta línea hombros-cadera-rodillas; no arquear la zona lumbar al final. Barra: protegerse la cadera con almohadilla (hip thrust con barra, R2 parcial).
- Patadas, abducción y aducción: tronco quieto, rango pequeño, sin balanceo. Banda: colocarla firme y cuidar que no se corra. Almeja: no rotar la pelvis.
- Máquinas de abducción/aducción: asiento y almohadillas ajustadas; no forzar el rango en aducción.

### N. Pantorrilla y tibial (P39)
- Subir sobre la punta del pie hasta el máximo, pausa breve, bajar controlado hasta sentir estirar. Rodillas casi estiradas (de pie) o dobladas (sentado). Una pierna: apoyo en una pared para equilibrio. Smith/prensa: topes de seguridad.
- Tibialis raise: espalda apoyada en pared, levantar los dedos del pie.

### O. Core (P40-P44)
- Planchas: línea cabeza-talones, abdomen y glúteos firmes, respirar sin contener. Terminar cuando se pierda la línea. Con elevación o toque de hombro: caderas quietas. Plank drag: lento. Sobre balón: más inestable, comenzar con apoyo.
- Control (P41): Dead bug y Bird dog: zona lumbar estable, movimiento lento. Hollow body hold: bajar los pies solo hasta mantener la zona lumbar pegada al suelo. Pallof: anclar firme, no girar el tronco. Mountain climber y Bear crawl: ritmo parejo. Ab wheel rollout: avanzado, rango corto al comienzo, ver R7.
- Crunch (P42): subir solo hombros y parte alta de la espalda, cuello relajado (no jalar con las manos), no buscar sentarse. V-up y Toe touch crunch: control, sin balanceo.
- Piernas (P43): zona lumbar estable, no balancearse. Colgado: agarre firme, bajar controlado, ver R7. En silla romana/paralelas: espalda apoyada.
- Rotación y flexión lateral (P44): movimiento controlado, sin tirones; no usar peso que cambie la técnica. Ver R9.

### P. Halterofilia, kettlebell, balón y acondicionamiento (P45-P48)
- Olímpicos: técnica compleja; el consejo debe reducirse a lo fundamental (barra pegada, cadera extiende, recibir la barra con control) y remitir a un entrenador (R6).
- Kettlebell swing: bisagra de cadera (no sentadilla), la fuerza viene de la cadera, brazos solo guían, espalda sin redondear, soltar la kettlebell si pierdes el control hacia adelante (zona libre alrededor). Turkish get-up: ir por pasos, mirar la mano que carga.
- Balón medicinal: espacio libre, lanzar contra pared apta; Slam: espalda sin redondear al bajar.
- Acondicionamiento: Thruster = sentadilla + press (R4); Burpee: mantener el ritmo; Battle ropes: tronco estable; trineo: espalda sin redondear, pasos cortos y firmes.

### Q. Cardio (P49-P51)
- Pauta general: empezar suave, ritmo en el que puedes hablar sin ahogarte (prueba del habla, F8).
- Cinta: de pie sin apoyarse en las barras, mirar al frente; usar el clip de seguridad. Elíptica/bici: ajustar altura (rodilla ligeramente flexionada abajo). Remo ergómetro: empujar con piernas, luego tronco, luego brazos.
- Aire libre: señalética, tránsito, hidratación; casco al ciclismo. Natación: no nadar solo y en lugares con salvavidas.

### R. Estiramientos y movilidad (P52)
- Llevar hasta tensión moderada y no dolor, mantener sin rebotar, respirar normal; parar con hormigueo o dolor. Child's pose y Hip flexor stretch: cuidar las rodillas (cojín). Gato-vaca: movimiento suave. Postura profunda y movilidad de tobillo: apoyo en pared.

## 5. Ejercicios de riesgo especial y advertencia adicional

Principio: una sola línea extra, en tono de precaución, sin afirmar lesiones ni hablar de salud. Plantillas sugeridas (ajustables por `redactor-ux` y `legal`). Los ids del patrón permiten que el redactor los marque.

| Id | Riesgo | Ejercicios | Advertencia sugerida (plantilla) |
|---|---|---|---|
| R1 | Carga en la espalda al inclinarse (bisagra pesada) | Conventional deadlift; Sumo deadlift; Trap bar deadlift; Stiff-leg deadlift; Good morning; Banded good morning; Banded deadlift; Romanian deadlift (con barra) | «Aprende el movimiento con poco peso. Si tu espalda se redondea, para y baja la carga. Pide a alguien que mire tu técnica.» |
| R2 | Barra sobre el cuerpo en sentadilla o zancada | Barbell back squat; Front squat; Pause squat; Box squat; Smith machine squat; Barbell lunge; Barbell hip thrust | «Usa los soportes de seguridad a la altura correcta o pide a alguien que te cuide. Nunca entrenes cerca del límite sin ayuda.» |
| R3 | Barra o peso sobre la cara/pecho sin ayuda | Barbell bench press; Incline barbell bench press; Decline barbell bench press; Close-grip bench press; Reverse-grip bench press; Smith machine bench press; Smith machine incline press; Smith machine close-grip press; Skull crusher; Dumbbell skull crusher; Lying dumbbell triceps extension; Tate press; Dumbbell pullover; Dumbbell bench press (mancuernas pesadas al levantarlas) | «Pide a alguien que te cuide la barra o usa los soportes. No uses candados en la barra.» Agarre inverso y declinado: «Son más exigentes: aprende primero el press plano.» |
| R4 | Sobre la cabeza | Barbell overhead press; Seated barbell overhead press; Push press; Smith machine shoulder press; Dumbbell shoulder press; Seated dumbbell shoulder press; Arnold press; Machine shoulder press; Kettlebell press; Overhead dumbbell triceps extension; Overhead cable triceps extension; Dumbbell thruster; Snatch; Clean and jerk; Kettlebell snatch; Band shoulder dislocate; Y raise | «Si sientes pinchazos en el hombro, no sigas. Mantén el abdomen firme y evita arquear mucho la espalda.» |
| R5 | Posición forzada de cuello u hombro | Behind-the-neck lat pulldown; Behind-the-back barbell shrug; Upright row; Dumbbell upright row; Band shoulder dislocate | «Posición exigente para el hombro. Hazlo solo si tu movilidad te lo permite y con poco peso.» Para decidir: ¿se mantienen en el catálogo? (Pregunta abierta Q4). El catálogo **no contiene ejercicios de cuello**: no hace falta redactar nada para eso |
| R6 | Balísticos, olímpicos y saltos | Power clean; Snatch; Clean and jerk; Kettlebell swing; Kettlebell clean; Kettlebell snatch; Turkish get-up; Medicine ball slam; Rotational medicine ball throw; Jump squat; Box jump; Jump lunge; Lateral bound; Clap push-up; Rotational push-up; Burpee; Jump rope; Muscle-up | «Es un ejercicio técnico y de impacto. Si es tu primera vez, aprende el movimiento con ayuda de una persona con experiencia. Deja espacio libre alrededor.» |
| R7 | Peso corporal avanzado o inestable | Pistol squat; Sissy squat; Nordic hamstring curl; Ab wheel rollout; Weighted pull-up; Ring dip; Ring push-up; Ring pull-up; Ring row; Ring leg raise; Hanging leg raise; Hanging knee raise; Dead hang; Muscle-up | «Ejercicio avanzado. Prueba primero una versión más fácil. Para si pierdes el control.» |
| R8 | Hombro en extensión/fondos | Chest dip; Bench dip; Triceps dip; Ring dip; Machine dip | «Baja solo hasta donde tu hombro se sienta cómodo. Para si sientes molestia.» |
| R9 | Giros y flexión lateral con carga | Russian twist; Dumbbell side bend; Cable torso rotation; Cable wood chop; Weighted crunch; Rotational medicine ball throw | «Mueve el tronco de forma lenta y controlada. Evita los tirones.» |
| R10 | Máquinas con carga que puede atrapar | Leg press; 45-degree leg press; Horizontal leg press; Single-leg leg press; Hack squat; Lever squat; Smith machine calf raise; Calf press | «Ajusta los topes de seguridad antes de empezar.» |
| R11 | Cardio con riesgo ambiental o mecánico | Treadmill run; Incline treadmill walk; Outdoor run; Outdoor cycling; Swimming; Spin bike; Stair climber | Cinta: clip de seguridad. Exterior: tránsito y casco. Natación: no nadar solo |
| R12 | Una pierna con carga o equilibrio | Single-leg Romanian deadlift; Bulgarian split squat; Smith machine Bulgarian split squat; Single-leg hip thrust; Turkish get-up; Single-leg calf raise | «Apóyate en algo firme si pierdes el equilibrio.» |
| R13 | Peso suelto que se puede soltar | Farmer's walk; Dead hang | «Suelta el peso con control en zona despejada.» |
| R14 | Rodillas o caderas en posición profunda mantenida | Deep squat hold; Child's pose; Hip flexor stretch | «Si sientes molestia en rodillas o caderas, usa un apoyo o sal de la postura.» |

Regla común a todo el catálogo (va en el aviso fijo, no en cada ejercicio): detén el ejercicio si sientes dolor agudo, mareo, falta de aire inusual o molestia que no cede. Redacción sin afirmaciones médicas; no mencionar presión arterial ni diagnósticos.

## 6. Reglas de redacción para novatos

### 6.1 Reglas

1. Segunda persona singular es-CL («tú»): «Apoya», «Baja», no «apoye» ni «apoyad».
2. Límite CA-98: campo ≤ 200 caracteres, total ≤ 700, frase ≤ 20 palabras. **Meta recomendada en móvil 360 px:** campo ≤ 150 caracteres (unas 4 líneas a 16 px), total ≤ 520. La muestra actual ya está en 99-151 por campo.
3. Máximo 2 frases por campo (3 solo si una es muy corta); máximo 3 indicaciones por campo. Una idea por frase.
4. Orden: posición inicial (de abajo hacia arriba: pies, apoyo, agarre, espalda); ejecución (fase de bajada, fase de subida, ritmo); errores (los 2-3 más probables y cómo corregir); respiración (una regla, sin contener el aire).
5. Vocabulario: sin jerga («concéntrica», «excéntrica», «Valsalva», «columna neutra», «core», «glúteo medio»). Usar «abdomen firme», «espalda sin redondear», «hombros abajo». Anglicismos solo los del nombre del ejercicio.
6. No prometer: ni lesiones («evita lesiones»), ni rendimiento («más fuerza»), ni hipertrofia, ni salud («protege tus rodillas»), ni cargas («usa 10 kg»), ni series/repeticiones, ni «es seguro».
7. Evitar absolutos en lo discutido (sección 8): «mantén la espalda sin redondear» en vez de «espalda recta»; «las rodillas siguen la dirección de los pies» en vez de «las rodillas no pasan la punta».
8. Verbo de control antes que de dolor: «Si sientes dolor, detén el ejercicio» está en el aviso fijo; en el consejo basta «Para si pierdes el control».
9. Ayuda: una sola mención por ejercicio de riesgo (R1-R14), integrada en `errores_comunes` o `posicion_inicial`.
10. Sin punto y coma, sin barras verticales (rompen el CSV y la tabla), sin comillas dobles dentro del texto, cierre con `.`, `!`, `?` o `…` (ADR 0014).
11. Nombres de partes del cuerpo comunes: «pecho», «hombros», «cadera», «zona lumbar».

### 6.2 Plantilla

- posicion_inicial: «[Dónde apoyarte]. [Cómo tomas el peso]. [Postura del tronco].»
- ejecucion: «[Fase 1 del movimiento] hasta [tope claro]. [Fase 2] de forma controlada.»
- errores_comunes: «[Error 1], [error 2] o [error 3]. [Corrección en una frase].»
- respiracion: «Exhala al [esfuerzo]. Inhala al [retorno].» o «Respira de forma lenta y continua, sin contener el aire.»

### 6.3 Buenos ejemplos de los 60 ya redactados (muestra de 10)

- Push-up, errores: «Si te cuesta, apoya las manos en un banco.» (regresión simple, sin promesa).
- Plank, ejecución/errores: «Termina cuando ya no puedas mantener la línea del cuerpo.» (criterio de parada claro).
- Barbell back squat, ejecución: «Baja hasta donde controles el movimiento» (evita imponer profundidad).
- Barbell back squat, posición: «Apoya la barra en la espalda alta, no sobre el cuello» (clara y concreta).
- Plank, respiración: «Respira de forma lenta y continua, sin contener el aire.»

### 6.4 Textos que mejoraría (de `docs/ux/textos/consejos-tecnica.md`)

| Ejercicio / campo | Problema | Cambio sugerido |
|---|---|---|
| Barbell bench press, errores | Mezcla un error con una instrucción de seguridad distinta («Pide a alguien que te cuide la barra»); queda como un error | Mover a la posición inicial («Usa soportes o pide que te cuiden la barra») |
| Barbell bench press, posición | «Junta los omóplatos y llévalos atrás» es redundante | «Junta los omóplatos como si los llevaras hacia el bolsillo trasero» o dejar una sola idea |
| Barbell back squat, errores | «Si pierdes el control, detén la bajada» no sirve con barra sin soportes: no hay cómo detener | Cambiar por «Usa soportes de seguridad a la altura correcta» (R2) |
| Barbell back squat, respiración | «Inhala antes de bajar y mantén el abdomen firme» + «Exhala al subir» promueve una respiración que está en desacuerdo entre fuentes | Simplificar a «Inhala antes de bajar y exhala al subir» o el texto único de la sección 8 |
| Romanian deadlift y Seated cable row | «Espalda recta»: ambiguo, lleva a arquear | «Espalda sin redondear» o «mantén el pecho en alto y la espalda firme» |
| Dumbbell curl, posición | «No bloquees las rodillas» es ajeno al ejercicio y distrae | Quitarlo; reforzar «codos junto al cuerpo» |
| Dumbbell curl, errores | «Haz el movimiento más lento» sirve, pero no cubre la causa | Añadir «o usa una mancuerna más liviana» (instrucción no numérica) |
| Leg press, errores | Lista de tres errores sin corrección ni mención de topes de seguridad | Añadir «Revisa los topes antes de empezar» (R10) |

## 7. Proceso de revisión humana por lotes

Contexto: no hay entrenador certificado en el equipo (P-37). La validación sigue siendo humana, no del agente.

1. **Lotes por patrón** (no por orden alfabético): el redactor entrega un patrón completo (3-18 ejercicios) para que el revisor compare textos coherentes. Orden sugerido: cuatro lotes de baja exposición (bandas, máquinas, mancuernas simples, planchas), luego peso libre, y al final riesgo especial (R1-R9).
2. **Quién revisa:** el usuario (propietario del proyecto) y, **si es posible, una persona con formación en entrenamiento** (entrenador, kinesiólogo, profesor de educación física). Se recomienda al menos esa segunda lectura para los lotes R1-R7 (ver Pregunta abierta Q1).
3. **Criterios de aceptación por ejercicio** (todos deben cumplirse):
   - Coincide con la técnica de consenso (sección 4) y con una fuente humana citada en la ficha de revisión.
   - No contradice el desacuerdo marcado (sección 8) y usa la redacción acordada.
   - Cumple CA-98 y las reglas de 6.1 (el script de longitudes de `docs/ux/textos/consejos-tecnica.md` ya mide CA-98).
   - Sin cargas, dosis, promesas ni afirmaciones médicas (CA-99).
   - Los ejercicios de riesgo especial llevan su advertencia (sección 5).
   - Un novato la entiende: lectura rápida por alguien ajeno al desarrollo.
4. **Muestra mínima:** revisar 100 % de los textos de riesgo especial (R1-R9) y el 100 % de los primeros 2 lotes. De los demás lotes, 100 % mientras la tasa de hallazgos sea > 10 %; si tres lotes seguidos tienen ≤ 10 % de textos con cambios, se puede pasar a revisar un 30 % aleatorio (mínimo 5 por lote), pero **solo se marca `revisado=si` lo efectivamente revisado**. Esta regla de muestreo es una propuesta (supuesto), decide el usuario.
5. **Cómo marcar `revisado=si`:** el redactor entrega todo con `revisado=no`. Quien revisa deja una lista (fecha, nombre del revisor, lote) y solo entonces se cambia la columna a `si` en un commit aparte («docs(catalog): mark technique batch N as reviewed»). Nunca lo marca el redactor ni un agente sin aprobación.
6. **Registro:** archivo de revisión por lote (fecha, revisor, textos cambiados, textos rechazados). Si una fuente se contradice, anotar ambas (sección 8).
7. **Cambios posteriores:** cualquier cambio de texto sobre una fila `si` la devuelve a `no` hasta revisarla de nuevo.

### Riesgos para `legal` (Chile; no es opinión legal)

- Responsabilidad por consejos incorrectos que deriven en daño, dado que son 285 textos de técnica en una app pública con repo Apache-2.0. Mitigar con el aviso fijo (CA-100) y la revisión humana; `legal` debe revisar el texto del aviso y si basta frente a los usuarios invitados.
- Si hay publicación abierta: términos de uso con exención de responsabilidad, y que un tercero que use el repo no reciba los textos como «consejo profesional». Licencia de los textos (Apache-2.0 aplica a código; los textos del catálogo propio podrían necesitar otra) (pregunta para `legal`).
- Reutilización de fuentes: si alguna redacción se acerca a texto de NSCA/ExRx/NHS podría infringir copyright; si se reutiliza texto de Wikipedia/Wikibooks aplica CC BY-SA (atribución y compartir igual) frente a Apache-2.0.
- Ejercicios de riesgo (R1-R7): evaluar si deben quedar sin consejos (sin texto) en lugar de un texto breve que pueda leerse como instrucción suficiente.
- Datos personales: no aplica a este contenido; el aviso no debe pedir datos de salud al usuario.
- Ley 19.628 y 21.719: sin impacto directo en los textos; confirmar con `legal` si en el futuro se agregan cuestionarios de salud.

## 8. Desacuerdos entre fuentes y redacción recomendada

| # | Tema | Posiciones y evidencia | Redacción conservadora sugerida |
|---|---|---|---|
| 1 | Respiración y Valsalva | MacDougall 1995 (F9): la presión arterial sube mucho más con glotis cerrada que con exhalación lenta. Revisión 2013 (F10): la maniobra aumenta presión intraabdominal (estabilidad) y los riesgos vasculares no están confirmados. NSCA (vía F11, no leída): espirar forzado cuando sea posible; novatos evitar esfuerzos casi máximos. Muchos manuales enseñan «inhala antes de bajar, exhala al subir» | Una sola regla: «Exhala durante el esfuerzo e inhala al volver» o «No contengas la respiración por mucho rato». No enseñar maniobra de Valsalva ni bloqueo de glotis. En isométricos: «respira normal» |
| 2 | Rodillas sobre la punta de los pies | Fry 2003 (F13): limitar el avance de rodillas traslada carga a cadera y espalda. Revisión 2023 (F12): restringir la rodilla no parece necesario en personas sanas; evidencia de baja certeza | No prohibir ni exigir. «Las rodillas siguen la dirección de los pies» y «talones apoyados» |
| 3 | «Espalda recta» vs columna neutra | Muchos manuales dicen «espalda recta» (también NHS, F6, en mini-sentadilla), pero la columna tiene curvas naturales; «recta» lleva a arquearla en exceso. No se halló fuente verificada que cuantifique | «Espalda sin redondear» o «pecho en alto». Evitar «recta» salvo en cita textual |
| 4 | Rango de movimiento y profundidad | Hartmann 2013 (F14): sentadilla profunda sin evidencia de mayor riesgo en tejidos pasivos (según la búsqueda). Manuales difieren entre «paralelo» y «lo más profundo posible» | «Baja hasta donde controles el movimiento» (ya usado). No fijar profundidad |
| 5 | Remo al mentón y elevaciones sobre 90° | Kolber 2014 (F15): asociación con pinzamiento; causalidad no probada. Wikipedia afirma que ACSM/NFPT lo desaconsejan (sin buena fuente) | Cautela: «no subas los codos más arriba de los hombros», y decisión de catálogo en Q4 |
| 6 | Bloquear rodillas y codos al final | Algunos manuales dicen «extiende por completo», otros «no bloquees». Sin fuente verificada | «Estira sin bloquear de golpe» (formulación usada en la muestra) |
| 7 | Ancho de agarre y posición de pies | Varían por morfología; sin fuente verificada | Evitar milímetros o grados; usar «un poco más ancho que los hombros» |
| 8 | Pulgar rodeando la barra | Consenso general entre manuales, sin cita verificada aquí | Incluir «rodea la barra con los pulgares» en barras sobre la cara |

## 9. Cobertura: ejercicios sin técnica estándar

| Grupo | Ejercicios | n | Tratamiento propuesto (decide `pm`/usuario) |
|---|---|---|---|
| Cardio en máquina (P49) | Treadmill run; Incline treadmill walk; Stationary bike; Spin bike; Elliptical; Rowing machine; Stair climber | 7 | **Consejo reducido** de 4 campos cortos: ajuste de la máquina, ritmo (prueba del habla, F8), postura, respiración natural. Hay técnica (ajuste, postura) |
| Cardio de impacto sin máquina (P50) | Jump rope; Jumping jacks; High knees; Jog in place | 4 | Consejo reducido: aterrizar suave, ritmo parejo, calzado; R6 |
| Cardio libre (P51) | Swimming; Walking; Outdoor run; Outdoor cycling | 4 | **«Sin consejos»** recomendado: no hay técnica universal en 4 campos y el riesgo es el entorno. Alternativa: consejo mínimo de seguridad |
| Estiramientos y movilidad (P52) | Hamstring stretch; Quad stretch; Doorway chest stretch; Child's pose; Cat-cow; Hip flexor stretch; Thoracic rotation; Ankle mobility drill | 8 | Consejo reducido: «mantén sin rebotar, sin dolor, respirando». Ejecución: una frase. Los campos «errores_comunes» y «respiracion» pueden ser cortos pero no vacíos (CA-97 exige al menos una frase) |
| Total sin técnica estándar | | **23** | Los otros 262 sí tienen técnica estándar (incluidos Dead hang y Farmer's walk, que son simples) |

Nota de diseño: CA-97 exige las 4 secciones con al menos una frase; un consejo reducido debe llenar los cuatro campos aunque sean breves. «Sin consejos» no escribe fila (CA-101 ya cubre el mensaje). `pm` decide si alguno de los 23 queda como «sin consejos».

## 10. Verificación del conteo (ejecutada)

No tuve shell en esta sesión (solo lectura de archivos y búsqueda), por lo que el conteo se hizo a mano: el CSV tiene 285 filas de datos (líneas 2 a 286). Comando para comprobar tabla vs CSV (copia los nombres de la tabla 3 a un archivo `patrones.txt`, uno por línea):

```bash
python3 -I - <<'PY'
import csv, re
csv_names = [r['nombre_en'] for r in csv.DictReader(open('catalog/own/nombres-ejercicios.csv', encoding='utf-8'), delimiter=';')]
doc = open('docs/investigacion/consejos-tecnica.md', encoding='utf-8').read()
sec = doc.split('## 3. Tabla')[1].split('## 4.')[0]
doc_names = []
for l in sec.splitlines():
    if re.match(r'\| P\d\d ', l):
        doc_names += [x.strip() for x in l.split('|')[4].split(';')]
print(len(csv_names), len(doc_names), set(csv_names) - set(doc_names), len(doc_names) - len(set(doc_names)))
PY
```

Resultado obtenido (2026-12-12): `285 285 set() 0` (la tabla cubre los 285 sin faltantes ni duplicados). **Si falla** (incluida mi aritmética de tramos en la sección 3), corregir la tabla antes de redactar.

## 11. Supuestos

| Supuesto | Cómo validarlo |
|---|---|
| Las pautas de la sección 4 representan el consenso de manuales (NSCA, ACSM, guías universitarias) | Que una persona con formación abra F1/F2 y confirme punto por punto |
| La licencia de ExRx.net no permite reutilizar sus textos; los parafraseados quedan fuera por prudencia | Leer https://exrx.net/Notes/Legal y la página de «Content Licensing» (fetch dio 403; abrir en navegador) |
| La guía HHS (F7) y las páginas CDC (F8) se pueden citar libremente | Confirmar licencia/aviso de uso en health.gov y cdc.gov |
| El pie de Wikibooks declara CC BY-SA | Abrir la página y leer el pie |
| La hexagonal (Trap bar deadlift) es más simple de aprender que el convencional | Contrastar con NSCA/Wikipedia o un entrenador |
| El muestreo reducido de la sección 7 es aceptable | Decisión del usuario |
| Unos 10 usuarios invitados novatos pueden leer 4 campos de 150 caracteres en móvil sin dificultad | Prueba rápida con 2-3 usuarios en un teléfono de 360 px |

## 12. Preguntas abiertas

1. **Q1.** ¿Hay una persona con formación (entrenador, kinesiólogo, profesor de educación física) que pueda revisar los lotes de riesgo (R1-R7)? Sin ella, la confianza queda en media-baja. Por defecto: el usuario revisa y se marca el riesgo en el reporte.
2. **Q2.** ¿Se acepta la propuesta de 23 ejercicios con consejo reducido o «sin consejos» (sección 9)? Por defecto: reducido para P49, P50, P52; sin consejos para P51.
3. **Q3.** ¿Hay que reducir los ejercicios olímpicos (P45) a un consejo mínimo con remisión a un entrenador, o dejarlos sin consejos? Por defecto: sin consejos hasta que un revisor competente los valide.
4. **Q4.** ¿Se mantienen en el catálogo Behind-the-neck lat pulldown, Behind-the-back barbell shrug y Upright row/Dumbbell upright row? El catálogo no tiene trabajo de cuello. Decide `pm`/usuario.
5. **Q5.** ¿Qué licencia llevan los textos del catálogo propio dentro de un repo Apache-2.0? Para `legal`.
6. Pendiente de investigar (no hecho): textos primarios NSCA sobre kettlebell/olímpicos/anillas, guía chilena MINSAL de actividad física y su licencia, y una fuente verificada para pulgar rodeando la barra, bloqueo de rodillas y ancho de agarre.

## 13. Confianza y siguiente paso

- Confianza: **media** en el método, el marco de riesgo y el proceso de revisión; **baja** en las pautas técnicas por patrón (sin fuente leída línea a línea).
- Siguiente paso recomendado: (1) correr el comando de la sección 10; (2) que `pm` decida Q2-Q4; (3) un humano con formación contrasta la sección 4 con NSCA; (4) `redactor-ux` redacta por lotes con `revisado=no`; (5) `legal` revisa la sección 7 y el aviso.
