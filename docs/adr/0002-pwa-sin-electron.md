# 0002. Solo PWA, sin Electron en el repositorio

- Estado: **Reemplazado por el [ADR 0008](0008-escritorio-electron-envoltorio-url.md)** (2026-12-06). El usuario decidió incluir Electron (D-01 en los [requisitos](../requisitos/buffalo-gym-mvp.md#decisiones-del-usuario)). Este documento se conserva como historial y no se modifica. Lo que sigue vigente de su análisis: Electron no reproduce Safari iOS, las pruebas de referencia siguen siendo la PWA en Android e iPhone reales, y herramientas como Responsively App o React DevTools standalone siguen siendo útiles fuera del repositorio.
- Fecha: 2026-12-05
- Entradas: [stack y hosting, sección Electron](../investigacion/stack-y-hosting.md#electron-en-munch-mate)

## Contexto

El usuario valora Electron para el desarrollo front. En Munch Mate, Electron solo envuelve la web desplegada para correr el agente de impresión, que necesita hardware local. Buffalo Gym se usa en el teléfono (Android y/o iPhone, P-16) y queda fuera de alcance tener apps nativas o de escritorio.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **A. Solo PWA y herramientas de desarrollo externas (elegida)** | Se prueba en el mismo motor y origen HTTPS que usará el teléfono; nada extra que mantener | No hay ventana de escritorio propia, aunque Chrome instala la PWA en una ventana |
| B. PWA + envoltorio Electron en el repo para desarrollar | Ventana dedicada en el escritorio | Electron no corre en iOS ni Android. Su Chromium de escritorio no reproduce Safari iOS, que es el mayor riesgo (desalojo de almacenamiento, modo standalone). Saca una versión mayor cada 8 semanas y solo mantiene las 3 últimas. Exige endurecer la seguridad y hacer builds por sistema operativo. Playwright solo lo soporta en modo experimental. El service worker y las cookies funcionan distinto si no se sirve desde un origen HTTPS |

## Decisión

No se añade Electron al repositorio.

Recomendación honesta: lo útil de Electron para el desarrollo front son **las herramientas construidas con él**, que se instalan aparte y no tocan el repo:

- **Responsively App**: varios tamaños de pantalla a la vez, con la interacción replicada.
- **React DevTools standalone** (`npx react-devtools`): sirve para depurar en Safari iOS o en Chrome Android.

Para el resto bastan herramientas que ya existen:

- Chrome DevTools en modo dispositivo.
- La PWA instalada desde `localhost` en Chrome de escritorio, que abre en ventana propia.
- `chrome://inspect` para un Android real conectado por USB.
- El inspector web de Safari para un iPhone real.
- Playwright con emulación de dispositivo y modo sin conexión.

## Consecuencias

- Se prueba donde está el riesgo: Safari iOS y Chrome Android reales (CA-01, CA-02, NF-02).
- No hay costo de mantener ni firmar ejecutables.

## Revisar si

Aparece una necesidad de escritorio que la web no cubra, como hardware local, acceso al sistema de archivos sin diálogo o integración con el sistema operativo.
