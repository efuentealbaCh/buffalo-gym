BORRADOR. REQUIERE REVISIÓN DE UN ABOGADO HABILITADO EN CHILE. No es asesoría legal.

# Dictamen de `legal` sobre «Ver ejecución»: poses, clips, créditos y consejos

- Estado: **borrador, pendiente de revisión humana**. Ningún punto de este documento vale como aprobación hasta que lo revise un abogado o abogada habilitado en Chile y el dueño lo acepte. Mientras tanto, ningún clip ni pose puede marcarse como aprobado por `legal` en un manifiesto.
- Fecha: 2026-12-12. Autor: agente `legal`. **Actualizado el 2026-12-25** con la sección [Animaciones propias: actualización con la figura v2](#animaciones-propias-actualización-con-la-figura-v2-2026-12-25), que manda sobre AN-1 a AN-8 donde difiera.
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

---

## Animaciones propias (ADR 0016)

> BORRADOR. REQUIERE REVISIÓN DE UN ABOGADO HABILITADO EN CHILE. No es asesoría legal. Esta sección tiene que pasar por revisión humana antes de usarse. Hasta entonces, nada de lo que dice vale como aprobación de `legal`.

- Estado: **borrador, pendiente de revisión humana** (paso AN-L del ADR 0016). Revisado el 2026-12-25 tras la figura v2: ver la [actualización](#animaciones-propias-actualización-con-la-figura-v2-2026-12-25).
- Fecha: 2026-12-12. Autor: agente `legal`.
- Alcance: animaciones de ejecución **propias** del ADR 0016 (`docs/adr/0016-animaciones-propias-por-patron.md`, en estado «Propuesto», todavía no integrado en esta rama). Son una figura vectorial estilizada que un agente de IA escribe como datos (ángulos por articulación en JSON) y como código (motor y componente SVG), sin IA generativa de imágenes y sin calcar material de terceros. Se revisan su D4, su D5, sus riesgos y los puntos de control PC-3 a PC-5.
- Entradas: el ADR 0016 (D1, D4, D5, PC-3 a PC-6 y Riesgos); las secciones 1 a 8 de este dictamen; la [investigación de consejos](../investigacion/consejos-tecnica.md) (§5 y §7); la [investigación de GIF y vídeo](../investigacion/ejecucion-gif-video.md) (opción C); el [dictamen de la ficha](ficha-visual.md) (§2 y §3, autoría por IA del mapa); la [procedencia del mapa](../ux/mapa-muscular/PROCEDENCIA.md); los [términos](terminos-de-uso.md) (§7, §9 y §11); y el [`LICENSE`](../../LICENSE).
- Se lee igual que el resto del documento: **Hechos** (verificados hoy en esta tarea), **Interpretación** (de `legal`, no vinculante) y **Para el abogado/a**.

### Resumen

| # | Pregunta | Respuesta corta (pendiente de revisión humana) | Riesgo |
|---|---|---|---|
| AN-1 | Textos de crédito y declaración de IA | Usar `execution.credit.ai` tal como está para `author: 'ai-assistant'`. No encontré una norma vigente que obligue a declarar la IA, pero conviene hacerlo: «propia» a secas sugiere autoría humana. Decir «hecha con» o «escrita por» un asistente de IA, **no** «generada con IA», porque eso sugiere la IA generativa de imágenes que no se usó. `execution.credit.own` solo vale si una persona escribió o rehízo el patrón. `credits.animations` necesita cambios | Bajo |
| AN-2 | Titularidad y licencia | Apache-2.0, «en la medida en que existan derechos». La Ley 17.336 liga la autoría a personas naturales: lo que decidió solo el agente puede no tener autor protegido, y los ángulos son datos. La licencia no causa daño. El proveedor del asistente cede sus derechos «if any» | Bajo |
| AN-3 | ¿Bastan «sin calcar» y la procedencia? | Sí, como base, si se agregan cuatro cosas: un `PROCEDENCIA.md` propio, una casilla de PR con alcance concreto, aislar a los agentes de las carpetas de medios y una comparación visual humana por ola | Bajo |
| AN-4 | Ejercicios R1 a R7 (76 de los 261 de la tabla del ADR) | En los ejercicios que no son de riesgo, basta la revisión del dueño con la casilla. En R1 a R7 basta **solo con condiciones**: consejos ya revisados, checklist reforzado y aceptación escrita del riesgo. Se recomienda una segunda lectura con formación en R1, R3 y R6. Sin ella, los levantamientos olímpicos y el muscle-up quedan sin animación, y R5 espera la pregunta Q4 | Medio |
| AN-5 | Aviso `execution.notice` | Sí, también con la animación propia y en las dos pestañas. Se agrega una línea opcional sobre la figura esquemática. `execution.notice.variant` no aplica | Bajo |
| AN-6 | Responsabilidad por técnica mal representada | El marco del §6 no cambia. Cambia el origen: ahora la técnica la escribe un modelo sin referencia visual y la publica solo el proyecto. La defensa es la diligencia humana; «lo hizo la IA» no sirve como defensa. Hay mitigaciones y textos nuevos para los términos | Medio |
| AN-7 | Si se congela EJ-2b | Desaparecen los riesgos de los §2 y §3: personas reales, re-subidas de YouTube, CDC, audio y marcas. Quedan los del §1 (Everkinetic, BY-SA) y aparece uno nuevo: que la procedencia de las animaciones se contamine con las poses | Pasa de medio a bajo |
| AN-8 | ¿La figura representa a una persona real? | No, si se cumplen las condiciones del AN-8. No es un dato personal y no hay derecho de imagen en juego | Muy bajo |

### Régimen y fuentes de esta sección (verificado el 2026-12-12)

**El régimen no cambia respecto de la [sección de régimen](#régimen-aplicable-a-la-fecha-verificado-el-2026-12-12).** Lo volví a comprobar en esta tarea:

- La Ley 19.628 está vigente.
- La Ley 21.719 está publicada, pero **no rige hasta el 15-10-2027**: la Ley 21.855 cambió la fecha del 1-12-2026 que suponía el encargo.
- Una búsqueda de hoy no encontró ninguna modificación posterior.

Las animaciones propias no tratan datos personales (AN-8). Por eso la protección de datos solo importa aquí para confirmar que no aplica.

| Fuente | URL | Qué se verificó |
|---|---|---|
| BCN, Ley 21.719 (XML; versión que informa BCN: 2026-02-05) | <https://www.leychile.cl/Consulta/obtxml?opt=7&idNorma=1209272> | Artículo primero transitorio («entrarán en vigencia el 15 de octubre de 2027»); art. 2° letra f) |
| BCN, Ley 21.855 (XML; versión, publicación y promulgación: 2026-11-23, 2026-11-23 y 2026-11-19) | <https://www.leychile.cl/Consulta/obtxml?opt=7&idNorma=1230520> | Artículo único, numeral 2 |
| Búsqueda web sobre una nueva postergación | Resultados de diarioconstitucional.cl (notas del 26-11-2026 y del 28-11-2026) y de cuatrecasas.com | Solo orientan: confirman la Ley 21.855 y no muestran otra modificación |
| BCN, Ley 19.628 (XML; versión 2022-11-10) | <https://www.leychile.cl/Consulta/obtxml?opt=7&idLey=19628> | Art. 2° letra f) |
| BCN, Ley 17.336 (XML; versión que informa BCN: 2017-11-03) | <https://www.leychile.cl/Consulta/obtxml?opt=7&idLey=17336> | Arts. 1°; 3° N° 3, 11, 16 y 17; 5° letras a), b) y w); 7°; 8°; 14 N° 2; 16. Buscar «inteligencia artificial» en el texto no da resultados |
| BCN, Código Civil (XML, idNorma 172986; BCN informa como versión «2222-02-02», que es un valor de marcador) | <https://www.leychile.cl/Consulta/obtxml?opt=7&idNorma=172986> | Arts. 2314, 2329 inc. 1° y 2330 |
| `LICENSE` del repositorio (Apache-2.0) | [../../LICENSE](../../LICENSE) | Definiciones de «Licensor», «Work» y «Contribution»; §5, §7 y §8 |
| Anthropic, Consumer Terms (vigentes desde el 8-10-2025) | <https://www.anthropic.com/legal/consumer-terms> | §4: cesión de derechos sobre los resultados («Outputs») y advertencia sobre su exactitud. Se leyó con una herramienta que resume; las frases citadas son las que devolvió literalmente |
| Anthropic, Commercial Terms (vigentes desde el 17-6-2025) | <https://www.anthropic.com/legal/commercial-terms> | §B: titularidad de los resultados. Leído igual que la anterior |
| Proyecto de ley de IA (boletines 16821-19 y 15869-19) | camara.cl y senado.cl respondieron 403 a la herramienta web y a la terminal | Según la búsqueda, está en segundo trámite en el Senado y no se ha publicado. **No se verificó en una fuente oficial** |

| Norma o cláusula | Extracto literal (consultado hoy) |
|---|---|
| Ley 17.336, art. 1° | Protege los derechos que «adquieren los autores de obras de la inteligencia en los dominios literarios, artísticos y científicos, cualquiera que sea su forma de expresión» |
| Ley 17.336, art. 3° N° 3 | Protege «Las obras dramáticas, dramático-musicales y teatrales en general, así como las coreográficas y las pantomímicas, cuyo desarrollo sea fijado por escrito o en otra forma» |
| Ley 17.336, art. 3° N° 11 | «Las pinturas, dibujos, ilustraciones y otros similares» |
| Ley 17.336, art. 3° N° 16 | «Los programas computacionales, cualquiera sea el modo o forma de expresión, como programa fuente o programa objeto, e incluso la documentación preparatoria, su descripción técnica y manuales de uso» |
| Ley 17.336, art. 3° N° 17 | «Las compilaciones de datos o de otros materiales, en forma legible por máquina o en otra forma, que por razones de la selección o disposición de sus contenidos, constituyan creaciones de carácter intelectual. Esta protección no abarca los datos o materiales en sí mismos…» |
| Ley 17.336, art. 5° letras a) y b) | Obra individual es «la que sea producida por una sola persona natural»; obra en colaboración es la «producida, conjuntamente, por dos o más personas naturales…» |
| Ley 17.336, art. 5° letra w) | Transformación es «todo acto de modificación de la obra, comprendida su traducción, adaptación y cualquier otra variación en su forma de la que se derive una obra diferente» |
| Ley 17.336, art. 7° | «Es titular original del derecho el autor de la obra. Es titular secundario del derecho el que la adquiera del autor a cualquier título» |
| Ley 17.336, art. 8° | «Se presume autor de una obra, salvo prueba en contrario, a quien aparezca como tal al divulgarse aquélla…». En programas computacionales hechos por encargo de un tercero, «se reputarán cedidos a éste los derechos de su autor, salvo estipulación escrita en contrario» |
| Ley 17.336, art. 14 N° 2 y art. 16 | El autor puede «Oponerse a toda deformación, mutilación, u otra modificación hecha sin expreso y previo consentimiento»; esos derechos «son inalienables y es nulo cualquier pacto en contrario» |
| Ley 19.628, art. 2° letra f) | «Datos de carácter personal o datos personales, los relativos a cualquier información concerniente a personas naturales, identificadas o identificables» |
| Ley 21.719, art. 2° letra f) | Es identificable la persona «cuya identidad pueda determinarse, directa o indirectamente, en particular mediante uno o más identificadores, tales como el nombre, […] el análisis de elementos propios de la identidad física, fisiológica, genética, psíquica, económica, cultural o social de dicha persona» |
| Código Civil, arts. 2314, 2329 y 2330 | Quien comete un delito o cuasidelito que daña a otro «es obligado a la indemnización»; «todo daño que pueda imputarse a malicia o negligencia de otra persona, debe ser reparado por ésta»; la indemnización se reduce «si el que lo ha sufrido se expuso a él imprudentemente» |
| Apache-2.0, definiciones | «"Licensor" shall mean the copyright owner or entity authorized by the copyright owner…»; «"Work" shall mean the work of authorship […] made available under the License»; «"Contribution" shall mean any work of authorship […] intentionally submitted to Licensor for inclusion in the Work by the copyright owner…» |
| Apache-2.0, §5, §7 y §8 | Las contribuciones quedan bajo la licencia «Unless You explicitly state otherwise»; la obra se entrega «on an "AS IS" BASIS»; no hay responsabilidad «unless required by applicable law (such as deliberate and grossly negligent acts)» |
| Anthropic, Consumer Terms, §4 | «we assign to you all of our right, title, and interest—if any—in Outputs»; «Outputs may not always be accurate and may contain material inaccuracies»; «You should not rely on any Outputs or Actions without independently confirming their accuracy» |
| Anthropic, Commercial Terms, §B | «Customer […] owns its Outputs»; «Anthropic hereby assigns to Customer its right, title and interest (if any) in and to Outputs» |

