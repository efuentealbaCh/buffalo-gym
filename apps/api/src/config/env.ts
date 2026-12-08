import { z } from 'zod';

const positiveInt = (fallback: number) => z.coerce.number().int().min(1).default(fallback);

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
    DATABASE_URL: z.string().min(1).optional(),
    /** Origen de la web (ADR 0004): se compara con `Origin` y decide el atributo Secure de la cookie. */
    PUBLIC_ORIGIN: z
      .string()
      .default('http://localhost:5173')
      .refine((value) => {
        try {
          const url = new URL(value);
          return (url.protocol === 'http:' || url.protocol === 'https:') && url.origin === value;
        } catch {
          return false;
        }
      }, 'debe ser solo un origen, por ejemplo https://app.example.com'),
    /** Autoriza la creacion del dueno (ADR 0005). Sin valor, /auth/setup siempre se rechaza. */
    SETUP_CODE: z.string().min(1).optional(),
    PROXY_SECRET: z.string().min(1).optional(),
    DEFAULT_MAX_ACCOUNTS: z.coerce.number().int().min(1).max(50).default(10),
    INVITATION_TTL_DAYS: positiveInt(7),
    SESSION_TTL_DAYS: positiveInt(180),
    LIMIT_CUSTOM_EXERCISES: positiveInt(200),
    LIMIT_ROUTINES: positiveInt(100),
    LIMIT_NOTE_CHARS: positiveInt(1000),
    LIMIT_PENDING_INVITATIONS: positiveInt(5),
    LIMIT_DEVICES: positiveInt(10),
    /** Topes de volumen por persona (S-03): holgados para uso real, solo frenan el abuso. */
    LIMIT_WORKOUTS: positiveInt(20_000),
    LIMIT_EXERCISES_PER_WORKOUT: positiveInt(100),
    LIMIT_SETS_PER_EXERCISE: positiveInt(100),
    LIMIT_SHARE_EVENTS: positiveInt(5_000),
    RATE_LIMIT_USER_PER_MIN: positiveInt(60),
    RATE_LIMIT_IP_PER_MIN: positiveInt(300),
    RATE_LIMIT_AUTH_IP_PER_MIN: positiveInt(20),
    /** Solicitudes de conexion por usuario y minuto (S-15): frena el sondeo de nombres de usuario. */
    RATE_LIMIT_CONNECTION_REQUESTS_PER_MIN: positiveInt(10),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === 'production' && (!env.PROXY_SECRET || env.PROXY_SECRET.length < 32)) {
      ctx.addIssue({ code: 'custom', path: ['PROXY_SECRET'], message: 'es obligatorio en produccion y debe tener al menos 32 caracteres (ADR 0004)' });
    }
    if (env.NODE_ENV === 'production' && !env.PUBLIC_ORIGIN.startsWith('https://')) {
      ctx.addIssue({ code: 'custom', path: ['PUBLIC_ORIGIN'], message: 'en produccion es obligatorio y debe ser https' });
    }
    if (env.NODE_ENV === 'production' && (!env.SETUP_CODE || env.SETUP_CODE.length < 16 || env.SETUP_CODE.startsWith('change-me'))) {
      ctx.addIssue({
        code: 'custom',
        path: ['SETUP_CODE'],
        message: 'en produccion debe tener al menos 16 caracteres y no ser el valor de ejemplo',
      });
    }
  });

export type Env = z.infer<typeof envSchema>;

/** Valida el entorno al arrancar; falla con un mensaje claro si algo no cumple. */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const detail = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Configuracion de entorno invalida: ${detail}`);
  }
  return parsed.data;
}

/** Lo que usan las rutas de cuentas, ya derivado del entorno. Las pruebas lo arman a mano. */
export interface AppConfig {
  publicOrigin: string;
  /** Solo en produccion; las peticiones sin este secreto se rechazan (ADR 0004). */
  proxySecret: string | undefined;
  /** El `X-Client-IP` solo se confia cuando la peticion pasó por el proxy. */
  trustClientIpHeader: boolean;
  cookieSecure: boolean;
  setupCode: string | undefined;
  defaultMaxAccounts: number;
  invitationTtlDays: number;
  sessionTtlDays: number;
  limits: { customExercises: number; routines: number; noteChars: number; pendingInvitations: number };
  /** Topes de volumen por persona (S-03). Aparte de `limits`: no forman parte del contrato de `/me` ni de ajustes. */
  volume: { workouts: number; exercisesPerWorkout: number; setsPerExercise: number; shareEvents: number };
  deviceLimit: number;
  rateLimit: { userPerMin: number; ipPerMin: number; authIpPerMin: number };
  /** `POST /connections` por usuario y minuto (S-15). Aparte de `rateLimit`: es un tope de una sola ruta. */
  connectionRequestsPerMin: number;
}

export function buildAppConfig(env: Env): AppConfig {
  return {
    publicOrigin: env.PUBLIC_ORIGIN,
    proxySecret: env.NODE_ENV === 'production' ? env.PROXY_SECRET : undefined,
    trustClientIpHeader: env.NODE_ENV === 'production',
    cookieSecure: env.PUBLIC_ORIGIN.startsWith('https://'),
    setupCode: env.SETUP_CODE,
    defaultMaxAccounts: env.DEFAULT_MAX_ACCOUNTS,
    invitationTtlDays: env.INVITATION_TTL_DAYS,
    sessionTtlDays: env.SESSION_TTL_DAYS,
    limits: {
      customExercises: env.LIMIT_CUSTOM_EXERCISES,
      routines: env.LIMIT_ROUTINES,
      noteChars: env.LIMIT_NOTE_CHARS,
      pendingInvitations: env.LIMIT_PENDING_INVITATIONS,
    },
    volume: {
      workouts: env.LIMIT_WORKOUTS,
      exercisesPerWorkout: env.LIMIT_EXERCISES_PER_WORKOUT,
      setsPerExercise: env.LIMIT_SETS_PER_EXERCISE,
      shareEvents: env.LIMIT_SHARE_EVENTS,
    },
    deviceLimit: env.LIMIT_DEVICES,
    rateLimit: {
      userPerMin: env.RATE_LIMIT_USER_PER_MIN,
      ipPerMin: env.RATE_LIMIT_IP_PER_MIN,
      authIpPerMin: env.RATE_LIMIT_AUTH_IP_PER_MIN,
    },
    connectionRequestsPerMin: env.RATE_LIMIT_CONNECTION_REQUESTS_PER_MIN,
  };
}
