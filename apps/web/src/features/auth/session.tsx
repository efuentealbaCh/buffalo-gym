/**
 * Sesión de la PWA. Fuente de verdad del servidor (`GET /me`, cookie `bg_session`) con respaldo local
 * en `bg-meta`: sin red y con un ingreso previo, la app abre con los datos guardados (NF-02).
 */
import type { LoginRequest, MeResponse, RegisterRequest, SetupRequest } from '@app/shared';
import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ApiError, type ApiClient, createApiClient } from '../../api/client.ts';
import { detectDevice, readEnv } from '../../device/detect.ts';
import { type Meta, type StoredUser, clearMeta, readMeta, writeMeta } from '../../local-db/meta.ts';
import { deleteUserDb } from '../../local-db/user-db.ts';

export type SessionStatus = 'loading' | 'authenticated' | 'anonymous';

export interface SessionUser extends StoredUser {
  /** Solo se conoce con conexión; sin ella queda en false. */
  mustChangePassword: boolean;
}

export interface SessionValue {
  status: SessionStatus;
  user: SessionUser | null;
  deviceId: string | null;
  limits: MeResponse['limits'] | null;
  legal: MeResponse['legal'] | null;
  /** Se abrió con los datos guardados porque no hay red. */
  offline: boolean;
  /** Había un ingreso previo y el servidor dice que la sesión terminó. */
  expired: boolean;
  /** Sin red y sin ingreso previo en este dispositivo. */
  offlineFirst: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (input: Omit<RegisterRequest, 'device'>) => Promise<void>;
  setup: (input: Omit<SetupRequest, 'device'>) => Promise<void>;
  /** Cierra la sesión (necesita conexión) y borra los datos locales del usuario. */
  logout: () => Promise<void>;
  /** Borra la cuenta con la contraseña (CA-37): el servidor, y luego este dispositivo. */
  deleteAccount: (password: string) => Promise<void>;
  /** Vuelve a pedir `GET /me` (por ejemplo, tras aceptar una versión legal o cambiar la clave). */
  refresh: () => Promise<void>;
}

const SessionContext = createContext<SessionValue | null>(null);
const ApiContext = createContext<ApiClient | null>(null);

interface State {
  status: SessionStatus;
  user: SessionUser | null;
  deviceId: string | null;
  limits: MeResponse['limits'] | null;
  legal: MeResponse['legal'] | null;
  offline: boolean;
  expired: boolean;
  offlineFirst: boolean;
}

const INITIAL: State = { status: 'loading', user: null, deviceId: null, limits: null, legal: null, offline: false, expired: false, offlineFirst: false };
const ANONYMOUS: State = { ...INITIAL, status: 'anonymous' };

function fromMe(me: MeResponse): State {
  return { status: 'authenticated', user: me.user, deviceId: me.deviceId, limits: me.limits, legal: me.legal, offline: false, expired: false, offlineFirst: false };
}

async function persist(me: MeResponse) {
  const meta: Meta = { currentUser: me.user, deviceId: me.deviceId, limits: me.limits };
  try {
    await writeMeta(meta);
  } catch {
    // Sin IndexedDB la sesión sigue funcionando; solo se pierde el respaldo sin red.
  }
}

async function safeReadMeta(): Promise<Meta | null> {
  try {
    return await readMeta();
  } catch {
    return null;
  }
}

export function SessionProvider({ children, fetch: fetchImpl }: { children: ReactNode; fetch?: typeof fetch }) {
  const [state, setState] = useState<State>(INITIAL);
  const stateRef = useRef(state);
  stateRef.current = state;

  const api = useMemo(
    () =>
      createApiClient({
        ...(fetchImpl ? { fetch: fetchImpl } : {}),
        onUnauthenticated: () => setState((s) => (s.status === 'authenticated' ? { ...ANONYMOUS, expired: true } : s)),
      }),
    [fetchImpl],
  );

  const refresh = useCallback(async () => {
    try {
      const me = await api.me.get();
      await persist(me);
      setState(fromMe(me));
    } catch (error) {
      const meta = await safeReadMeta();
      if (error instanceof ApiError && error.code === 'UNAUTHENTICATED') {
        setState({ ...ANONYMOUS, expired: meta !== null });
      } else if (error instanceof ApiError && (error.code === 'NETWORK' || error.code === 'INTERNAL') && meta) {
        setState({ status: 'authenticated', user: { ...meta.currentUser, mustChangePassword: false }, deviceId: meta.deviceId, limits: meta.limits, legal: null, offline: true, expired: false, offlineFirst: false });
      } else {
        setState({ ...ANONYMOUS, offlineFirst: error instanceof ApiError && error.code === 'NETWORK' });
      }
    }
  }, [api]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const deviceInput = useCallback(async () => {
    const detected = detectDevice(readEnv());
    const meta = await safeReadMeta();
    const { osMajor, ...rest } = detected;
    return { ...rest, ...(osMajor > 0 ? { osMajor } : {}), ...(meta ? { id: meta.deviceId } : {}) };
  }, []);

  const enter = useCallback(
    async (call: (device: Awaited<ReturnType<typeof deviceInput>>) => Promise<unknown>) => {
      await call(await deviceInput());
      await refresh();
    },
    [deviceInput, refresh],
  );

  const login = useCallback(
    (username: string, password: string) => enter((device) => api.auth.login({ username, password, device } satisfies LoginRequest)),
    [api, enter],
  );
  const register = useCallback(
    (input: Omit<RegisterRequest, 'device'>) => enter((device) => api.auth.register({ ...input, device })),
    [api, enter],
  );
  const setup = useCallback(
    (input: Omit<SetupRequest, 'device'>) => enter((device) => api.auth.setup({ ...input, device })),
    [api, enter],
  );

  /** Usuario cuya base local se borra tras desmontar la app (borrarla con las consultas vivas las rompería). */
  const purge = useRef<string | null>(null);
  useEffect(() => {
    if (state.status !== 'anonymous' || !purge.current) return;
    const userId = purge.current;
    purge.current = null;
    void deleteUserDb(userId).catch(() => undefined);
  }, [state.status]);

  const endSession = useCallback(async () => {
    purge.current = stateRef.current.user?.id ?? null;
    await clearMeta().catch(() => undefined);
    setState(ANONYMOUS);
  }, []);
  const logout = useCallback(async () => {
    await api.auth.logout();
    await endSession();
  }, [api, endSession]);
  const deleteAccount = useCallback(
    async (password: string) => {
      await api.me.delete({ password });
      await endSession();
    },
    [api, endSession],
  );

  const value = useMemo<SessionValue>(() => ({ ...state, login, register, setup, logout, deleteAccount, refresh }), [state, login, register, setup, logout, deleteAccount, refresh]);

  return (
    <ApiContext.Provider value={api}>
      <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
    </ApiContext.Provider>
  );
}

export function useSession(): SessionValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession requiere SessionProvider');
  return ctx;
}

export function useApi(): ApiClient {
  const ctx = useContext(ApiContext);
  if (!ctx) throw new Error('useApi requiere SessionProvider');
  return ctx;
}
