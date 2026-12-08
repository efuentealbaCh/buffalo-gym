import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { act, cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApiClient } from '../../api/client.ts';
import { MOCK_SETUP_CODE, createMockApi } from '../../api/mock/index.ts';
import { clearMeta, readMeta } from '../../local-db/meta.ts';
import { openUserDb, userDbName } from '../../local-db/user-db.ts';
import { THEME_STORAGE_KEY } from '../theme/theme.ts';
import { ThemeProvider } from '../theme/ThemeProvider.tsx';
import { type SessionValue, SessionProvider, useApi, useSession } from './session.tsx';

const LEGAL = { acceptTerms: true, acceptPrivacy: true, adult: true, termsVersion: '1.0-borrador', privacyVersion: '1.0-borrador' } as const;
const DEVICE = { formFactor: 'phone', os: 'android', appMode: 'browser' } as const;

let latest: SessionValue;
let latestApi: ReturnType<typeof useApi>;
function Probe() {
  latest = useSession();
  latestApi = useApi();
  return null;
}

function mount(fetchImpl: typeof fetch) {
  render(
    <SessionProvider fetch={fetchImpl}>
      <Probe />
    </SessionProvider>,
  );
}

const networkDown: typeof fetch = async () => {
  throw new TypeError('offline');
};

beforeEach(async () => {
  await clearMeta();
});
afterEach(cleanup);

async function seededOwner() {
  const mock = createMockApi();
  const api = createApiClient({ fetch: mock.fetch });
  await api.auth.setup({ setupCode: MOCK_SETUP_CODE, username: 'dueno', displayName: 'Dueño', password: 'clave-larga-1', legal: LEGAL, device: DEVICE });
  return mock;
}

