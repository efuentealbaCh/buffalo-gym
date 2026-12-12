BORRADOR. REQUIERE REVISIÓN DE UN ABOGADO HABILITADO EN CHILE. No es asesoría legal.

# Dictamen de `legal` sobre «Ver ejecución»: poses, clips, créditos y consejos

- Estado: **borrador, pendiente de revisión humana**. Ningún punto de este documento vale como aprobación hasta que lo revise un abogado o abogada habilitado en Chile y el dueño lo acepte. Mientras tanto, ningún clip ni pose puede marcarse como aprobado por `legal` en un manifiesto.
- Fecha: 2026-12-12. Autor: agente `legal`.
- Alcance: el botón «Ver ejecución» con (a) dos poses de Everkinetic alternadas, (b) un núcleo de 20 a 30 clips reales con licencia abierta, recomprimidos y autoalojados (primero dominio público del CDC y CC BY 3.0/4.0 de Commons) y (c) los consejos de técnica escritos por el equipo. Solo ejercicios musculares (sin cardio ni estiramientos). Sin embeds de terceros.
- Entradas: [investigación de GIF y vídeo](../investigacion/ejecucion-gif-video.md) (preguntas 6 a 9 y supuestos S1 a S3), [licencias de imágenes](../investigacion/imagenes-ejercicios-licencias.md), [consejos de técnica](../investigacion/consejos-tecnica.md) (riesgos para `legal` y Q5), [maqueta de `ux`](../ux/ejecucion.md) (créditos y textos), [requisitos de la ficha](../requisitos/ficha-visual-ejercicios.md), [`NOTICE.md`](../../NOTICE.md), [`LICENSE`](../../LICENSE), los textos de [`docs/legal/`](README.md) y el dictamen previo de la ficha visual (`docs/legal/ficha-visual.md`, rama del paso 9, aún no integrado en esta rama; se cita como «dictamen de la ficha»).
- Cómo leerlo: en cada respuesta se separan **Hechos** (verificados hoy en la fuente, con cita), **Interpretación** (lectura de `legal`, no vinculante) y **Para el abogado/a** (lo que una persona habilitada debe decidir). Nada de este documento afirma que algo «es legal».

## Resumen

| # | Pregunta | Respuesta corta (pendiente de revisión humana) | Riesgo |
|---|---|---|---|
| 1 | ¿Alternar dos poses de Everkinetic es adaptación? | Probablemente no, si se muestran los dos archivos sin modificar y la alternancia la hace el código al mostrarlos. Por prudencia, se trata como si lo fuera: crédito con «se muestran alternadas», la carpeta de poses bajo CC BY-SA 4.0 y fuera de git, y el código sigue Apache-2.0. Un archivo animado precompuesto (GIF, WebP o vídeo hecho con las dos poses) sí es adaptación | Bajo |
| 2 | Recomprimir o recortar clips | Permitido por las tres licencias, siempre que se indique el cambio y se conserven los cambios previos. CC BY 3.0 pide además el título. Las re-subidas de YouTube a Commons solo valen si la licencia del vídeo de origen consta: la serie FitnessScape tiene el vídeo de origen **en «revisión de licencia pendiente»** | Bajo (CDC y obra propia del autor en Commons); medio (re-subidas de YouTube) |
| 3 | Personas reales en los clips | Las licencias CC no ceden los derechos de imagen ni de privacidad de la persona filmada. Una persona identificable en un vídeo es un dato personal. El riesgo es bajo si se eligen clips de producciones donde la persona aceptó la publicación, sin menores, sin terceros y sin usarla para mostrar «errores». Desde el 15-10-2027 el análisis sube de nivel con la Ley 21.719 | Bajo a medio |
| 4 | Formato de la atribución | Línea de crédito bajo los controles de la hoja, con autor, título, licencia, enlaces y cambios, visible sin conexión; sección por fuente en Créditos; sección en `NOTICE.md`; aviso de licencia dentro de la carpeta servida. Los textos de `ux` (`execution.credit.*`) no bastan tal como están | Bajo, si se aplica |
| 5 | Licencia de los consejos (Q5) | Apache-2.0, como el resto del repositorio, «en la medida en que existan derechos». Alternativa: CC BY 4.0 solo para `catalog/own/tecnica.csv` | Bajo |
| 6 | Responsabilidad y aviso | Aviso visible **en las dos pestañas** de la hoja, no solo en Consejos. Actualizar el §7 y el §11 de los términos. Los clips de los ejercicios de riesgo R1 a R7 solo se publican tras la revisión técnica humana | Medio (no se puede eliminar, solo reducir) |
| 7 | Qué no usar | Your Move, `exercises-gifs`, fuentes propietarias, archivos con aviso de borrado o sin revisión de licencia, NC, ND, solo GFDL, clips con audio, menores, logos destacados o técnica insegura | Ver §7 |
| 8 | Checklist por clip | Lista de 24 controles y reglas de rechazo en §8 | Ver §8 |

Ningún punto resulta «no apto» en general. Los clips quedan **condicionados**: cada uno debe pasar el checklist del §8.

**Fuera de mi rol, pero lo señalo:** la decisión vigente D-FV-10 de los requisitos dice «Solo Everkinetic (CC BY-SA), imágenes fijas». Las poses alternadas y los clips cambian ese alcance; lo decide `pm` con el usuario, no este dictamen.

## Régimen aplicable a la fecha (verificado el 2026-12-12)