**Sin verificar en esta tarea** (por eso no se citan artículos):

- si existe en Chile una norma vigente que obligue a etiquetar contenido hecho con IA, y qué dice el texto actual del proyecto de ley de IA;
- la jurisprudencia y la doctrina chilenas sobre obras hechas con IA;
- si la ley chilena protege ideas, estilos o posturas (no encontré un artículo expreso);
- la Ley 19.496 aplicada a un servicio gratuito;
- si existe una regulación sobre quién puede dar indicaciones de ejercicio;
- la política de uso del proveedor del asistente sobre divulgación;
- **qué términos del proveedor aplican al proyecto** (consumidor o comercial): depende del plan con el que se usa Claude Code.

---

### AN-1. Textos de crédito: `execution.credit.ai`, `execution.credit.own` y `credits.animations`

**Dictamen: apto `execution.credit.ai`; apto con condiciones `execution.credit.own`; apto con cambios `credits.animations`. Pendiente de revisión humana.**

#### Hechos

- ADR 0016 D5: el campo `author` del patrón elige el texto. Con `ai-assistant` se muestra `execution.credit.ai` («Animación hecha para Buffalo Gym con un asistente de IA. Licencia Apache-2.0.»). Con `human` se muestra `execution.credit.own` («Animación propia de Buffalo Gym.»). En Créditos va `credits.animations` («Las animaciones de ejecución son propias de Buffalo Gym, hechas con un asistente de IA, y tienen licencia Apache-2.0.»).
- El §4 de este dictamen ya pedía declarar el asistente de IA si se usaba una animación hecha por un agente. El dictamen de la ficha (§3) pidió lo mismo para el mapa y los consejos, y el usuario aceptó esa condición para el mapa (`PROCEDENCIA.md` del mapa, punto 1).
- Se presume autor a quien «aparezca como tal al divulgarse» la obra (Ley 17.336, art. 8°).
- No encontré una norma vigente que obligue a declarar la IA. El proyecto de ley de IA sigue en trámite según la búsqueda (sin verificar en una fuente oficial).
- El proveedor advierte que no hay que confiar en los resultados «without independently confirming their accuracy» (Consumer Terms, §4).

#### Interpretación

1. **Declarar la IA no parece una obligación legal hoy, pero conviene hacerlo**, por cuatro motivos:
   - mantiene la coherencia con el mapa y los consejos;
   - evita presentar como de autoría humana algo que no lo es, lo que importa por la presunción del art. 8°;
   - informa con honestidad el origen de una indicación técnica, lo que ayuda en la responsabilidad (AN-6);
   - deja el texto listo si se aprueba una ley de IA con deberes de transparencia (sin verificar).
2. **El verbo importa.** «Hecha con un asistente de IA» o «escrita por un asistente de IA» describe lo que pasó: un modelo de lenguaje escribió números y código. En cambio, «generada con IA» o «generado con asistencia de IA» tienen dos problemas:
   - en el uso común sugieren una imagen generada por un modelo de imágenes, que es justo lo que el usuario prohibió y que no ocurrió;
   - «asistencia» resta peso al papel del agente: el agente escribe y la persona revisa.
3. **`execution.credit.ai`: apto sin cambios.** No necesita enlaces, porque no hay material de terceros. No conviene agregar «revisada por una persona» en la línea de la hoja: es poco espacio para una afirmación que crea expectativas. Eso va en Créditos. Si no cabe a 360 px, la versión corta es «Animación hecha con un asistente de IA · Apache-2.0».
4. **`execution.credit.own`: solo para `author: 'human'`, y solo si una persona escribió o rehízo los fotogramas clave del patrón decidiendo las poses.** Revisar la animación, corregir un valor o elegir un montaje no la convierte en `human`. Si el caso es mixto (la escribió el agente y una persona cambió algo de fondo), lo prudente es mantener `ai-assistant`. Se sugiere agregar la licencia por simetría: «Animación propia de Buffalo Gym. Licencia Apache-2.0.». El nombre de la persona no se publica (D-FV-L04 del dictamen de la ficha).
5. **Las poses de Everkinetic de reserva nunca usan `.ai` ni `.own`**: llevan `execution.credit.poses` (§4.1). Esto ya estaba dicho y sigue valiendo.
6. **`credits.animations`: apto con cambios.** «Son propias […] hechas con un asistente de IA» mezcla dos afirmaciones y «propias» se lee como autoría humana. Además, no dice que no hay material ajeno ni que hay revisión. Propuesta (`redactor-ux` puede ajustar el tono, no el contenido):

| Clave | Texto | Cuándo |
|---|---|---|
| `credits.animations` | Las animaciones de ejecución las escribió para Buffalo Gym un asistente de IA, como datos y código, sin partir de imágenes ni vídeos ajenos. Una persona revisa cada una antes de publicarla. Licencia Apache-2.0. | Siempre que haya al menos una animación activa |
| `credits.animations.human` | Algunas las hizo o rehízo una persona del proyecto. | Solo si hay alguna activa con `author: 'human'` |

«Una persona revisa cada una» es cierto porque la regla A7 del ADR exige `reviewedAt` para pasar a `active` y los borradores no llegan a producción. Si esa regla cambia, hay que quitar la frase.

#### Para el abogado/a

- Si en Chile hay, o habrá pronto, un deber de informar el uso de IA en contenido publicado, y con qué redacción.

---

### AN-2. Titularidad y licencia de los datos de animación y de la figura SVG

**Dictamen: apto con cambios. Pendiente de revisión humana.**

#### Hechos

- Hay tres capas:
  - **el motor y los componentes**, que son código (`exercise-animation-engine.ts`, `FigureSvg.tsx` y otros);
  - **los datos JSON**: ángulos, duraciones, montajes y textos `alt`;
  - **la figura que se ve**: un SVG que el código dibuja en tiempo de ejecución, con el estilo de `ux`. También hay *goldens* SVG generados por el código y la muestra de `ux` (AN-U).
- La Ley 17.336 protege las obras «de la inteligencia» (art. 1°) y define la obra individual y la obra en colaboración por referencia a personas naturales (art. 5° letras a y b). El titular original es el autor (art. 7°).
- Protege los programas computacionales (art. 3° N° 16) y los dibujos (art. 3° N° 11). Protege las compilaciones de datos por su selección o disposición, pero esa protección «no abarca los datos o materiales en sí mismos» (art. 3° N° 17).
- En los programas hechos por encargo, los derechos del autor se reputan cedidos a quien encargó (art. 8°).
- Apache-2.0 define al licenciante como «the copyright owner or entity authorized by the copyright owner», y la obra como «the work of authorship».
- El proveedor cede al usuario sus derechos sobre los resultados «if any» (Consumer Terms §4; Commercial Terms §B).

#### Interpretación

1. **Lo que decidió solo el agente puede no tener autor protegido en Chile.** Es la misma conclusión del dictamen de la ficha (§2.2 b) y vale igual para el código y para los datos. No es un problema exclusivo de las animaciones: alcanza a todo el código del repositorio escrito por agentes. Lo señalo, pero no lo resuelvo aquí.
2. **Los ángulos son datos de un movimiento funcional.** Que la rodilla se flexione unos 95° en una sentadilla es un hecho de la biomecánica, no una expresión. La biblioteca podría ser una compilación (art. 3° N° 17) solo si su selección o disposición es una creación intelectual humana. Aun así, la protección no alcanzaría los datos.
3. **Un movimiento de ejercicio estándar no es una coreografía** (art. 3° N° 3): es funcional y lo hace cualquiera de la misma forma. El riesgo de que alguien reclame derechos sobre el movimiento en sí es muy bajo. Esto es interpretación, sin doctrina verificada.
4. **Los aportes humanos sí pueden tener autor.** Si el dueño reescribe poses o decide la estructura de los patrones con criterio propio, esas partes pueden ser obra suya (art. 7°). Si colabora una persona externa (por ejemplo, un kinesiólogo), se aplica el §5, punto 4: aceptación escrita de la licencia y su nombre fuera de git.
5. **El proveedor no se queda con derechos**, siempre que el uso cumpla sus términos. Cuáles aplican depende del plan (supuesto). El «if any» confirma que el proveedor tampoco afirma que haya derechos.
6. **Conclusión:**
   - los datos JSON, el código, los *goldens* y la muestra de `ux` van bajo **Apache-2.0, «en la medida en que existan derechos sobre ellos»**;
   - esa fórmula va en `PROCEDENCIA.md` y en `NOTICE.md`; en la app basta «Licencia Apache-2.0»;
   - si no hubiera derechos, la licencia no causa daño: el uso quedaría libre;
   - no hay que afirmar en ningún lado que son «obras originales protegidas».

