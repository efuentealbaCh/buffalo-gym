BORRADOR. REQUIERE REVISIÓN DE UN ABOGADO HABILITADO EN CHILE. No es asesoría legal.

# Dictamen de `legal` sobre la ficha visual del ejercicio

- Estado: **borrador, pendiente de revisión humana**. Ningún dictamen de este documento vale como aprobación hasta que lo revise un abogado o abogada habilitado en Chile y el dueño lo acepte (PARADA C del [tablero](../tareas/ficha-visual-ejercicios.md)). Hasta entonces, el campo `legalApproval` del manifiesto de imágenes ([ADR 0014, D5](../adr/0014-ficha-visual-mapa-consejos-imagenes.md)) no se puede llenar.
- Fecha: 2026-12-12
- Autor: agente `legal`, paso 9 del [tablero](../tareas/ficha-visual-ejercicios.md) (D-FV-09, D-FV-10, D-FV-12 y D-FV-14).
- Entradas: [requisitos](../requisitos/ficha-visual-ejercicios.md) (CA-99, CA-100, CA-105, CA-106, CA-109, CA-110, NF-21, NF-23), [ADR 0014](../adr/0014-ficha-visual-mapa-consejos-imagenes.md), [textos de la ficha](../ux/textos/ficha-visual.md), [muestra de consejos](../ux/textos/consejos-tecnica.md), [procedencia del mapa](../ux/mapa-muscular/PROCEDENCIA.md), [investigación de licencias de imágenes](../investigacion/imagenes-ejercicios-licencias.md), [`NOTICE.md`](../../NOTICE.md), [`LICENSE`](../../LICENSE) y los [términos de uso](terminos-de-uso.md).
- Nada de este documento afirma que algo «es legal». Son lecturas, riesgos y textos propuestos para que los decida una persona habilitada.

## Resumen de dictámenes

Todos los dictámenes están **pendientes de revisión humana**.

| # | Punto | Dictamen | Cambio principal que se pide |
|---|---|---|---|
| 1 | Aviso de técnica (`ficha.tips.notice`) y demás textos de la ficha | **Apto con cambios** | Decir que no es consejo médico y agregar «si sientes dolor, detente». Actualizar el §7 de los términos, que hoy dice que el catálogo «solo trae nombres» |
| 2 | Procedencia del mapa (`PROCEDENCIA.md`) como base para publicarlo bajo Apache-2.0 | **Apto con cambios** | Documenta bien que no hubo copia. Sin embargo, no permite afirmar que el mapa sea una «obra» protegida con autor: hay que declarar la IA en Créditos, agregar una revisión humana del dibujo y corregir el comando de verificación |
| 3 | Líneas de Créditos y texto para `NOTICE.md` (fase 1) | **Apto con cambios** | `credits.map` y `credits.tips` deben decir que los escribió un asistente de IA; `credits.images.none` queda igual |
| 4 | Fase 2: supuestos S2 a S5 y textos finales | **Apto con cambios** | Usar la licencia CC BY-SA 4.0 que declara `everkinetic/data` (y mencionar la 3.0 de Commons); se admiten el reescalado y el cambio de formato si se declaran; nada de recolorear, recortar, vectorizar ni superponer marcas; la carpeta BY-SA no contagia el código |
| 5 | Imágenes descargadas al compilar (D-FV-12) | **Apto con cambios** | Aviso de licencia dentro de la carpeta servida, canal de reclamos y no poner el nombre real de quien revisa en el manifiesto público |

Ningún punto resulta «no apto». La fase 2 queda condicionada a la revisión humana de este documento y a la PARADA E.

## Régimen aplicable a la fecha (verificado el 2026-12-12)