describe('sesión', () => {
  it('con cookie válida queda autenticada y guarda usuario, dispositivo y límites en bg-meta', async () => {
    const mock = await seededOwner();
    mount(mock.fetch);
    expect(latest.status).toBe('loading');
    await waitFor(() => expect(latest.status).toBe('authenticated'));
    expect(latest.user?.username).toBe('dueno');
    const meta = await readMeta();
    expect(meta?.currentUser.username).toBe('dueno');
    expect(meta?.limits.routines).toBe(100);
  });

  it('sin sesión (401) queda anónima y sin aviso de caducidad', async () => {
    mount(createMockApi().fetch);
    await waitFor(() => expect(latest.status).toBe('anonymous'));
    expect(latest.expired).toBe(false);
    expect(latest.offlineFirst).toBe(false);
  });

  it('sin red y sin ingreso previo queda anónima con aviso de primer ingreso', async () => {
    mount(networkDown);
    await waitFor(() => expect(latest.status).toBe('anonymous'));
    expect(latest.offlineFirst).toBe(true);
  });

  it('sin red pero con ingreso previo abre la app con los datos guardados (offline-first)', async () => {
    const mock = await seededOwner();
    mount(mock.fetch);
    await waitFor(() => expect(latest.status).toBe('authenticated'));
    cleanup();
    mount(networkDown);
    await waitFor(() => expect(latest.status).toBe('authenticated'));
    expect(latest.offline).toBe(true);
    expect(latest.user?.displayName).toBe('Dueño');
  });

  it('si la sesión caducó (401) con ingreso previo, queda anónima marcada como caducada y conserva bg-meta', async () => {
    const mock = await seededOwner();
    mount(mock.fetch);
    await waitFor(() => expect(latest.status).toBe('authenticated'));
    cleanup();
    const fresh = createMockApi(); // sin sesión
    mount(fresh.fetch);
    await waitFor(() => expect(latest.status).toBe('anonymous'));
    expect(latest.expired).toBe(true);
    expect((await readMeta())?.currentUser.username).toBe('dueno');
  });

  it('login guarda la sesión; tras cerrar sesión se borra bg-meta y el siguiente ingreso no manda id de dispositivo', async () => {
    const mock = await seededOwner();
    const api = createApiClient({ fetch: mock.fetch });
    await api.auth.logout();
    const seen: unknown[] = [];
    const spy: typeof fetch = async (input, init) => {
      if (typeof init?.body === 'string') seen.push(JSON.parse(init.body));
      return mock.fetch(input, init);
    };
    mount(spy);
    await waitFor(() => expect(latest.status).toBe('anonymous'));
    await act(async () => latest.login('dueno', 'clave-larga-1'));
    expect(latest.status).toBe('authenticated');
    const firstDevice = (await readMeta())?.deviceId;
    expect(firstDevice).toBeTruthy();
    await act(async () => latest.logout());
    expect(latest.status).toBe('anonymous');
    expect(await readMeta()).toBeNull();
    // Tras cerrar sesión se borra bg-meta y el dispositivo (ADR 0011): el siguiente ingreso no manda id.
    await act(async () => latest.login('dueno', 'clave-larga-1'));
    const logins = seen.filter((b) => (b as { password?: string }).password) as { device: { id?: string } }[];
    expect(logins[0]?.device.id).toBeUndefined();
  });

  it('si la sesión solo caducó, el reingreso reutiliza el dispositivo guardado (ADR 0011)', async () => {
    const mock = await seededOwner();
    mount(mock.fetch);
    await waitFor(() => expect(latest.status).toBe('authenticated'));
    const deviceId = (await readMeta())?.deviceId;
    cleanup();
    await createApiClient({ fetch: mock.fetch }).auth.logout();
    const sent: { device?: { id?: string } }[] = [];
    mount(async (input, init) => {
      if (typeof init?.body === 'string') sent.push(JSON.parse(init.body));
      return mock.fetch(input, init);
    });
    await waitFor(() => expect(latest.expired).toBe(true));
    await act(async () => latest.login('dueno', 'clave-larga-1'));
    expect(sent[0]?.device?.id).toBe(deviceId);
  });

  it('un login con clave mala lanza el error y no cambia el estado', async () => {
    const mock = await seededOwner();
    await createApiClient({ fetch: mock.fetch }).auth.logout();
    mount(mock.fetch);
    await waitFor(() => expect(latest.status).toBe('anonymous'));
    await expect(act(async () => latest.login('dueno', 'mal'))).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
    expect(latest.status).toBe('anonymous');
  });

  it('un 401 UNAUTHENTICATED de cualquier llamada marca la sesión como caducada', async () => {
    const mock = await seededOwner();
    mount(mock.fetch);
    await waitFor(() => expect(latest.status).toBe('authenticated'));
    await createApiClient({ fetch: mock.fetch }).auth.logout();
    await act(async () => {
      await latestApi.me.get().catch(() => undefined);
    });
    await waitFor(() => expect(latest.status).toBe('anonymous'));
    expect(latest.expired).toBe(true);
  });

  async function databaseNames() {
    return (await indexedDB.databases()).map((d) => d.name);
  }

  it('cerrar sesión borra la base local del usuario y el respaldo de bg-meta (CA-29, CA-37)', async () => {
    const mock = await seededOwner();
    mount(mock.fetch);
    await waitFor(() => expect(latest.status).toBe('authenticated'));
    const userId = latest.user!.id;
    await openUserDb(userId).routines.toArray();
    expect(await databaseNames()).toContain(userDbName(userId));
    await act(async () => latest.logout());
    expect(latest.status).toBe('anonymous');
    await waitFor(async () => expect(await databaseNames()).not.toContain(userDbName(userId)));
    expect(await readMeta()).toBeNull();
  });

  it('al cerrar sesión se restablece el tema del dispositivo: la persona siguiente no hereda el de la anterior (B2)', async () => {
    const mock = await seededOwner();
    localStorage.setItem(THEME_STORAGE_KEY, 'light');
    render(
      <ThemeProvider>
        <SessionProvider fetch={mock.fetch}>
          <Probe />
        </SessionProvider>
      </ThemeProvider>,
    );
    await waitFor(() => expect(latest.status).toBe('authenticated'));
    expect(document.documentElement.dataset.theme).toBe('light');
    await act(async () => latest.logout());
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('cerrar sesión sin conexión falla y no borra nada: la cuenta sigue abierta en el servidor', async () => {
    const mock = await seededOwner();
    let down = false;
    mount(async (input, init) => {
      if (down && String(input).includes('/auth/logout')) throw new TypeError('offline');
      return mock.fetch(input, init);
    });
    await waitFor(() => expect(latest.status).toBe('authenticated'));
    const userId = latest.user!.id;
    await openUserDb(userId).routines.toArray();
    down = true;
    await expect(act(async () => latest.logout())).rejects.toMatchObject({ code: 'NETWORK' });
    expect(latest.status).toBe('authenticated');
    expect(await databaseNames()).toContain(userDbName(userId));
  });

  it('borrar la cuenta pide la contraseña, borra la base local y deja la sesión anónima', async () => {
    const mock = await seededOwner();
    mount(mock.fetch);
    await waitFor(() => expect(latest.status).toBe('authenticated'));
    const userId = latest.user!.id;
    await openUserDb(userId).routines.toArray();
    await expect(act(async () => latest.deleteAccount('mala'))).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
    expect(latest.status).toBe('authenticated');
    await act(async () => latest.deleteAccount('clave-larga-1'));
    expect(latest.status).toBe('anonymous');
    await waitFor(async () => expect(await databaseNames()).not.toContain(userDbName(userId)));
    expect(await readMeta()).toBeNull();
  });

  it('si GET /me falla tras ingresar como otra persona, la app abre como esa persona y no con el respaldo de la anterior (A2)', async () => {
    const mock = await seededOwner();
    const api = createApiClient({ fetch: mock.fetch });
    const inv = await api.invitations.create();
    await api.auth.logout();
    await api.auth.register({ invitationCode: inv.code, username: 'ana', displayName: 'Ana', password: 'otra-clave-1', legal: LEGAL, device: DEVICE });
    await api.auth.logout();
    // El respaldo local es del dueño (su sesión caducó) y ahora ingresa Ana con /me caído.
    await api.auth.login({ username: 'dueno', password: 'clave-larga-1', device: DEVICE });
    mount(mock.fetch);
    await waitFor(() => expect(latest.status).toBe('authenticated'));
    cleanup();
    expect((await readMeta())?.currentUser.username).toBe('dueno');
    await api.auth.logout();
    let meDown = false;
    mount(async (input, init) => {
      if (meDown && String(input).endsWith('/me')) throw new TypeError('offline');
      return mock.fetch(input, init);
    });
    await waitFor(() => expect(latest.status).toBe('anonymous'));
    meDown = true;
    await act(async () => latest.login('ana', 'otra-clave-1'));
    expect(latest.status).toBe('authenticated');
    expect(latest.user?.username).toBe('ana');
    expect((await readMeta())?.currentUser.username).toBe('ana');
  });

  it('otra pestaña que termina la sesión hace que esta suelte al usuario y vuelva a preguntar al servidor (A1)', async () => {
    const mock = await seededOwner();
    mount(mock.fetch);
    await waitFor(() => expect(latest.status).toBe('authenticated'));
    const userId = latest.user!.id;
    const db = openUserDb(userId);
    await db.routines.toArray();
    await createApiClient({ fetch: mock.fetch }).auth.logout();
    await act(async () => {
      await Dexie.delete(userDbName(userId)); // lo que hace OTRA pestaña (otra conexión) al cerrar sesión
    });
    await waitFor(() => expect(latest.status).toBe('anonymous'));
    expect(await databaseNames()).not.toContain(userDbName(userId));
  });
});