#### Para el abogado/a

- La autoría y la protección de obras hechas con un asistente de IA en Chile, y el efecto del art. 8° (programas por encargo) cuando el «autor» es un sistema.
- Si la biblioteca de patrones podría ser una compilación del art. 3° N° 17.

---

### AN-3. Regla «sin calcar ni copiar referencias» y declaración de procedencia

**Dictamen: suficiente como base, con cuatro agregados. Pendiente de revisión humana.**

#### Hechos

- ADR 0016 D5 prohíbe:
  - calcar, medir o extraer poses de vídeos, fotos, GIF o ilustraciones de terceros, también de Everkinetic y de los clips;
  - usar IA generativa de imágenes o vídeo;
  - pedir a un modelo que copie la animación de una marca o de un sitio.

  Cada PR de ola lo declara con una casilla y `reviewer` lo comprueba. El ADR **no** prevé un archivo de procedencia para las animaciones.
- El dictamen de la ficha (§2) concluyó que la procedencia del mapa basta para publicarlo con una declaración honesta, pero no para afirmar que es una obra protegida. También pidió una comparación visual hecha por una persona.
- Lo protegido son los dibujos concretos (art. 3° N° 11). Transformar una obra es modificarla de forma que «se derive una obra diferente» (art. 5° letra w).
- Las poses de Everkinetic (CC BY-SA 4.0) seguirán en la misma app como reserva (D4 del ADR). Interpolarlas sería adaptarlas (D-EJ-L09).

#### Interpretación

1. **El riesgo que se quiere evitar** es que una animación resulte copia o transformación de un dibujo, vídeo o animación ajenos. Con un esqueleto de 21 ángulos escritos como números y una figura genérica, un parecido sustancial con una obra concreta es improbable. Lo protegido de un dibujo es su expresión, no la postura del cuerpo humano al hacer una sentadilla. Esto es interpretación, sin doctrina verificada.
2. **La regla y la procedencia bastan si se agregan estas cuatro cosas:**
   - **a. Un `PROCEDENCIA.md` de las animaciones**, con el modelo del mapa. Debe decir:
     - quién lo hizo: agente, modelo y herramienta;
     - cuándo: por ola, con el commit de entrada;
     - cómo: ángulos escritos como números y motor propio;
     - qué no se hizo: la lista de D5, más no abrir `/exercise-media/`, las poses de Everkinetic, los clips ni GIF de Commons o del CDC, las apps propietarias, ni usar buscadores de imágenes;
     - de dónde sale el estilo de `ux`;
     - el **límite de la declaración**: el modelo no puede descartar la influencia lejana de lo que vio al entrenarse.

     Dónde va lo decide `arquitecto` con `ux`. Sugiero `docs/ux/animaciones/PROCEDENCIA.md`, que está en la zona de AN-U.
   - **b. Una casilla de PR con alcance concreto** (texto propuesto abajo).
   - **c. Aislamiento práctico.** Los agentes de AN-3 trabajan en worktrees donde no se ha ejecutado `media:fetch` y no abren imágenes de ejercicios. Si un agente abrió la pose de Everkinetic de un ejercicio, ese patrón se rehace o se declara en el PR.
   - **d. Comparación humana por ola (PC-4).** Quien revisa mira la animación junto a la pose de Everkinetic del mismo ejercicio, si existe, y anota «sin parecido más allá de la postura propia del ejercicio» o lo que encuentre. Compara la persona, no el agente. La señal de alerta es un parecido evidente con la pose: mismas proporciones, mismo encuadre, mismo equipo dibujado. Eso acercaría la animación a una adaptación BY-SA.
3. **Ante un reclamo**, el ejercicio se retira con `status: 'retired'` y su motivo, según el procedimiento del ADR 0014.
4. **Qué no logra la procedencia:** no prueba que no haya influencia de los datos de entrenamiento y no es una garantía. Tampoco hace falta que lo sea.

Casilla propuesta para la plantilla del PR de cada ola:

```markdown
- [ ] Las animaciones de este PR se escribieron como números (ángulos y duraciones) con conocimiento general de biomecánica. No se calcaron, midieron ni extrajeron poses de imágenes, vídeos, GIF ni animaciones de terceros (incluidas las poses de Everkinetic y los clips del ADR 0015); no se abrió `/exercise-media/`; no se usó IA generativa de imágenes o vídeo, y no se pidió imitar el estilo de una marca, app o persona. `PROCEDENCIA.md` está actualizado con esta ola.
```

#### Para el abogado/a

- Si una figura de líneas en 2D puede infringir un dibujo ajeno por la sola coincidencia de postura, y si en Chile se protegen los estilos.

---

### AN-4. Revisión técnica humana de los ejercicios R1 a R7

**Dictamen: la revisión del dueño basta en los ejercicios que no son de riesgo. En R1 a R7 basta solo con las condiciones de abajo. Pendiente de revisión humana.**

#### Hechos

- La [investigación de consejos](../investigacion/consejos-tecnica.md) (§5) define R1 a R7:
  - R1: bisagra pesada;
  - R2: barra sobre el cuerpo;
  - R3: barra o peso sobre la cara o el pecho;
  - R4: sobre la cabeza;
  - R5: posición forzada;
  - R6: balísticos, olímpicos y saltos;
  - R7: peso corporal avanzado.

  Su §7 recomienda una segunda lectura con formación para esos lotes. El equipo no tiene un entrenador certificado (P-37).
- Por script sobre las tablas, **76 de los 261 ejercicios** de la tabla del ADR 0016 son R1 a R7. Fuera quedan `Jump rope` (cardio) y `Turkish get-up` (PC-6).
- Este dictamen, para los clips (§6, punto 3, y control 20 del §8): en R1 a R7 se exige una persona con formación, «salvo que el dueño acepte el riesgo por escrito». D-EJ-L07 pone por defecto que no se publican.
- ADR 0016 PC-5 recomienda la revisión del dueño con la casilla «coherente con los consejos». El mismo ADR dice que `JOINT_LIMITS` «Atrapan errores de datos; no validan técnica».
- El proveedor pide no confiar en los resultados sin confirmarlos (Consumer Terms §4).
- Código Civil, art. 2329: todo daño imputable a negligencia debe repararse.

#### Interpretación

1. **No encontré una norma que exija un revisor con título** (sin verificar). La pregunta es de diligencia: qué haría una persona razonable antes de mostrar a otros cómo se hace un ejercicio de riesgo.
2. **Frente a un clip, la animación cambia el riesgo en los dos sentidos:**

   | A favor | En contra |
   |---|---|
   | No muestra carga ni a una persona ejecutando mal | La escribe un modelo sin referencia visual |
   | Se corrige grado a grado | El 2D aproxima los movimientos fuera del plano |
   | Puede mostrar el equipo de seguridad | Quien revisa no es entrenador |
   | | Se imita más lo que se ve que lo que se lee |

   En conjunto, el riesgo es parecido, así que la regla debería ser la misma de los clips, adaptada.
3. **Ejercicios que no son R1 a R7:** basta la revisión del dueño en la galería (PC-4), con la casilla «coherente con los consejos», fecha y rol en el PR.
4. **R1 a R7:** la revisión del dueño basta solo si se cumplen todas estas condiciones:
   - **a.** Los consejos de ese ejercicio ya están en `revisado=si`. La casilla de coherencia necesita algo revisado con qué comparar.
   - **b.** Se aplica el checklist R de abajo y queda anotado por ejercicio en el PR.
   - **c.** El dueño acepta por escrito que no revisó una persona con formación (D-AN-L03), en el PR o en `docs/tareas/`.
   - **d. Recomendación**, que decide el dueño: una segunda lectura con formación al menos en R1, R3 y R6. Sin ella, los olímpicos (`Power clean`, `Snatch`, `Clean and jerk`, `Kettlebell clean`, `Kettlebell snatch`) y `Muscle-up` quedan **sin animación**, con consejos y poses si existen. Con 5 a 7 fotogramas en 2D no se ven los detalles donde está el riesgo.
   - **e.** R5 (`Behind-the-neck lat pulldown`, `Behind-the-back barbell shrug`, `Upright row`, `Dumbbell upright row`, `Band shoulder dislocate`): conviene no animarlos hasta decidir la pregunta Q4 de la investigación (si siguen en el catálogo). Una animación puede leerse como una recomendación.
5. **Volver a revisar cuando algo cambia.** Un cambio en un patrón se propaga a todos sus ejercicios (hasta 25). Todo cambio que altere la animación resuelta de un ejercicio activo debería devolverlo a revisión, como la regla 7 del §7 de la investigación para los consejos. Cómo hacerlo lo decide `arquitecto` (P-AN-1).

Checklist R, por ejercicio:

| # | Control |
|---|---|
| R-a | Coincide con los consejos revisados en agarre, apoyo, profundidad y trayectoria, y no contradice su advertencia R |
| R-b | R1: la espalda no se redondea de forma visible durante la bisagra y la barra pasa cerca del cuerpo |
| R-c | R2 y R3: si el consejo dice «usa los soportes» o «pide que te cuiden», el montaje muestra soportes o rack (`rails`), o al menos no muestra algo que el consejo desaconseja. La barra baja al pecho, no al cuello |
| R-d | R4: no hay un arqueo lumbar marcado al empujar |
| R-e | R6: duraciones y `tempo` sin tirones descontrolados; sin obstáculos cerca de la figura |
| R-f | R7: muestra la versión estándar, no una variante más avanzada |
| R-g | Rango conservador: dentro de lo habitual, no en los extremos de `JOINT_LIMITS`. Sin cifras de carga ni discos que sugieran cargas extremas |
| R-h | `alt` sin juicios, promesas ni la palabra «error» |
| R-i | Fecha y rol de quien revisa (sin nombre) |

#### Para el abogado/a

- Si la aceptación escrita del dueño cambia algo frente a terceros (los usuarios invitados) o solo documenta su decisión.

---

### AN-5. El aviso `execution.notice` con animación propia

**Dictamen: sí, también con la animación propia. Pendiente de revisión humana.**

#### Hechos

- §6: `execution.notice` («Demostración y consejos orientativos. No son consejo médico ni reemplazan la guía de un profesional. Si sientes dolor, detente.») va visible en la pestaña Ejecución y en Consejos (D-EJ-L06).
- ADR 0016 D4: con `demo.kind === 'own'`, `ExecutionPlayer` ramifica al principio hacia `AnimationPlayer`. El ADR no menciona el aviso.

#### Interpretación