**Cambio respecto de lo esperado:** el encargo general de `legal` supone que la Ley 21.719 entra en vigencia el 1-12-2026. **No es así.** La Ley 21.855 (Diario Oficial del 23-11-2026) fijó esa fecha en el **15 de octubre de 2027**. Ya estaba registrado en el [README](README.md#régimen-aplicable-al-2026-12-06-verificado). Hoy se volvió a comprobar en BCN y en el Diario Oficial, y una búsqueda no encontró otra modificación posterior.

| Norma | Estado al 2026-12-12 | Relevancia aquí |
|---|---|---|
| Ley 19.628 | **Vigente** (XML de BCN, versión 2022-11-10) | Personas en los clips (pregunta 3) |
| Ley 21.719 | Publicada el 13-12-2024 y **aún sin vigencia**. Su artículo primero transitorio dice que las modificaciones «entrarán en vigencia el 15 de octubre de 2027» (XML de BCN, versión 2026-02-05) | La misma pregunta, desde el 15-10-2027 |
| Ley 21.855 | Vigente desde su publicación el 23-11-2026. Su artículo único, numeral 2, sustituye «día primero del mes vigésimo cuarto posterior a la publicación de esta ley en el Diario Oficial» por «15 de octubre de 2027» | Posterga la Ley 21.719 |
| Ley 17.336, propiedad intelectual | Vigente | Preguntas 1, 2, 5 y 7 |
| Constitución, art. 19 N° 4 | Vigente (XML de BCN, versión 2026-04-16) | Vida privada, honra y datos personales (pregunta 3) |
| Código Civil | Vigente | Responsabilidad (pregunta 6) |

### Fuentes consultadas el 2026-12-12

| Fuente | URL | Qué se verificó |
|---|---|---|
| BCN, Ley 21.719 (XML) | <https://www.leychile.cl/Consulta/obtxml?opt=7&idNorma=1209272> | Art. primero transitorio; nuevo art. 1°; art. 2° letras f), g), i) y o); art. 13 letra d); art. 16 ter |
| BCN, Ley 21.855 (XML) | <https://www.leychile.cl/Consulta/obtxml?opt=7&idNorma=1230520> | Artículo único, numeral 2 |
| Diario Oficial, edición 44.606, CVE 2907953 | <https://www.diariooficial.interior.gob.cl/publicaciones/2026/11/23/44606/01/2907953.pdf> | «LEY NÚM. 21.855» y la frase «15 de octubre de 2027» |
| BCN, Ley 19.628 (XML) | <https://www.leychile.cl/Consulta/obtxml?opt=7&idLey=19628> | Arts. 1°, 2° letras f), i), m) y o), y 4° |
| BCN, Ley 17.336 (XML) | <https://www.leychile.cl/Consulta/obtxml?opt=7&idLey=17336> | Arts. 2°, 3° N° 7 y 8, 5° letra j), 11, 14 y 16. Búsqueda de «retrato»: sin resultados en el texto |
| BCN, Constitución (XML, idNorma 242302) | <https://www.leychile.cl/Consulta/obtxml?opt=7&idNorma=242302> | Art. 19 N° 4 |
| BCN, Código Civil (XML, idNorma 172986) | <https://www.leychile.cl/Consulta/obtxml?opt=7&idNorma=172986> | Arts. 1465, 1547, 2314, 2329 y 2330 |
| CC BY 3.0 Unported | <https://creativecommons.org/licenses/by/3.0/legalcode> | §1 (Adaptation), §3(b), §4(b), §4(c), §5, §7(b) |
| CC BY 4.0 | <https://creativecommons.org/licenses/by/4.0/legalcode.en> | §2(a)(4), §2(b)(1) y (2), §3(a)(1) y (2), §5 |
| CC BY-SA 4.0 | <https://creativecommons.org/licenses/by-sa/4.0/legalcode.en> | §1(a), §2(a)(1), §2(a)(4), §2(b)(1) y (2) |
| CC BY-SA 3.0 Unported | <https://creativecommons.org/licenses/by-sa/3.0/legalcode> | §1(b) («Collection»), §4(a) (medidas técnicas), §4(b)(ii) (versión posterior con los mismos elementos) |
| Creative Commons, preguntas frecuentes | <https://creativecommons.org/faq/> | Formatos, adaptación, extractos, garantías, derechos de imagen y privacidad, irrevocabilidad, licencias para software |
| Creative Commons, buenas prácticas de atribución | <http://wiki.creativecommons.org/Recommended_practices_for_attribution> | Regla TASL y ejemplo de atribución de una adaptación |
| Commons, «Photographs of identifiable people» (editada el 01-11-2026) | <https://commons.wikimedia.org/wiki/Commons:Photographs_of_identifiable_people> | La licencia no cubre los derechos de la persona fotografiada; consentimiento; Chile no tiene fila |
| Commons, «YouTube files» (editada el 21-11-2026) | <https://commons.wikimedia.org/wiki/Commons:YouTube_files> | Revisión de licencia; canales que licencian lo que no es suyo («license laundering») |
| Commons, `Template:PD-USGov` | <https://commons.wikimedia.org/wiki/Template:PD-USGov> | Alcance del dominio público, limitado a EE. UU. |
| API de Commons y wikitext de 5 archivos | `https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=extmetadata|sha1|size|timestamp|url|user&titles=File:…` y `…/index.php?title=File:…&action=raw` | Licencia, autor, plantillas y categorías ocultas de los archivos de las tablas del §2 y del §7 |
| CDC, «Use of Agency Materials» (revisada el 28-10-2026) | <https://www.cdc.gov/other/agencymaterials.html> | Dominio público, excepciones y las cuatro condiciones de reutilización |
| CDC Stacks, «Growing Stronger» | <https://stacks.cdc.gov/view/cdc/11447> | Autores (Tufts y CDC, entre otros), «Cooperative Agreement» y declaración de derechos «Public Domain» |
| Ayuda de YouTube sobre CC BY | <https://support.google.com/youtube/answer/2797468> | Hoy enlaza a CC BY 4.0; solo se marca contenido que el creador puede licenciar; no da la fecha del cambio de versión |
| `everkinetic/data` (API de GitHub y `LICENSE.md`) | <https://github.com/everkinetic/data> | Licencia CC-BY-SA-4.0; último commit en `master`: `6f3ce86eb79b17e7bbaf588b7960149725bc8fc7` (2022-02-20); poses en `dist/svg/NNNN-relaxation.svg` y `-tension.svg` (537 entradas en la carpeta) |
| `LICENSE` del repositorio (Apache-2.0) | [../../LICENSE](../../LICENSE) | Definiciones «Source» y «Work», §4(d), §5, §7 y §8 |

No se pudo abrir `cdc.gov/physicalactivity/growingstronger/…` ni el PDF del CDC desde la terminal: respondieron 403 a un cliente automático. La página de CDC Stacks se leyó con la herramienta web, que resume el texto. Los medios y estudios jurídicos de las búsquedas (diarioconstitucional.cl, cuatrecasas.com, garrigues.com, lawwwing.com) solo sirvieron para ubicar normas. Las fuentes de la búsqueda sobre «Growing Stronger» (archivos de cdc.gov en webarchive.library.unt.edu) solo orientaron; lo citado sale de CDC Stacks.

### Artículos y cláusulas citados (texto verificado el 2026-12-12)

| Norma | Extracto literal |
|---|---|
| Constitución, art. 19 N° 4 | Asegura «El respeto y protección a la vida privada y a la honra de la persona y su familia, y asimismo, la protección de sus datos personales» |
| Ley 19.628, art. 1° inc. 1° | «El tratamiento de los datos de carácter personal en registros o bancos de datos por organismos públicos o por particulares se sujetará a las disposiciones de esta ley…» |
| Ley 19.628, art. 2° letra f) | «Datos de carácter personal o datos personales, los relativos a cualquier información concerniente a personas naturales, identificadas o identificables» |
| Ley 19.628, art. 2° letra m) | «Registro o banco de datos, el conjunto organizado de datos de carácter personal […] que permita relacionar los datos entre sí, así como realizar todo tipo de tratamiento de datos» |
| Ley 19.628, art. 2° letra o) | Tratamiento es «cualquier operación […] que permitan recolectar, almacenar, grabar, organizar, […] comunicar, ceder, transferir, transmitir o cancelar datos de carácter personal, o utilizarlos en cualquier otra forma» |
| Ley 19.628, art. 4° | El tratamiento solo procede «cuando esta ley u otras disposiciones legales lo autoricen o el titular consienta expresamente en ello». No requiere autorización el que provenga de fuentes accesibles al público «cuando sean de carácter económico, financiero, bancario o comercial, se contengan en listados relativos a una categoría de personas…» u otros casos que enumera |
| Ley 21.719, nuevo art. 1° | «Todo tratamiento de datos personales que realice una persona natural o jurídica […] quedará sujeto a las disposiciones de esta ley»; no se aplica «al tratamiento de datos que efectúen las personas naturales en relación con sus actividades personales» |
| Ley 21.719, art. 2° letra f) | Persona identificable es aquella «cuya identidad pueda determinarse, directa o indirectamente, en particular mediante uno o más identificadores, tales como […] el análisis de elementos propios de la identidad física…» |
| Ley 21.719, art. 2° letra i) | «El tratamiento de datos personales provenientes de fuentes de acceso público se someterá a las disposiciones de esta ley» |
| Ley 21.719, art. 13 letra d) | Es lícito sin consentimiento el tratamiento «necesario para la satisfacción de intereses legítimos del responsable o de un tercero, siempre que con ello no se afecten los derechos y libertades del titular» |
| Ley 21.719, art. 16 ter | Son biométricos los datos «obtenidos a partir de un tratamiento técnico específico […] que permitan o confirmen la identificación única» de la persona, «tales como […] los rasgos de la mano o faciales» |
| Ley 17.336, art. 2° inc. 2° | Los autores extranjeros no domiciliados en Chile gozan de «la protección que les sea reconocida por las convenciones internacionales que Chile suscriba y ratifique» |
| Ley 17.336, art. 3° N° 7 y 8 | Quedan protegidas «Las fotografías, los grabados y las litografías» y «Las obras cinematográficas» |
| Ley 17.336, art. 5° letra j) | Artista, intérprete o ejecutante es quien «interprete o ejecute una obra literaria o artística o expresiones del folklore» |
| Ley 17.336, art. 11 | Las obras del patrimonio cultural común «podrán ser utilizadas por cualquiera, siempre que se respete la paternidad y la integridad de la obra» |
| Ley 17.336, art. 14 N° 2 | El autor puede «Oponerse a toda deformación, mutilación, u otra modificación hecha sin expreso y previo consentimiento» |
| Ley 17.336, art. 16 | «Los derechos numerados en los artículos precedentes son inalienables y es nulo cualquier pacto en contrario» |
| Código Civil, art. 1465 | «La condonación del dolo futuro no vale» |
| Código Civil, art. 1547 inc. 1° | «El deudor no es responsable sino de la culpa lata en los contratos que por su naturaleza sólo son útiles al acreedor…» |
| Código Civil, art. 2314 | «El que ha cometido un delito o cuasidelito que ha inferido daño a otro, es obligado a la indemnización…» |
| Código Civil, art. 2329 inc. 1° | «Por regla general todo daño que pueda imputarse a malicia o negligencia de otra persona, debe ser reparado por ésta» |
| Código Civil, art. 2330 | «La apreciación del daño está sujeta a reducción, si el que lo ha sufrido se expuso a él imprudentemente» |
| CC BY-SA 4.0, §1(a) | Material adaptado es aquel en que el material licenciado «is translated, altered, arranged, transformed, or otherwise modified in a manner requiring permission under the Copyright and Similar Rights held by the Licensor». La regla de sincronización con imagen en movimiento solo se aplica a obras musicales, interpretaciones o grabaciones sonoras |
| CC BY-SA 4.0, §2(a)(1) | Permite «reproduce and Share the Licensed Material, in whole or in part» |
| CC BY-SA 4.0 y CC BY 4.0, §2(a)(4) | Autorizan a «make technical modifications necessary to do so» (usar el material en todo medio y formato), y «simply making modifications authorized by this Section 2(a)(4) never produces Adapted Material» |
| CC BY-SA 4.0 y CC BY 4.0, §2(b)(1) | «Moral rights, such as the right of integrity, are not licensed under this Public License, nor are publicity, privacy, and/or other similar personality rights; however, to the extent possible, the Licensor waives and/or agrees not to assert any such rights held by the Licensor…» |
| CC BY-SA 4.0 y CC BY 4.0, §2(b)(2) | «Patent and trademark rights are not licensed under this Public License» |
| CC BY-SA 3.0, §1(b), §4(a) y §4(b)(ii) | «Collection» es aquella en que la obra «is included in its entirety in unmodified form along with one or more other contributions, each constituting separate and independent works in themselves»; «You may not impose any effective technological measures on the Work that restrict the ability of a recipient…»; una adaptación puede ir bajo «a later version of this License with the same License Elements as this License» |
| CC BY 4.0, §3(a)(1) | Al compartir, también modificado: conservar la identificación del creador, el aviso de copyright, el aviso de licencia y de exención de garantías, y el URI del material «to the extent reasonably practicable»; «indicate if You modified the Licensed Material and retain an indication of any previous modifications»; indicar la licencia con su texto o URI |
| CC BY 4.0, §3(a)(2) | Las condiciones se cumplen «in any reasonable manner based on the medium, means, and context», por ejemplo con «a URI or hyperlink to a resource that includes the required information» |
| CC BY 4.0, §5 | «the Licensor offers the Licensed Material as-is and as-available, and makes no representations or warranties of any kind», incluidas las de «title» y «non-infringement» |
| CC BY 3.0, §1 (Adaptation) | Adaptación es una obra basada en la obra «in any form in which the Work may be recast, transformed, or adapted including in any form recognizably derived from the original»; una «Collection» no es adaptación |
| CC BY 3.0, §3(b) | Se pueden hacer adaptaciones si se toman «reasonable steps to clearly label, demarcate or otherwise identify that changes were made to the original Work», por ejemplo «The original work has been modified.» |
| CC BY 3.0, §4(b) | Hay que conservar los avisos de copyright e indicar, de modo razonable según el medio: (i) el nombre del autor original, (ii) «the title of the Work if supplied», (iii) el URI que indique el licenciante «to the extent reasonably practicable» y (iv) en una adaptación, «a credit identifying the use of the Work in the Adaptation». No se puede sugerir vínculo ni respaldo del autor |
| CC BY 3.0, §4(c) | Salvo acuerdo o ley que lo permita, no se puede «distort, mutilate, modify or take other derogatory action in relation to the Work which would be prejudicial to the Original Author's honor or reputation» |
| CC BY 3.0, §5 | El licenciante ofrece la obra «AS-IS» y sin garantías, «including, without limitation, warranties of title […] noninfringement» |
| CC BY 3.0, §7(b) | La licencia es «perpetual (for the duration of the applicable copyright in the Work)»; si el licenciante cambia de licencia, eso «will not serve to withdraw this License» |
| CC, preguntas frecuentes | Formato: los licenciatarios pueden usar el material «whatever the media or format chosen by the user». Cambios: hay que indicar si se modificó la obra, «for example, if you have taken an excerpt, or cropped a photo»; antes de la 4.0, solo es obligatorio en adaptaciones, «but it is recommended even when not required». Garantías: el licenciante no garantiza «whether she owns the copyright […] or secured other rights such as through the use of model releases if a person's image is used in the work». Terceros: «those rights are not affected by your application of a CC license, and a reuser must seek permission for relevant uses». Irrevocabilidad: «The CC licenses are irrevocable». Software: «We recommend against using Creative Commons licenses for software» |
| CC, buenas prácticas de atribución | Regla TASL (Title, Author, Source, License). Ejemplo de adaptación: «This work, "90fied", is adapted from "…" by Timothy Vollmer, used under CC BY 4.0. "90fied" is licensed under CC BY 4.0 by [Your name here].» |
| Commons, «Photographs of identifiable people» | La licencia libre «only covers the photographer's rights and says nothing about the subject»; publicar a una persona identificable en un lugar privado «usually requires consent» |
| Commons, «YouTube files» | La revisión sirve «to permanently document that the video really was available under that license»; «Some YouTube channels may upload videos they don't have the rights to and then incorrectly license those videos under CC BY» |
| CDC, «Use of Agency Materials» | La mayor parte «is in the public domain, and may be freely used or reproduced without obtaining copyright permission», salvo material hecho por contratistas o beneficiarios de fondos («grantees»), con licencia de terceros, o de gobiernos estatales y locales. Cuatro condiciones para usar su contenido de dominio público: atribución («Source: CDC»), un descargo de que el uso «does not imply endorsement by CDC, ATSDR, HHS or the United States Government», mostrado «prominently and unambiguously», «You may not change the substantive content of the materials» y «You must state that the material is otherwise available on the agency website for no charge». Además: «U.S. federal copyright laws may not protect U.S. government works outside the United States», pero la obra «may still be protected under the copyright laws of other countries». Los logos requieren permiso escrito |
| CDC Stacks, «Growing Stronger» | Autores: Seguin, Epping, Buchner, Bloch y Nelson; autores institucionales, entre ellos una escuela de Tufts University y el CDC; financiamiento «Cooperative Agreement»; derechos: «Public Domain» |
| Apache-2.0 (definiciones) | «"Source" form shall mean the preferred form for making modifications, including but not limited to software source code, documentation source…»; «"Work" shall mean the work of authorship, whether in Source or Object form, made available under the License» |
| Apache-2.0, §5 | Toda contribución enviada intencionalmente para incluirla en la obra queda bajo esta licencia, «Unless You explicitly state otherwise» |
| Apache-2.0, §7 y §8 | Se entrega «on an "AS IS" BASIS»; ningún contribuyente responde por daños «unless required by applicable law (such as deliberate and grossly negligent acts)» |

