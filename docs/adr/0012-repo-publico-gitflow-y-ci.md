# 0012. Repositorio público, gitflow, conventional commits y CI

- Estado: **Propuesto**, pendiente de ✅arquitectura. `seguridad` debe revisar las reglas del repositorio.
- Fecha: 2026-12-06
- Entradas: requisitos P-02, NF-14 y D-04; licencia Apache-2.0 (`LICENSE`); `.gitignore` actual; [observaciones pendientes](../pending.md) (GitHub Actions, `paths-filter`)

## Contexto

El repositorio es público, con licencia Apache-2.0. En él no pueden entrar:

- secretos;
- datos personales reales;
- respaldos;
- datasets de terceros (RepDB, NF-14, CAT-06).

Rige gitflow (`main`, `develop`, `feature/*`) con conventional commits (D-04). Ningún agente hace commit, push, merge, tag ni publicación sin confirmación del usuario.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **A. GitHub Actions con comprobaciones propias en scripts del repo (higiene de archivos y formato de commits) y el escaneo de secretos de GitHub (elegida)** | Sin dependencias nuevas: dos scripts de shell pequeños y versionados. El escaneo de secretos es gratuito en repos públicos. La CI nunca publica ni etiqueta | Las reglas propias son simples (patrones de rutas y una expresión regular) y hay que mantenerlas |
| B. Herramientas dedicadas como dependencias: commitlint, husky, gitleaks y semantic-release | Más reglas listas para usar | Cuatro dependencias o acciones de terceros. Los hooks locales se saltan con `--no-verify`. semantic-release etiqueta y publica solo, lo que choca con la regla de no publicar sin confirmación |

## Decisión

Se elige la opción A.

### Ramas (gitflow)

| Rama | Sale de | Entra en | Uso |
|---|---|---|---|
| `main` | | | Solo versiones. Cada fusión lleva un tag `vX.Y.Z`, que crea el usuario |
| `develop` | `main` | | Integración. Es el destino por defecto de los PR |
| `feature/<tema>` | `develop` | `develop` | Trabajo. Por ejemplo, `feature/sync-engine`; la rama actual `feature/requirements-and-architecture` ya cumple |
| `release/X.Y.Z` | `develop` | `main` y `develop` | Estabilización, `CHANGELOG.md` y versión |
| `hotfix/X.Y.Z` | `main` | `main` y `develop` | Correcciones urgentes |

- Toda fusión pasa por un PR con la CI en verde y se hace con merge commit (`--no-ff`).
- Los worktrees de agentes van en `.worktrees/` (ignorado).
- Fusionar, etiquetar y publicar siempre requiere confirmación del usuario.

### Commits (Conventional Commits 1.0.0)