**Cambio respecto de lo que se esperaba:** el encargo general de `legal` supone que la Ley 21.719 entra en vigencia el 1-12-2026. **No es así.** La Ley 21.855 (Diario Oficial del 23-11-2026) fijó esa fecha en el **15 de octubre de 2027**. Ya estaba registrado en el [README](README.md#régimen-aplicable-al-2026-12-06-verificado) el 2026-12-06. Hoy se volvió a comprobar y no se encontró otra modificación posterior.

| Norma | Estado al 2026-12-12 | Relevancia para la ficha visual |
|---|---|---|
| Ley 19.628, protección de la vida privada | Vigente. El XML de BCN tiene la versión 2022-11-10 y marca todos sus elementos como «no derogado» | Baja: la ficha no trata datos personales nuevos (ver [punto 1.4](#14-protección-de-datos-personales)) |
| Ley 21.719 | Publicada (13-12-2024), aún sin vigencia. Su artículo primero transitorio, en el texto consolidado de BCN, dice que las modificaciones a la Ley 19.628 «entrarán en vigencia el 15 de octubre de 2027» | Igual que la anterior, desde el 15-10-2027 |
| Ley 21.855 | Vigente desde su publicación el 23-11-2026 (promulgada el 19-11-2026). Su artículo único, numeral 2, sustituye la frase «día primero del mes vigésimo cuarto posterior a la publicación de esta ley en el Diario Oficial» por «15 de octubre de 2027» | Posterga la Ley 21.719 |
| Ley 17.336, propiedad intelectual | Vigente. El XML de BCN tiene la versión 2017-11-03 | Central para los puntos 2 a 5 |
| Ley de inteligencia artificial (boletines 15869 y 16821) | Según la búsqueda, sigue en trámite en el Senado; no se encontró una ley publicada. **No se verificó el estado en el sitio del Senado** | Si se publica, revisar el punto 2 |

### Fuentes consultadas el 2026-12-12

| Fuente | URL | Qué se verificó |
|---|---|---|
| BCN, Ley 21.719 (XML oficial) | <https://www.leychile.cl/Consulta/obtxml?opt=7&idNorma=1209272> | Artículo primero transitorio («entrarán en vigencia el 15 de octubre de 2027»); fechas de publicación (2024-12-13) y promulgación (2024-11-25) |
| BCN, Ley 21.855 (XML oficial) | <https://www.leychile.cl/Consulta/obtxml?opt=7&idNorma=1230520> | Artículo único, numerales 1 y 2; publicación 2026-11-23, promulgación 2026-11-19 |
| Diario Oficial, edición 44.606, 23-11-2026, CVE 2907953 | <https://www.diariooficial.interior.gob.cl/publicaciones/2026/11/23/44606/01/2907953.pdf> | «LEY NÚM. 21.855»; sustitución por «15 de octubre de 2027» |
| BCN, Ley 19.628 (XML oficial) | <https://www.leychile.cl/Consulta/obtxml?opt=7&idLey=19628> | Art. 2° letras f) y g); estado «no derogado» |
| BCN, Ley 17.336 (XML oficial, idNorma 28933) | <https://www.leychile.cl/Consulta/obtxml?opt=7&idLey=17336> | Arts. 1°, 3° N° 11, 14 y 16, 5° letras a), b), h) e i), 7°, 8° inc. 1°, 9°, 10 inc. 1°, 14 N° 1 y 2, 17 y 18 letra c). En el tramo leído no aparece ninguna mención a la «inteligencia artificial» ni a una máquina como autor (se leyó hasta el art. 71 F; el resto de la ley no se leyó) |
| CC BY-SA 3.0 Unported, texto legal | <https://creativecommons.org/licenses/by-sa/3.0/legalcode> | §1(a) «Adaptation», §1(b) «Collection», §3 (último párrafo), §4(a), §4(b) y §4(c) |
| CC BY-SA 4.0, texto legal | <https://creativecommons.org/licenses/by-sa/4.0/legalcode.en> | §1(a), §2(a)(4), §2(a)(5)(C), §3(a)(1)(B) y (C), §3(a)(2), §3(b)(1), §6(a) y §6(b)(1) |
| Creative Commons, «ShareAlike interpretation» (editada el 30-10-2014) | <http://wiki.creativecommons.org/ShareAlike_interpretation> | Inclusión sin modificar; dependencia de la jurisdicción |
| Creative Commons, preguntas frecuentes | <https://creativecommons.org/faq/> | Qué es una adaptación; cambio de formato y de resolución; licencias posteriores; software |
| `everkinetic/data` (portada y `LICENSE.md`) | <https://github.com/everkinetic/data>, <https://raw.githubusercontent.com/everkinetic/data/master/LICENSE.md> | Declara CC-BY-SA-4.0; `LICENSE.md` es el texto completo de la 4.0, sin titular ni año; el README dice «created by Greg Priday» sobre el proyecto de datos, no sobre los dibujos |
| Wikimedia Commons, `File:Biceps-curl-1.gif` | <https://commons.wikimedia.org/wiki/File:Biceps-curl-1.gif> | Autor «Everkinetic», fuente everkinetic.com, CC BY-SA 3.0 Unported; lo subió un tercero en 2010 con «Permission=CC», sin ticket de permiso |
| U.S. Copyright Office, *Copyright and Artificial Intelligence, Part 2: Copyrightability* (29-01-2025) | <https://www.copyright.gov/ai/Copyright-and-Artificial-Intelligence-Part-2-Copyrightability-Report.pdf> | Conclusiones del resumen ejecutivo (solo como referencia comparada: **no es derecho chileno**) |
| `LICENSE` del repositorio (Apache-2.0) | [../../LICENSE](../../LICENSE) | §4(d), sobre el archivo `NOTICE` |

No se pudo abrir el archivo histórico de everkinetic.com en archive.org: la herramienta no tiene acceso. Los medios y estudios jurídicos que aparecieron en las búsquedas (diarioconstitucional.cl, camara.cl, carey.cl, garrigues.com) solo sirvieron para ubicar las normas. Lo citado sale de BCN, del Diario Oficial y de los textos de las licencias en su origen.

### Artículos citados en este documento (texto verificado el 2026-12-12)

| Norma y artículo | Texto consultado (extracto literal) |
|---|---|
| Ley 17.336, art. 1° inc. 1° | «La presente ley protege los derechos que, por el solo hecho de la creación de la obra, adquieren los autores de obras de la inteligencia en los dominios literarios, artísticos y científicos, cualquiera que sea su forma de expresión…» |
| Ley 17.336, art. 3° N° 11 y N° 14 | Quedan protegidos «Las pinturas, dibujos, ilustraciones y otros similares» y «Las adaptaciones, traducciones y otras transformaciones, cuando hayan sido autorizadas por el autor de la obra originaria si ésta no pertenece al patrimonio cultural común» |
| Ley 17.336, art. 5° letras a), b), h) e i) | «Obra individual: la que sea producida por una sola persona natural»; «Obra en colaboración: la que sea producida, conjuntamente, por dos o más personas naturales cuyos aportes no puedan ser separados»; «Obra originaria: aquella que es primigénitamente creada»; «Obra derivada: aquella que resulte de la adaptación, traducción u otra transformación de una obra originaria, siempre que constituya una creación autónoma» |
| Ley 17.336, art. 7° | «Es titular original del derecho el autor de la obra.» |
| Ley 17.336, art. 8° inc. 1° | «Se presume autor de una obra, salvo prueba en contrario, a quien aparezca como tal al divulgarse aquélla, mediante indicación de su nombre, seudónimo, firma o signo que lo identifique de forma usual…» |
| Ley 17.336, art. 9° | «Es sujeto del derecho de autor de la obra derivada, quien hace la adaptación, traducción o transformación de la obra originaria protegida con autorización del titular original.» |
| Ley 17.336, art. 14 N° 2 | El autor, como titular del derecho moral, puede «Oponerse a toda deformación, mutilación, u otra modificación hecha sin expreso y previo consentimiento.» |
| Ley 17.336, art. 18 letra c) | Facultad de «Adaptarla a otro género, o utilizarla en cualquier otra forma que entraña una variación, adaptación o transformación de la obra originaria, incluida la traducción» |
| Ley 19.628, art. 2° letra f) | «Datos de carácter personal o datos personales, los relativos a cualquier información concerniente a personas naturales, identificadas o identificables.» |
| CC BY-SA 3.0, §1(a) (final) | «…except that a work that constitutes a Collection will not be considered an Adaptation for the purpose of this License.» |
| CC BY-SA 3.0, §1(b) | Una «Collection» es aquella «in which the Work is included in its entirety in unmodified form along with one or more other contributions, each constituting separate and independent works in themselves» |
| CC BY-SA 3.0, §3 (último párrafo) | «The above rights include the right to make such modifications as are technically necessary to exercise the rights in other media and formats.» |
| CC BY-SA 3.0, §4(a) | «You may not impose any effective technological measures on the Work…»; «…this does not require the Collection apart from the Work itself to be made subject to the terms of this License.» |
| CC BY-SA 3.0, §4(b) | Una adaptación se distribuye solo bajo «(i) the terms of this License; (ii) a later version of this License with the same License Elements as this License…» |
| CC BY-SA 3.0, §4(c) | Atribución «reasonable to the medium or means»: nombre del autor original, título de la obra si se indicó, el URI que indique el licenciante «where reasonably practicable», y en adaptaciones «a credit identifying the use of the Work in the Adaptation»; sin sugerir respaldo del autor |
| CC BY-SA 4.0, §1(a) | «Adapted Material means material … derived from or based upon the Licensed Material and in which the Licensed Material is translated, altered, arranged, transformed, or otherwise modified in a manner requiring permission…» |
| CC BY-SA 4.0, §2(a)(4) | Autoriza a usar el material «in all media and formats … and to make technical modifications necessary to do so»; «simply making modifications authorized by this Section 2(a)(4) never produces Adapted Material.» |
| CC BY-SA 4.0, §3(a)(1)(B) y (C) | «indicate if You modified the Licensed Material and retain an indication of any previous modifications»; «indicate the Licensed Material is licensed under this Public License, and include the text of, or the URI or hyperlink to, this Public License.» |
| CC BY-SA 4.0, §3(a)(2) | Las condiciones se pueden cumplir «in any reasonable manner based on the medium, means, and context» |
| CC BY-SA 4.0, §3(b)(1) | «The Adapter's License You apply must be a Creative Commons license with the same License Elements, this version or later, or a BY-SA Compatible License.» |
| CC BY-SA 4.0, §6(a) y §6(b)(1) | Si no se cumple, los derechos terminan automáticamente; se restablecen «automatically as of the date the violation is cured, provided it is cured within 30 days of Your discovery of the violation» |
| Creative Commons, «ShareAlike interpretation» | «Simply including an SA work unmodified alongside unrelated materials does not produce an adaptation.»; «The operation of the ShareAlike license depends on what is an adaptation under a particular jurisdiction's copyright law.» |
| Creative Commons, preguntas frecuentes | Un cambio de formato o de resolución, sin originalidad, «will not likely create a separate work for copyright purposes»; «All licenses after version 1.0 also allow you to license your contributions under a later version of the same license.»; «We recommend against using Creative Commons licenses for software.» |
| Apache-2.0, §4(d) | Si la obra incluye un archivo «NOTICE», quien redistribuye debe incluir «a readable copy of the attribution notices contained within such NOTICE file» |
| U.S. Copyright Office, Parte 2 (referencia comparada) | «Copyright does not extend to purely AI-generated material, or material where there is insufficient human control over the expressive elements.»; «Based on the functioning of current generally available technology, prompts do not alone provide sufficient control.» |