**Sin verificar en esta tarea** (por eso no se citan artículos): la existencia, el contenido y la jurisprudencia de un «derecho a la propia imagen» en Chile fuera de la Constitución; los tratados que Chile ratificó en materia de derecho de autor (Berna u otros) y su efecto sobre obras del gobierno de EE. UU.; si la culpa grave equivale al dolo en materia civil; la Ley 19.496 (consumidor) aplicada a un servicio gratuito; los términos de servicio de YouTube (los resume la investigación, no los releí); la fecha del cambio de YouTube de CC BY 3.0 a 4.0.

---

## 1. Dos poses de Everkinetic alternadas

**Dictamen: apto con cambios. Pendiente de revisión humana.**

### Hechos

- `everkinetic/data` declara CC BY-SA 4.0. Cada ejercicio tiene dos archivos separados, `NNNN-relaxation` y `NNNN-tension`, en SVG y PNG. El último commit de `master` es `6f3ce86…` (2022-02-20).
- Se abrió una muestra (`dist/png/0001-relaxation.png`, 646 × 704, escala de grises): es un **dibujo de líneas en blanco y negro**, no una foto, y **no muestra la cara**. El trazo es de alto contraste, compatible con el calco de una fotografía. Esto último es una observación sin confirmar, que no cambia la conclusión pero refuerza el supuesto S2 (procedencia) del dictamen de la ficha.
- La CC BY-SA 4.0 llama material adaptado al que está «translated, altered, arranged, transformed, or otherwise modified in a manner requiring permission» (§1(a)). La regla de sincronización en el tiempo solo se aplica a obras musicales, interpretaciones y grabaciones sonoras (§1(a)). La licencia autoriza compartir el material «in whole or in part» (§2(a)(1)).
- En Chile, el autor puede oponerse a «toda deformación, mutilación, u otra modificación» (Ley 17.336, art. 14 N° 2), y esos derechos son inalienables (art. 16). La CC BY-SA 4.0 no licencia los derechos morales; el licenciante solo renuncia a ellos «to the limited extent necessary» (§2(b)(1)).

### Interpretación

1. **Mostrar los dos archivos sin modificar, uno después del otro, probablemente no es adaptación.** El código decide cuándo mostrar cada imagen, pero ninguna imagen cambia. Además, el par posición inicial y posición final es el uso para el que el autor dibujó las dos poses. Se parece más a una presentación, o a la «Collection» de la 3.0, que a una transformación. «Arranged» en §1(a) exige un arreglo que requiera permiso según el derecho de autor; un orden de exhibición de imágenes completas es difícil de calificar así.
2. **Zona gris: el fundido.** Con un fundido cruzado, las dos poses se superponen durante la transición. Es un efecto de pantalla que no produce un archivo nuevo, pero alguien podría verlo como «otra modificación». Recomiendo un **cambio por corte o un fundido breve**, sin interpolar poses intermedias. Esto lo decide `ux`.
3. **Sí es adaptación**, y queda bajo BY-SA 4.0: un archivo animado precompuesto con las dos poses (GIF, WebP animado, WebM), un «morphing» o interpolación de poses intermedias, recolorear, recortar, vectorizar o agregar flechas o resaltes. El dictamen de la ficha ya no admite recolorear, recortar ni superponer en esta fase, y eso sigue igual.
4. **Por prudencia, se trata como si fuera adaptación, porque cuesta casi nada.** Las poses ya se distribuyen bajo BY-SA 4.0. Basta con agregar «se muestran alternadas» a la línea de cambios. Así se cubre la lectura más estricta sin cambiar el diseño.
5. **Share-alike y el código.** La alternancia vive en el código (CSS o JS), que no contiene ni transforma las imágenes. El share-alike solo alcanza al material adaptado (dictamen de la ficha, punto 4.3) y **no se extiende al código Apache-2.0**. Esto se mantiene aunque las poses se consideren adaptadas: lo adaptado serían las imágenes tal como se muestran, no el programa.
6. **Carpeta de assets BY-SA en un repositorio Apache-2.0.** La conclusión del dictamen de la ficha (punto 4.3) sigue valiendo:
   - **Preferencia:** las poses quedan **fuera de git**, se descargan al compilar con commit fijo y `sha256` (D-FV-12) y se sirven en una carpeta propia, por ejemplo `/exercise-media/everkinetic/`. Esa carpeta lleva un aviso de licencia `LICENSE.txt` generado por el script, que dice: autor, fuente con commit, CC BY-SA 4.0 con URL, que **no** están bajo Apache-2.0 y dónde están los cambios por archivo.
   - **Si `arquitecto` decide versionarlas en git** (no lo recomiendo), la carpeta necesita su propio `LICENSE` (texto o URI de CC BY-SA 4.0) y un `README` que diga que está excluida de Apache-2.0, y `NOTICE.md` debe nombrarla. El retiro ante un reclamo ya no borraría la copia del historial público. Esa es la razón principal para preferir que queden fuera de git.
   - Ni la app, ni `NOTICE.md`, ni el README deben describir las poses como Apache-2.0.
