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
import { DEFAULT_LIMITS, type Meta, type StoredUser, clearMeta, readMeta, writeMeta } from '../../local-db/meta.ts';
import { deleteUserDb, onUserDbClosed } from '../../local-db/user-db.ts';
import { useOptionalTheme } from '../theme/ThemeProvider.tsx';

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

/** Canal entre pestañas: quien entra o sale de la cuenta avisa a las demás (A1). */
const SESSION_CHANNEL = 'bg-session';

type AuthSessionResponse = Awaited<ReturnType<ApiClient['auth']['login']>>;

async function persist(me: { user: StoredUser; deviceId: string; limits: Meta['limits'] }) {
  const meta: Meta = { currentUser: me.user, deviceId: me.deviceId, limits: me.limits };
  try {
    await writeMeta(meta);
  } catch {
    // Sin IndexedDB la sesión sigue funcionando; solo se pierde el respaldo sin red.
  }
}

/** Respaldo para quien acaba de ingresar: solo reutiliza lo guardado si es de la misma persona. */
async function metaForEntered(entered: AuthSessionResponse, stored: Meta | null): Promise<Meta> {
  const same = stored?.currentUser.id === entered.user.id;
  const meta: Meta = { currentUser: entered.user, deviceId: entered.deviceId, limits: same ? stored.limits : DEFAULT_LIMITS };
  await persist({ user: meta.currentUser, deviceId: meta.deviceId, limits: meta.limits });
  return meta;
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

  /**
   * `entered` = la respuesta de un login/registro/setup recién hecho: si `GET /me` falla, la app abre con ESA
   * persona y nunca con el respaldo de otra cuenta que quedó en `bg-meta` (A2).
   */
  const refresh = useCallback(async (entered?: AuthSessionResponse) => {
    try {
      const me = await api.me.get();
      await persist(me);
      setState(fromMe(me));
    } catch (error) {
      const stored = await safeReadMeta();
      const meta = entered ? await metaForEntered(entered, stored) : stored;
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

  // Otra pestaña cambió de cuenta o cerró sesión (aviso por canal, o su borrado cerró nuestra base):
  // se suelta al usuario actual —desmonta lo que usa su base— y se vuelve a preguntar al servidor.
  const channel = useRef<BroadcastChannel | null>(null);
  useEffect(() => {
    const resync = () => {
      if (stateRef.current.status === 'authenticated') setState(INITIAL);
      void refresh();
    };
    const offClosed = onUserDbClosed(resync);
    if (typeof BroadcastChannel === 'undefined') return offClosed;
    const bc = new BroadcastChannel(SESSION_CHANNEL);
    channel.current = bc;
    bc.onmessage = resync;
    return () => {
      offClosed();
      bc.close();
      channel.current = null;
    };
  }, [refresh]);
  const announce = useCallback(() => channel.current?.postMessage('changed'), []);

  const deviceInput = useCallback(async () => {
    const detected = detectDevice(readEnv());
    const meta = await safeReadMeta();
    const { osMajor, ...rest } = detected;
    return { ...rest, ...(osMajor > 0 ? { osMajor } : {}), ...(meta ? { id: meta.deviceId } : {}) };
  }, []);

  const enter = useCallback(
    async (call: (device: Awaited<ReturnType<typeof deviceInput>>) => Promise<AuthSessionResponse>) => {
      const entered = await call(await deviceInput());
      await refresh(entered);
      announce();
    },
    [deviceInput, refresh, announce],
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

  const resetTheme = useOptionalTheme()?.resetPref;
  const endSession = useCallback(async () => {
    purge.current = stateRef.current.user?.id ?? null;
    await clearMeta().catch(() => undefined);
    // El tema es del dispositivo (`bg.theme`): quien ingrese después no debe heredar el de la persona anterior.
    resetTheme?.();
    announce();
    setState(ANONYMOUS);
  }, [announce, resetTheme]);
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