1. La animación sigue siendo una demostración de técnica. El motivo del §6 no cambia: quien mira la figura puede no abrir nunca Consejos. **El aviso va en las dos pestañas también con la rama `own`**, y el texto actual sirve tal como está.
2. Se agrega una línea opcional, solo para la animación propia:

   | Clave | Texto | Dónde |
   |---|---|---|
   | `execution.notice.figure` | La figura es un esquema simplificado y no muestra todos los detalles. Guíate también por los consejos. | Pestaña Ejecución, junto a `execution.notice`, solo con `demo.kind === 'own'` |

3. `execution.notice.variant` («La persona del vídeo…») **no aplica** a la animación propia.
4. Recomendación para `ux`: en los ejercicios R1 a R7, mostrar la advertencia R corta también en Ejecución, no solo en Consejos.
5. El póster de la ficha no necesita un aviso propio. Ya está `ficha.tips.notice`.

---

### AN-6. Responsabilidad por técnica mal representada y mitigaciones

**Dictamen: apto con cambios. Pendiente de revisión humana.**

#### Hechos

- Código Civil: arts. 2314, 2329 y 2330 (extractos arriba). Apache-2.0: §7 y §8.
- Los términos `1.0-borrador` dicen en el §7 que el catálogo «solo trae nombres y datos de referencia». En el §9 dicen que el dueño no responde por lesiones derivadas de cómo se entrena, «en la medida en que la ley lo permita».
- El proveedor dice que los resultados «may contain material inaccuracies» y que no hay que confiar en ellos sin confirmarlos (Consumer Terms §4).

#### Interpretación

1. **El marco del §6 no cambia:** un aviso reduce la responsabilidad, pero no la elimina.
2. **Cambia el origen.** Con los clips, la técnica la mostraba un tercero. Ahora la escribe un modelo y el proyecto es el único que la elige y la publica. Como el proveedor advierte que sus resultados pueden tener errores y pide confirmarlos, **«lo hizo la IA» no sirve como defensa: la defensa es la revisión humana documentada.**
3. **Mitigaciones:**
   - revisión en la galería (PC-4) y condiciones R del AN-4, con fecha y rol en el PR;
   - coherencia con los consejos revisados: si difieren, se corrige uno de los dos;
   - representación conservadora: sin cifras de carga y con el equipo de seguridad cuando el consejo lo pide;
   - aviso en las dos pestañas y `execution.notice.figure` (AN-5); `alt` neutro;
   - canal para reportar un error en una animación, con el mismo contacto de Créditos (D-L01 y D-L02);
   - retiro rápido con `status: 'retired'`. Como la biblioteca va en la precache, una copia retirada sigue en los teléfonos hasta que se actualiza la app. Es aceptable, pero hay que saberlo;
   - nueva revisión ante cualquier cambio (AN-4, punto 5);
   - no animar errores de técnica en esta fase: confunde a un novato;
   - si la app se abre a más personas que los 10 invitados, se revisa este dictamen.
4. **Quien reutiliza el repositorio:** lo cubren Apache-2.0 §7 y §8, más la línea de `NOTICE.md` de abajo.

Textos para los términos (los aplica `legal` tras la revisión humana). **Reemplazan** a los del §6 si se congela EJ-2b, porque estos ya no hablan de vídeos de terceros:

- **§7**, segunda viñeta:

  > El catálogo trae nombres de ejercicios, un mapa aproximado de los músculos que trabajan y, en algunos ejercicios, consejos generales de técnica y una animación esquemática del movimiento. Las animaciones y los consejos se escribieron con un asistente de inteligencia artificial y una persona los revisa antes de publicarlos. Son orientativos: no están adaptados a ti, pueden tener errores y no reemplazan la guía de un profesional.

  Mientras haya poses de Everkinetic activas, se agrega: «Algunos ejercicios muestran, en lugar de la animación, ilustraciones de terceros.»
- **§11**, nueva viñeta:

  > Las animaciones de ejecución, el mapa de músculos y los consejos de técnica se escribieron para Buffalo Gym con un asistente de inteligencia artificial y se publican con la misma licencia del código, en la medida en que existan derechos sobre ellos. Las ilustraciones de terceros conservan la licencia de su autor, que se indica en cada demostración y en Créditos.

- La versión de los términos sigue la regla D-FV-L03 del dictamen de la ficha.

Línea propuesta para `NOTICE.md` (la agrega `documentador` en AN-6 del ADR):

```markdown
## Animaciones de ejecución

Las animaciones de ejecución (datos en `apps/web/src/assets/exercise-animation/` y su motor) las escribió para Buffalo Gym un asistente de IA, sin partir de imágenes ni vídeos de terceros (procedencia en `<RUTA DE PROCEDENCIA.md>`). Se publican bajo Apache-2.0, como el resto del repositorio, en la medida en que existan derechos sobre ellas. No incluyen material de terceros. Son orientativas y no son consejo profesional.
```

#### Para el abogado/a

- Lo mismo del §6, más: si publicar una animación escrita por IA sin la revisión de una persona con formación podría considerarse culpa grave en R1 a R7.

---

### AN-7. Qué cambia respecto del dictamen de clips con personas reales

**Dictamen: desde el riesgo legal, congelar EJ-2b es lo más prudente (PC-3 a). Lo decide el usuario. Pendiente de revisión humana.**

| Riesgo o tarea del dictamen | Con EJ-2b (clips) | Con EJ-2b congelado y Everkinetic de reserva |
|---|---|---|
| Personas reales: imagen, honra y datos personales (Ley 19.628 hoy y Ley 21.719 desde el 15-10-2027) (§3) | Bajo a medio | **Desaparece** |
| Validez de las re-subidas de YouTube y «license laundering» (§2, punto 3) | Medio | **Desaparece** |
| CDC: dominio público fuera de EE. UU. y coautoría de Tufts (§2, punto 5) | Bajo | **Desaparece** |
| Audio, logos, marcas, NC/ND, recortes y cadena de cambios (§2 y §7) | Bajo a medio | **Desaparece** |
| Checklist del §8, controles 13 a 19; P-EJ-7 (FitnessScape) | Necesarios | **Sin objeto** |
| D-EJ-L01, D-EJ-L03, D-EJ-L04 y D-EJ-L07 | Vigentes | **Sin objeto** mientras siga congelado. No se borran: vuelven a aplicar si se descongela |
| Everkinetic: CC BY-SA 4.0, crédito con «se muestran alternadas», carpeta fuera de git con `LICENSE.txt` y sección en `NOTICE.md` (§1 y §4; D-EJ-L02 y D-EJ-L09) | Vigente | **Sigue** |
| Procedencia de Everkinetic: sitio original caído y posible calco de fotografías (observación sin confirmar del §1) | Bajo | **Sigue** |
| Derecho moral (art. 14 N° 2): no recolorear ni recortar | Bajo | **Sigue** |
| Descargas en la CI (`media:fetch`) y revisión de `seguridad` (P-EJ-5) | Clips y poses | **Sigue**, solo para las poses; desaparece la parte de `ffmpeg` sobre vídeo |
| Alcance frente a D-FV-10 (P-EJ-1, `pm`) | Vigente | **Sigue** |
| Responsabilidad por la técnica mostrada (§6) | Por clip | **Sigue**, ahora por animación (AN-4 y AN-6) |
| **Nuevo:** procedencia contaminada por las poses de la misma app (AN-3, letras c y d) | - | Bajo, con las medidas del AN-3 |
| **Nuevo:** confusión de créditos entre la figura propia y las poses | - | Bajo: cada demostración muestra su propio crédito; las poses nunca llevan `.ai` ni `.own` |
| **Nuevo:** usar poses de Everkinetic como fotogramas clave del esqueleto | - | **Prohibido**: sería interpolar o adaptar (D-EJ-L09) y rompería «propia» |

Si se aplica PC-3 b (retirar también las poses al llegar a 261 de 264), desaparecen todos los riesgos de terceros. Solo quedan los del contenido propio: autoría por IA (AN-2) y responsabilidad (AN-6). Entonces se pueden quitar la sección de Everkinetic de `NOTICE.md` y la sección de demostraciones de terceros de Créditos. `Turkish get-up` quedaría solo con consejos (PC-6).

---

### AN-8. La figura no representa a ninguna persona real

**Dictamen: apto con condiciones. Pendiente de revisión humana.**

#### Hechos

- ADR 0016 D1: el esqueleto (`ANIMATION_RIG`) tiene los mismos largos para todas las animaciones. La cabeza es un círculo (`headRadius`). El estilo lo define `ux` (AN-U). Los textos `alt` empiezan con «Figura de lado…» o «Figura de frente…».
- Dato personal es la información sobre personas «identificadas o identificables» (Ley 19.628, art. 2° f). Desde el 15-10-2027, la identificabilidad incluye «elementos propios de la identidad física» (Ley 21.719, art. 2° f).
- ADR 0016 D4 y D6: sin red y sin peticiones fuera del origen. La prueba E2E lo comprueba.

#### Interpretación

1. Una figura genérica con proporciones fijas, sin cara, sin nombre y sin rasgos de alguien concreto **no se refiere a una persona identificada o identificable**. No es un dato personal y no plantea derechos de imagen ni de honra.
2. **Condiciones** (la primera también la cubre el AN-3):
   - no derivar proporciones ni movimiento del vídeo o la foto de una persona concreta;
   - no usar nombres, apodos ni referencias a deportistas o influencers en `alt`, ids, comentarios, commits ni instrucciones a los agentes («al estilo de…»);
   - sin rasgos distintivos: tatuajes, peinados reconocibles, ropa con logos;
   - si algún día la figura se adapta con datos del usuario (estatura, peso, sexo), eso sí es tratamiento de datos personales. Esos datos podrían ser sensibles. Hay que revisar el aviso de privacidad. Queda fuera de este alcance.
3. **Usuarios de la app:** la animación corre en el dispositivo, sin red ni analítica. **El aviso de privacidad no cambia.**

---

### Decisiones del dueño (animaciones)

Cada una tiene un valor por defecto que usa este borrador.

| # | Decisión | Por defecto |
|---|---|---|
| D-AN-L01 | Crédito de las animaciones hechas por un agente | `execution.credit.ai` sin cambios, y `credits.animations` con el texto del AN-1 |
| D-AN-L02 | Criterio para `author: 'human'` | Solo si una persona escribió o rehízo los fotogramas clave; en casos mixtos, `ai-assistant` |
| D-AN-L03 | ¿Basta la revisión del dueño en R1 a R7? | Sí, con las condiciones a, b y c del AN-4 y aceptación escrita |
| D-AN-L04 | Olímpicos y `Muscle-up` sin una persona con formación que los revise | Sin animación (consejos y poses, si existen) |
| D-AN-L05 | R5 mientras no se decida Q4 | Sin animación |
| D-AN-L06 | `execution.notice.figure` | Sí |
| D-AN-L07 | Congelar EJ-2b (PC-3 a) | Sí |
| D-AN-L08 | Canal para reportar un error en una animación | El mismo contacto de Créditos (D-L01 y D-L02) |