7. **Derecho moral.** Alternar las poses no las deforma ni las mutila. El riesgo frente al art. 14 N° 2 es bajo mientras no se recorte ni se recoloree.

### Para el abogado/a

- Confirmar si en Chile la exhibición secuencial de dos imágenes completas puede considerarse «variación, adaptación o transformación».
- Confirmar el alcance de la renuncia a derechos morales de la §2(b)(1) frente al art. 16 de la Ley 17.336 (inalienabilidad).

---

## 2. Recomprimir o recortar clips: CC BY, dominio público y CC BY-SA

**Dictamen: apto con cambios para recomprimir, cambiar de formato, quitar el audio y recortar en el tiempo, siempre que se declare. No apto para editar el contenido (superponer texto, flechas o marcas, cambiar la velocidad para «corregir» la técnica, unir clips de autores distintos en un solo archivo, recortar el encuadre de forma que cambie lo que se ve). Pendiente de revisión humana.**

### Hechos por licencia

| Licencia | Recomprimir, cambiar formato o resolución | Recortar en el tiempo (extracto) | Qué hay que mostrar |
|---|---|---|---|
| CC BY 3.0 | Permitido «whatever the media or format» (preguntas frecuentes de CC) | Puede ser adaptación (§1: «any form recognizably derived»). Permitida si se identifica el cambio (§3(b)) | Autor; **título** si se indicó; URI del licenciante si es razonable; avisos de copyright; en una adaptación, un crédito que identifique el uso de la obra (§4(b)); sin sugerir respaldo |
| CC BY 4.0 | Modificación técnica: «never produces Adapted Material» (§2(a)(4)) | Permitido compartir «in whole or in part». Hay que indicar el cambio (§3(a)(1)(B); las preguntas frecuentes ponen «taken an excerpt» como ejemplo) | Creador, aviso de copyright si existe, licencia con URI, URI del material si es razonable, **indicar los cambios y conservar los anteriores** (§3(a)(1)) |
| CC BY-SA 4.0 | Igual que BY 4.0 | Igual que BY 4.0. Si el resultado es material adaptado, se comparte bajo BY-SA 4.0 o compatible | Igual que BY 4.0, más que la versión modificada se distribuye bajo la misma licencia |
| CC BY-SA 3.0 | Igual que BY 3.0 | Igual que BY 3.0. Una adaptación va bajo la misma licencia o una posterior con los mismos elementos (§4(b)(ii)) | Igual que BY 3.0 |
| Dominio público del CDC | Sin licencia que cumplir en EE. UU. | Ídem | El CDC pide: «Source: CDC», un descargo de respaldo visible, no cambiar el «substantive content» y decir que el material está disponible gratis en el sitio de la agencia |

Hechos sobre las re-subidas:

- **FitnessScape (CC BY 3.0).** El clip `Squat - exercise demonstration video.webm` (564 942 bytes, subido el 2025-03-19) es un recorte de un vídeo de YouTube («Half Rack Workout», id `0I6q9NqK9tM`) con la plantilla `{{YouTube CC-BY|FitnessScape}}`. El vídeo completo del que salen los nueve recortes, `Half rack resistance exercise workout.webm`, tiene `{{LicenseReview}}` y está en la categoría oculta **«License review needed (video)»**: ningún revisor de Commons ha confirmado todavía que el vídeo de YouTube tuviera esa licencia. Su descripción es el texto promocional de un producto (un rack de una marca) de una tienda.
- Commons advierte que algunos canales suben vídeos sin derechos y los licencian mal («license laundering»), y que la revisión sirve para documentar de forma permanente que el vídeo tenía esa licencia.
- La ayuda de YouTube enlaza hoy a CC BY 4.0 y dice que solo se puede marcar contenido que el creador pueda licenciar. No da la fecha del cambio de versión. La fecha del 31-07-2025 que cita la investigación viene de Commons y **no se verificó en una fuente de YouTube**.
- La CC BY 3.0 es perpetua y un cambio posterior de licencia no la retira (§7(b)). Las preguntas frecuentes de CC dicen que las licencias son irrevocables.
- Todas las licencias CC se ofrecen «as-is», sin garantía de titularidad ni de no infracción (BY 3.0 §5; BY 4.0 §5). Las preguntas frecuentes lo explican: el licenciante no garantiza que sea dueño de la obra ni que tenga autorizaciones de las personas que aparecen.
- **CDC (dominio público).** `Squat-CDC strength training for older adults.gif` (18 407 bytes, subido el 2012-08-11) tiene `{{PD-USGov-HHS-CDC}}`. La plantilla limita el dominio público a **EE. UU.**. El CDC dice que sus obras pueden estar protegidas en otros países y excluye lo hecho por beneficiarios de fondos. «Growing Stronger» fue hecho por autores de Tufts University y del CDC, con un «Cooperative Agreement», y CDC Stacks lo marca «Public Domain».

### Interpretación

1. **Recomprimir, cambiar a WebM o MP4, bajar la resolución, quitar el audio y recortar en el tiempo están permitidos** por las cuatro licencias CC y no chocan con lo que pide el CDC (no cambian el «substantive content»). En CC 4.0 recomprimir no es adaptación; recortar probablemente tampoco, porque se comparte «in part». En CC 3.0, un recorte podría ser adaptación, y la licencia la permite si se identifica el cambio. **Regla práctica para todas: indicar siempre los cambios**, y además conservar los cambios previos (por ejemplo, el recorte que ya hizo quien subió el archivo a Commons).
2. **Cadena de cambios en las re-subidas.** Un recorte de FitnessScape en Commons ya es una modificación hecha por un tercero. La atribución tiene que reflejar las dos capas: el vídeo original de FitnessScape, el recorte de Commons y lo que haga Buffalo Gym.
3. **Validez de las re-subidas de YouTube a Commons.** Commons no es el licenciante. La licencia vale solo si el canal era titular y si marcó el vídeo con CC BY cuando se descargó. Si eso consta, la licencia no se pierde aunque el canal la cambie después. Si no consta, la licencia CC no protege a Buffalo Gym frente al verdadero titular. Por eso, para cada clip de origen YouTube:
   - se exige una **revisión de licencia aprobada en Commons** (plantilla `LicenseReview` con resultado positivo; no la categoría «License review needed»), **o** una copia archivada del vídeo de YouTube que muestre la licencia CC BY (por ejemplo, en archive.org) con su fecha, guardada en el registro del clip;
   - mientras falte, el clip queda **en espera**. Hoy es el caso de los **nueve recortes de FitnessScape**, porque su vídeo de origen está pendiente de revisión;
   - además, conviene confirmar que el canal es dueño del vídeo. Es un vídeo promocional de un producto de otra marca, y puede haberlo producido el fabricante. Es una señal de riesgo, no una prueba.
4. **Re-subidas de material de terceros que no son de YouTube** (un usuario de Commons sube algo que no es suyo): solo se aceptan si la página de Commons tiene un permiso verificable (VRT/OTRS) o el autor es quien subió el archivo («Own work» creíble). Si no, no se usan.
5. **Dominio público del CDC.** El riesgo es bajo, con dos salvedades:
   - **Fuera de EE. UU.** El CDC mismo advierte que la obra puede estar protegida en otros países, y la Ley 17.336 protege a autores extranjeros según los tratados (art. 2°). Si estuviera protegida en Chile, el uso seguiría siendo muy defendible: es una obra que el CDC ofrece para reutilizar, se cita y no se altera. Pero eso ya no sería dominio público en sentido estricto. Debe decirlo el abogado/a.
   - **Coautoría de Tufts.** El CDC excluye lo hecho por beneficiarios de fondos. «Growing Stronger» tiene autores de Tufts y un acuerdo de cooperación, pero el repositorio del CDC lo marca «Public Domain». Esa declaración del propio organismo pesa a favor, pero no hay certeza sobre quién hizo las fotos de los GIF.
   - Para cumplir las condiciones del CDC: «Fuente: CDC», el descargo de respaldo visible, no alterar el contenido sustantivo (recortar o recomprimir no lo altera; agregar texto que cambie el sentido sí podría) y decir que está disponible gratis en el sitio del CDC, con enlace a una página que exista (CDC Stacks, si la página original ya no existe). No usar el logo del CDC.
