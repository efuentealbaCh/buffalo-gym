# 0008. App de escritorio con Electron: envoltorio fino que carga la PWA publicada

- Estado: **Propuesto**, pendiente de ✅arquitectura. Reemplaza al [ADR 0002](0002-pwa-sin-electron.md).
- Fecha: 2026-12-06
- Prioridad: **Should** (RE-01, P-26). Se aborda después del MVP; nada del MVP depende de este ADR.
- Entradas: decisión del usuario D-01; requisitos HU-20, CA-77 a CA-82 y NF-16; [stack y hosting, sección Electron](../investigacion/stack-y-hosting.md#electron-en-munch-mate)

## Contexto

El usuario decidió incluir una app de escritorio con Electron para Windows, Linux y macOS (D-01). Los requisitos fijan cuatro condiciones:

- No duplicar lógica ni pantallas de la PWA (CA-78).
- Bloquear el acceso del contenido web al sistema sin una acción del usuario (CA-81).
- Recibir las versiones nuevas de la web sin reinstalar (CA-82).
- Ser opcional (CA-80).

La web usa una cookie de primera parte gracias al proxy `/api/*` del mismo origen (ADR 0004). También usa un service worker e IndexedDB para el modo sin conexión (ADR 0006). En el MVP no se despliega nada.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **A. Envoltorio fino que carga la URL publicada (`https://<app>.workers.dev`; en desarrollo, `http://localhost:5173`) (elegida)** | Es el mismo origen que la PWA, así que la cookie `bg_session`, el proxy, la CSP de `_headers`, el service worker y la caché funcionan igual. Las versiones de la web llegan por el service worker sin reinstalar (CA-82). Sin conexión se comporta como la PWA una vez cargada (CA-79). El envoltorio no tiene preload, IPC ni dependencias de runtime | El primer arranque necesita red, igual que el primer ingreso en la PWA. Solo sirve a usuarios cuando la web esté publicada, lo que requiere ✅producción; antes de eso, solo en desarrollo local. Si cambia la URL, hay que publicar un envoltorio nuevo |
| B. Empaquetar `apps/web/dist` y servirlo con un protocolo propio (`app://`) | Abre sin red desde el primer arranque. No depende de una URL | `/api/*` queda en otro origen: hacen falta CORS y cookies de tercero, o un proxy en el proceso principal con acceso a red y sesión. El protocolo debe registrarse como privilegiado (`standard`, `secure`, `allowServiceWorkers`, `supportFetchAPI`); si no, IndexedDB, cookies y almacenamiento quedan desactivados. Además, la web solo se actualiza publicando un instalador nuevo (choca con CA-82), hay dos canales de versión para la misma UI y la CSP de `_headers` no aplica |

## Decisión

Se elige la opción A. El envoltorio es una ventana que muestra la web publicada y no aporta lógica propia.

**Ubicación.** El paquete es `apps/desktop` (`@app/desktop`) y se crea **solo cuando se aborde RE-01**. Así, durante el MVP, `pnpm install` no descarga el binario de Electron. Su contenido:

| Archivo | Contenido |
|---|---|
| `src/main.ts` | Ventana, sesión y aplicación de las políticas |
| `src/policy.ts` | Funciones puras: qué navegación se permite y qué enlace se abre fuera. Tienen pruebas con Vitest |
| `src/offline.html` | Página local estática que se muestra si el primer arranque ocurre sin red. Tiene un botón «Reintentar» y nada más |
| `electron-builder.yml` | Configuración del empaquetado |
| `build/icon.png` | Logo C «Cuernos-barra», 1024 px |

**Carga.** `START_URL` se fija al construir, con la variable `BG_DESKTOP_START_URL`: la URL publicada en producción y `http://localhost:5173` en desarrollo. Solo cuando `app.isPackaged` es falso se acepta sobrescribirla al ejecutar, para que un usuario final no pueda apuntarla a otro origen.

**Sesión.** Se usa la sesión por defecto, que es persistente en `userData`. Cookies, IndexedDB, Cache Storage y service worker sobreviven a los reinicios.

**Seguridad (CA-81, NF-16; [checklist de Electron](https://www.electronjs.org/docs/latest/tutorial/security)):**

- `nodeIntegration: false`, `contextIsolation: true`, `sandbox: true` y `webSecurity: true`. Son los valores por defecto, pero se fijan explícitos. Sin preload ni IPC.
- `will-navigate` y `will-redirect` solo permiten el origen de `START_URL`.
- `setWindowOpenHandler` siempre deniega la ventana nueva. Si el enlace es `https:` y de otro origen, lo abre en el navegador con `shell.openExternal`.
- `setPermissionRequestHandler` y `setPermissionCheckHandler` deniegan todo, porque el MVP no pide permisos.
- Instancia única y DevTools desactivadas en el paquete.
- Fuses: `RunAsNode`, `EnableNodeOptionsEnvironmentVariable` y `EnableNodeCliInspectArguments` desactivados; `OnlyLoadAppFromAsar` y la validación de integridad del asar activados donde el sistema lo admita.
- Descargas (exportar datos): no se fija ruta en `will-download`, así que Electron pide al usuario dónde guardar. Es el comportamiento por defecto; hay que verificarlo en las 3 plataformas.

**Identificación.** Se agrega `BuffaloGymDesktop/<versión>` al user agent de la sesión. Con ese dato, la web:

- Registra el dispositivo con `appMode = desktop_app` (ADR 0011).
- Muestra en «Acerca de» la versión del envoltorio y la de la web.
- Compara la versión con `DESKTOP_MIN_VERSION` (constante en `packages/shared`). Si es menor, muestra «Actualiza la app de escritorio» con un enlace a la página de versiones, que se abre en el navegador.

La web no contiene ninguna otra rama para escritorio.

**Sin conexión (CA-79).** Después del primer arranque con red, el service worker sirve la app e IndexedDB guarda los datos, como en la PWA. Si no hay red en el primer arranque, `did-fail-load` muestra `offline.html`. Falta verificar cómo responde `navigator.storage.persist()` dentro de Electron. El aviso de 7 días sin sincronizar (CA-31) se mantiene igual.

**Actualizaciones:**

- La web se actualiza sola mediante el service worker, con el aviso de versión nueva del ADR 0006 (CA-82).
- El envoltorio no tiene auto-actualización en la primera iteración. [update.electronjs.org](https://www.electronjs.org/docs/latest/tutorial/updates) exige macOS firmado, no cubre Linux y requiere publicar en GitHub Releases. `electron-updater` añadiría una dependencia y metadatos de publicación.
- El aviso por `DESKTOP_MIN_VERSION` cubre el caso.

**Empaquetado.** Se usa electron-builder 26.x, que Munch Mate ya usa. Con una sola configuración declarativa genera NSIS para Windows, AppImage y deb para Linux, y dmg y zip para macOS. Electron Forge 8 es la herramienta oficial, pero obliga a usar un maker por plataforma y no aporta nada aquí. Como el envoltorio no tiene dependencias de runtime, el empaquetado no sufre el problema de los enlaces simbólicos de pnpm.

**Firma.** En la primera iteración no se firma (costo 0, P-09):

- Windows muestra el aviso de SmartScreen.
- macOS bloquea las apps sin notarizar: se abren desde Ajustes > Privacidad y seguridad > «Abrir de todas formas». Firmar exige una cuenta de pago de Apple Developer.

El procedimiento se documenta (CA-77).

**CI.** El workflow `desktop.yml` usa una matriz de `ubuntu-latest`, `windows-latest` y `macos-latest`. En repos públicos los runners estándar son [gratuitos](https://docs.github.com/en/billing/concepts/product-billing/github-actions). Corre en ramas `release/*` o a mano y sube los paquetes como artefactos del workflow. Así se cumple CA-77 sin un equipo Apple. Publicar un GitHub Release lo hace el usuario, o `release` con su confirmación (ADR 0012). En los demás jobs se define `ELECTRON_SKIP_BINARY_DOWNLOAD=1`.

**Pruebas.**

- Vitest sobre `policy.ts`.
- Lista de humo manual en las 3 plataformas: ingreso, registro sin red, exportar con diálogo, enlace externo, navegación bloqueada y aviso de versión.
- Playwright con Electron es experimental, así que queda como opcional.

**Mantenimiento.** Electron saca una versión mayor cada 8 semanas y solo mantiene las 3 últimas: 45.6.1 es la vigente; la 45.0.0 salió el 2026-10-21. Si no se actualiza, en unos 6 meses el Chromium del envoltorio queda sin parches mientras carga contenido remoto. Compromiso:

- Subir Electron al menos una vez por versión mayor, con una alerta de Dependabot.
- Subir `DESKTOP_MIN_VERSION` cuando una versión pierde soporte.
- Costo estimado: 1 a 2 horas por actualización (build y humo). [Supuesto]

## Consecuencias

- El MVP no se toca. `apps/desktop` no existe hasta RE-01, y la web solo lee un token opcional del user agent (CA-80).
- Mientras no haya despliegue, la app de escritorio solo es útil en local. Usarla de verdad requiere la web publicada, con su propia ✅producción.
- El envoltorio comparte las limitaciones de la web en Chromium de escritorio. No sirve para probar Safari iOS, que sigue siendo el riesgo principal (ADR 0006).
- El costo recurrente son las actualizaciones de Electron. Si no se van a hacer, conviene no distribuir el envoltorio y usar la PWA instalada desde Chrome o Edge, que ya abre en ventana propia.

## Revisar si

- Se necesita abrir sin red desde el primer arranque: opción B con protocolo privilegiado y proxy.
- Aparece una necesidad del sistema que la web no cubre: notificaciones nativas, archivos sin diálogo o hardware.
- Se consigue firma de código: entonces se activa la auto-actualización del envoltorio.

## Fuentes (consultadas el 2026-12-06)

- Versiones en npm (`npm view`): `electron` 45.6.1 (`latest`; 45.0.0 del 2026-10-21; ramas 43 y 44 vigentes), `electron-builder` 26.18.0, `@electron-forge/cli` 8.0.1, `@electron/fuses` 2.1.3.
- [Electron: Security](https://www.electronjs.org/docs/latest/tutorial/security): `contextIsolation` por defecto desde la 12, `sandbox` por defecto desde la 20, y por defecto se aprueban todos los permisos salvo que haya un manejador.
- [Electron: protocol](https://www.electronjs.org/docs/latest/api/protocol): en los esquemas no estándar, localStorage, IndexedDB y cookies están desactivados; hay que registrar el esquema como privilegiado.
- [Electron: Updating applications](https://www.electronjs.org/docs/latest/tutorial/updates): requisitos de update.electronjs.org (macOS o Windows, repo público, GitHub Releases, firma en macOS).
- [Electron: release timelines](https://www.electronjs.org/docs/latest/tutorial/electron-timelines): una versión mayor cada 8 semanas y 3 versiones con soporte (vía la investigación, S28).
- [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions): uso gratuito de los runners estándar en repos públicos.
