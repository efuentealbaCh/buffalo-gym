BORRADOR. REQUIERE REVISIÓN DE UN ABOGADO HABILITADO EN CHILE. No es asesoría legal.

# Revisión humana de los textos legales de Buffalo Gym

- Fecha: 2026-12-06
- Documentos que se revisan: [términos de uso](terminos-de-uso.md), [aviso de privacidad](aviso-de-privacidad.md) y [consentimientos](consentimientos.md), todos en la versión `1.0-borrador`.
- Régimen aplicable verificado: hoy rige la **Ley 19.628**; la **Ley 21.719** entra en vigencia el **15-10-2027**, por la Ley 21.855 (DO 23-11-2026). Fuentes, fechas y artículos verificados, en el [README](README.md#régimen-aplicable-al-2026-12-06-verificado).
- Nada de este documento afirma que algo «es legal». Son preguntas y riesgos para que los decida una persona habilitada.

## A. Puntos para el abogado o abogada

| # | Punto | Por qué importa | Propuesta del borrador |
|---|---|---|---|
| A-01 | **¿Se aplica la ley?** El responsable es una persona natural que ofrece una app gratis a unos 10 amigos. Desde el 15-10-2027, el nuevo art. 1° (Ley 21.719) excluye «el tratamiento de datos que efectúen las personas naturales en relación con sus actividades personales». El texto vigente de la Ley 19.628 (art. 1°) no tiene esa excepción expresa | Si la excepción se aplicara, bajarían las obligaciones desde 2027; pero el servidor está en internet, hay terceros y se administran cuentas | Redactar como si la ley se aplicara por completo. No apoyarse en la excepción sin un análisis |
| A-02 | **Forma del consentimiento.** La Ley 19.628, art. 4°, exige que la autorización «conste por escrito» y que la revocación también se haga por escrito | ¿Basta una casilla marcada en la app, con versión y fecha guardadas, para cumplirlo? ¿Y un interruptor apagado con registro `grant_removed` para la revocación? | Sí, con el registro guardado ([consentimientos §1 y §3.5](consentimientos.md)). Sin verificar la norma sobre documentos electrónicos que lo respaldaría |
| A-03 | **¿Es dato sensible el historial de entrenamiento?** La Ley 19.628, art. 2° letra g), incluye «los hábitos personales» y «los estados de salud físicos». La Ley 21.719 ya no menciona los hábitos, pero sí «los datos relativos a la salud» | Si lo fuera, el art. 10 de la Ley 19.628 exige ley que lo autorice o consentimiento del titular; y desde 2027 el art. 16 de la Ley 21.719 pide consentimiento expreso. Además, comparar comunicaría datos sensibles | Tratarlo con consentimiento expreso desde el registro y uno aparte para comparar. Mantener fuera del MVP el peso corporal, las medidas y las molestias (P-19, RC-13) |
| A-04 | **Bases de licitud.** Hoy todo descansa en el consentimiento (art. 4°, Ley 19.628). Desde 2027 el art. 13 de la Ley 21.719 agrega contrato e interés legítimo | Si todo depende del consentimiento, retirarlo obligaría a borrar la cuenta. La seguridad (intentos de ingreso con IP) quizá encaje mejor en el interés legítimo | Dejar el consentimiento para hoy y revisar las bases antes del 15-10-2027 |
| A-05 | **Plazo y canal para atender derechos.** La Ley 19.628, art. 16: si no hay respuesta en 2 días hábiles, se puede recurrir al juez civil. La Ley 21.719, art. 11: 30 días corridos, prorrogables una vez, y solicitud por correo, formulario o un medio electrónico equivalente | Un dueño solo, sin correo en la app, debe poder cumplir el plazo | Comprometer 2 días hábiles hoy; canal escrito definido por el dueño (D-L02) |
| A-06 | **Datos en Estados Unidos.** El texto vigente de la Ley 19.628 que se revisó (arts. 1° a 16 y 23) no trae reglas sobre transferencia internacional. Desde 2027, los arts. 27 y 28 de la Ley 21.719 exigen país adecuado, garantías adecuadas (cláusulas) o modelo de cumplimiento; sin eso, solo transferencias específicas y no habituales | ¿Alojar en un encargado de EE. UU. es una «transferencia internacional»? (la Ley 21.719 no la define en el texto leído). ¿Bastan las cláusulas de protección de datos de Cloudflare, Render y Neon? | Hoy: informar y obtener autorización al aceptar el aviso. Antes de 2027: revisar los acuerdos de cada proveedor o mover los datos |
| A-07 | **Proveedores como encargados.** La Ley 19.628, art. 8°, exige un mandato por escrito con las condiciones de uso. La Ley 21.719, art. 15 bis, exige un contrato con contenido mínimo | Con planes gratuitos solo hay términos de adhesión, que el dueño no negocia | Aceptar y archivar los términos y el acuerdo de tratamiento de datos de cada proveedor, si lo ofrecen (sin verificar que exista en los planes gratuitos) |
| A-08 | **Revelar si una cuenta existe.** Conectarse por nombre de usuario exacto confirma si existe una cuenta activa (AQ-01, ADR 0009) | Es una comunicación mínima de un dato (que la persona usa la app) sin su consentimiento previo | Informarlo en el aviso (sección 4) y en la pantalla de registro; limitar los intentos (hallazgo F-08). Alternativa más protectora: responder lo mismo exista o no, y que la solicitud quede «enviada» sin confirmar |
| A-09 | **Garantías y responsabilidad.** Exclusiones de los términos, §8 y §9 | El art. 23 de la Ley 19.628 obliga a indemnizar el daño patrimonial y moral por tratamiento indebido. Sin verificar si la Ley 19.496 (consumidor) se aplica a un servicio gratuito entre amigos | Redacción prudente («en la medida en que la ley lo permita»); que la revise el abogado o abogada |
| A-10 | **Ley y tribunal** (términos, §13) | Falta definir el tribunal o dejarlo según las reglas generales | Pendiente |
| A-11 | **Acceso técnico del dueño a la base** | La ley ([art. 7°, Ley 19.628](README.md#artículos-citados-en-estos-borradores-texto-verificado)) impone secreto; el dueño puede leer todo | Compromisos explícitos en el aviso (sección 4) y bitácora de accesos (D-L05) |
| A-12 | **Conservar el registro de consentimiento tras borrar una cuenta** (AQ-18): queda el evento en el registro de la otra persona, sin nombre | ¿Es un dato personal residual? ¿Hay base para conservarlo? | Conservarlo anónimo porque es el registro de la otra persona (sirve para probar su propio consentimiento) |
| A-13 | **Mayoría de edad por simple declaración** | Sin verificación real; el art. 16 quáter de la Ley 21.719 protege a niños y adolescentes desde 2027 | Declaración, invitaciones personales y borrado si se detecta a un menor (D-L08) |
| A-14 | **Incidentes.** La Ley 19.628 vigente no tiene un deber de notificación en los artículos revisados; la Ley 21.719, art. 14 sexies, sí, desde 2027 | Compromiso voluntario de avisar a las personas | 72 horas, por el medio de contacto (D-L06) |
| A-15 | **Datos del responsable en un repositorio público.** El aviso debe identificar al responsable y su contacto; el repositorio es público | Publicar nombre y contacto en git es permanente | Dejar marcadores en el repositorio y completar los datos en el despliegue (D-L01) |
| A-16 | **Preparar el cambio de régimen** | Desde el 15-10-2027: Agencia, portabilidad, oposición, 30 días de plazo y la información del art. 14 ter | Revisar los textos antes de esa fecha, con versión `2.0` |
| A-17 | **Ficha visual del ejercicio** (2026-12-12): aviso de técnica, mapa y consejos escritos por un asistente de IA, Créditos y `NOTICE.md`, e imágenes de Everkinetic (CC BY-SA) descargadas al compilar (fase 2). Dictamen completo en [ficha-visual.md](ficha-visual.md) | Un consejo erróneo puede causar una lesión; la Ley 17.336 (arts. 1°, 5° y 7°) parece exigir un autor persona natural, así que lo escrito por IA puede no estar protegido; la fase 2 distribuye imágenes BY-SA con procedencia no confirmada | Cinco dictámenes, todos «apto con cambios» y **pendientes de revisión humana**; decisiones D-FV-L01 a D-FV-L07. El §7 de los términos debe actualizarse (P-L6). Sin la revisión humana no se llena `legalApproval` ni se sigue con la fase 2 (PARADA E) |
| A-18 | **Animaciones propias con la figura v2** (2026-12-25). Dictamen en [ejecucion.md, actualización con la figura v2](ejecucion.md#animaciones-propias-actualización-con-la-figura-v2-2026-12-25) | Figura y movimientos hechos por asistentes de IA; R1 a R7 revisados solo por el dueño, por decisión del usuario; Everkinetic como reserva | Puntos pendientes en la [sección H](#h-animaciones-propias-pendientes-de-revisión-humana-antes-de-publicar-2026-12-25). Por decisión del usuario, no bloquean el desarrollo y se resuelven antes de publicar la app |

## B. Qué revisar en cada texto

| Texto | Qué mirar con más cuidado |
|---|---|
| [Aviso de privacidad](aviso-de-privacidad.md) | Que cubra lo que pide el art. 12 de la Ley 19.628 (procedencia, destinatario, propósito, a quién se transmiten) y, por adelantado, la lista del art. 14 ter de la Ley 21.719; tabla de conservación; sección 5 (EE. UU.); compromisos del dueño (sección 4) |
| [Términos de uso](terminos-de-uso.md) | §7 (salud), §8 y §9 (garantías y responsabilidad), §10 (desactivación), §11 (licencias), §13 (ley y tribunal) |
| [Consentimientos](consentimientos.md) | Separación de las casillas; texto de `legal.register.privacy`, que junta la autorización general, la de EE. UU. y la del acceso técnico; textos de `share.consent.*`; revocación |
| Versiones cortas para la UI | Que no omitan nada esencial respecto de la versión completa (sobre todo la revelación del nombre de usuario, el acceso técnico y EE. UU.) |

## C. Decisiones del dueño como responsable de los datos

Cada una tiene un valor por defecto que usan los borradores. El dueño debe confirmarlas o cambiarlas antes de invitar a una persona real.

| # | Decisión | Por defecto en el borrador |
|---|---|---|
| D-L01 | ¿Se publican en el repositorio el nombre y el contacto del responsable, o se completan solo en el despliegue? | Solo en el despliegue (por ejemplo, desde variables de entorno o un archivo fuera de git). En el repositorio quedan los marcadores `[…]` |
| D-L02 | Medio de contacto escrito para consultas y derechos (no hay correo en la app) | `[MEDIO DE CONTACTO]`: un correo dedicado del dueño. Debe ser escrito y permitir demostrar fecha y contenido |
| D-L03 | Plazo máximo para conservar una cuenta desactivada | 12 meses; después, aviso y borrado |
| D-L04 | Retención de los respaldos de la base (`backups/`, fuera del repositorio) | 30 días, rotando |
| D-L05 | ¿Bitácora de accesos técnicos a datos de una persona? | Sí: fecha, motivo y qué datos; disponible para quien lo pida |
| D-L06 | Aviso de incidentes a las personas | Dentro de 72 horas desde que el dueño lo sepa |
| D-L07 | ¿Se puede cambiar el nombre de usuario? (hoy no hay ruta para hacerlo) | No en la app; a pedido, el dueño lo cambia directamente en la base y lo anota en la bitácora. Alternativa: borrar la cuenta y crear otra |
| D-L08 | Qué hacer si una cuenta es de una persona menor de 18 años | Desactivar y borrar sus datos, y avisarle por un canal de contacto |
| D-L09 | Aviso antes de cerrar el servicio | 30 días, con tiempo para exportar |
| D-L10 | ¿El dueño informa el motivo al desactivar una cuenta? | Sí, por escrito, salvo que hacerlo comprometa la seguridad |
| D-L11 | Plazo de respuesta a solicitudes | 2 días hábiles (A-05) |
| D-L12 | ¿Respuesta neutra al buscar un nombre de usuario (A-08)? | No: se mantiene el diseño aprobado (AQ-01) y se informa. Cambiarlo requiere volver a `arquitecto` |
| D-L13 | ¿Licencia propia para `docs/legal/` (por ejemplo, la misma Apache-2.0 del repositorio)? | Sin licencia aparte: se rige por la del repositorio |

## D. Antes de invitar a una persona real (CA-85)

Todo debe estar cumplido. Mientras tanto, la función de invitar queda deshabilitada en el entorno donde se usen personas reales; las cuentas de prueba con datos ficticios no cuentan.

1. [ ] Volver a verificar en BCN la vigencia de la Ley 21.719 y que no haya otra modificación posterior a la Ley 21.855. Anotar la fecha de consulta.
2. [ ] Un abogado o abogada habilitado en Chile revisó los tres textos y los puntos A-01 a A-16. Sus cambios están incorporados.
3. [ ] El dueño tomó las decisiones D-L01 a D-L13.
4. [ ] Los textos pasan de `1.0-borrador` a `1.0` (o a la versión que corresponda) en `docs/legal/` y en `packages/shared/src/legal.ts`.
5. [ ] Los marcadores `[NOMBRE COMPLETO DEL DUEÑO]`, `[COMUNA]`, `[MEDIO DE CONTACTO]` y `[URL DEL REPOSITORIO]` están completos en lo que ve la persona (según D-L01).
6. [ ] El canal de contacto funciona y se probó.
7. [ ] El dueño aceptó y guardó una copia de los términos y del acuerdo de tratamiento de datos de Cloudflare, Render y Neon. Las regiones desplegadas coinciden con el aviso (sección 4).
8. [ ] La app guarda la versión aceptada de los cuatro textos (hallazgo F-02 resuelto o aceptado por el usuario).
9. [ ] La app rechaza versiones `-borrador` en el entorno con personas reales (F-07).
10. [ ] Las pruebas de CA-49, CA-51, CA-54, CA-55, CA-58, CA-59, CA-36 y CA-37 están en verde; la exportación incluye dispositivos y aceptaciones (F-05).
11. [ ] Las lápidas no conservan contenido borrado, o el aviso dice la verdad sobre eso (F-01).
12. [ ] `seguridad` revisó autenticación, compartir, límites e higiene del repositorio sin hallazgos críticos ni altos abiertos (paso 21).
13. [ ] Hay un procedimiento escrito, aunque sea corto, para: atender solicitudes de derechos (registro de solicitudes y respuestas), incidentes, respaldos con retención (D-L04) y bitácora de accesos (D-L05).
14. [ ] El repositorio no tiene datos personales reales ni secretos, tampoco en el historial (NF-14).
15. [ ] Hay un recordatorio para revisar los textos antes del 15-10-2027 (A-16).

## E. Riesgos de licencias

| # | Riesgo | Qué se verificó | Recomendación |
|---|---|---|---|
| E-01 | **Repositorio público con Apache-2.0.** Todo lo que entra al historial es público y permanente, incluidos datos personales, respaldos o secretos que se suban por error | `LICENSE` del repositorio; ADR 0012 y NF-14 | Mantener la higiene del ADR 0012. Los textos legales con datos reales del dueño no se commitean (D-L01). Si se filtra un dato personal, reescribir el historial no basta: hay que tratarlo como incidente |
| E-02 | **Catálogo propio** (`catalog/own/nombres-ejercicios.csv`, 285 filas). Según [pending.md](../pending.md), lo escribió un asistente de IA «sin copiar de ninguna base», y AQ-06 lo publica con Apache-2.0 | No se verificó la procedencia fila por fila. No se verificó cómo trata la ley chilena la autoría de contenido generado con IA | Riesgo bajo: son nombres genéricos de ejercicios. Recomendación: que el dueño revise la lista núcleo (CAT-02, ya pedido) y declare en `NOTICE.md` que es una lista propia, sin derivar de bases de terceros. No agregar instrucciones ni imágenes de terceros sin licencia (CAT-06) |
| E-03 | **Fuentes Barlow y Barlow Condensed (OFL-1.1)** | Texto de la OFL en el repositorio de Barlow: (1) no se venden solas; (2) se pueden incluir y redistribuir con software si cada copia lleva el aviso de copyright y la licencia; (3) no se puede usar un «Reserved Font Name» en versiones modificadas (Barlow no declara ninguno); (5) se distribuyen solo bajo la OFL. Registro npm: `@fontsource/*` 5.3.1 con licencia `OFL-1.1` | El subconjunto latino es una «Modified Version» según la OFL; se permite y no exige renombrar, porque no hay nombre reservado. Las fuentes **no quedan bajo Apache-2.0**: `NOTICE.md` (paso 22, `documentador`) debe decirlo e incluir el aviso de copyright y el texto de la OFL. La app debe distribuirlos con los archivos de fuente (por ejemplo, en «Créditos» o como archivo junto a los `woff2` del build). Comprobar que el paquete npm incluye el `LICENSE` (sin verificar) |
| E-04 | **Nombre «Buffalo Gym» y logo** | La sección 6 de Apache-2.0 no da permiso para usar marcas del licenciante. No se buscó en INAPI si hay marcas parecidas registradas (sin verificar) | Antes de publicar fuera del grupo, buscar en INAPI. Los términos ya aclaran que el nombre y el logo no se licencian (§11) |
| E-05 | **Imágenes de RepDB (fase 2)** | No se revisó su licencia en esta tarea; la investigación del proyecto dice que prohíbe republicar el dataset | Revisión legal propia antes de la fase 2 (P-25). Nunca subirlo al repositorio |
| E-06 | **openGym (AGPL-3.0) y Gym visual** | Requisitos y ADR 0007 | Mantener la exclusión: no copiar código, textos, traducciones ni imágenes |
| E-07 | **Licencias de las dependencias npm** | No se revisaron | `devops` o `seguridad` pueden agregar una revisión automática de licencias (propuesta; no es una dependencia aprobada) |

## F. Hallazgos técnicos derivados a otros agentes

`legal` no modifica código ni esquema. Cada punto va al agente indicado. Los cambios de esquema vuelven al usuario (punto de control 2 de la arquitectura).

| # | Hallazgo | Severidad | Para | Arreglo sugerido |
|---|---|---|---|---|
| F-01 | Las lápidas (`deleted_at`) «no se purgan en el MVP» (`docs/architecture.md`, columnas comunes). Si la fila conserva su contenido, un entrenamiento o una nota «borrada» sigue en el servidor y en los respaldos, en contra de lo que la persona espera | Media | `arquitecto`, `dba` | Al poner la lápida, vaciar los campos de contenido (notas, pesos, nombres) y conservar solo `id`, `user_id`, `deleted_at` y `seq`. Si no se hace, el aviso (sección 6) debe decirlo |
| F-02 | No queda registrada la **versión** de la declaración de mayoría de edad (`users.adult_declared_at`) ni del consentimiento para comparar (`share_events`) | Media | `arquitecto`, `dba`, `backend` | Ampliar `legal_acceptances.document` a `('terms','privacy','age-declaration','sharing-consent')`, o agregar `consent_version` a `share_events` y `adult_declaration_version` a `users`. Es un cambio de esquema: requiere el OK del usuario |
| F-03 | `login_attempts` guarda la IP y el nombre de usuario escrito; la purga diaria debe funcionar de verdad | Baja | `backend`, `qa` | Prueba de que la purga borra lo que tiene más de 1 día |
| F-04 | Con `legal.pending = true` no se restringen las rutas (ADR 0005) | Baja | `arquitecto`, `backend` | Permitir solo leer los textos, aceptar, exportar, borrar la cuenta y cerrar sesión; la sincronización de lo pendiente puede seguir para no perder datos |
| F-05 | La exportación (CA-36) no menciona los dispositivos (el ADR 0011 dice que sí), las aceptaciones legales ni la fecha de la declaración de mayoría de edad | Baja | `frontend`, `backend` | Incluir `GET /devices`, `legal_acceptances` y `adult_declared_at` en el archivo exportado |
| F-06 | No está definida la retención de los respaldos locales ni la del historial de restauración de Neon (sin verificar cuánto guarda Neon en el plan gratuito) | Media | `devops` | Rotación según D-L04; documentarlo en `operations.md` |
| F-07 | Nada impide hoy aceptar una versión `-borrador` en un entorno con personas reales (CA-85) | Media | `backend`, `devops` | Variable de entorno (por ejemplo, `ALLOW_DRAFT_LEGAL`, falsa por defecto fuera de local) que rechace el registro y las invitaciones si alguna versión termina en `-borrador` |
| F-08 | `POST /connections` revela si un nombre de usuario existe; solo lo frena el límite general de 60 peticiones por minuto | Media | `seguridad` | Un límite propio más bajo (por ejemplo, 10 búsquedas por hora por usuario), o la respuesta neutra de A-08 |
| F-09 | No se sabe qué registros técnicos (IP, rutas) guardan Render y Cloudflare, ni por cuánto tiempo | Baja | `devops`, `seguridad` | Verificarlo antes de desplegar y completar la sección 4 del aviso |
| F-10 | El acceso técnico del dueño (`DATABASE_URL` en su equipo) no deja rastro | Baja | `seguridad`, `devops` | Bitácora manual (D-L05) y la `DATABASE_URL` de producción solo en el equipo del dueño |

## G. Supuestos de los borradores

- El dueño es una persona natural domiciliada en Chile y es el único responsable de los datos. No hay empresa ni otras personas que administren.
- La app no se despliega todavía. Los proveedores y regiones del aviso son los del ADR 0003, a confirmar en el despliegue.
- No hay correo electrónico en la app (AQ-12). El canal formal de contacto es externo (D-L02).
- Los datos de entrenamiento se tratan como posiblemente sensibles (A-03).
- La app de escritorio con Electron (fase 2) no está cubierta. Cuando exista, hay que revisar el aviso (dispositivo `desktop_app`, descargas).
- Las claves de texto (`legal.*`, `privacy.*`, `share.*`) son propuestas; `redactor-ux` y `frontend` pueden renombrarlas sin cambiar el contenido.

## H. Animaciones propias: pendientes de revisión humana antes de publicar (2026-12-25)

El usuario decidió el 2026-12-25 que lo muy legal, o lo que necesite criterio humano, queda pendiente hasta que la app se haga pública, sin bloquear el desarrollo. Esa decisión está registrada en el [tablero](../tareas/animaciones-ejercicios.md). Estos puntos deben estar resueltos **antes de mostrar la app a personas reales** y se suman a la lista D.

Dictamen completo: [ejecucion.md, actualización con la figura v2](ejecucion.md#animaciones-propias-actualización-con-la-figura-v2-2026-12-25).

| # | Pendiente | Quién decide | Origen |
|---|---|---|---|
| H-01 | **Autoría de lo hecho con IA.** ¿Tienen autor protegido en Chile la figura v2 y los patrones (Ley 17.336, arts. 1°, 5° y 7°)? ¿Basta con que el dueño dirija, seleccione y apruebe? ¿Qué efecto tiene el art. 8° en los programas cuando quien produce es un sistema? ¿Conviene declarar en `NOTICE.md` o en `LICENSE` que algunas partes pueden no estar protegidas? | Abogado/a | V2-1 |
| H-02 | **Responsabilidad en R1 a R7.** ¿Podría considerarse culpa grave publicar animaciones de riesgo escritas por una IA y revisadas solo por el dueño, sin formación (verificar)? ¿Cambia algo su constancia escrita frente a los invitados? | Abogado/a | V2-3b |
| H-03 | **Constancia escrita del dueño, con sus palabras**, de que en R1 a R7 basta su revisión, sin una persona con formación (en el PR de la ola o en `docs/tareas/`). La fila del tablero la escribió `scrum` y no la sustituye | Dueño | V2-3b, punto 1 |
| H-04 | **Consejos de R1 a R7 en `revisado=no`:** revisarlos antes de activar las animaciones R, o aceptar de forma expresa que la casilla «coherente con los consejos» se marca sin un texto revisado | Dueño | V2-3b, punto 3 |
| H-05 | **Olímpicos y `Muscle-up`:** ¿se activan con la sola revisión del dueño o se busca una segunda lectura con formación (recomendación de `legal`)? | Dueño (con el abogado/a si lo desea) | V2-3b, punto 5; D-AN-L04 |
| H-06 | **Everkinetic como reserva:** revisión humana del §1 y del §4 de `ejecucion.md` y del dictamen de la ficha (fase 2) antes de pasar cualquier pose al manifiesto activo. Hoy hay 88 en `exercise-media.manifest.pending.json` con `humanReviewer: "PENDIENTE"`. O bien decidir PC-3 b y retirar la reserva | Abogado/a y dueño | V2-4b; PARADA E |
| H-07 | **Textos finales para publicar:** `execution.credit.ai`, `credits.animations`, `execution.credit.own` y `execution.notice.figure` (V2-2 y V2-3a), y los §7 y §11 de los términos con el texto del AN-6 (P-AN-8) | Abogado/a y dueño | V2-2, V2-3a |
| H-08 | **Deber de declarar el uso de IA:** volver a comprobar, antes de publicar, si el proyecto de ley de IA (boletines 16821-19 y 15869-19) se publicó y si impone deberes de transparencia. El 2026-12-25 no se pudo verificar en una fuente oficial | Abogado/a (o `legal`, en una nueva consulta) | V2-1, fuentes |
| H-09 | **Vigencia:** volver a comprobar que la Ley 21.719 rige desde el 15-10-2027 y que no hay otra modificación (lista D, punto 1). Usar la URL con `idNorma=141599` para la Ley 19.628: la de `idLey=19628` pidió el 2026-12-25 una clave de API | `legal` o dueño | Régimen al 2026-12-25 |

Borrador: requiere revisión de un abogado humano