6. **CC BY-SA (por ejemplo, Wensceslao o wger):** igual que CC BY, y además la versión recomprimida o recortada se publica bajo CC BY-SA. No se puede cifrar ni ofuscar el archivo para impedir el ejercicio de la licencia (CC 3.0 §4(a); dictamen de la ficha, punto 4.3). Los nombres con hash y la caché del service worker no cuentan como restricción.
7. **Dónde viven los clips.** Lo mismo que las poses (§1, punto 6): fuera de git, descargados en la compilación con `sha256` del original y del resultado, en una carpeta propia con su aviso de licencia. La recompresión en la CI la decide `arquitecto`.

### Para el abogado/a

- Si las obras del gobierno federal de EE. UU. están protegidas en Chile (art. 2°, Ley 17.336, y los tratados que correspondan, **sin verificar**).
- Si un recorte en el tiempo es «variación» que requiere autorización en Chile (art. 18 letra c, citado en el dictamen de la ficha) y si la CC BY 3.0 la cubre en estos términos.
- Qué evidencia basta para acreditar la licencia de un vídeo de YouTube que hoy podría haber cambiado.

---

## 3. Personas reales en los clips: derechos de imagen y datos personales

**Dictamen: apto con condiciones. Pendiente de revisión humana.** Ningún clip con una persona identificable entra sin pasar los controles 13 a 17 del §8.

### Hechos

- La Constitución protege «la vida privada y […] la honra de la persona» y «sus datos personales» (art. 19 N° 4).
- La Ley 17.336 **no tiene** una regla sobre el retrato o la propia imagen de la persona fotografiada (no hay resultados para «retrato» en el texto vigente). Protege las fotografías y las obras cinematográficas como obras (art. 3° N° 7 y 8). Quien demuestra un ejercicio difícilmente es «artista, intérprete o ejecutante», que la ley define como quien interpreta «una obra literaria o artística o expresiones del folklore» (art. 5° letra j).
- Las licencias CC no licencian los derechos de imagen, de privacidad ni de personalidad. El licenciante solo renuncia a los suyos (§2(b)(1) de las 4.0). Los de terceros siguen intactos y quien reutiliza debe pedir permiso si corresponde (preguntas frecuentes de CC). Commons: la licencia «only covers the photographer's rights and says nothing about the subject»; en lugares privados, publicar a una persona identificable «usually requires consent». La guía no tiene fila para Chile.
- **Ley 19.628 (hoy):** dato personal es la información sobre personas naturales «identificadas o identificables» (art. 2° f). La ley regula el tratamiento «en registros o bancos de datos» (art. 1°), que define como un conjunto organizado que permite relacionar los datos (art. 2° m). Las excepciones al consentimiento por fuente accesible al público se limitan a datos económicos, financieros, bancarios o comerciales y a ciertos listados (art. 4°).
- **Ley 21.719 (desde el 15-10-2027):** se aplica a «todo tratamiento» (nuevo art. 1°). La identificabilidad incluye «elementos propios de la identidad física» (art. 2° f). Que los datos vengan de una fuente de acceso público no excluye la ley (art. 2° i). El interés legítimo es una base sin consentimiento si no afecta los derechos del titular (art. 13 d). Los datos biométricos exigen un «tratamiento técnico específico» que permita identificar de forma única (art. 16 ter).

### Interpretación

1. **Una persona reconocible en un clip es un dato personal.** Mostrar el clip en la app es «utilizarlos en cualquier otra forma» o «comunicar». Es decir, es tratamiento.
2. **Hoy (Ley 19.628):** un conjunto de clips de demostración no se organiza para relacionar datos de personas. Es dudoso que sea un «registro o banco de datos» (art. 1° y 2° m). Si no lo es, la Ley 19.628 probablemente no alcanza este uso. Si un tribunal entendiera lo contrario, haría falta consentimiento, y no hay una excepción clara en el art. 4°. **Riesgo bajo, pero no nulo.**
3. **Desde el 15-10-2027 (Ley 21.719):** el ámbito es más amplio («todo tratamiento») y la fuente pública no exime. La base más plausible es el **interés legítimo** (art. 13 d): mostrar cómo se hace un ejercicio, con un clip que su protagonista grabó o aceptó para publicarlo con licencia abierta. Esa base cae si se afectan sus derechos, por ejemplo si se lo expone de forma negativa o se ignora su pedido de retiro. Mostrar un vídeo **no** es un tratamiento biométrico (art. 16 ter): no hay un procesamiento técnico para identificar. No hay que hacer reconocimiento facial, etiquetado de nombres ni nada parecido.
4. **Derecho a la propia imagen y honra.** No está en la Ley 17.336. Su base sería el art. 19 N° 4 y la jurisprudencia (**sin verificar**). El mayor riesgo práctico no es mostrar el clip, sino **usar a una persona real para ilustrar lo que se hace mal**. Un clip de alguien real nunca se rotula como «error», «mala técnica» ni nada que lo ridiculice. Eso además podría chocar con la cláusula de honra de la CC BY 3.0 (§4(c)) y con el art. 14 N° 2 de la Ley 17.336.
5. **Criterios de selección que bajan el riesgo** (pasan al checklist):
   - preferir clips donde la cara no se ve o no se reconoce, luego producciones institucionales o profesionales (CDC, una tienda que graba a su propio modelo) y al final grabaciones de aficionados;
   - nada de menores, terceros reconocibles en el fondo ni lugares privados identificables (una casa), salvo que quien sube sea claramente la persona filmada;
   - nada de contexto sensible (rehabilitación, lesión, cuerpo expuesto más allá de la ropa deportiva habitual);
   - no agregar nombres ni descripciones de la persona; en el crédito va el autor de la obra, no la persona filmada, salvo que coincidan y figure así;
   - **retiro rápido** ante el pedido de una persona que aparece en un clip, aunque la licencia del autor sea válida. Usar el mismo procedimiento de retiro del ADR 0014 y el canal de reclamos de Créditos.
6. **Usuarios de la app.** Los clips son contenido estático del mismo origen. No se envía nada a terceros al verlos (NF-23) y no se registran datos de quien mira. **No cambia el aviso de privacidad**, salvo que se agregue un enlace externo (estado «Enlace externo» de `ux`). Al tocarlo se sale de la app y aplica la política del sitio de destino; el aviso de privacidad debería mencionarlo en una línea si ese estado llega a usarse.
7. **Everkinetic:** son dibujos sin rasgos faciales en la muestra. El riesgo de datos personales es despreciable.

### Para el abogado/a

- Si la colección de clips cae bajo el art. 1° de la Ley 19.628 y qué base de licitud corresponde hoy.
- Alcance del derecho a la propia imagen en Chile (art. 19 N° 4 y jurisprudencia) cuando una persona aparece en un vídeo publicado por otro con licencia abierta.
- Si el interés legítimo (art. 13 d, Ley 21.719) basta para estos clips desde el 15-10-2027 y si el dueño de la app es «responsable» en ese escenario, en relación con la exclusión de las actividades personales (punto A-01 de la [revisión](revision-humana.md)).

---

## 4. Atribución visible: hoja, Créditos, carpeta servida y `NOTICE.md`

**Dictamen: apto con cambios. Pendiente de revisión humana.** Los textos de `ux` `execution.credit.own` («Animación propia de Buffalo Gym.») y `execution.credit.clip` («Vídeo de {autor}, licencia {licencia}.») **no bastan**:

- `credit.own` **no se puede usar para las poses de Everkinetic**, que no son propias.
- Si alguna vez se usa una animación hecha por un agente, debe decir que la hizo un asistente de IA, como pide el dictamen de la ficha para el mapa.
- `credit.clip` no tiene título (lo exige CC BY 3.0), fuente, enlace a la licencia ni cambios (lo exigen CC 4.0 y CC 3.0 en adaptaciones), ni el descargo del CDC.

### 4.1 Línea de crédito en la hoja «Cómo se hace»

- **Dónde:** bajo los controles de la pestaña «Ejecución» (como en la maqueta), siempre visible mientras se ve la demostración, en letra pequeña pero con el contraste de `muted`. En escritorio va bajo el escenario.
- **Enlaces:** «Fuente» (página de origen: Commons, CDC Stacks o `everkinetic/data`) y «Licencia» (URL del texto legal). Sin conexión, los enlaces muestran la URL aunque no abran. Eso es razonable según el medio (CC 4.0 §3(a)(2)).
- **Sin conexión:** el texto sale del manifiesto incluido en el bundle, no de una petición de red (CA-105).
- Formato TASL (título, autor, fuente, licencia) más los cambios.

Claves propuestas (`redactor-ux` puede ajustar el tono, no el contenido):