### Supuestos

- El ADR 0016 está en estado «Propuesto» y espera ✅arquitectura. Si cambian D4, D5 o PC-3 a PC-5, hay que revisar esta sección.
- Los agentes son Claude, usado mediante Claude Code. **No se confirmó qué términos del proveedor aplican** (consumidor o comercial). Los dos ceden los derechos «if any».
- 10 usuarios invitados, sin monetización y sin despliegue.
- Solo llegan a producción las animaciones `active` con `reviewedAt`. La galería de desarrollo no llega a producción.
- El estilo de la figura todavía no está definido (AN-U). Se supone genérico y sin cara.
- Todavía no existe ningún dato de animación: no se revisó ninguna animación concreta.

### Pendientes para otros agentes (animaciones)

`legal` no escribe fuera de `docs/legal/`.

| # | Para | Qué |
|---|---|---|
| P-AN-1 | `arquitecto` | Agregar a D5 el `PROCEDENCIA.md` de las animaciones (AN-3 a) y la casilla del AN-3 b. Definir cómo se invalida `reviewedAt` cuando cambia la animación resuelta (por ejemplo, con una huella de la animación resuelta guardada al revisar). Opcional: una prueba que falle si un ejercicio R1 a R7 está `active` y sus consejos no están `revisado=si` |
| P-AN-2 | `ux` y `redactor-ux` (AN-U y AN-T) | Textos del AN-1 y del AN-5; aviso visible en Ejecución con la rama `own`; advertencia R corta en Ejecución (recomendación); figura sin rasgos distintivos (AN-8); `PROCEDENCIA.md` si se ubica en `docs/ux/animaciones/` |
| P-AN-3 | `frontend` (AN-2) | Mostrar `execution.notice`, y `execution.notice.figure` si se aprueba, con `demo.kind === 'own'`; crédito según `author`; claves de Créditos |
| P-AN-4 | `qa` | Pruebas: aviso visible en las dos pestañas con animación propia; `.ai` cuando el autor es `ai-assistant`; las poses nunca muestran `.ai` ni `.own` |
| P-AN-5 | `reviewer` (AN-5 del ADR) | Comprobar la casilla del AN-3 en cada PR de ola, que no se agregaron archivos de `/exercise-media/` ni referencias a imágenes de terceros, y las anotaciones del checklist R |
| P-AN-6 | `documentador` (AN-6 del ADR) | La sección de `NOTICE.md` del AN-6 |
| P-AN-7 | `pm` | Q4 (R5 en el catálogo) y el alcance frente a D-FV-10 (P-EJ-1) |
| P-AN-8 | `legal` (tras la revisión humana) | Aplicar los textos del §7 y del §11 de los términos del AN-6, en lugar de los del §6 si se congela EJ-2b |
| P-AN-9 | Usuario | Revisión humana de esta sección, decisiones D-AN-L01 a D-AN-L08 y confirmar el plan del proveedor del asistente |

`seguridad`: las animaciones no agregan nada que revisar, porque no hay entrada externa, red ni HTML generado. Sigue vigente P-EJ-5 para las descargas de Everkinetic.

No se encontraron instrucciones dirigidas al agente dentro del contenido web consultado en esta tarea.

---

## Animaciones propias: actualización con la figura v2 (2026-12-25)

> BORRADOR. REQUIERE REVISIÓN DE UN ABOGADO HABILITADO EN CHILE. No es asesoría legal. Esta sección actualiza AN-1 a AN-8 y, donde difiera, manda sobre ellas. Nada de lo que dice vale como aprobación de `legal` hasta la revisión humana.

- Estado: **borrador, pendiente de revisión humana** (paso B2 del [tablero](../tareas/animaciones-ejercicios.md)).
- Fecha: 2026-12-25. Autor: agente `legal`.
- Alcance: la figura v2 (ilustración plana de 22 piezas que dibujó el agente `ux` como coordenadas y que el agente `frontend` copió en `apps/web/src/features/execution/animation/figure.ts`) y los 23 patrones de la ola 1. Todos tienen `author: 'ai-assistant'`. Sus 232 ejercicios están en `draft` y ninguno está en `active`, así que hoy la app no muestra ninguna animación fuera de la galería de desarrollo.
- Entradas: [PROCEDENCIA.md](../ux/animaciones/PROCEDENCIA.md) (sección de la figura v2), [figura-v2.md](../ux/animaciones/figura-v2.md), [ADR 0016](../adr/0016-animaciones-propias-por-patron.md) (D5, A7 y PC-3 a PC-5; en el árbol de trabajo de esta rama figura como «Aceptado (2026-12-25)», sin commit), [requisitos](../requisitos/animaciones-ejercicios.md) (CA-114, CA-128, CA-129 y NF-29), [textos de animaciones](../ux/textos/animaciones.md), `apps/web/src/i18n/es-CL.ts` (`animationMessages`), `AnimationCredit.tsx`, `AnimationCreditsNote.tsx`, `OrientativeNotice.tsx`, `AnimationPlayer.tsx`, los manifiestos de `apps/web/src/assets/exercise-media/` y el [tablero](../tareas/animaciones-ejercicios.md).
- **Decisiones del usuario del 2026-12-25.** Me las comunicó la sesión principal y están registradas en el tablero, en «Decisiones del usuario (2026-12-25)»:
  - lo que sea muy legal o necesite criterio humano queda **PENDIENTE** hasta que la app se haga pública, sin bloquear el desarrollo;
  - en los ejercicios R1 a R7, **basta su revisión**.

  Aquí quedan anotadas como decisiones del dueño. `legal` no las convierte en aprobación.

### Cómo se clasifica cada punto

