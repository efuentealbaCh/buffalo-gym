BORRADOR. REQUIERE REVISIÓN DE UN ABOGADO HABILITADO EN CHILE. No es asesoría legal.

# Textos legales de Buffalo Gym

- Estado: **borrador `1.0-borrador`**, sin revisión humana. No se puede mostrar a una persona real para que lo acepte (CA-85, punto de control 3 de la [arquitectura](../architecture.md#puntos-de-control-humano)).
- Fecha: 2026-12-06
- Autor: agente `legal` (paso 11c del [tablero](../tareas/buffalo-gym-mvp.md)). Pendiente de revisión por un abogado o abogada habilitado en Chile y de las decisiones del dueño.
- Entradas: [requisitos](../requisitos/buffalo-gym-mvp.md) (NF-12, NF-13, NF-15, CA-36, CA-37, CA-46, CA-49, CA-50, CA-51 a CA-59, CA-85), [arquitectura](../architecture.md) y los ADR [0003](../adr/0003-hosting-gratuito.md), [0005](../adr/0005-autenticacion-dos-cuentas.md), [0009](../adr/0009-comparacion-consentimiento-y-aislamiento.md), [0010](../adr/0010-unidades-kg-lb.md) y [0011](../adr/0011-dispositivos.md).

## Documentos

| Archivo | Qué contiene | Id de documento | Versión |
|---|---|---|---|
| [terminos-de-uso.md](terminos-de-uso.md) | Términos de uso, versión completa y versión corta para la UI | `terms` | `1.0-borrador` |
| [aviso-de-privacidad.md](aviso-de-privacidad.md) | Aviso de privacidad, versión completa, versión corta y texto de Ajustes > Privacidad | `privacy` | `1.0-borrador` |
| [consentimientos.md](consentimientos.md) | Casillas del registro (términos, privacidad, mayoría de edad), consentimiento para comparar por categoría y su revocación, y nueva aceptación cuando cambia una versión | `age-declaration`, `sharing-consent` | `1.0-borrador` |
| [ficha-visual.md](ficha-visual.md) | Dictamen sobre la ficha visual: aviso de técnica, procedencia del mapa hecho con IA, Créditos, `NOTICE.md` e imágenes de Everkinetic (fase 2). Fecha 2026-12-12 | (no se acepta) | (no aplica) |
| [revision-humana.md](revision-humana.md) | Lista de revisión para abogado/a, decisiones del dueño, requisitos antes de invitar a una persona real, riesgos de licencias y hallazgos técnicos | (no se acepta) | (no aplica) |

La línea «BORRADOR…» del comienzo y la marca final de cada archivo no forman parte del texto que ve la persona en la app.

## Régimen aplicable al 2026-12-06 (verificado)

**Cambio respecto de lo que suponían los requisitos:** los requisitos (NF-12, riesgos) y el encargo daban por supuesto que la Ley 21.719 entraba en vigencia el 1-12-2026. **Ya no es así.** La Ley 21.855, publicada en el Diario Oficial el 23-11-2026, cambió esa fecha al **15 de octubre de 2027**.

| Norma | Estado al 2026-12-06 | Qué significa para Buffalo Gym |
|---|---|---|
| Ley 19.628, sobre protección de la vida privada | **Vigente**, texto de BCN con fecha de versión 2022-11-10 | Es el régimen que se aplica hoy a la primera invitación |
| Ley 21.719 (publicada el 13-12-2024, promulgada el 25-11-2024) | **Publicada, aún sin vigencia.** Su artículo primero transitorio, en el texto consolidado de BCN, dice que las modificaciones a la Ley 19.628 «entrarán en vigencia el 15 de octubre de 2027» | Los textos se redactaron para cumplir ya con lo que exige la Ley 19.628 y, en lo posible, con lo que exigirá la Ley 21.719. Hay que revisarlos antes del 15-10-2027 |
| Ley 21.855 (publicada el 23-11-2026, promulgada el 19-11-2026) | **Vigente.** Su artículo único, numeral 2, dice: «Sustitúyese, en el artículo primero transitorio, la frase "día primero del mes vigésimo cuarto posterior a la publicación de esta ley en el Diario Oficial" por "15 de octubre de 2027"». También amplía el Consejo Directivo de la Agencia de tres a cinco consejeros | Posterga la Ley 21.719. No cambia, según el texto leído, los derechos ni las obligaciones de fondo de la Ley 21.719 |

Nota sobre los metadatos de BCN: el XML consolidado de la Ley 21.719 ya trae la fecha «15 de octubre de 2027», pero marca su versión como 2026-02-05 y el artículo primero transitorio como 2024-12-13. La publicación de la Ley 21.855 en el Diario Oficial (CVE 2907953) confirma el cambio. Antes de invitar a una persona real, vuelve a comprobar que no se haya publicado otra modificación.

### Fuentes consultadas el 2026-12-06

| Fuente | URL | Qué se verificó |
|---|---|---|
| BCN LeyChile, Ley 21.719 (idNorma 1209272), XML oficial | <https://www.leychile.cl/Consulta/obtxml?opt=7&idNorma=1209272> (ficha: <https://www.bcn.cl/leychile/navegar?idNorma=1209272>) | Fechas de publicación y promulgación; artículo primero transitorio; arts. 1°, 1° bis, 2° (definiciones), 3°, 4° a 7°, 9° a 13, 14 ter, 14 sexies, 14 septies, 15 bis, 16, 16 quáter, 27, 28 y 35 del texto que la Ley 21.719 da a la Ley 19.628 |
| BCN LeyChile, Ley 21.855 (idNorma 1230520), XML oficial | <https://www.leychile.cl/Consulta/obtxml?opt=7&idLey=21855> (ficha: <https://www.bcn.cl/leychile/navegar?idNorma=1230520>) | Texto completo: nueva fecha de vigencia y cambios al Consejo Directivo |
| Diario Oficial, edición 44.606, 23-11-2026, CVE 2907953 | <https://www.diariooficial.interior.gob.cl/publicaciones/2026/11/23/44606/01/2907953.pdf> | Publicación oficial de la Ley 21.855 |
| BCN LeyChile, Ley 19.628 (idNorma 141599), XML oficial | <https://www.leychile.cl/Consulta/obtxml?opt=7&idLey=19628> (ficha: <https://www.bcn.cl/leychile/navegar?idNorma=141599>) | Texto vigente: arts. 1° a 16 y 23 |
| Licencia de Barlow (OFL-1.1) en el repositorio de sus autores | <https://raw.githubusercontent.com/jpt/barlow/main/OFL.txt> | Condiciones 1 a 5 de la OFL; Barlow no declara «Reserved Font Name» |
| Registro npm de `@fontsource/barlow` y `@fontsource/barlow-condensed` | <https://registry.npmjs.org/@fontsource/barlow/latest>, <https://registry.npmjs.org/@fontsource/barlow-condensed/latest> | Versión 5.3.1, licencia declarada `OFL-1.1` |
| `LICENSE` del repositorio (Apache-2.0) | [../../LICENSE](../../LICENSE) | Secciones 4 (redistribución) y 6 (marcas) |

Los medios y estudios jurídicos que aparecieron en las búsquedas (por ejemplo, diarioconstitucional.cl) solo sirvieron para encontrar la Ley 21.855. Lo citado sale de BCN y del Diario Oficial.

### Artículos citados en estos borradores (texto verificado)

Solo se citan estos. El resto de las obligaciones se describe en general y se marca «sin verificar».

| Norma y artículo | Qué dice, en resumen (el texto exacto está en la fuente) | Dónde se usa |
|---|---|---|
| Ley 19.628, art. 2°, letra g) | Son datos sensibles, entre otros, los que se refieren a «los hábitos personales» y a «los estados de salud físicos o psíquicos» | Calificación del historial de entrenamiento ([revisión](revision-humana.md#a-puntos-para-el-abogado-o-abogada), punto A-03) |
| Ley 19.628, art. 4° | El tratamiento requiere ley que lo autorice o consentimiento expreso; la persona debe ser «debidamente informada» del propósito y de la posible comunicación al público; la autorización «debe constar por escrito» y «puede ser revocada, aunque sin efecto retroactivo, lo que también deberá hacerse por escrito» | Casillas del registro y consentimiento para comparar |
| Ley 19.628, art. 7° | Quienes trabajan en el tratamiento de datos deben guardar secreto, también después de terminar esa actividad | Compromiso del dueño sobre su acceso técnico |
| Ley 19.628, art. 8° | Si el tratamiento se hace por mandato, el mandato «deberá ser otorgado por escrito», con las condiciones de uso de los datos | Proveedores de hosting (punto A-07) |
| Ley 19.628, art. 9° | Los datos se usan solo para los fines para los que se recolectaron | Finalidades del aviso |
| Ley 19.628, art. 10 | Los datos sensibles no se tratan salvo que la ley lo autorice, haya consentimiento del titular u otra excepción | Punto A-03 |
| Ley 19.628, art. 11 | El responsable debe cuidar los datos «con la debida diligencia, haciéndose responsable de los daños» | Seguridad |
| Ley 19.628, art. 12 | Derecho a información sobre los propios datos (procedencia, destinatario, propósito y a quién se transmiten regularmente), a modificación, a eliminación o bloqueo; gratis; copia gratuita del registro alterado, con nueva copia sin costo tras al menos seis meses | Derechos del aviso |
| Ley 19.628, art. 13 | Esos derechos no se pueden limitar por ningún acto o convención | Términos (no se renuncia a derechos) |
| Ley 19.628, art. 16 | Si el responsable no se pronuncia dentro de dos días hábiles, o deniega por una causa distinta de la seguridad de la Nación o el interés nacional, el titular puede recurrir al juez de letras en lo civil del domicilio del responsable | Plazo de respuesta |
| Ley 19.628, art. 23 | El responsable indemniza el daño patrimonial y moral que cause por el tratamiento indebido | Riesgos (revisión) |
| Ley 21.719, art. 1° (nuevo texto del art. 1° de la Ley 19.628), inciso final | La ley no se aplicará «al tratamiento de datos que efectúen las personas naturales en relación con sus actividades personales» | Punto A-01 (desde el 15-10-2027) |
| Ley 21.719, art. 2° letra p) y art. 12 | Consentimiento libre, específico, inequívoco e informado, previo, por declaración o acto afirmativo claro; revocable en cualquier momento, sin expresión de causa y por medios similares, sin efecto retroactivo; el responsable debe probarlo | Consentimiento para comparar |
| Ley 21.719, arts. 5° a 9° | Derechos de acceso, rectificación, supresión, oposición, bloqueo y portabilidad (esta última, en formato electrónico estructurado, genérico y de uso común) | Derechos del aviso, a partir del 15-10-2027 |
| Ley 21.719, art. 11 | Solicitud escrita; el responsable acusa recibo y responde a más tardar en 30 días corridos, prorrogables una vez por 30; si deniega, informa el plazo de 30 días hábiles para reclamar ante la Agencia | Plazo de respuesta desde el 15-10-2027 |
| Ley 21.719, art. 14 ter | Lista de información que el responsable debe mantener a disposición del público (política con fecha y versión, identificación, contacto, categorías de datos, destinatarios, finalidades, base de legitimidad, medidas de seguridad, derechos, transferencias internacionales, plazo de conservación, fuente, retiro del consentimiento, decisiones automatizadas) | Estructura del aviso de privacidad |
| Ley 21.719, art. 14 sexies | Reporte a la Agencia de vulneraciones de seguridad con riesgo razonable; aviso a los titulares en ciertos casos | Incidentes |
| Ley 21.719, art. 15 bis | Tratamiento por encargado, regido por un contrato con contenido mínimo | Punto A-07 |
| Ley 21.719, art. 16 quáter | Niños y niñas son menores de 14 años; adolescentes, de 14 a 18; reglas de consentimiento para cada grupo | Mayoría de edad |
| Ley 21.719, arts. 27 y 28 | Transferencia internacional lícita con país adecuado, garantías adecuadas o modelo de cumplimiento; sin ellas, solo transferencias específicas y no habituales en los supuestos que enumera (por ejemplo, consentimiento expreso para una transferencia «específica y determinada») | Datos fuera de Chile (punto A-06) |
| Ley 21.719, art. 35 | Multas de hasta 5.000, 10.000 y 20.000 UTM para infracciones leves, graves y gravísimas | Riesgos (revisión) |

## Cómo guarda la app cuál versión aceptó cada persona

La arquitectura ([ADR 0005](../adr/0005-autenticacion-dos-cuentas.md), «Versiones legales») fija las versiones como constantes de `packages/shared/src/legal.ts` y las guarda en `legal_acceptances (user_id, document, version, accepted_at)`. Propuesta de constantes, que implementa `backend` en el paso 14a o 15a:

```ts
// packages/shared/src/legal.ts (propuesta de `legal`; la implementa `backend`)
export const LEGAL_VERSIONS = {
  terms: "1.0-borrador",
  privacy: "1.0-borrador",
  ageDeclaration: "1.0-borrador",
  sharingConsent: "1.0-borrador",
} as const;
// Regla: una versión que termina en "-borrador" nunca se acepta en un entorno con personas reales (CA-85).
```

Reglas de versionado:

1. Cualquier cambio de contenido en un texto que se acepta crea una versión nueva (`1.1`, `2.0`). Cambiar solo una errata de forma no la crea, pero se anota en el historial de git.
2. Cuando la revise un abogado o abogada y el dueño la apruebe, `1.0-borrador` pasa a `1.0`. La app pide aceptarla otra vez (`GET /me` devuelve `legal.pending = true`).
3. Las versiones anteriores siguen en el historial de git del repositorio, que es público. Así cualquiera puede ver qué texto aceptó en cada fecha.
4. Los valores caben en `legal_acceptances.version` (de 1 a 20 caracteres).

Diferencias con la arquitectura, que deben resolver `arquitecto` y `dba` (detalle en la [revisión](revision-humana.md#f-hallazgos-técnicos-derivados-a-otros-agentes)):

- La arquitectura menciona un borrador `0-draft` para el desarrollo local. Por indicación del encargo se usa `1.0-borrador`.
- `legal_acceptances.document` solo admite `terms` y `privacy`. La declaración de mayoría de edad se guarda como `users.adult_declared_at`, sin versión, y el consentimiento para comparar se guarda en `share_events`, también sin versión del texto mostrado.

Borrador: requiere revisión de un abogado humano
