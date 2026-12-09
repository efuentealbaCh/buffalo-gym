/**
 * Aplica la demo sobre la base. Reutiliza la logica del servidor en vez de escribir tablas a mano cuando existe:
 * las claves con `hashPassword`, el tope y el candado de registro de `auth/accounts.ts`, los datos propios con
 * `pushMutations` (el mismo camino de /sync/push: valida, respeta los topes y es idempotente por `mutationId`) y la
 * conexion con `requestConnection` / `acceptConnection` / `putSharing`.
 *
 * Solo toca cuentas demo (usernames `demo.*` con ids fijos). Si un username ya es de otra persona, se detiene sin escribir.
 */
import { CURRENT_LEGAL_VERSIONS } from '@app/shared';
import { assertAccountCapacity, ensureAppSettings, lockRegistration, recordLegalAcceptance } from '../auth/accounts.ts';
import type { AccountDeps } from '../auth/deps.ts';
import { ApiError } from '../auth/errors.ts';
import { hashPassword } from '../auth/passwords.ts';
import type { Queryable } from '../auth/queryable.ts';
import type { SessionContext } from '../auth/sessions.ts';
import { orderPair } from '../modules/sharing/logic.ts';
import { acceptConnection, putSharing, requestConnection } from '../modules/sharing/connections.ts';
import { pushMutations } from '../modules/sync/push.ts';
import { demoId } from './ids.ts';
import { SeedError } from './guard.ts';
import { CATALOG_SLUGS, DEMO_ACCOUNTS, DEMO_CONNECTION, DEMO_WEEKS, buildAccountPlan, currentMonday, type CatalogExercise, type DemoAccount } from './plan.ts';

/** Por debajo de MAX_PUSH_MUTATIONS (500) y de los topes del servidor. */
const BATCH_SIZE = 400;
const DAY_MS = 86_400_000;

export interface SeedSummary {
  users: { created: string[]; existing: string[] };
  mutations: { applied: number; duplicate: number; stale: number };
  connection: 'created' | 'existing';
}

function byKey(key: DemoAccount['key']): DemoAccount {
  return DEMO_ACCOUNTS.find((a) => a.key === key) as DemoAccount;
}

/** El catalogo de la lista propia que usa la demo. Sin el, no hay a que apuntar: pide cargarlo. */
async function loadCatalog(sql: Queryable): Promise<Map<string, CatalogExercise>> {
  const rows = await sql<{ id: string; source_key: string; name: string; tracking_type: string }[]>`
    SELECT id, source_key, name, tracking_type FROM catalog_exercises
    WHERE source_id = 'own' AND status = 'published' AND source_key = ANY(${[...CATALOG_SLUGS]})`;
  const catalog = new Map(rows.map((r) => [r.source_key, { id: r.id, slug: r.source_key, name: r.name, trackingType: r.tracking_type }]));
  const missing = CATALOG_SLUGS.filter((slug) => !catalog.has(slug));
  if (missing.length > 0) {
    throw new SeedError('CATALOG_MISSING', `Falta parte del catálogo (${missing.join(', ')}). Corre primero \`pnpm catalog:import\`.`);
  }
  return catalog;
}

/**
 * Revisa el estado de las cuentas demo y devuelve las que faltan. Se detiene si no hay dueño (crear cuentas antes
 * del dueño bloquearia el primer acceso), si un username es de otra persona o si una cuenta demo esta desactivada.
 */
async function inspectAccounts(q: Queryable): Promise<DemoAccount[]> {
  const [owner] = await q<{ id: string }[]>`SELECT id FROM users WHERE role = 'owner' LIMIT 1`;
  if (!owner) {
    throw new SeedError('NO_OWNER', 'La base no tiene dueño. Crea primero la cuenta del dueño en /primer-acceso; el seed no la toca.');
  }
  const missing: DemoAccount[] = [];
  for (const account of DEMO_ACCOUNTS) {
    const rows = await q<{ id: string; username: string; status: 'active' | 'disabled' }[]>`
      SELECT id, username, status FROM users WHERE username = ${account.username} OR id = ${account.id}`;
    const row = rows[0];
    if (rows.length > 1 || (row && (row.id !== account.id || row.username !== account.username))) {
      throw new SeedError('USERNAME_TAKEN', `El usuario «${account.username}» ya existe y no es una cuenta demo. No se escribió nada.`);
    }
    if (!row) missing.push(account);
    else if (row.status === 'disabled') throw new SeedError('ACCOUNT_DISABLED', `La cuenta demo «${account.username}» está desactivada. Reactívala o bórrala desde Administración.`);
  }
  return missing;
}