- **Apto:** se puede usar tal como está.
- **Apto con cambios:** se puede usar si se aplican los cambios concretos que se indican.
- **PENDIENTE DE REVISIÓN HUMANA antes de publicar:** una persona habilitada, o el dueño cuando se trata de una decisión suya, debe resolverlo antes de publicar. Estos puntos se registran en la [revisión humana, sección H](revision-humana.md#h-animaciones-propias-pendientes-de-revisión-humana-antes-de-publicar-2026-12-25).

Ninguna de las tres etiquetas es una aprobación. Todo sigue sujeto a la revisión humana general, punto 2 de la [lista D](revision-humana.md#d-antes-de-invitar-a-una-persona-real-ca-85).

Aquí, «publicar» significa mostrar la app a personas reales: desplegarla o invitar a alguien. **El repositorio ya es público.** Los JSON, la figura, `PROCEDENCIA.md` y este dictamen ya se distribuyen con Apache-2.0, y lo que entró al historial de git no se puede retirar (E-01). Por eso las afirmaciones del repositorio se redactan desde ya con la cautela de V2-1.

### Resumen

| # | Punto | Clasificación | Qué hace falta |
|---|---|---|---|
| V2-1 | Autoría y titularidad (Ley 17.336) y licencia Apache-2.0 | **PENDIENTE DE REVISIÓN HUMANA antes de publicar** (autoría). Para el desarrollo: **apto con cambios** | Usar siempre la fórmula «en la medida en que existan derechos». No afirmar que hay una obra protegida ni un autor humano de lo que hizo la IA. Ajustar `PROCEDENCIA.md` y `NOTICE.md` |
| V2-2 | Texto de crédito (`execution.credit.ai` y `credits.animations`) | **Apto con cambios** | `execution.credit.ai`: apto sin cambios. `credits.animations`: texto nuevo. `execution.credit.own`: texto nuevo, porque la figura la hizo la IA aunque el movimiento lo escriba una persona |
| V2-3a | Aviso de que no sustituye el consejo profesional | **Apto con cambios** | Agregar `execution.notice.figure`, que exige CA-114. Actualizar los §7 y §11 de los términos (P-AN-8) |
| V2-3b | Ejercicios R1 a R7 con la sola revisión del dueño | Decisión del usuario **registrada**. Responsabilidad residual: **PENDIENTE DE REVISIÓN HUMANA antes de publicar** | Que el dueño deje constancia escrita con sus propias palabras. Checklist R por ejercicio. Pendientes R5 (Q4) y olímpicos/`Muscle-up` |
| V2-4a | La figura v2 frente a Everkinetic (CC BY-SA) | **Apto** | Que `PROCEDENCIA.md` diga expresamente que en la v2 no se abrieron las poses de Everkinetic |
| V2-4b | Everkinetic como reserva | **PENDIENTE DE REVISIÓN HUMANA antes de publicar** (ya lo estaba: PARADA E de la ficha) | Sin cambios de fondo; alinear la referencia del commit |
| V2-5 | Ley 19.628 y Ley 21.719: las animaciones no tratan datos personales | **Apto** | Que la figura siga siendo genérica, también con los rasgos de la ola A. Que no se adapte a datos del usuario |

### Régimen aplicable al 2026-12-25 (verificado hoy)

**Cambio respecto de lo esperado:** el encargo base de `legal` supone que la Ley 21.719 entra en vigencia el 1-12-2026. **No es así.** La Ley 21.855 (Diario Oficial del 23-11-2026) fijó la fecha en el **15 de octubre de 2027**. El encargo de esta tarea ya lo decía, y coincide con lo que verifiqué hoy. Una búsqueda de hoy no encontró ninguna modificación posterior a la Ley 21.855.

| Norma | Estado al 2026-12-25 | Relevancia aquí |
|---|---|---|
| Ley 19.628 | **Vigente**; es el régimen aplicable hoy (XML de BCN, versión 2022-11-10) | V2-5 |
| Ley 21.719 | Publicada el 13-12-2024 y **sin vigencia todavía**. Su artículo primero transitorio dice que las modificaciones «entrarán en vigencia el 15 de octubre de 2027» (XML de BCN, versión 2026-02-05) | V2-5, desde el 15-10-2027 |
| Ley 21.855 | Vigente; publicada el 23-11-2026 | Posterga la Ley 21.719 |
| Ley 17.336 | Vigente (XML de BCN, versión 2017-11-03) | V2-1 y V2-4 |
| Código Civil | Vigente | V2-3 |

#### Fuentes consultadas el 2026-12-25

| Fuente | URL | Qué se verificó |
|---|---|---|
| BCN, Ley 21.719 (XML, `fechaPublicacion` 2024-12-13, `fechaVersion` 2026-02-05) | <https://www.leychile.cl/Consulta/obtxml?opt=7&idNorma=1209272> | Artículo primero transitorio; nuevo art. 1° de la Ley 19.628 (incisos 1° y final); nuevo art. 2° letra f) |
| BCN, Ley 21.855 (XML, publicación y versión 2026-11-23) | <https://www.leychile.cl/Consulta/obtxml?opt=7&idNorma=1230520> | Artículo único, numeral 2 |
| Diario Oficial, edición 44.606, CVE 2907953 (PDF) | <https://www.diariooficial.interior.gob.cl/publicaciones/2026/11/23/44606/01/2907953.pdf> | El PDF contiene «LEY NÚM. 21.855» y «15 de octubre de 2027» |
| BCN, Ley 19.628 (XML, idNorma 141599, versión 2022-11-10) | <https://www.leychile.cl/Consulta/obtxml?opt=7&idNorma=141599> | Art. 1° inc. 1° y art. 2° letra f). **Ojo:** la URL con `idLey=19628` que usan el README y las secciones anteriores devolvió hoy una página «API con autenticación mediante API-KEY». Con `idNorma` sí respondió |
| BCN, Ley 17.336 (XML, normaId 28933, versión 2017-11-03) | <https://www.leychile.cl/Consulta/obtxml?opt=7&idLey=17336> | Arts. 1°; 3° N° 11, 16 y 17; 5° letras a) y b); 7°; 8°. Una búsqueda de «inteligencia artificial» en el texto: **0 resultados** |
| BCN, Código Civil (XML, idNorma 172986) | <https://www.leychile.cl/Consulta/obtxml?opt=7&idNorma=172986> | Arts. 2314, 2329 inc. 1° y 2330 |
| CC BY-SA 4.0, texto legal | <https://creativecommons.org/licenses/by-sa/4.0/legalcode.en> | §1(a) («Adapted Material») y §3(b) («ShareAlike») |
| `LICENSE` del repositorio (Apache-2.0) | [../../LICENSE](../../LICENSE) | Definiciones de «Licensor», «Work» y «Contribution»; §5, §7 y §8. No hay una línea de copyright con el nombre de un titular, solo la plantilla del apéndice |
| Anthropic, Consumer Terms (vigentes desde el 8-10-2025) | <https://www.anthropic.com/legal/consumer-terms> | §4: cesión de derechos sobre los resultados y advertencia sobre su exactitud. Leído con una herramienta que resume; las frases citadas son las que devolvió literalmente |
| Anthropic, Commercial Terms (vigentes desde el 17-6-2025) | <https://www.anthropic.com/legal/commercial-terms> | §B: titularidad de los resultados. Leído igual que la anterior |
| Búsqueda web: nueva postergación de la Ley 21.719 | Resultados de camara.cl (nota del 05-11-2026), cuatrecasas.com, az.cl y emol.com | Solo orientan. Confirman la Ley 21.855 y no muestran ninguna modificación posterior |
| Búsqueda web: proyecto de ley de IA (boletines 16821-19 y 15869-19) | La ficha de camara.cl (`tramitacion.aspx?prmID=17429`) respondió **403** | Según la búsqueda, el proyecto sigue en segundo trámite en el Senado y no se ha publicado. **Verificar** en una fuente oficial |

#### Extractos verificados hoy

| Norma o cláusula | Extracto literal |
|---|---|
| Ley 17.336, art. 1° | Protege los derechos que, «por el solo hecho de la creación de la obra, adquieren los autores de obras de la inteligencia en los dominios literarios, artísticos y científicos, cualquiera que sea su forma de expresión» |
| Ley 17.336, art. 3° N° 11 | «Las pinturas, dibujos, ilustraciones y otros similares» |
| Ley 17.336, art. 3° N° 16 | «Los programas computacionales, cualquiera sea el modo o forma de expresión, como programa fuente o programa objeto, e incluso la documentación preparatoria, su descripción técnica y manuales de uso» |
| Ley 17.336, art. 3° N° 17 | Las compilaciones de datos que «por razones de la selección o disposición de sus contenidos, constituyan creaciones de carácter intelectual. Esta protección no abarca los datos o materiales en sí mismos» |
| Ley 17.336, art. 5° letras a) y b) | Obra individual: «la que sea producida por una sola persona natural»; obra en colaboración: «la que sea producida, conjuntamente, por dos o más personas naturales» |
| Ley 17.336, art. 7° | «Es titular original del derecho el autor de la obra. Es titular secundario del derecho el que la adquiera del autor a cualquier título» |
| Ley 17.336, art. 8° | «Se presume autor de una obra, salvo prueba en contrario, a quien aparezca como tal al divulgarse aquélla…». En programas computacionales, son titulares «las personas naturales o jurídicas cuyos dependientes, en el desempeño de sus funciones laborales, los hubiesen producido». Si se hicieron «por encargo de un tercero, se reputarán cedidos a éste los derechos de su autor» |
| Ley 19.628, art. 1° inc. 1° | «El tratamiento de los datos de carácter personal en registros o bancos de datos por organismos públicos o por particulares se sujetará a las disposiciones de esta ley…» |
| Ley 19.628, art. 2° letra f) | «Datos de carácter personal o datos personales, los relativos a cualquier información concerniente a personas naturales, identificadas o identificables» |
| Ley 21.719, nuevo art. 1° | «Todo tratamiento de datos personales que realice una persona natural o jurídica, incluidos los órganos públicos, […] quedará sujeto a las disposiciones de esta ley»; no se aplica «al tratamiento de datos que efectúen las personas naturales en relación con sus actividades personales» |
| Ley 21.719, nuevo art. 2° letra f) | «Dato personal: cualquier información vinculada o referida a una persona natural identificada o identificable. Se considerará identificable toda persona cuya identidad pueda determinarse, directa o indirectamente, […] el análisis de elementos propios de la identidad física, fisiológica, genética, psíquica…» |
| Ley 21.719, artículo primero transitorio | Las modificaciones «entrarán en vigencia el 15 de octubre de 2027» |
| Ley 21.855, artículo único N° 2 | «Sustitúyese, en el artículo primero transitorio, la frase "día primero del mes vigésimo cuarto posterior a la publicación de esta ley en el Diario Oficial" por "15 de octubre de 2027"» |
| Código Civil, arts. 2314, 2329 y 2330 | Quien comete un delito o cuasidelito que daña a otro «es obligado a la indemnización»; «todo daño que pueda imputarse a malicia o negligencia de otra persona, debe ser reparado por ésta»; la apreciación del daño se reduce «si el que lo ha sufrido se expuso a él imprudentemente» |
| CC BY-SA 4.0, §1(a) | «Adapted Material means material […] that is derived from or based upon the Licensed Material and in which the Licensed Material is translated, altered, arranged, transformed, or otherwise modified in a manner requiring permission…» |
| CC BY-SA 4.0, §3(b) | «if You Share Adapted Material You produce […] The Adapter's License You apply must be a Creative Commons license with the same License Elements, this version or later, or a BY-SA Compatible License» |
| Apache-2.0 | «"Licensor" shall mean the copyright owner or entity authorized by the copyright owner»; «"Work" shall mean the work of authorship»; §5: «Unless You explicitly state otherwise»; §7: «on an "AS IS" BASIS» |
| Anthropic, Consumer Terms §4 | «we assign to you all of our right, title, and interest—if any—in Outputs»; «Outputs may not always be accurate and may contain material inaccuracies»; «You should not rely on any Outputs or Actions without independently confirming their accuracy» |
| Anthropic, Commercial Terms §B | El cliente «owns its Outputs»; «Anthropic hereby assigns to Customer its right, title and interest (if any) in and to Outputs» |

**Sin verificar en esta tarea** (no se citan artículos; marcado «verificar»):

- el texto y el estado actual del proyecto de ley de IA, y si impondrá deberes de transparencia sobre contenido hecho con IA;
- la jurisprudencia y la doctrina chilenas sobre autoría con IA, y si dirigir, seleccionar y aprobar lo que produce un sistema basta para ser autor;
- si la culpa grave equivale al dolo en materia civil (art. 44 del Código Civil, no releído);
- la Ley 19.496 aplicada a un servicio gratuito;
- si existe una regulación sobre quién puede dar indicaciones de ejercicio;
- qué términos del proveedor aplican al proyecto (consumidor o comercial), que depende del plan con que se usa Claude Code;
- los tratados de derecho de autor que ratificó Chile.

---

### V2-1. Autoría y titularidad de lo hecho con IA (Ley 17.336) y licencia Apache-2.0

**Clasificación: PENDIENTE DE REVISIÓN HUMANA antes de publicar** en cuanto a la autoría. **Apto con cambios** para seguir desarrollando y para el repositorio público.

#### Hechos

- **Quién hizo qué**, según `PROCEDENCIA.md`, que es una declaración del propio agente y no la verifiqué de forma independiente:
  - el rig, las proporciones y las poses los escribió el agente `ux` como números y fórmulas;
  - las 22 siluetas de la figura v2, sus sombras y el restyle del equipo los dibujó el agente `ux` (Claude Sonnet 5.5, vía Claude Code) como coordenadas, el 2026-12-25;
  - el agente `frontend` copió esas cadenas en `figure.ts` y agregó, también como coordenadas, dos sombras, las formas de la kettlebell, el asa y la cuerda, y un ajuste del patrón `push-up`. **No se declara qué modelo usó `frontend`**;
  - los 23 patrones tienen `author: 'ai-assistant'`.
- **Qué hizo una persona:** el dueño encargó el trabajo, fijó las reglas de D5 (nada de calco ni de IA generativa de imágenes), pide cambios concretos por ola (por ejemplo, los de la ola A del tablero) y aprueba cada ola en la galería (PC-4) antes de pasar a `active`.
- **Ley 17.336.** Protege lo que adquieren «los autores de obras de la inteligencia» por el solo hecho de crear (art. 1°). Define la obra individual y la obra en colaboración por referencia a «persona[s] natural[es]» (art. 5° letras a y b). El titular original es el autor (art. 7°). Se presume autor a quien aparece como tal al divulgarse la obra (art. 8° inc. 1°). Protege los dibujos (art. 3° N° 11) y los programas (art. 3° N° 16). En una compilación, la protección «no abarca los datos» (art. 3° N° 17). El texto vigente no menciona la inteligencia artificial.
- **Apache-2.0** define al licenciante como el titular del copyright o quien este autorice, y a la obra como «the work of authorship». En `LICENSE` no hay una línea de copyright con un nombre.
- **El proveedor** cede sus derechos sobre los resultados «if any»: Consumer Terms §4 y Commercial Terms §B.

#### Interpretación (no vinculante)