| Clave | Texto | Cuándo |
|---|---|---|
| `execution.credit.poses` | Ilustraciones: Everkinetic · «{titulo}» · CC BY-SA 4.0 · Se muestran alternadas{cambios} | Poses de Everkinetic. `{cambios}` agrega, por ejemplo, «; reescaladas y convertidas a WebP» |
| `execution.credit.by` | Vídeo: {autor} · «{titulo}» · {licencia} · {cambios} | CC BY 3.0 o 4.0 |
| `execution.credit.by.chain` | Vídeo: {autor} · «{titulo}» · {licencia} · Recorte publicado en Wikimedia Commons; {cambios} | Clip que ya era un recorte de otro (por ejemplo, de YouTube) |
| `execution.credit.bysa` | Vídeo: {autor} · «{titulo}» · {licencia} · {cambios}. La versión modificada tiene la misma licencia. | CC BY-SA |
| `execution.credit.cdc` | Fuente: CDC, «Growing Stronger». Dominio público en EE. UU., disponible gratis en el sitio del CDC. {cambios}. Su uso no implica respaldo del CDC ni del Gobierno de EE. UU. | Clips del CDC |
| `execution.credit.links` | Fuente · Licencia | Enlaces junto a la línea (en `cdc`, solo «Fuente») |
| `execution.credit.ai` | Animación hecha para Buffalo Gym con un asistente de IA. Licencia Apache-2.0. | Solo si algún día se usa una animación propia hecha por un agente (reemplaza a `execution.credit.own`) |

Valores de `{cambios}` (del manifiesto; siempre en lenguaje simple): «Sin cambios», «Recortado ({inicio}–{fin} s)», «Recomprimido a WebM y MP4», «Sin audio», «Reescalado a {ancho} px». Se unen con «; ». Si no cabe en 360 px, se acorta a «Recortado y recomprimido» y el detalle queda en Créditos. Las preguntas frecuentes de CC admiten no anotar cambios triviales, pero no conviene omitir el recorte.

### 4.2 Pantalla «Créditos»

Una sección «Demostraciones de ejercicios» con una entrada **por fuente** y, dentro, la lista de clips o poses con su línea completa, generada desde el manifiesto:

| Clave | Texto |
|---|---|
| `credits.demos.title` | Demostraciones de ejercicios |
| `credits.demos.intro` | Las ilustraciones y los vídeos cortos de las demostraciones son de terceros y conservan su licencia. No están bajo la licencia del código de Buffalo Gym. |
| `credits.demos.everkinetic` | Ilustraciones de Everkinetic (everkinetic.com), CC BY-SA 4.0. Se muestran alternadas; algunas se reescalaron o cambiaron de formato. |
| `credits.demos.clips` | Vídeos de varios autores, cada uno con su licencia. Se recortaron, se recomprimieron y se les quitó el audio; cada uno indica sus cambios. |
| `credits.demos.cdc` | Algunos vídeos son del CDC de EE. UU. («Growing Stronger»), de dominio público en EE. UU. Su uso no implica respaldo del CDC ni del Gobierno de EE. UU. |
| `credits.demos.people` | Si apareces en un vídeo o tienes derechos sobre uno y quieres que lo retiremos, escríbenos a {contacto}. |
| `credits.demos.endorse` | Ningún autor ni institución citada patrocina ni respalda Buffalo Gym. |

`{contacto}` sigue la decisión D-L01 y D-L02: no se publica en git y se completa en el despliegue.

### 4.3 Aviso dentro de la carpeta servida

El script de descarga genera `/exercise-media/LICENSES.txt` (o uno por subcarpeta). Para cada archivo activo incluye: archivo, ejercicio, autor, título, URL de origen, licencia y su URL, cambios, `sha256` y fecha de consulta. Además declara que ese contenido **no** está bajo Apache-2.0. Es el equivalente, dentro del build, de «include the text of, or the URI or hyperlink to, this Public License» y sirve para quien copia la carpeta sin la app.

### 4.4 Texto propuesto para `NOTICE.md`

Lo agrega `documentador` cuando exista el primer clip o pose activo. Se suma a la sección de Everkinetic del dictamen de la ficha (punto 4.5), que se amplía con la línea «se muestran alternadas».

```markdown
## Demostraciones de ejercicios («Ver ejecución»)

Estos archivos **no** están bajo Apache-2.0 y **no** están en este repositorio. Conservan la licencia de su autor.

- **Qué es:** dos poses por ejercicio de Everkinetic que la app muestra alternadas, y un número reducido de vídeos cortos de demostración de terceros, recortados y recomprimidos sin audio.
- **Fuentes y licencias:** Everkinetic (CC BY-SA 4.0, https://github.com/everkinetic/data, commit `<COMMIT>`); vídeos de Wikimedia Commons bajo CC BY 3.0, CC BY 4.0 o CC BY-SA, cada uno con su autor, título y página de origen; vídeos del CDC de EE. UU. («Growing Stronger»), de dominio público en EE. UU. y disponibles gratis en el sitio del CDC.
- **Cambios:** cada archivo indica sus cambios (recorte, recompresión, cambio de formato, sin audio, reescalado) o «Sin cambios». Las versiones modificadas de material CC BY-SA se distribuyen bajo la misma licencia.
- **Detalle por archivo:** `<RUTA DEL MANIFIESTO>` en el repositorio; en la app, en cada demostración y en «Créditos»; en el build, en `/exercise-media/LICENSES.txt`.
- **Cómo llegan a la app:** se descargan y procesan al compilar. Si compilas tu propia copia con estos archivos, también los distribuyes y debes cumplir sus licencias.
- Ningún autor ni institución citada patrocina ni respalda Buffalo Gym. El uso del material del CDC no implica respaldo del CDC ni del Gobierno de EE. UU.
- Las licencias de estos archivos cubren los derechos de autor, no los derechos de imagen de las personas que aparecen. Si apareces en un vídeo o eres titular de derechos y quieres que se retire, escribe a `<MEDIO DE CONTACTO>`: se retira según el procedimiento del ADR 0014.
```

---

## 5. Licencia de los consejos de técnica (Q5)

**Dictamen: apto. Recomendación: Apache-2.0. Pendiente de revisión humana.**

### Hechos

- Apache-2.0 define la obra («Work») como «the work of authorship […] made available under the License», y la forma fuente incluye «documentation source». No se limita a programas.
- Creative Commons desaconseja sus licencias **para software**. No desaconseja que un texto vaya bajo una licencia de software.
- Apache-2.0 §5: lo que alguien envía para incluirlo en la obra queda bajo Apache-2.0, salvo que diga lo contrario.
- CA-99 exige consejos «escritos para Buffalo Gym (no copiados ni parafraseados […] de ninguna otra fuente)». La investigación señala que Wikipedia es CC BY-SA 4.0 y que NSCA, ExRx y NHS están protegidos.

### Interpretación y opciones

| Opción | Ventajas | Desventajas |
|---|---|---|
| **A. Apache-2.0 (recomendada)** | Una sola licencia en el repositorio; coherente con `credits.tips` del dictamen de la ficha; `NOTICE.md` ya existe; permite reutilizar con aviso | Pensada para software (cláusula de patentes que aquí no aplica); la atribución es menos clara para un lector de textos |
| B. CC BY 4.0 solo para `catalog/own/tecnica.csv` (y los textos de técnica) | Más natural para prosa; atribución clara | Dos licencias propias en el repositorio; necesita `LICENSE` en la carpeta y aclararlo en el README y en `NOTICE.md` |
| C. CC0 | Máxima reutilización | Renuncia a la atribución; no aporta nada al proyecto |

Condiciones, con cualquier opción:

1. Mantener la formulación del dictamen de la ficha: «en la medida en que existan derechos». Los textos escritos por un asistente de IA pueden no tener protección en Chile. Lo que una persona corrija o reescriba sí tiene autor humano.
2. **Nada de texto de Wikipedia/Wikibooks (BY-SA), NSCA, ExRx ni NHS**, ni siquiera parafraseado de cerca. Si se reutilizara texto BY-SA, ese texto quedaría bajo BY-SA y no podría ir bajo Apache-2.0 (opción A) ni CC BY (opción B).
3. **Control de originalidad:** la investigación escribió sus pautas de técnica «de memoria» y sin verificarlas línea a línea. Antes de marcar un lote `revisado=si`, quien revisa busca en un buscador 2 o 3 frases literales de cada lote, para descartar coincidencias con fuentes protegidas, y lo anota en el registro del lote.
4. **Si revisa una persona externa** (entrenador, kinesiólogo) y escribe o reescribe textos: debe aceptar por escrito que su aporte se publica bajo la licencia elegida (Apache-2.0 §5 lo presume, pero conviene que conste), y su nombre no se publica en git sin su consentimiento (D-FV-L04 del dictamen de la ficha).
5. La licencia del texto no cambia la responsabilidad por su contenido (§6).

---

## 6. Responsabilidad por los consejos y las demostraciones, y aviso mínimo

**Dictamen: apto con cambios. Pendiente de revisión humana.**

### Hechos

