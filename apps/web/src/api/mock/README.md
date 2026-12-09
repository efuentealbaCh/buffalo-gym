# API simulada del navegador

Solo para pruebas y E2E (`VITE_API_MOCK=1`). Por defecto parte vacía (pide el primer acceso con el código `dev-setup-code`).

## Datos de demostración (opcional)

Para ver Hoy, Progreso y Comparar poblados sin API real, se activa de forma explícita, con la API simulada encendida:

- Variable de entorno: `VITE_API_MOCK=1 VITE_API_MOCK_DEMO=1 pnpm --filter @app/web dev`
- O añadir `?demo=1` a la URL (por ejemplo `http://localhost:5173/?demo=1`) con `VITE_API_MOCK=1`.

Cuentas (clave `demo-buffalo-2026`, solo desarrollo):

| Usuario | Quién | Qué trae |
| --- | --- | --- |
| `demo` | Cuenta de demostración (dueña) | 3 rutinas (Empuje, Tirón, Pierna), ~12 semanas de sesiones terminadas con progresión de pesos y repeticiones, y favorito en el press de banca |
| `amigo` | Camila (amiga) | Mismos tres tipos de rutina, con menos peso y menos constancia; comparte récords y constancia con `demo` |

Notas:

- Solo siembra un estado vacío: si el navegador ya tiene usuarios guardados (`bg.mock.db` en `localStorage`), no los toca. Para reiniciar, borra esa clave y recarga.
- Las fechas se calculan respecto a la hora de arranque (las últimas 12 semanas hasta hoy); los datos son deterministas.
- Las pruebas existentes no la usan: `createMockApi()` sin `demo` sigue vacío.