- Formato: `<tipo>(<ámbito>)?(!)?: <resumen en inglés, imperativo, sin punto final>`. El resumen tiene hasta 72 caracteres.
- Tipos: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore` y `revert`.
- Ámbitos sugeridos: `web`, `api`, `shared`, `db`, `catalog`, `sync`, `auth`, `sharing`, `desktop`, `infra`, `ci` y `docs`.
- Un cambio incompatible se marca con `!` o con el pie `BREAKING CHANGE:`. Se admiten pies como `Co-Authored-By:`.
- Las versiones siguen SemVer en el `package.json` raíz, en `0.x` hasta el primer despliegue. `release` deriva `CHANGELOG.md` de los commits y propone el tag; no lo crea.

### CI (`.github/workflows/ci.yml`)

Se dispara con `pull_request` hacia `develop`, `main`, `release/**` y `hotfix/**`, y con `push` a `develop` y `main`. Los permisos del token son `contents: read`, y no se usa `pull_request_target`.

| Job | Qué verifica | Cuándo |
|---|---|---|
| `hygiene` | `infra/scripts/check-repo-hygiene.sh` (reglas de abajo) y `infra/scripts/check-commits.sh`, que valida con una expresión regular el formato de cada commit del PR | Siempre, también en cambios solo de docs |
| `check` | `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm test`, `pnpm catalog:check` y `pnpm build` | Salvo cambios solo en `docs/**` o `**/*.md` |
| `integration` | `pnpm test:int`: Postgres real con Testcontainers; Docker viene en `ubuntu-latest` | Igual que `check` |
| `e2e` | `pnpm test:e2e`: Playwright con Chromium y WebKit en viewport móvil, incluido el modo sin conexión | PR hacia `develop`, `main` y `release/**` |
| `desktop` (`desktop.yml`, ADR 0008) | Empaquetado en la matriz Ubuntu, Windows y macOS; los paquetes quedan como artefactos | Solo cuando exista `apps/desktop`: en `release/**` y a mano |

- Para saltar los cambios de documentación se usa el `paths-ignore` nativo de GitHub, sin acciones de terceros.
- La CI no despliega. Un futuro workflow de despliegue usará un `environment` con aprobación manual y requerirá ✅producción.

### Reglas del repositorio público (NF-14)

- **Secretos:** `DATABASE_URL`, `SETUP_CODE` y `PROXY_SECRET` viven solo en `.env` local o en los paneles de Render y Cloudflare. `.env.example` lleva marcadores (`change-me`). En local, Wrangler usa `.dev.vars`, que se ignora. El envoltorio de escritorio no lleva secretos: es público.
- **Lo que se ignora en git:** el `.gitignore` actual ya ignora `data/`, `backups/`, `.env*` (salvo el de ejemplo), `node_modules/`, `dist/` y `.worktrees/`. Hay que agregar:
  - `.dev.vars` y `.wrangler/`;
  - `*.dump`, `*.backup`, `*.sql.gz`;
  - `coverage/`, `playwright-report/`, `test-results/`;
  - `apps/desktop/release/`;
  - `*.pem`, `*.key`, `*.p12` y `*.pfx`.

  Lo agrega `devops`.
- **`check-repo-hygiene.sh`:** falla si `git ls-files` contiene:
  - algo de lo anterior;
  - archivos dentro de `data/` o `backups/`;
  - un `.env` distinto del de ejemplo;
  - un archivo de más de 2 MB (hoy el mayor versionado, una maqueta PNG, pesa cerca de 1 MB);
  - un archivo bajo `catalog/` que no esté en la lista permitida: `catalog/own/*.csv` y `catalog/README.md`.
- **Datos de terceros:** solo en `data/<fuente>/`. El importador se niega a leer una fuente con `redistributable = false` si la ruta está dentro del repositorio y no bajo `data/` (ADR 0007).
- **Datos personales:** pruebas, fixtures, capturas y maquetas usan datos ficticios. Los logs no registran contraseñas, tokens, cookies, cuerpos de sincronización ni nombres de usuario en errores. Los respaldos (`backups/`) nunca se versionan.
- **GitHub (lo configura el usuario):**
  - escaneo de secretos (gratuito en repos públicos) y push protection, verificando si ya vienen activos;
  - alertas de Dependabot;
  - protección de `main` y `develop` (PR obligatorio, CI en verde, sin force push).
- **Si se filtra algo:** primero se rota el secreto. Reescribir el historial es irreversible y requiere confirmación explícita del usuario.

## Consecuencias

- `devops` crea los dos scripts y el workflow en el paso 13 del [plan](../architecture.md#plan-por-pasos).
- La CI de un PR tarda varios minutos por Testcontainers y Playwright. Es gratuita con runners estándar en un repo público.
- No hay linter ni formateador en el MVP. Lo que se exige es `tsc` estricto y `.editorconfig` (AQ-17).

## Revisar si

El repositorio pasa a privado (los minutos de Actions dejarían de ser gratis), se agrega despliegue automático o hay más personas haciendo commits.

## Fuentes (consultadas el 2026-12-06)

- [GitHub: About secret scanning](https://docs.github.com/en/code-security/secret-scanning/introduction/about-secret-scanning): en repos públicos corre gratis y de forma automática. La página no dice si push protection viene activo por defecto.
- [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions): uso gratuito de los runners estándar en repos públicos.
- [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/).