- Código Civil: quien comete un delito o cuasidelito que daña a otro debe indemnizar (art. 2314). Todo daño imputable a malicia o negligencia debe repararse (art. 2329). La indemnización se reduce si la víctima «se expuso a él imprudentemente» (art. 2330). En los contratos que solo son útiles al acreedor, el deudor responde solo de culpa lata (art. 1547). La condonación del dolo futuro no vale (art. 1465).
- Apache-2.0 §7 y §8 excluyen garantías y responsabilidad frente a **quien reutiliza el repositorio**, «unless required by applicable law (such as deliberate and grossly negligent acts)».
- Los términos (`1.0-borrador`) ya dicen, en el §7, que Buffalo Gym no es un servicio médico ni de entrenamiento profesional y, en el §9, que el dueño no responde por lesiones derivadas de cómo se entrena, «en la medida en que la ley lo permita». El §7 todavía dice: «El catálogo de ejercicios solo trae nombres y datos de referencia».

### Interpretación

1. **La responsabilidad no se elimina con un aviso; se reduce.** Una exención no cubre el dolo (art. 1465) y probablemente tampoco la culpa grave (**sin verificar**). Lo que más baja el riesgo es: (a) contenido conservador y revisado por una persona, (b) un aviso que se lee **antes** de seguir el consejo o el vídeo y (c) la conducta de la víctima (art. 2330).
2. **Calificar la relación** con los 10 invitados (contrato gratuito útil solo para el usuario, en cuyo caso aplicaría el art. 1547, o responsabilidad extracontractual) es una pregunta para el abogado/a. No cambia lo que hay que hacer.
3. **Los clips agregan un riesgo que el texto no tiene:** muestran una técnica concreta, con una carga y un entorno concretos. Un clip con técnica dudosa (sin soportes ni ayudante en un press de banca, por ejemplo) contradice los consejos y el aviso. Por eso:
   - cada clip lleva una **revisión técnica humana** propia, como los consejos (`revisado=si`), con fecha y rol, sin nombre en git;
   - en los ejercicios de riesgo **R1 a R7** de la investigación de consejos (bisagra pesada, barra sobre el cuerpo, barra sobre la cara, sobre la cabeza, posiciones forzadas, balísticos, peso corporal avanzado), el clip **solo se publica** si lo revisa una persona con formación (Q1 de la investigación). Si no la hay, el ejercicio se queda con las poses o solo con el mapa y los consejos;
   - si el clip y los consejos difieren en algo visible (agarre, profundidad, apoyo), gana la coherencia: se cambia el clip o el texto. Nunca se publica una contradicción;
   - los clips del CDC son de un programa para personas mayores. Pueden mostrar variantes más suaves (por ejemplo, la sentadilla a una silla). No es un problema, pero la línea de crédito o el título deben dejar claro qué variante es.
4. **Quien reutiliza el repositorio:** Apache-2.0 §7 y §8 ya cubren las garantías y la responsabilidad frente a quien copia los textos. Basta con que `NOTICE.md` o el README de `catalog/` digan que los consejos son orientativos y no son consejo profesional.

### Texto del aviso (pendiente de revisión humana)

Se mantiene el del dictamen de la ficha para `ficha.tips.notice` y se agrega uno para la hoja:

| Clave | Texto | Dónde |
|---|---|---|
| `execution.notice` | Demostración y consejos orientativos. No son consejo médico ni reemplazan la guía de un profesional. Si sientes dolor, detente. | Hoja «Cómo se hace»: **visible en la pestaña Ejecución** (bajo el escenario, antes del crédito o junto a él) **y en la pestaña Consejos** (antes de los cuatro bloques). En las secciones fijas o en escritorio, una sola vez, antes de los consejos |
| `execution.notice.short` | Orientativo. No es consejo médico. Si sientes dolor, detente. | Solo si `execution.notice` no cabe a 360 px con zoom de 200 % |
| `execution.notice.variant` | La persona del vídeo puede usar una variante distinta. Guíate por los consejos. | Opcional, solo si `ux` no puede asegurar la coherencia entre el clip y los consejos (punto 3) |

La maqueta de `ux` (§4) pone el aviso solo en la pestaña Consejos. Quien abre la hoja y mira el vídeo puede no ver nunca esa pestaña. Por eso se pide el aviso también en Ejecución.

### Cambios en los términos de uso (los aplica `legal` tras la revisión humana)

- **§7**, segunda viñeta (versión unificada con la del dictamen de la ficha):

  > El catálogo trae nombres de ejercicios, un mapa aproximado de los músculos que trabajan y, en algunos ejercicios, consejos generales de técnica y demostraciones (ilustraciones y vídeos cortos de terceros). Son orientativos: no están adaptados a ti, pueden tener errores, la persona del vídeo puede hacer una variante distinta y no reemplazan la guía de un profesional.

- **§11**, nueva viñeta:

  > Las ilustraciones y los vídeos de las demostraciones son de terceros y conservan la licencia de su autor, que se indica en cada demostración y en Créditos. No quedan bajo la licencia del código. Sus licencias no cubren los derechos de imagen de las personas que aparecen; si apareces en uno y quieres que se retire, escríbenos.

- La versión de los términos sigue la regla D-FV-L03 del dictamen de la ficha.

---

## 7. Clips y fuentes que NO se usan

| Fuente o tipo | Motivo | Estado |
|---|---|---|
| Your Move (ymove.app) en Commons | Tiene `{{delete}}` desde el 2026-11-05: «No indication of CC release on linked source» (verificado en el wikitext). Es además una API comercial | **No usar** |
| `omercotkd/exercises-gifs` y derivados de Kaggle | El propio README dice que no es dueño del contenido (según la investigación) | **No usar** |
| ExerciseDB/AscendAPI, MuscleWiki, Gym visual, Hevy, RepCount, RepDB (GIF) | Propietarias (estudio previo, D-FV-10) | **No usar** |
| Vídeos de YouTube **sin** CC BY, o descargados de YouTube para autoalojarlos | Sin licencia; los términos de YouTube prohíben descargar salvo autorización (según la investigación; **no releído**) | **No usar** |
| Cualquier archivo de Commons con `{{delete}}`, `{{No permission since}}`, `{{No source since}}`, `{{Copyvio}}` o una revisión de licencia fallida, o que esté en «Commons:Questionable YouTube videos» | Licencia dudosa o rechazada | **No usar** |
| Archivos con la revisión de licencia **pendiente** (por ejemplo, los 9 recortes de FitnessScape, cuyo vídeo de origen está en «License review needed (video)») | Falta la prueba de la licencia de origen | **En espera** hasta que la revisión se apruebe o haya una copia archivada con la licencia (§2, punto 3) |
| Colossus Fitness (CC BY 3.0 «pendiente de revisión», tutorial largo con audio) | Revisión pendiente y audio (según la investigación) | **En espera** |
| Licencias NC (no comercial) o ND (sin derivadas) | NC es ambigua en una app pública; ND choca con el recorte | **No usar** |
| Archivos solo bajo GFDL | Exige incluir el texto completo de la GFDL; poco práctico en una app. Si hay licencia dual (como `Pullup.gif`, CC BY-SA 3.0 y GFDL según la investigación), se elige la CC | **No usar** solo GFDL |
| Clips **con audio** (música, voz) | Suman derechos sobre la música y la voz; la hoja no tiene audio | **No usar**, salvo que se quite el audio y el audio no sea parte esencial de la obra |
| Clips con **menores**, terceros reconocibles en el fondo, lugares privados identificables o contexto sensible | Datos personales e imagen (§3) | **No usar** |
| Clips con **logos o marcas destacadas** o que promocionan un producto | Pueden sugerir respaldo; la licencia no cubre marcas (CC 4.0 §2(b)(2)) | Usar solo si el recorte evita la marca; si no, **no usar** |
| Clips con **técnica insegura** o que contradicen los consejos | Responsabilidad (§6) | **No usar** |
| Clips de personas reales para ilustrar **errores** | Honra e imagen (§3) | **No usar** |
| NIA Go4Life | Términos actuales sin verificar (según la investigación) | **En espera** |
| Lottie/LottieFiles | Licencia propia («mismos términos»), no CC; no evaluada por `legal` | **En espera** |
| Vídeos o imágenes **generados por IA** que imiten a una persona real o a una obra concreta | Fuera de D-FV-02; riesgo de imagen y de derivación | **No usar** |
| Enlace externo (estado «Enlace externo» de `ux`) | No es una copia: no hay obligación de licencia. Solo canales oficiales y sin contenido infractor; el aviso de privacidad debe mencionarlo (§3, punto 6). El CDC pide que sus enlaces abran en una ventana nueva | Permitido solo si el usuario lo aprueba; **sin embed** |
| wger (CC BY-SA 4.0, autor «Goulart») | Licencia clara, pero la procedencia y la moderación no están documentadas y aparecen personas reales | **Después**, con el mismo checklist |

---

## 8. Checklist por clip o pose (antes de incluirlo)

Un clip **no entra** al manifiesto si falla **cualquiera** de los controles marcados con «Rechazo». Este checklist complementa CA-106 (registro obligatorio) y el manifiesto del ADR 0014, que `arquitecto` debe ampliar.

### 8.1 Campos del registro