/** Crea de una vez las cuentas que faltan (todas o ninguna), con su aceptación legal vigente y respetando el tope. */
async function createAccounts(deps: AccountDeps, password: string, anchor: Date): Promise<string[]> {
  const pending = await inspectAccounts(deps.sql);
  // Un hash por cuenta, antes de abrir la transaccion: argon2 es lento y no debe sostener el candado.
  const hashes = new Map<string, string>();
  for (const account of pending) hashes.set(account.key, await hashPassword(password));
  const createdAt = new Date(anchor.getTime() - (DEMO_WEEKS * 7 + 2) * DAY_MS);

  return deps.sql.begin(async (tx) => {
    await lockRegistration(tx);
    await ensureAppSettings(tx, deps.config.defaultMaxAccounts);
    const missing = await inspectAccounts(tx); // otra corrida pudo crearlas mientras se hasheaba
    for (const account of missing) {
      try {
        await assertAccountCapacity(tx);
      } catch (error) {
        if (error instanceof ApiError && error.code === 'ACCOUNT_LIMIT_REACHED') {
          throw new SeedError('ACCOUNT_LIMIT', `Se alcanzó el tope de cuentas: las ${missing.length} cuentas demo no caben. No se creó ninguna.`);
        }
        throw error;
      }
      const passwordHash = hashes.get(account.key) ?? (await hashPassword(password));
      await tx`
        INSERT INTO users (id, username, display_name, password_hash, role, adult_declared_at, created_at, password_changed_at)
        VALUES (${account.id}, ${account.username}, ${account.displayName}, ${passwordHash}, 'member', ${createdAt}, ${createdAt}, ${createdAt})`;
    }
    for (const account of DEMO_ACCOUNTS) {
      await recordLegalAcceptance(tx, account.id, { termsVersion: CURRENT_LEGAL_VERSIONS.terms, privacyVersion: CURRENT_LEGAL_VERSIONS.privacy }, createdAt);
    }
    return missing.map((a) => a.username);
  });
}

/** Las mutaciones de una cuenta por `pushMutations`, en lotes. Un rechazo es un error: la demo debe quedar completa. */
async function pushPlan(deps: AccountDeps, account: DemoAccount, catalog: Map<string, CatalogExercise>, anchor: Date) {
  const session: SessionContext = {
    sessionId: demoId(`session:${account.key}`),
    userId: account.id,
    deviceId: demoId(`device:${account.key}`),
    username: account.username,
    displayName: account.displayName,
    role: 'member',
    mustChangePassword: false,
  };
  const plan = buildAccountPlan(account, catalog, anchor);
  const tally = { applied: 0, duplicate: 0, stale: 0 };
  for (let i = 0; i < plan.length; i += BATCH_SIZE) {
    const { results } = await pushMutations(deps, session, { mutations: plan.slice(i, i + BATCH_SIZE) });
    for (const result of results) {
      if (result.status === 'rejected') {
        throw new SeedError('PUSH_REJECTED', `El servidor rechazó una mutación de «${account.username}» (${result.code ?? 'sin código'}). Revisa los datos de la demo.`);
      }
      tally[result.status] += 1;
    }
  }
  return tally;
}

/** Conexion Ana-Bruno con records y constancia en ambos sentidos; Ana oculta un ejercicio. Los permisos se reemplazan enteros. */
async function connectDemoPair(deps: AccountDeps, catalog: Map<string, CatalogExercise>): Promise<'created' | 'existing'> {
  const requester = byKey(DEMO_CONNECTION.requester);
  const addressee = byKey(DEMO_CONNECTION.addressee);
  const hidden = catalog.get(DEMO_CONNECTION.hiddenByRequesterSlug) as CatalogExercise;
  try {
    const { userA, userB } = orderPair(requester.id, addressee.id);
    const [found] = await deps.sql<{ id: string; status: 'pending' | 'active'; requested_by: string }[]>`
      SELECT id, status, requested_by FROM connections WHERE user_a = ${userA} AND user_b = ${userB}`;
    let id = found?.id;
    let outcome: 'created' | 'existing' = 'existing';
    if (!id) {
      id = (await requestConnection(deps, requester.id, addressee.username)).id;
      await acceptConnection(deps, addressee.id, id);
      outcome = 'created';
    } else if (found?.status === 'pending') {
      const acceptor = found.requested_by === requester.id ? addressee : requester;
      await acceptConnection(deps, acceptor.id, id);
      outcome = 'created';
    }
    await putSharing(deps, requester.id, id, { records: true, consistency: true, hiddenExerciseIds: [hidden.id] });
    await putSharing(deps, addressee.id, id, { records: true, consistency: true, hiddenExerciseIds: [] });
    return outcome;
  } catch (error) {
    if (error instanceof ApiError) throw new SeedError('CONNECTION_FAILED', `No se pudo armar la conexión de la demo (${error.code}).`);
    throw error;
  }
}

/**
 * Siembra la demo. Idempotente: los ids son fijos y las mutaciones llevan `mutationId` fijo, asi que repetirlo
 * no crea filas nuevas ni cambia las existentes. La clave solo se usa para hashear las cuentas nuevas.
 */
export async function seedDemo(deps: AccountDeps, input: { password: string }): Promise<SeedSummary> {
  const anchor = currentMonday(deps.now());
  const catalog = await loadCatalog(deps.sql);
  const created = await createAccounts(deps, input.password, anchor);
  const mutations = { applied: 0, duplicate: 0, stale: 0 };
  for (const account of DEMO_ACCOUNTS) {
    const tally = await pushPlan(deps, account, catalog, anchor);
    mutations.applied += tally.applied;
    mutations.duplicate += tally.duplicate;
    mutations.stale += tally.stale;
  }
  const connection = await connectDemoPair(deps, catalog);
  return {
    users: { created, existing: DEMO_ACCOUNTS.map((a) => a.username).filter((u) => !created.includes(u)) },
    mutations,
    connection,
  };
}
