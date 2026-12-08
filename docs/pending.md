# Observaciones pendientes

Preguntas y decisiones por confirmar. Que un punto esté aquí no prueba el estado real: contrástalo con el código y el entorno antes de darlo por resuelto. Al resolverlo, pásalo al documento que corresponda y bórralo de aquí.

Revisado el 2026-12-08 contra `develop` (dfabfb8). Las preguntas Q-xx resueltas se quitaron; las que siguen abiertas están en la sección siguiente.

## Abiertas: bloquean invitar a personas reales o publicar

- **Revisión humana de textos legales (CA-85).** Los textos de `legal` son borradores (`1.0-borrador` en `/auth/status`). Pasan por revisión humana antes de invitar a nadie. Ver [revisión humana](legal/revision-humana.md).
- **Pruebas manuales en dispositivos reales (CA-01 Android, CA-02 iPhone).** Solo hay pruebas automáticas. Preguntas abiertas: qué teléfonos usan las personas del grupo (Q-18) y si basta el Chrome de escritorio con `chrome://inspect` para Android.
- **Cuota de Cloudflare Workers.** Confirmar que el plan gratuito cubre el tráfico previsto antes del despliegue. El despliegue exige ✅producción.
- **Cifrado de respaldos.** `pnpm db:backup` deja los archivos sin cifrar (`pg_dump` no cifra). Cifrarlos de forma automática o fijar el procedimiento obligatorio fuera de este equipo. Ver [operación](operations.md#respaldo-nf-11).
- **Activar el escaneo de secretos en GitHub** (configuración del repositorio público, no de este código). Pendiente de hacerlo en la configuración de GitHub.

## Abiertas: deuda técnica y seguridad

- **Lápidas sin tope.** Las bajas de sincronización (lápidas) no tienen tope de cantidad. Decidir si se limitan o se purgan y con qué plazo.
- **Cuatro vulnerabilidades moderadas en dependencias de desarrollo.** `pnpm audit` (2026-12-08) las reporta en `minimatch` (GHSA-c859-jr93-m5j4) y `glob` (GHSA-c6wh-w8c3-cv3g), por `workbox-build` en `apps/web` y por `archiver` dentro de `testcontainers` en `apps/api`. La versión parcheada de `glob` es `>=14.0.6`. Propuesta: `overrides` en el `package.json` raíz para fijar ambos paquetes a versiones parcheadas. Requiere aprobación antes de cambiar dependencias.

## Abiertas: producto y catálogo

- **Tope de cuentas.** `DEFAULT_MAX_ACCOUNTS` vale 10 en el código (`apps/api/src/config/env.ts`). La pregunta original (Q-09) suponía 2 cuentas. Confirmar el valor antes de invitar.
- **Tamaño del catálogo.** Q-16 pedía al menos 300 ejercicios; `catalog/own/nombres-ejercicios.csv` tiene 285. Confirmar si basta o se añaden ejercicios.
- **Revisión de la lista núcleo (Q-17)** y de los nombres en vocabulario chileno. `catalog:check` lista 33 posibles ejercicios de tiempo o distancia para revisar en `overrides.csv`.
- **Revisión legal de licencias del catálogo y de datos personales (Q-23).** Hasta cerrarla, el catálogo es solo `own`.
- **Logo (Q-03).** Confirmar la variante final (por defecto A, Embiste) en [marca](marketing/marca/logo.md).
- **Nombre visible (Q-22).** Confirmar que «Buffalo Gym» es el nombre definitivo.
- **Correo a RepDB (Q-05).** Decisión del usuario; ya no bloquea porque el catálogo es propio, pero sigue abierta si se quiere usar RepDB.

## Fuera de este repositorio (decisión de otro agente o del usuario)

- **`AGENTS.md` y `GLOSSARY.md`** siguen diciendo que el propósito, el stack, los comandos y el glosario no están definidos. Están desactualizados: el stack está en [ADR 0001](adr/0001-stack-recortado.md) y los comandos en la [guía de desarrollo](development-guide.md). Propietario: `arquitecto` y `pm` (zona de la sesión principal).
- **`CODING_STANDARDS.md`** sigue marcado como «propuesta inicial, pendiente de confirmar». Propietario: `reviewer` con la aprobación del usuario.
- **`.agents/skills/verify-buffalo-gym/`**: `coverage.md` dice «sin pruebas todavía» y el `SKILL.md` aún remite a este archivo para los comandos. Ya existen pruebas unitarias, de integración y E2E (ver [guía de desarrollo](development-guide.md#comandos-de-desarrollo-y-prueba)). Esta carpeta no es zona de `documentador`; el cambio debe hacerlo el agente que la mantiene.
- **`.github/paths-filter.yml`**: el CI no lo usa todavía; la decisión sigue abierta.
- **ADR 0006** (línea 145) habla de `setval` de `change_seq` como procedimiento de restauración. Lo sustituye el ADR 0013 desde `0003`. No se edita aquí porque los ADR son de `arquitecto`.
- **Capturas del README** (`docs/img/`). Vienen del entregable y no se volvieron a tomar en esta revisión. Repetirlas contra la versión desplegada, o contra `develop`, antes de publicar.

## Decisiones tomadas (2026-12-06 y 2026-12-08)

Las decisiones D-1 a D-8 del usuario quedan en el [requisitos](requisitos/buffalo-gym-mvp.md) y la [arquitectura](architecture.md). Las preguntas Q-xx que contradecían estas decisiones, o que ya se resolvieron en el código, se dan por cerradas:

- Q-01 (requisitos): aprobados el 2026-12-06 (✅requisitos).
- Q-02 (dirección visual): Brasa, documentada en [sistema de diseño](ux/sistema-diseno.md).
- Q-04 (fuente del catálogo): datos propios en `catalog/own/`, sin datos de RepDB en el repositorio.
- Q-06 (repositorio público): sí, [ADR 0012](adr/0012-repo-publico-gitflow-y-ci.md).
- Q-07 (comparar en el MVP): incluido.
- Q-08 (registro sin conexión): sí.
- Q-10 (arquitectura en high, no xhigh): sí.
- Q-11 (dexie y vite-plugin-pwa): sí, en `apps/web/package.json`.
- Q-12 (sin Electron en el repositorio): sí; no hay `apps/desktop`.
- Q-13 (hosting Cloudflare, Render, Neon): preparado, sin desplegar.
- Q-14 (commits locales): sí en ramas `feature/*` (D-8).
- Q-15 (uso no comercial): sí.
- Q-19 (importar historial): no.
- Q-20 (peso corporal): no en el MVP.
- Q-21 (recuperación del dueño, unidades): la restablece el dueño por la app o por la CLI; kg y lb (ADR 0010).