| # | Campo | Cómo se obtiene | Rechazo si… |
|---|---|---|---|
| 1 | `id` y ejercicio (`nameEn` del catálogo) | Catálogo | El ejercicio es de cardio o estiramiento (fuera de alcance) |
| 2 | URL de la **página** del archivo (Commons, CDC Stacks o `everkinetic/data`) | Navegador | No hay página de archivo con licencia (solo un enlace directo al binario) |
| 3 | URL directa del archivo descargado | API de Commons (`imageinfo.url`) | — |
| 4 | Autor tal como figura | `extmetadata.Artist` y wikitext | Falta autor y la licencia no es de dominio público |
| 5 | Título de la obra | Página de origen | Falta en CC 3.0 y no se puede deducir (se usa el nombre del archivo y se anota) |
| 6 | Licencia exacta (nombre y versión) y URL de su texto legal | `extmetadata.LicenseShortName` y `LicenseUrl`; plantilla del wikitext | NC, ND, solo GFDL, «all rights reserved» o desconocida |
| 7 | Estado en Commons: plantillas de borrado, de revisión de licencia y categorías ocultas | `action=raw` y `prop=categories&clshow=hidden` | Hay aviso de borrado, la revisión está pendiente o falló, o está en «Questionable YouTube videos» |
| 8 | Fuente original si es una re-subida (por ejemplo, id de YouTube) y evidencia de su licencia | Wikitext (`From YouTube`), revisión aprobada o copia archivada con fecha | Es una re-subida sin revisión aprobada ni copia archivada |
| 9 | Fecha de consulta (AAAA-MM-DD) | — | — |
| 10 | `sha1` según Commons | `imageinfo.sha1` | No coincide con el `sha1` del archivo descargado |
| 11 | `sha256` del original descargado | `sha256sum` | — |
| 12 | `sha256` del archivo final (recomprimido) y su peso | `sha256sum`, `stat` | Supera el peso por clip que se acuerde (RC-E7) |

### 8.2 Contenido y personas

| # | Control | Rechazo si… |
|---|---|---|
| 13 | ¿Aparece una persona identificable (cara visible, tatuajes, nombre)? | — (se anota; endurece 14 a 17) |
| 14 | ¿Hay menores? | Sí |
| 15 | ¿Hay terceros reconocibles en el fondo o un lugar privado identificable? | Sí, salvo que se recorte fuera del encuadre y en el tiempo sin editar el contenido |
| 16 | ¿El contexto es sensible (lesión, rehabilitación, desnudez parcial)? | Sí |
| 17 | ¿Se usaría para mostrar un error o con un texto negativo sobre la persona? | Sí |
| 18 | ¿Tiene audio? | Sí y no se puede quitar sin perder el sentido |
| 19 | ¿Hay logos o marcas destacadas, o promociona un producto? | Sí y el recorte no lo evita |

### 8.3 Técnica y aprobación

| # | Control | Rechazo si… |
|---|---|---|
| 20 | Revisión técnica humana: coherente con los consejos, técnica segura, sin cargas extremas; fecha y **rol** de quien revisa (sin nombre) | Falta, o el ejercicio es R1 a R7 y no lo revisó una persona con formación (salvo que el dueño acepte el riesgo por escrito) |
| 21 | Cambios hechos (recorte `inicio–fin` en s, resolución, códec, fps, sin audio) y cambios previos de la fuente | No se registran |
| 22 | Línea de crédito generada (§4.1) y revisada a 360 px | No muestra autor, título (CC 3.0), licencia, fuente y cambios; o, en el CDC, falta el descargo |
| 23 | Aprobación de `legal` y revisión humana (rol y fecha del dictamen, sin nombre) | Falta (CA-106) |
| 24 | Procedimiento de retiro probado (el clip se puede desactivar en el manifiesto sin tocar el código) | No existe |

### 8.4 Comandos de ejemplo (para quien prepare el registro; sin datos de usuarios)

```bash
# Metadatos y sha1 de un archivo de Commons (reemplazar <ARCHIVO>)
curl -s -A "buffalo-gym-docs/1.0" \
  "https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=extmetadata|sha1|size|timestamp|url&format=json&titles=File:<ARCHIVO>"
# Plantillas (borrado, revisión de licencia) y categorías ocultas
curl -s -A "buffalo-gym-docs/1.0" "https://commons.wikimedia.org/w/index.php?title=File:<ARCHIVO>&action=raw"
curl -s -A "buffalo-gym-docs/1.0" \
  "https://commons.wikimedia.org/w/api.php?action=query&prop=categories&clshow=hidden&format=json&titles=File:<ARCHIVO>"
# Huellas del original y del resultado
sha1sum original.webm; sha256sum original.webm final.webm
```

---

## Decisiones del dueño

Cada una tiene un valor por defecto que usa este borrador.

| # | Decisión | Por defecto |
|---|---|---|
| D-EJ-L01 | ¿Se aceptan clips con personas reales? (pregunta 1 de la investigación) | Sí, con el checklist del §8 y prioridad para los clips sin cara visible |
| D-EJ-L02 | ¿Las poses y los clips quedan fuera de git (como D-FV-12)? | Sí |
| D-EJ-L03 | ¿Se usan los recortes de FitnessScape mientras su revisión de licencia sigue pendiente? | No; en espera |
| D-EJ-L04 | ¿Se usan los clips del CDC con la incertidumbre de la coautoría de Tufts y de la protección fuera de EE. UU.? | Sí, con el crédito y el descargo del §4 |
| D-EJ-L05 | Licencia de los consejos (Q5) | Apache-2.0 (opción A del §5) |
| D-EJ-L06 | Aviso de la hoja: ¿también en la pestaña Ejecución? | Sí |
| D-EJ-L07 | Clips de los ejercicios R1 a R7 sin una persona con formación que los revise | No se publican; quedan las poses o el mapa |
| D-EJ-L08 | ¿Se permite el estado «Enlace externo»? | No por ahora; si se activa, una línea en el aviso de privacidad |
| D-EJ-L09 | Transición entre poses | Corte o fundido breve, sin interpolación |

## Supuestos

- Las poses de Everkinetic se descargan de `everkinetic/data` (CC BY-SA 4.0), no de Commons, como en el ADR 0014.
- Los clips se sirven desde el mismo origen, sin embeds, sin analítica y sin registrar quién los ve.
- Los clips no tienen audio en la versión final.
- Los 10 usuarios son invitados del dueño y la app no se despliega hoy. Si se publicara abiertamente, este dictamen debe revisarse.
- Solo se revisó una muestra: 5 archivos de Commons por API y wikitext, 1 PNG de Everkinetic y la página de CDC Stacks. Los 20 a 30 clips reales se revisan uno por uno con el §8.
- No se analizó otra jurisdicción que Chile, salvo las condiciones del CDC y de Commons como información de las fuentes.

## Pendientes para otros agentes

`legal` no escribe fuera de `docs/legal/`.

| # | Para | Qué |
|---|---|---|
| P-EJ-1 | `pm` | El alcance contradice D-FV-10 y P-34 («solo Everkinetic, imágenes fijas»): decidir con el usuario si se amplía |
| P-EJ-2 | `arquitecto` | Ampliar el manifiesto del ADR 0014: varios archivos por ejercicio (dos poses, clip, póster), los campos del §8.1 (`title`, `sourcePage`, `upstreamSource`, `licenseEvidence`, `commonsSha1`, `sha256Original`, `sha256Final`, `changes[]`, `personIdentifiable`, `techReview`, `legalApproval` sin nombre), la carpeta `/exercise-media/` fuera de git con `LICENSES.txt` y dónde se hace la recompresión |
| P-EJ-3 | `redactor-ux` y `ux` | Reemplazar `execution.credit.own` y `execution.credit.clip` por las claves del §4.1; agregar `execution.notice` en las dos pestañas (§6); sección de Créditos del §4.2; revisar el ajuste a 360 px; el tipo de transición entre poses (D-EJ-L09) |
| P-EJ-4 | `documentador` | Sección de `NOTICE.md` del §4.4 cuando exista el primer archivo activo |
| P-EJ-5 | `seguridad` | Revisar la descarga en la CI desde Commons y otros orígenes (dominios fijos, tamaño, redirecciones) y el procesamiento de vídeo con `ffmpeg` u otro decodificador sobre archivos no confiables |
| P-EJ-6 | `qa` | Prueba que falle si un clip o pose activo no tiene autor, título, licencia, fuente, cambios o aprobación; y que la línea de crédito se vea sin conexión |
| P-EJ-7 | Dueño o `investigador` | Seguimiento de la revisión de licencia de FitnessScape en Commons; buscar la copia archivada del vídeo de YouTube `0I6q9NqK9tM` |
| P-EJ-8 | `legal` (tras la revisión humana) | Aplicar los cambios del §7 y del §11 de los términos (§6), junto con los del dictamen de la ficha |
| P-EJ-9 | Usuario | Revisión humana de este documento y decisiones D-EJ-L01 a D-EJ-L09 |

No se encontraron instrucciones dirigidas al agente dentro del contenido web consultado.

Borrador: requiere revisión de un abogado humano