1. **La figura v2 es la parte más expresiva y la que más se parece a un dibujo** (art. 3° N° 11), aunque está escrita como datos de trazado dentro de un programa (N° 16). Pero sus decisiones expresivas las tomó un agente: la forma de cada silueta, las proporciones y las sombras. El dueño dio la dirección («lámina de manual de fitness», tonos de la marca) y aprueba el resultado. Dar la dirección y aprobar **probablemente no basta** para que el dueño sea autor de esa expresión, porque la ley liga la autoría a una persona natural que crea. Esto es interpretación, sin doctrina verificada. Vale lo mismo para los ángulos de los patrones, que además son datos funcionales (AN-2, punto 2).
2. **Consecuencias prácticas, si no hay autor protegido:**
   - la licencia Apache-2.0 sobre ese material **no causa daño**: el uso quedaría libre para todos, que es lo que la licencia ya permite;
   - el dueño **no podría usar el derecho de autor** para impedir que otro copie la figura. Para una app gratuita entre amigos, el impacto es bajo;
   - **nadie más tiene derechos**: el proveedor cede los suyos «if any» y no hay material de terceros (V2-4a);
   - **la presunción del art. 8° cuenta.** Presentar al dueño o a «Buffalo Gym» como autor de la figura («animación propia», «© dueño») podría atribuir una autoría que no corresponde. Por eso se evita la palabra «propia» a secas (V2-2) y no se agrega una línea de copyright con nombre sobre lo que hizo la IA.
3. **Las partes humanas sí pueden tener autor.** Si el dueño reescribe poses o rehace una pieza con criterio propio, esa parte puede ser obra suya (art. 7°). Se marca con `author: 'human'` según D-AN-L02 y se describe en `PROCEDENCIA.md`.
4. **Apache-2.0 es compatible con este material.** No es una licencia exclusiva de software («work of authorship»), no hay piezas de terceros que la contradigan y su §7 entrega todo «AS IS». La fórmula «en la medida en que existan derechos» describe con honestidad la incertidumbre.

#### Cambios concretos (para el desarrollo)

| # | Dónde | Cambio | Quién |
|---|---|---|---|
| V2-1.a | `docs/ux/animaciones/PROCEDENCIA.md`, «Quién y cuándo» | Reemplazar «Pendiente de `legal`…» por: «Licencia: Apache-2.0, como el resto del repositorio, en la medida en que existan derechos sobre este material (dictamen de `legal`, sección V2-1). El crédito es `execution.credit.ai`.» | `ux` |
| V2-1.b | `PROCEDENCIA.md`, figura v2 | Declarar el modelo que usó `frontend` (CA-128 exige agente y modelo) y aclarar la contradicción entre «Verificación: esta vez sí se ejecutó» y «Estado de verificación: no se pudo ejecutar nada», diciendo a qué sesión se refiere cada frase | `ux` con `frontend` |
| V2-1.c | `NOTICE.md` (paso B6) | Usar el texto del AN-6 y agregar «y la figura que las dibuja (`apps/web/src/features/execution/animation/figure.ts`)». Mantener «en la medida en que existan derechos sobre ellas» | `documentador` |
| V2-1.d | Todo el repositorio y la app | No escribir «obra original», «obra protegida» ni «© [dueño]» sobre la figura, los patrones ni el motor | Todos |

#### Para el abogado/a

- Si en Chile dirigir, seleccionar y aprobar lo que produce un asistente de IA basta para ser autor (art. 1°, 5° y 7°), y si la figura v2 tiene autor.
- Si el art. 8° inc. 2° y 3° (programas por encargo o hechos por dependientes) tiene algún efecto cuando quien «produce» es un sistema y no una persona.
- Si conviene declarar en `NOTICE.md` o en `LICENSE` que algunas partes pueden no estar protegidas.

---

### V2-2. Texto de crédito: veraz, breve y suficiente

**Clasificación: apto con cambios.**

#### Hechos

- Hoy el código muestra `execution.credit.ai` cuando el patrón es `ai-assistant` (`AnimationCredit.tsx`). En Créditos muestra `credits.animations` si hay algún patrón activo `ai-assistant`, y `execution.credit.own` si hay alguno `human` (`AnimationCreditsNote.tsx`).
- El índice de la app solo incluye ejercicios `active`; los borradores solo entran en la galería con `includeDraft` (`exercise-animation-engine.ts`). El validador rechaza un `active` sin `reviewedAt` (regla A7 en `exercise-animation.ts`).
- Textos actuales (`es-CL.ts`):
  - `execution.credit.ai`: «Animación hecha para Buffalo Gym con un asistente de IA. Licencia Apache-2.0.»
  - `execution.credit.own`: «Animación propia de Buffalo Gym.»
  - `credits.animations`: «Las animaciones de ejecución son propias de Buffalo Gym, hechas con un asistente de IA, y tienen licencia Apache-2.0.»
- **Lo nuevo de la v2:** la figura es una sola y la comparten todos los patrones. La dibujó un agente, así que incluso un patrón con `author: 'human'` se mostraría con una figura hecha por IA.

#### Interpretación y redacción final propuesta

1. **`execution.credit.ai`: apto, sin cambios.**
   - Es **veraz**: la figura, el movimiento y el código los hicieron asistentes de IA, por encargo del proyecto («para Buffalo Gym»). «Con un asistente de IA» no sugiere IA generativa de imágenes.
   - Es **breve**: menos de 80 caracteres.
   - Es **suficiente**: no hay material de terceros que atribuir, y la licencia queda dicha.
   - Versión corta, solo si no cabe a 360 px con zoom de 200 %: «Animación hecha con un asistente de IA · Apache-2.0».
2. **`credits.animations`: apto con cambios.** «Son propias de Buffalo Gym» se lee como autoría humana (V2-1, punto 2), y el texto no dice que no hay material ajeno ni que hay revisión humana. Texto final propuesto:

   > Las animaciones de ejecución las hizo para Buffalo Gym un asistente de IA, como datos y código, sin partir de imágenes ni vídeos ajenos. Una persona revisa cada una antes de publicarla. Licencia Apache-2.0.

   - «La figura y los movimientos» quedan cubiertos por «las animaciones». «Como datos y código» describe tanto las siluetas (coordenadas) como los ángulos.
   - «Sin partir de imágenes ni vídeos ajenos» es una afirmación sobre el proceso que respalda `PROCEDENCIA.md`. El límite de esa declaración (la influencia de lo que el modelo vio al entrenarse) se explica en `PROCEDENCIA.md`, no en la app.
   - «Una persona revisa cada una» es **veraz solo mientras** se cumplan dos cosas: que A7 siga exigiendo `reviewedAt` y que nadie ponga `reviewedAt` sin la revisión del dueño (PC-4). Si cualquiera de las dos cambia, hay que quitar esa frase.
3. **`execution.credit.own`: apto con cambios** (hoy no se usa: no hay ningún patrón `human`). «Animación propia de Buffalo Gym.» dejaría de ser veraz con la figura v2, porque la figura la dibujó la IA. Texto final propuesto:

   > Movimiento escrito por una persona para Buffalo Gym. Figura hecha con un asistente de IA. Licencia Apache-2.0.

   Si algún día una persona rehace también la figura, el texto pasa a «Animación hecha por una persona para Buffalo Gym. Licencia Apache-2.0.». En Créditos se mantiene lo que hace hoy el código: la misma línea `.own` si hay patrones `human`. La clave `credits.animations.human` del AN-1 ya no hace falta.
4. Las poses de Everkinetic nunca llevan `.ai` ni `.own` (AN-1, punto 5).
5. **Cambiar los textos rompe dos pruebas que ya existen**, y es lo esperado. `AnimationCreditsNote.test.tsx` busca «hechas con un asistente de IA, y tienen licencia Apache-2.0». `texts.test.ts` compara `es-CL.ts` con `docs/ux/textos/animaciones.md`. Primero se cambia la tabla de `redactor-ux`, después el código y las pruebas (`frontend`).

---

### V2-3. Salud y responsabilidad: R1 a R7 y aviso de que no sustituye el consejo profesional

#### V2-3a. Aviso

**Clasificación: apto con cambios.**

- **Hechos.**
  - `AnimationPlayer.tsx` muestra `OrientativeNotice` (`execution.notice`) en la pestaña Ejecución con la animación propia, y `SheetTips.tsx` lo muestra en Consejos.
  - El texto es: «Demostración y consejos orientativos. No son consejo médico ni reemplazan la guía de un profesional. Si sientes dolor, detente.»
  - CA-114 exige además que el aviso diga que la demostración es «esquemática (la figura no representa tu cuerpo ni tu carga)».
  - `execution.notice.figure` (AN-5, D-AN-L06) **no existe** ni en `es-CL.ts` ni en la tabla de `redactor-ux`.
- **Interpretación.** El aviso actual cubre que no reemplaza a un profesional y que hay que detenerse si duele. Falta la parte esquemática de CA-114. La figura v2, con volumen y músculos, se ve más realista que la anterior, así que esa aclaración pesa más ahora.
- **Cambio concreto.** Agregar `execution.notice.figure`, junto a `execution.notice` y solo con `demo.kind === 'own'`. Es el texto del AN-5, ajustado a CA-114:

  > La figura es un esquema: no representa tu cuerpo ni tu carga. Guíate también por los consejos.

- **Términos.** Siguen pendientes los textos de los §7 y §11 del AN-6 (P-AN-8). Los aplica `legal` tras la revisión humana. Ya reflejan que las animaciones las hizo un asistente de IA y que una persona las revisa.

#### V2-3b. Ejercicios R1 a R7 con la sola revisión del dueño

**Clasificación: decisión del usuario registrada.** La **responsabilidad residual queda PENDIENTE DE REVISIÓN HUMANA antes de publicar**.

- **Registro.** El 2026-12-25 el usuario decidió que en R1 a R7 basta su revisión. Esto responde D-AN-L03 con un «sí». La recomendación de una segunda lectura con formación en R1, R3 y R6 queda como recomendación y no bloquea.
- **Hechos.**
  - Ya hay borradores de ejercicios de riesgo: `Muscle-up` (R7, en `vertical-pull.json`), `Upright row` (R5, en `frontal-shoulder.json`) y `Behind-the-neck lat pulldown` (R5, en `vertical-pull.json`). Todos están en `draft`.
  - El patrón `olympic-lift` está en la ola 2 (C1).
  - El tablero dice que 60 consejos siguen en `revisado=no`.
  - Código Civil: todo daño imputable a negligencia debe repararse (art. 2329), y la indemnización se reduce si la víctima se expuso imprudentemente (art. 2330).
  - El proveedor pide no confiar en los resultados sin confirmarlos (Consumer Terms §4).