Sin verificar en esta tarea, y por eso no se citan artículos: las reglas de responsabilidad civil general aplicables a un consejo erróneo, la Ley 19.496 (consumidor), el texto de la CC BY-SA 3.0 sobre derechos morales y sobre la irrevocabilidad, y los términos del proveedor del asistente de IA sobre la propiedad de lo que genera.

---

## 1. Aviso de técnica y textos de la ficha

**Dictamen: apto con cambios. Pendiente de revisión humana.**

### 1.1 Qué se revisó

- `ficha.tips.notice`: «Consejos orientativos. No reemplazan la guía de un profesional.» (CA-100, D-FV-09).
- El resto de [ficha-visual.md](../ux/textos/ficha-visual.md): títulos, leyenda, lista de músculos, nombre accesible, textos de «no dibujable», aclaraciones de términos, estado vacío y Créditos.
- La [muestra de 10 consejos](../ux/textos/consejos-tecnica.md) (`revisado=no`), solo para ver el tono y si hay promesas de salud. **No se revisó la exactitud técnica de los consejos**: eso le toca al usuario (CA-99) o a un profesional del entrenamiento.
- La coherencia con los [términos de uso](terminos-de-uso.md), §7 (salud) y §11 (propiedad intelectual).

### 1.2 Hallazgos

| # | Hallazgo | Riesgo |
|---|---|---|
| 1.a | El aviso actual es breve y honesto, pero no dice que no es consejo médico ni qué hacer si algo duele. Es la única advertencia que se ve justo donde se lee la técnica | Medio. Si alguien se lesiona siguiendo un consejo, la defensa descansa en que la app avisó con claridad. Hoy el aviso de salud completo solo está en los términos |
| 1.b | Los consejos de la muestra son conservadores: sin cargas, sin series, sin promesas de evitar lesiones. Hay frases prudentes, como «Pide a alguien que te cuide la barra» o «Baja hasta donde controles el movimiento» | Bajo, siempre que se mantengan los criterios de CA-99 |
| 1.c | **Los términos quedan desactualizados.** El §7 dice: «El catálogo de ejercicios solo trae nombres y datos de referencia». Con la ficha visual, el catálogo trae además un mapa de músculos y consejos de técnica | Medio. Un texto aceptado que ya no describe el servicio debilita su valor. Además, cambiar el contenido crea una versión nueva (regla 1 del [README](README.md#cómo-guarda-la-app-cuál-versión-aceptó-cada-persona)) |
| 1.d | El mapa es una aproximación (los músculos profundos se marcan en la zona visible más cercana, CA-88) y ya lo dice `ficha.muscles.deep`. Los textos de «no dibujable», core y cuerpo completo no prometen nada | Bajo |
| 1.e | Las aclaraciones (`ficha.gloss.*`) son descripciones anatómicas generales, no consejos de salud | Bajo. Su exactitud la revisa el usuario |
| 1.f | Los consejos los escribe un asistente de IA (`redactor-ux`) y los valida el usuario, que no es entrenador certificado (riesgo de los requisitos) | Medio. Se mitiga con la publicación solo de lo revisado (`revisado=si`), con el aviso y con el texto de Créditos del [punto 3](#3-créditos-y-notice-de-la-fase-1) |

### 1.3 Texto propuesto (pendiente de revisión humana)

**`ficha.tips.notice`** (reemplaza al actual; 124 caracteres):

> Consejos generales y orientativos. No son consejo médico ni reemplazan la guía de un profesional. Si sientes dolor, detente.

- Se recomienda que el aviso quede **antes** de los consejos (bajo el título de la sección) y no solo al final, para que se lea antes de seguirlos. La ubicación la deciden `ux` y `redactor-ux`; CA-100 solo pide un aviso «fijo y breve».
- Alternativa más corta, si no cabe: «Orientativos. No son consejo médico ni reemplazan a un profesional. Si sientes dolor, detente.»
- «Si sientes dolor, detente» es una indicación de prudencia, no una promesa de salud. Si el revisor humano prefiere evitar toda instrucción de salud en la ficha, se quita y queda la primera frase.

**Términos de uso, §7** (cambio de contenido; el dueño decide la versión, ver [decisiones](#decisiones-del-dueño)):

> - Buffalo Gym **no es un servicio médico ni de entrenamiento profesional**. No da diagnósticos, recomendaciones de salud ni planes personalizados.
> - El catálogo trae nombres de ejercicios, un mapa aproximado de los músculos que trabajan y, en algunos ejercicios, consejos generales de técnica. Son orientativos: no están adaptados a ti, pueden tener errores y no reemplazan la guía de un profesional.
> - Entrenas bajo tu propia responsabilidad. Consulta a un profesional de la salud antes de empezar o cambiar un entrenamiento, sobre todo si tienes una lesión o una condición de salud. Si sientes dolor o malestar, detente.

**Términos de uso, §11** (agregar, después de la línea de la lista de nombres):

> - El mapa de músculos y los consejos de técnica se escribieron para Buffalo Gym con un asistente de inteligencia artificial y se publican con la misma licencia del código. [PENDIENTE DE CONFIRMAR: que el revisor humano acepte esta redacción, ver el punto 2]
> - Si se agregan imágenes de ejercicios de terceros, conservan la licencia de su autor, que se indica en Créditos. No quedan bajo la licencia del código.

Los demás textos de [ficha-visual.md](../ux/textos/ficha-visual.md) (títulos, leyenda, lista, nombre accesible, «no dibujable», aclaraciones y `ficha.tips.empty`) **no necesitan cambios** desde el punto de vista legal.

### 1.4 Protección de datos personales

- La ficha visual no recoge datos personales nuevos, no tiene analítica y no pide recursos a servidores de terceros al abrir una ficha (NF-23). El mapa y los consejos llegan con la app o con el catálogo.
- En la fase 2, las imágenes se sirven desde el mismo origen. El teléfono no se conecta a GitHub ni a Everkinetic, así que no se entrega la IP de la persona a terceros. La descarga desde GitHub ocurre en la compilación (CI), sin datos de usuarios.
- La caché de imágenes en el teléfono no contiene datos de la persona.
- Conclusión, con la Ley 19.628 vigente y con la Ley 21.719 desde el 15-10-2027: **la ficha visual no agrega tratamientos de datos personales**. No hay que cambiar el [aviso de privacidad](aviso-de-privacidad.md).
- Excepción: si alguna vez se usaran **fotografías de personas reales** (por ejemplo, las fotos de usuarios de wger, que D-FV-10 descartó), una persona identificable en una foto podría ser un dato personal (art. 2° letra f, Ley 19.628). Además, podría haber derechos sobre la propia imagen (sin verificar). Requeriría una revisión aparte.
- Supuesto: las imágenes de Everkinetic son dibujos y no fotos de personas identificables. **No se abrió ninguna imagen** en esta tarea ni en la investigación. Hay que confirmarlo en la muestra de la PARADA G.

---

## 2. Procedencia del mapa y autoría por un agente de IA

**Dictamen: apto con cambios. Pendiente de revisión humana.**

### 2.1 Qué dice `PROCEDENCIA.md`

Declara quién (el agente `ux`, un asistente de IA, por encargo del dueño), cuándo (2026-12-12), con qué herramienta (escritura directa de coordenadas SVG, sin editor, sin vectorizador, sin modelo de imagen), qué no se hizo (no se calcó, no se miraron las fuentes prohibidas, no se usó Gray's) y el límite de la declaración (el modelo no puede descartar que su conocimiento general refleje dibujos vistos al entrenarse). Cumple lo que pide CA-109: quién, cuándo, herramienta, licencia y no derivación de las fuentes listadas.

### 2.2 Lectura

**a) Riesgo de infracción (copiar una obra ajena): bajo, bien documentado.**
Lo que protege la Ley 17.336 son los «dibujos, ilustraciones y otros similares» concretos (art. 3° N° 11), no la forma del cuerpo humano ni la ubicación de los músculos, que son hechos de la anatomía. La procedencia describe un proceso que no parte de ninguna imagen, y la figura es deliberadamente simple. Eso hace poco probable un parecido sustancial con un dibujo ajeno. Le falta, sí, una **comparación visual hecha por una persona**: el dibujo ni siquiera se renderizó, según la misma procedencia.

**b) ¿Es una «obra» con autor, protegida en Chile? Incierto; probablemente no, en la parte que hizo la IA.**
- La Ley 17.336 protege a los «autores de obras de la inteligencia» (art. 1°), define la obra individual como «producida por una sola persona natural» y la obra en colaboración como la de «dos o más personas naturales» (art. 5° letras a y b). Además, hace titular original al autor (art. 7°). En el tramo leído no menciona la inteligencia artificial.
- De ahí se puede leer, **sin jurisprudencia ni doctrina chilena verificada en esta tarea**, que un dibujo cuyos elementos expresivos decidió un sistema de IA no tiene un autor persona natural y, por tanto, puede no estar protegido por derecho de autor.
- El aporte humano del dueño fue encargar el mapa y fijar condiciones (D-FV-01, D-FV-02, lista de regiones). Como referencia comparada, y no como derecho chileno, la Oficina de Derechos de Autor de EE. UU. concluyó (29-01-2025) que el derecho de autor no se extiende al material generado solo por IA y que las instrucciones («prompts») por sí solas no dan control suficiente. Una persona sí puede ser autora de lo que seleccione, ordene o modifique creativamente.
- No conviene sostener que el SVG es un «programa computacional» (art. 3° N° 16) para buscar otra vía de protección: es una descripción de un dibujo, y el problema del autor humano sería el mismo.

**c) Consecuencia práctica: baja para este proyecto.**
- Si el mapa no tiene autor protegido, la licencia Apache-2.0 sobre él **no causa daño**, pero puede no tener efecto: cualquiera podría usar el dibujo libremente, y Buffalo Gym no podría impedirlo. Para un proyecto público y gratuito, eso no cambia nada importante.
- Lo que sí importa es **no afirmar más de lo que se puede sostener**. «Dibujo propio» y «obra original» pueden leerse como una afirmación de autoría humana. La procedencia ya es honesta; los Créditos deben serlo también (punto 3).
- El mismo razonamiento vale para los **consejos de técnica** (escritos por `redactor-ux`) y para la lista de nombres del catálogo (punto E-02 de la [revisión](revision-humana.md#e-riesgos-de-licencias)). Si el usuario corrige o reescribe textos, esa parte sí tiene un autor humano.
- Los términos del proveedor del asistente sobre la propiedad de lo que genera **no se verificaron**. Que el revisor humano los lea antes de aprobar.

### 2.3 Cambios que se piden en `PROCEDENCIA.md` (los hace `ux`; `legal` no escribe fuera de `docs/legal/`)

1. **Revisión humana del dibujo**, con fecha y resultado. Una persona renderiza las dos vistas y las compara, al menos, con MuscleMap, react-body-highlighter, el SVG de músculos de wger y los mapas de Wikimedia Commons citados en la [investigación](../investigacion/imagenes-ejercicios-licencias.md). Registra «sin parecido evidente» o lo que encuentre. Es la evidencia que hoy falta para CA-109.
2. **Licencia**: cambiar «Apache-2.0, la del repositorio (D-FV-01). Sin atribución obligatoria» por: «Se publica bajo Apache-2.0, la del repositorio, en la medida en que existan derechos sobre él. Puede que un dibujo escrito por un sistema de IA no tenga protección de derecho de autor en Chile; si es así, su uso queda libre. Sin atribución obligatoria.»
3. **Registro de aportes humanos**: agregar una fila «Aportes humanos» que diga qué decidió el dueño (encargo, condiciones, aceptación del 2026-12-12) y, si una persona corrige el dibujo después, qué cambió y cuándo.
4. **Commit de origen**: anotar el commit en que entró el dibujo (`316167f`, según `git log`) y que las copias de la app (`apps/web/src/assets/muscle-map/**`, ADR 0014, paso 12) se cubren con esta misma procedencia.
5. **Comando de verificación**: `git log --follow docs/ux/mapa-muscular/` no funciona con una carpeta, porque `--follow` acepta un solo archivo. Debe ser `git log -- docs/ux/mapa-muscular/` o `git log --follow -- docs/ux/mapa-muscular/mapa-frontal.svg` (y lo mismo con el posterior).

Con esos cambios, la procedencia **basta** para publicar el mapa en el repositorio con la declaración honesta de autoría por IA. **No basta** para afirmar que el mapa es una obra original protegida con un autor. No hace falta afirmarlo.

---

## 3. Créditos y NOTICE de la fase 1

**Dictamen: apto con cambios. Pendiente de revisión humana.**

### 3.1 Líneas de Créditos

| Clave | Texto actual | Dictamen | Texto propuesto |
|---|---|---|---|
| `credits.map` | El mapa de músculos es un dibujo propio de Buffalo Gym. | Apto con cambios: «propio» puede leerse como autoría humana. Es la pregunta abierta de [ficha-visual.md](../ux/textos/ficha-visual.md#pendientes) | El mapa de músculos lo escribió para Buffalo Gym un asistente de IA, sin copiar imágenes ajenas. Licencia Apache-2.0. |
| `credits.tips` | Los consejos de técnica son textos propios de Buffalo Gym. | Apto con cambios, por el mismo motivo | Los consejos de técnica los escribió para Buffalo Gym un asistente de IA y los revisa una persona antes de publicarlos. Licencia Apache-2.0. |
| `credits.images.none` | Por ahora la ficha no usa imágenes de terceros. | Apto, sin cambios | (igual) |

- La frase «los revisa una persona» solo es verdad si se cumple la regla de `revisado=si` (CA-97). Si el revisor humano prefiere no prometerlo, queda: «Los consejos de técnica los escribió para Buffalo Gym un asistente de IA. Licencia Apache-2.0.»
- `credits.own` (MVP: «Los nombres de los ejercicios son una lista propia…») tiene el mismo problema (punto E-02). Se recomienda decidirlo junto con este punto, aunque no es parte de la ficha visual.
- No hace falta nombrar el modelo ni la empresa del asistente en la app; eso queda en `PROCEDENCIA.md`.

### 3.2 Texto propuesto para `NOTICE.md` (fase 1)

`NOTICE.md` es de `documentador` (paso 22 del MVP; paso de créditos y documentación de este tablero). `legal` propone el texto y no lo edita. Por la §4(d) de Apache-2.0, quien redistribuya el proyecto debe incluir lo que diga `NOTICE.md`: conviene que sea breve y exacto.

```markdown
## Mapa de músculos y consejos de técnica (contenido del proyecto)

- **Qué es:** el mapa de músculos de la ficha de cada ejercicio (`docs/ux/mapa-muscular/` y su copia en `apps/web/src/assets/muscle-map/`) y los consejos de técnica (`catalog/own/tecnica.csv`).
- **Cómo se hicieron:** los escribió un asistente de IA para Buffalo Gym. El mapa se escribió directamente como código SVG, sin partir de imágenes ni librerías de terceros; los consejos se redactaron desde cero y una persona los revisa antes de publicarlos. La procedencia del mapa está en `docs/ux/mapa-muscular/PROCEDENCIA.md`.
- **Licencia:** Apache-2.0, como el resto del repositorio, en la medida en que existan derechos sobre ellos. No hay atribución a terceros que conservar.
```

---

## 4. Fase 2: imágenes de Everkinetic (supuestos S2 a S5)

**Dictamen general: apto con cambios. Pendiente de revisión humana.** La fase 2 sigue sujeta a la PARADA E y a ✅arquitectura (PARADA F).

### 4.1 S3: ¿CC BY-SA 3.0 o 4.0?

**Hechos verificados hoy:**
- `everkinetic/data` declara CC-BY-SA-4.0 y su `LICENSE.md` es el texto completo de la 4.0, sin titular ni año.
- En Wikimedia Commons, `Biceps-curl-1.gif` figura con autor «Everkinetic» y CC BY-SA 3.0 Unported. Lo subió un tercero en 2010 con «Permission=CC» y sin ticket de permiso.

**Lectura:**
- Un mismo titular puede ofrecer su obra bajo más de una licencia. Quien la recibe puede usarla según la oferta que efectivamente tomó.
- El ADR 0014 descarga los PNG **desde `everkinetic/data` en un commit fijo**, así que la oferta que se recibe es la **4.0** de ese repositorio.
- Para las adaptaciones, la 3.0 permite distribuirlas bajo «a later version of this License with the same License Elements» (§4(b)(ii)), y la 4.0 exige «this version or later» (§3(b)(1)). Una adaptación publicada bajo BY-SA 4.0 respeta las dos.
- La 4.0 trae además la regla de restitución: si se corrige un incumplimiento dentro de 30 días desde que se descubre, los derechos vuelven automáticamente (§6(b)(1)). En lo leído de la 3.0 no se buscó una regla equivalente (sin verificar). Es una razón práctica para apoyarse en la 4.0.
- La 3.0 pide el **título de la obra** si se indicó (§4(c)). La 4.0 no lo exige, pero incluirlo no cuesta nada y cubre las dos.

**Recomendación:** usar **CC BY-SA 4.0** como licencia de cada imagen (`licenseName: "CC BY-SA 4.0"`, `licenseUrl: https://creativecommons.org/licenses/by-sa/4.0/`), mencionar en `NOTICE.md` que algunas también se publicaron en Commons bajo la 3.0 e incluir el título o nombre original de cada imagen en la atribución. **Riesgo: bajo.**

### 4.2 S4: ¿convertir el formato o reescalar es adaptar?

**Hechos verificados hoy:**
- La CC BY-SA 4.0 autoriza las modificaciones técnicas necesarias para usar el material en cualquier medio y formato, y dice que hacerlas «never produces Adapted Material» (§2(a)(4)). La 3.0 incluye el derecho a hacer «such modifications as are technically necessary to exercise the rights in other media and formats» (§3).
- Las preguntas frecuentes de Creative Commons dicen que cambiar el formato o la resolución, sin originalidad, probablemente no crea una obra separada.
- En la Ley 17.336, la obra derivada exige «una creación autónoma» (art. 5° letra i). Pero el derecho exclusivo del autor alcanza a «cualquier otra forma que entraña una variación» de la obra (art. 18 letra c), y el autor puede oponerse a «toda deformación, mutilación, u otra modificación» sin su consentimiento (art. 14 N° 2).

**Lectura:**
- Reescalar o pasar de PNG a WebP o AVIF (o comprimir) son modificaciones técnicas. Bajo la 4.0 no producen material adaptado, y en Chile difícilmente serían una «creación autónoma».
- Recolorear, recortar, vectorizar, agrandar con IA, superponer flechas o resaltes, o combinar con el mapa en una sola imagen sí pueden ser adaptaciones. Además, pueden chocar con el derecho moral del autor (art. 14 N° 2), que la licencia no necesariamente resuelve (sin verificar en el texto de la licencia).
- Como las imágenes ya se distribuyen por separado y bajo BY-SA, el «contagio» de una adaptación no costaría casi nada. El riesgo real es el derecho moral y la obligación de declarar los cambios.

**Recomendación:**

| Cambio | Dictamen |
|---|---|
| Sin cambios | Apto. `changes: "Sin cambios"` |
| Reescalar (manteniendo la proporción), comprimir o cambiar de formato | Apto con cambios: se declara en `changes`, por ejemplo «Reescalada a 400 × 500 px y convertida a WebP», y el archivo resultante se distribuye bajo CC BY-SA 4.0 |
| Recolorear, recortar, vectorizar, agrandar con IA, superponer marcas o combinar con otra imagen | **No apto en esta fase.** Necesita una revisión nueva de `legal` y revisión humana |

Con esto, el ADR puede admitir reescalar las imágenes que pasen de 100 KB, en vez de dejarlas fuera (riesgo «Fase 2: el dictamen de `legal` no admite reescalar», ADR 0014). El manifiesto y el script deben cambiar para permitir otro formato o tamaño: es tarea del paso 20 (`arquitecto`). **Riesgo: bajo** para el reescalado declarado.

### 4.3 S5: ¿una carpeta BY-SA descargada al compilar, y fuera de git, contagia el código Apache-2.0?

**Hechos verificados hoy:**
- En la 3.0, una «Collection» incluye la obra completa y sin modificar junto a otras obras separadas e independientes, y no se considera adaptación (§1(a) y §1(b)). La licencia «does not require the Collection apart from the Work itself to be made subject to the terms of this License» (§4(a)).
- En la 4.0, el share-alike solo se aplica al material adaptado (§3(b)).
- Creative Commons: «Simply including an SA work unmodified alongside unrelated materials does not produce an adaptation». Y, salvo que la obra mayor sea una adaptación, puede llevar cualquier licencia. Advierte también que depende de la jurisdicción.

**Lectura:**
- El código de la app que muestra una imagen no adapta esa imagen. El build que sirve imágenes BY-SA junto al JavaScript Apache-2.0 es una agregación de obras separadas. El share-alike **no se extiende al código**.
- En la ley chilena, una obra derivada resulta de la «adaptación, traducción u otra transformación» de una obra originaria (art. 5° letra i). Mostrar una imagen sin cambios junto a un programa no transforma la imagen. **No se verificó doctrina ni jurisprudencia chilena** sobre licencias CC.
- Que la carpeta **no esté en git no cambia esta conclusión**: el share-alike depende de si hay adaptación, no de dónde se guarda el archivo. Lo que sí cambia es **dónde viven las obligaciones**:
  - el repositorio (fuente Apache-2.0) no distribuye las imágenes; solo guarda el manifiesto, que son datos de atribución y textos propios. Basta con que `NOTICE.md` lo explique;
  - el **build desplegado sí distribuye** copias a cada teléfono (también a las cachés sin conexión). La atribución, el aviso de licencia y la indicación de cambios tienen que viajar con la app (CA-105).
- Quien haga un fork y compile con `pnpm images:fetch` también distribuye las imágenes y asume esas mismas obligaciones. `NOTICE.md` debe avisarlo.
- Las imágenes no pueden ir con medidas técnicas que impidan ejercer la licencia (3.0 §4(a); 4.0 §2(a)(5)(C)). Los nombres con hash y la caché del service worker no son una medida de ese tipo. Cifrar las imágenes u ofuscarlas sí lo sería.

**Recomendación:** apto, con estas condiciones:
1. Servir dentro de `/exercise-images/` un archivo de aviso de licencia (por ejemplo `/exercise-images/LICENSE.txt`, generado por el script de descarga). Debe decir: autor, fuente con commit, «CC BY-SA 4.0» con su URL, que estas imágenes **no** están bajo Apache-2.0 y dónde están los cambios por imagen. Es la versión, dentro del build, de lo que pide CC: «include the text of, or the URI or hyperlink to» la licencia (4.0 §3(a)(1)(C)).
2. Nunca describir las imágenes como Apache-2.0 (en la app, en `NOTICE.md` ni en el README).
3. Que la atribución no sugiera que Everkinetic respalda a Buffalo Gym (3.0 §4(c)).

**Riesgo: bajo.**

### 4.4 S2: procedencia no verificada de Everkinetic

**Hechos verificados hoy:**
- `everkinetic/data` dice «created by Greg Priday» sobre el proyecto de datos, pero no dice quién hizo los dibujos.
- En Commons, el autor figura como «Everkinetic», pero el archivo lo subió un tercero sin ticket de permiso.
- El sitio original no se pudo consultar.

**Lectura:** no hay señales de copia, pero tampoco una prueba de que quien licencia sea el autor o el titular de los dibujos. Si no lo fuera, la licencia CC no protegería a Buffalo Gym frente al verdadero titular (art. 7°, Ley 17.336). Se aplica la presunción del art. 8° («se presume autor … a quien aparezca como tal al divulgarse»), que favorece a quien figura como autor, salvo prueba en contrario. Es una presunción a favor de Everkinetic, no un permiso para Buffalo Gym.

**Riesgo: medio-bajo.** Es una app gratuita para unas 10 personas, las imágenes no están en el repositorio, el retiro está diseñado (ADR 0014, «Retiro de una imagen») y la cobertura es parcial (a lo más ~40 %), así que retirar una imagen no rompe la ficha (CA-107).

**Recomendación:** apto con cambios:
1. Antes de la PARADA E, el dueño (o `investigador`) escribe a los mantenedores de `everkinetic/data` para preguntar quién hizo los dibujos y si se confirma la CC BY-SA 4.0. Se guarda la pregunta, la fecha y la respuesta (o la falta de respuesta) **fuera del repositorio** si tiene datos personales, y en el repositorio solo un resumen sin datos personales.
2. Un **canal de reclamos**: Créditos y `NOTICE.md` indican el medio de contacto del dueño (D-L02) para que un titular pida el retiro.
3. Ante un reclamo creíble: retiro inmediato con el procedimiento del ADR (paso 5, despliegue con ✅producción) y aviso a `legal`.
4. Fijar el commit y guardar el `sha256` de `LICENSE.md` en ese commit (ya previsto en `licenseFile`).

### 4.5 Texto final propuesto para `NOTICE.md` (fase 2)

Lo agrega `documentador` cuando exista la primera imagen activa. Reemplaza la plantilla de la investigación.

```markdown
## Ilustraciones de ejercicios (Everkinetic)

Estas imágenes **no** están bajo Apache-2.0 y **no** están en este repositorio. Conservan la licencia de su autor.

- **Qué es:** ilustraciones de ejercicios de Everkinetic (http://everkinetic.com/), tomadas del repositorio https://github.com/everkinetic/data en el commit `<COMMIT>`.
- **Autor:** Everkinetic.
- **Licencia:** Creative Commons Atribución-CompartirIgual 4.0 Internacional (CC BY-SA 4.0), https://creativecommons.org/licenses/by-sa/4.0/, según el archivo `LICENSE.md` de ese repositorio. Algunas de estas ilustraciones también se publicaron en Wikimedia Commons bajo CC BY-SA 3.0 Unported.
- **Cambios:** cada imagen indica si se modificó (por ejemplo, «Reescalada y convertida a WebP») o «Sin cambios». Las versiones modificadas se distribuyen bajo la misma licencia CC BY-SA 4.0.
- **Dónde están los créditos de cada imagen:** `apps/web/src/assets/exercise-images/everkinetic.manifest.json`. En la app, en cada ejercicio con imagen y en «Créditos».
- **Cómo llegan a la app:** se descargan al compilar (`pnpm images:fetch`) y se sirven en `/exercise-images/`, junto a un aviso de licencia. Si compilas tu propia copia con estas imágenes, también las distribuyes y debes cumplir su licencia.
- Everkinetic no patrocina ni respalda Buffalo Gym.
- Si eres titular de derechos sobre alguna imagen y crees que no debería estar, escribe a `<MEDIO DE CONTACTO>`: se retira según el procedimiento del ADR 0014.
```

`<MEDIO DE CONTACTO>` sigue la decisión D-L01 (no publicar datos personales del dueño en git). Si no se publica en el repositorio, usar «el medio de contacto que aparece en la app».

### 4.6 Texto final propuesto para «Créditos» (fase 2)

Claves nuevas (las ajusta `redactor-ux` en tono, sin cambiar el contenido):

| Clave | Texto | Dónde |
|---|---|---|
| `credits.images.title` | Imágenes de ejercicios | Créditos, título de la sección (reemplaza a `credits.images.none` cuando hay imágenes activas) |
| `credits.images.everkinetic` | Ilustraciones de Everkinetic (everkinetic.com), con licencia CC BY-SA 4.0. No están bajo la licencia del código de Buffalo Gym. | Créditos, primera línea de la fuente; con `credits.source.link` y `credits.license.link` |
| `credits.images.changes` | Algunas imágenes se reescalaron o cambiaron de formato; cada una lo indica. Las modificadas mantienen la misma licencia. | Créditos, bajo la fuente. Se omite si todas son «Sin cambios» |
| `credits.images.claim` | ¿Tienes derechos sobre una imagen y crees que no debería estar? Escríbenos a {contacto}. | Créditos, al final de la sección |
| `ficha.image.credit` | Imagen: {autor} · «{titulo}» · CC BY-SA 4.0 | Ficha, línea pequeña bajo cada imagen, con enlaces a la fuente y a la licencia |
| `ficha.image.credit.changed` | Imagen: {autor} · «{titulo}» · CC BY-SA 4.0 · {cambios} | Idem, si la imagen se modificó |

- `{titulo}` es el título o nombre original de la imagen en Everkinetic (lo pide la 3.0 §4(c)). El manifiesto del ADR no tiene hoy ese campo: ver [pendientes](#pendientes-para-otros-agentes).
- Los textos de Créditos y de la ficha salen del manifiesto incluido en el bundle y se ven sin conexión (CA-105). Los enlaces muestran el URI aunque no abran sin red. Eso es razonable según el medio (4.0 §3(a)(2)).

---

## 5. Riesgo de las imágenes que se descargan al compilar (D-FV-12)

**Dictamen: apto con cambios. Pendiente de revisión humana.**

| # | Riesgo | Nivel | Mitigación que ya está en el ADR | Cambio que pide `legal` |
|---|---|---|---|---|
| 5.a | La app distribuye las imágenes aunque no estén en git; la atribución puede quedar fuera del build | Medio si falla; bajo con el diseño | Manifiesto en el bundle; Créditos sin conexión (CA-105) | Aviso de licencia dentro de `/exercise-images/` (punto 4.3); una prueba que falle si hay una imagen activa sin autor, licencia, título o cambios |
| 5.b | La fuente cambia de contenido o de licencia en el futuro | Bajo | Commit fijo, `sha256` de cada imagen y de `LICENSE.md` | Ninguno. Si la licencia cambia en un commit nuevo, se trata como una fuente nueva con revisión de `legal` |
| 5.c | La fuente desaparece | Bajo | La compilación sigue sin imágenes; queda el mapa | Ninguno. La licencia de las copias ya recibidas no depende de que el repositorio exista (afirmación general; el texto de irrevocabilidad **sin verificar**) |
| 5.d | Una imagen retirada sigue en teléfonos sin conexión hasta que actualizan | Bajo | Limpieza de caché al arrancar la app actualizada | Aceptarlo. Documentar en el procedimiento de retiro que la copia que queda se recibió bajo licencia mientras estuvo activa |
| 5.e | Reclamo de un titular (S2) | Medio-bajo | Retiro por manifiesto, sin limpiar el historial de git | Canal de reclamos en Créditos y en `NOTICE.md` (punto 4.4) |
| 5.f | **Datos personales en el manifiesto público**: `legalApproval.humanReviewer` pide un nombre, y el manifiesto queda en git, que es público y permanente (E-01, D-L01) | Medio | Ninguna | Guardar un rol o un identificador sin datos personales (por ejemplo, «abogado/a revisor, dictamen del AAAA-MM-DD»), salvo que la persona consienta por escrito que su nombre se publique. Decisión D-FV-L04 |
| 5.g | Seguridad de la cadena de suministro (descarga en CI desde `raw.githubusercontent.com`, decodificación de PNG, tamaño) | Fuera del rol de `legal` | Host fijo, `redirect: 'error'`, corte por tamaño, `sha256` | Derivado a `seguridad` (revisión de la fase 2) |
| 5.h | Privacidad de quien usa la app | Bajo | Mismo origen; la CSP no cambia; sin pedidos a terceros (NF-23) | Ninguno (punto 1.4) |
| 5.i | Forks que compilan con las imágenes | Bajo | Ninguna | Aviso en `NOTICE.md` (punto 4.5) |

**Conclusión:** descargar al compilar es coherente con la licencia y mantiene limpio el repositorio Apache-2.0. **No evita las obligaciones de atribución**, porque la app desplegada distribuye las imágenes. Lo que falta son los cambios de las filas 5.a, 5.e y 5.f.

---

## Decisiones del dueño

Cada una tiene un valor por defecto que usa este borrador. El dueño las confirma o cambia en la PARADA C.

| # | Decisión | Por defecto |
|---|---|---|
| D-FV-L01 | Texto del aviso de técnica: ¿con o sin «Si sientes dolor, detente»? | Con la frase |
| D-FV-L02 | Créditos: ¿se dice que el mapa y los consejos los escribió un asistente de IA? (pendiente de [ficha-visual.md](../ux/textos/ficha-visual.md#pendientes)) | Sí, con los textos del punto 3.1. Aplicar el mismo criterio a `credits.own` |
| D-FV-L03 | Cambio del §7 y del §11 de los términos: ¿versión nueva? | Mientras nadie real haya aceptado `1.0-borrador`, cambiar el texto y dejar la misma versión, con el cambio registrado en git. Si alguien ya aceptó, crear `1.1-borrador` |
| D-FV-L04 | ¿Qué se guarda en `legalApproval.humanReviewer` del manifiesto público? | Un rol, sin nombre (punto 5.f) |
| D-FV-L05 | Fase 2: ¿se admiten el reescalado y el cambio de formato declarados? | Sí; nada más (punto 4.2) |
| D-FV-L06 | Fase 2: licencia de referencia | CC BY-SA 4.0, mencionando la 3.0 de Commons (punto 4.1) |
| D-FV-L07 | ¿Se escribe a `everkinetic/data` antes de la PARADA E? | Sí; seguir aunque no respondan, con el riesgo anotado en el punto 4.4 |

## Supuestos

- Los consejos que se publiquen serán solo los marcados `revisado=si` por el usuario, y seguirán los criterios de CA-99.
- Las imágenes de Everkinetic son dibujos, no fotos de personas identificables (no se abrió ninguna).
- El dueño es una persona natural en Chile y el canal de contacto de D-L02 existirá antes de la fase 2.
- Las imágenes se descargarán de `everkinetic/data` (no de Commons), como dice el ADR 0014.
- No se analizó ninguna jurisdicción distinta de Chile, salvo la referencia comparada de EE. UU.

## Pendientes para otros agentes

`legal` no escribe fuera de `docs/legal/`. Cada punto va al agente indicado.

| # | Para | Qué |
|---|---|---|
| P-L1 | `redactor-ux` | Aplicar el texto de `ficha.tips.notice` (1.3) y de `credits.map` y `credits.tips` (3.1) en [ficha-visual.md](../ux/textos/ficha-visual.md); en la fase 2, las claves de 4.6 |
| P-L2 | `ux` | Cambios 1 a 5 de `PROCEDENCIA.md` (2.3), incluida la revisión visual humana y el comando de `git log` |
| P-L3 | `documentador` | Sección de fase 1 en `NOTICE.md` (3.2); en la fase 2, la sección de 4.5 |
| P-L4 | `arquitecto` (paso 20) | Ajustar el ADR 0014 a este dictamen: permitir reescalado y otro formato declarados (4.2), agregar un campo de título original (`upstreamTitle` o similar) al manifiesto (4.6), aviso de licencia dentro de `/exercise-images/` (4.3) y `humanReviewer` sin nombre (5.f) |
| P-L5 | `seguridad` | Revisión de la descarga en CI y del servicio de imágenes (5.g) |
| P-L6 | `legal` (después de la revisión humana) | Actualizar el §7 y el §11 de los [términos de uso](terminos-de-uso.md) con el texto de 1.3, según D-FV-L03 |
| P-L7 | Usuario | Revisión humana de este documento y decisiones D-FV-L01 a D-FV-L07 |

Borrador: requiere revisión de un abogado humano