- **Interpretación.**
  - La decisión es legítima como criterio del dueño, y el aviso y la revisión documentada son la mejor defensa disponible (AN-6). No elimina la responsabilidad frente a un tercero lesionado: solo documenta la diligencia.
  - Que el dueño no tenga formación y que la técnica la haya escrito una IA son justo lo que un tercero alegaría. Por eso conviene que cada revisión de R1 a R7 deje rastro.
- **Qué hace falta antes de publicar** (sin bloquear el desarrollo):
  1. **Una constancia escrita del dueño, con sus propias palabras** (en el PR de la ola o en `docs/tareas/`), de que acepta revisar él solo R1 a R7 sin una persona con formación. La fila del tablero la escribió `scrum` a partir de lo que informó la sesión principal. No es la constancia del dueño (condición c del AN-4).
  2. **El checklist R del AN-4**, anotado por ejercicio en el PR: fecha y rol, sin nombre.
  3. **Coherencia con los consejos** (condición a del AN-4). Si los consejos de un ejercicio R siguen en `revisado=no`, la casilla «coherente con los consejos» no tiene un texto revisado con qué comparar. El dueño decide si los revisa antes o acepta ese riesgo de forma expresa.
  4. **R5** (`Upright row`, `Behind-the-neck lat pulldown` y otros): siguen sujetos a la pregunta Q4 de `pm`, que decide si se quedan en el catálogo (D-AN-L05). La decisión sobre R1 a R7 no la resuelve.
  5. **Olímpicos y `Muscle-up`:** con la decisión del usuario ya no queda «sin animación» por defecto (D-AN-L04). Queda como recomendación de `legal` y como pregunta para el abogado/a.
- **Para el abogado/a:**
  - si publicar animaciones R1 a R7 escritas por una IA y revisadas solo por el dueño, sin formación, podría considerarse culpa grave (verificar);
  - si la constancia escrita del dueño cambia algo frente a los usuarios invitados.

---

### V2-4. Everkinetic (CC BY-SA 4.0) como reserva

#### V2-4a. La figura v2 frente a Everkinetic

**Clasificación: apto.**

- **Hechos.**
  - `PROCEDENCIA.md` declara que la v2 se dibujó sin calco, sin imágenes de referencia y «sin consultar animaciones de otras apps». En la v1, que no se abrieron Everkinetic ni otras fuentes.
  - Las poses de Everkinetic no están en git: solo están el manifiesto pendiente, el emparejamiento y los scripts de descarga.
  - El manifiesto activo (`exercise-media.manifest.json`) está vacío.
  - En la CC BY-SA 4.0, el share-alike se aplica al «Adapted Material», que es el que deriva del material licenciado o se basa en él (§1(a) y §3(b)).
- **Interpretación.**
  - Si la v2 no deriva de las poses, no es material adaptado y la CC BY-SA no la alcanza: queda bajo Apache-2.0 en los términos de V2-1.
  - La afirmación descansa en la declaración del agente. Lo que la refuerza es la comparación humana del AN-3 d (mismas proporciones, mismo encuadre o mismo equipo que la pose del mismo ejercicio).
- **Cambio menor** (no condiciona la clasificación): que `PROCEDENCIA.md` diga para la v2, de forma expresa, que ni `ux` ni `frontend` abrieron `/exercise-media/` ni archivos PNG o SVG de Everkinetic (CA-128 nombra a Everkinetic). `ux` lo agrega.

#### V2-4b. Everkinetic como reserva

**Clasificación: PENDIENTE DE REVISIÓN HUMANA antes de publicar.** Ya lo estaba: PARADA E de la ficha y §1 de este dictamen.

- **Hechos.**
  - `exercise-media.manifest.pending.json` tiene 88 ejercicios de Everkinetic con `legalApproval.humanReviewer: "PENDIENTE"` y `approvedAt: "1970-01-01"`. Están en un archivo pendiente que la app no sirve.
  - El manifiesto usa el commit `446bb9a…` (rama `main`). El §1 de este dictamen cita `6f3ce86…` (rama `master`). Según la [investigación de cobertura](../investigacion/ejecucion-poses-cobertura.md), `main` solo suma dos commits que tocan el `README.md` y el `.travis.yml`, así que los PNG son los mismos.
- **Interpretación.** Nada cambia en el fondo: se mantienen §1, §4 y D-EJ-L02 y D-EJ-L09. Con la animación propia como fuente principal y PC-3 b (retirar las poses al llegar a 261 de 264), la reserva puede llegar a no hacer falta. Entonces se eliminan la sección de Everkinetic de `NOTICE.md` y la de Créditos.
- **Cambios concretos al activarla:**
  - `NOTICE.md` y `LICENSES.txt` citan el commit del manifiesto (`446bb9a…`), no el de `master`;
  - `humanReviewer` lleva un rol, no un nombre (D-FV-L04);
  - nunca se usa una pose como fotograma clave ni como referencia de la figura (AN-7).

---

### V2-5. Ley 19.628 y Ley 21.719: las animaciones no tratan datos personales

**Clasificación: apto.**

- **Hechos.**
  - La biblioteca de patrones va dentro del bundle (`library-data.ts`, importación dinámica local). En `features/execution/animation/` no hay llamadas de red, `localStorage`, IndexedDB ni analítica.
  - La velocidad, la pausa y la posición viven solo en el estado de React y no se guardan.
  - La figura es una sola, con proporciones fijas, «sin ojo» (`figura-v2.md` §1), y no se basa en ninguna persona.
  - La ola A del tablero prevé «cabeza frontal con rasgos».
  - Dato personal es la información sobre personas «identificadas o identificables» (Ley 19.628, art. 2° f). Desde el 15-10-2027 se aplica a «todo tratamiento» (nuevo art. 1°), y la identificabilidad incluye «elementos propios de la identidad física» (nuevo art. 2° f).
- **Interpretación.**
  - Una figura genérica no se refiere a una persona identificada ni identificable, y mostrarla no supone tratar datos de quien mira.
  - Ni hoy (Ley 19.628) ni desde el 15-10-2027 (Ley 21.719) hay tratamiento de datos personales por las animaciones. **El aviso de privacidad no cambia.**
  - Qué ejercicio abre una persona ya forma parte de sus datos de entrenamiento, que cubre el aviso actual. La animación no agrega nada.
- **Condiciones para mantener «apto»:**
  1. Los rasgos de la ola A deben ser genéricos: sin parecido buscado con una persona real, sin referencias a deportistas ni influencers y sin tatuajes, peinados reconocibles ni logos (AN-8).
  2. La figura no se adapta a datos del usuario (estatura, peso, sexo). Si algún día se hace, es tratamiento de datos, quizá sensibles, y hay que revisar el aviso.
  3. Las revisiones (`reviewedAt` y PR) registran rol y fecha, sin nombres (D-FV-L04).
  4. El `{contacto}` de Créditos para reportar errores sigue D-L01 y D-L02: no se publica en git.

---

### Decisiones del dueño (actualización)

| # | Decisión | Estado o valor por defecto |
|---|---|---|
| D-AN-L03 | ¿Basta la revisión del dueño en R1 a R7? | **Sí**, por decisión del usuario del 2026-12-25 (registrada en el tablero). Falta su constancia escrita con sus palabras (V2-3b, punto 1) |
| D-AN-L04 | Olímpicos y `Muscle-up` sin una persona con formación | Ya no quedan sin animación por defecto. Recomendación de `legal`: segunda lectura con formación. PENDIENTE para el abogado/a |
| D-AN-L05 | R5 mientras no se decida Q4 | Sin cambios: sin animación activa hasta Q4 (`pm`) |
| D-AN-L06 | `execution.notice.figure` | Sí, con el texto de V2-3a |
| D-AN-L09 | Textos de crédito finales | `execution.credit.ai` sin cambios; `credits.animations` y `execution.credit.own` con los textos de V2-2 |
| D-AN-L10 | ¿Lo muy legal queda pendiente hasta que la app sea pública? | **Sí**, por decisión del usuario del 2026-12-25. Los pendientes están en la [sección H de la revisión](revision-humana.md#h-animaciones-propias-pendientes-de-revisión-humana-antes-de-publicar-2026-12-25) |

### Supuestos

- `PROCEDENCIA.md` describe con veracidad el proceso. `legal` no lo verificó por su cuenta.
- Solo llegan a producción los ejercicios `active` con `reviewedAt`, y la galería de desarrollo no llega a producción (ADR 0016).
- El ADR 0016 pasó a «Aceptado» (2026-12-25) en el árbol de trabajo, en un cambio de otro agente que aún no tiene commit. Si D5, A7 o PC-3 a PC-5 cambian, hay que revisar esta sección.
- No se confirmó qué términos del proveedor aplican. Los dos ceden los derechos «if any».
- La app no está desplegada. Los usuarios previstos son unos 10 invitados, sin monetización.

### Pendientes para otros agentes (actualización)

`legal` no escribe fuera de `docs/legal/`.

| # | Para | Qué |
|---|---|---|
| P-AN-10 | `redactor-ux` | En `docs/ux/textos/animaciones.md`: `credits.animations` y `execution.credit.own` con los textos de V2-2; nueva fila `execution.notice.figure` (V2-3a); cerrar los pendientes 1, 2 y 4 de esa tabla |
| P-AN-11 | `frontend` | Llevar esos textos a `es-CL.ts`; mostrar `execution.notice.figure` con `demo.kind === 'own'`; actualizar `AnimationCreditsNote.test.tsx` y lo que compare textos |
| P-AN-12 | `ux` (con `frontend`) | `PROCEDENCIA.md`: V2-1.a, V2-1.b y la mención expresa de Everkinetic en la v2 (V2-4a) |
| P-AN-13 | `ux` (ola A) | Rasgos de la cabeza frontal genéricos (V2-5, condición 1) |
| P-AN-14 | `documentador` (B6) | `NOTICE.md` con el texto de V2-1.c; si se activa la reserva, el commit `446bb9a…` (V2-4b) |
| P-AN-15 | `qa` | Prueba de que `execution.notice.figure` se ve en la pestaña Ejecución con animación propia, y de que la pantalla Créditos no dice «propias» a secas |
| P-AN-16 | `pm` | Q4 (R5) y su efecto en los borradores `Upright row` y `Behind-the-neck lat pulldown` |
| P-AN-17 | `legal` (sesión futura, con permiso) | El README de `docs/legal/` no lista `ejecucion.md` en su tabla de documentos y usa la URL `idLey=19628`, que hoy pide una clave de API. Actualizarlo queda fuera de la zona de escritura de esta tarea |

`seguridad` y `finanzas`: nada nuevo que derivar.

No se encontraron instrucciones dirigidas al agente en el contenido web consultado el 2026-12-25.

Borrador: requiere revisión de un abogado humano
