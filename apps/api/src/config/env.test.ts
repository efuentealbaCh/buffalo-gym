import { describe, expect, it } from 'vitest';
import { buildAppConfig, loadEnv } from './env.ts';

describe('loadEnv (autenticacion)', () => {
  it('aplica los valores por defecto de .env.example', () => {
    const env = loadEnv({});
    expect(env).toMatchObject({
      PUBLIC_ORIGIN: 'http://localhost:5173',
      DEFAULT_MAX_ACCOUNTS: 10,
      INVITATION_TTL_DAYS: 7,
      SESSION_TTL_DAYS: 180,
      LIMIT_PENDING_INVITATIONS: 5,
      LIMIT_DEVICES: 10,
      LIMIT_CUSTOM_EXERCISES: 200,
      LIMIT_ROUTINES: 100,
      LIMIT_NOTE_CHARS: 1000,
      RATE_LIMIT_USER_PER_MIN: 60,
      RATE_LIMIT_IP_PER_MIN: 300,
      RATE_LIMIT_AUTH_IP_PER_MIN: 20,
      RATE_LIMIT_CONNECTION_REQUESTS_PER_MIN: 10,
    });
  });

  it('acota DEFAULT_MAX_ACCOUNTS a 1..50 como la base', () => {
    expect(() => loadEnv({ DEFAULT_MAX_ACCOUNTS: '0' })).toThrow(/DEFAULT_MAX_ACCOUNTS/);
    expect(() => loadEnv({ DEFAULT_MAX_ACCOUNTS: '51' })).toThrow(/DEFAULT_MAX_ACCOUNTS/);
    expect(loadEnv({ DEFAULT_MAX_ACCOUNTS: '50' }).DEFAULT_MAX_ACCOUNTS).toBe(50);
  });

  it('exige PROXY_SECRET en produccion, sin imprimir valores', () => {
    expect(() => loadEnv({ NODE_ENV: 'production', PUBLIC_ORIGIN: 'https://app.example.com' })).toThrow(/PROXY_SECRET/);
    const env = loadEnv({ NODE_ENV: 'production', PUBLIC_ORIGIN: 'https://app.example.com', PROXY_SECRET: 'x'.repeat(32), SETUP_CODE: 'a'.repeat(16) });
    expect(env.PROXY_SECRET).toBe('x'.repeat(32));
  });

  it('en produccion exige un SETUP_CODE de al menos 16 caracteres y rechaza el valor de ejemplo', () => {
    const prod = { NODE_ENV: 'production', PUBLIC_ORIGIN: 'https://app.example.com', PROXY_SECRET: 'x'.repeat(32) };
    expect(() => loadEnv(prod)).toThrow(/SETUP_CODE/);
    expect(() => loadEnv({ ...prod, SETUP_CODE: 'corto' })).toThrow(/SETUP_CODE/);
    expect(() => loadEnv({ ...prod, SETUP_CODE: 'change-me' })).toThrow(/SETUP_CODE/);
    expect(() => loadEnv({ ...prod, SETUP_CODE: 'change-me-change-me-change-me' })).toThrow(/SETUP_CODE/);
    expect(loadEnv({ ...prod, SETUP_CODE: 'a'.repeat(16) }).SETUP_CODE).toBe('a'.repeat(16));
    // En desarrollo sigue siendo opcional y corto.
    expect(loadEnv({ SETUP_CODE: 'corto' }).SETUP_CODE).toBe('corto');
  });

  it('en produccion exige un PROXY_SECRET de al menos 32 caracteres (S-09)', () => {
    const prod = { NODE_ENV: 'production', PUBLIC_ORIGIN: 'https://app.example.com', SETUP_CODE: 'a'.repeat(16) };
    expect(() => loadEnv({ ...prod, PROXY_SECRET: 'x'.repeat(31) })).toThrow(/PROXY_SECRET/);
    expect(loadEnv({ ...prod, PROXY_SECRET: 'x'.repeat(32) }).PROXY_SECRET).toBe('x'.repeat(32));
    // En desarrollo sigue siendo opcional y corto.
    expect(loadEnv({ PROXY_SECRET: 'corto' }).PROXY_SECRET).toBe('corto');
  });

  it('en produccion exige PUBLIC_ORIGIN https, y no tiene valor por defecto (S-09)', () => {
    const prod = { NODE_ENV: 'production', PROXY_SECRET: 'x'.repeat(32), SETUP_CODE: 'a'.repeat(16) };
    expect(() => loadEnv(prod)).toThrow(/PUBLIC_ORIGIN/);
    expect(() => loadEnv({ ...prod, PUBLIC_ORIGIN: 'http://app.example.com' })).toThrow(/PUBLIC_ORIGIN/);
    expect(() => loadEnv({ ...prod, PUBLIC_ORIGIN: 'http://localhost:5173' })).toThrow(/PUBLIC_ORIGIN/);
    expect(loadEnv({ ...prod, PUBLIC_ORIGIN: 'https://app.example.com' }).PUBLIC_ORIGIN).toBe('https://app.example.com');
  });

  it('exige que PUBLIC_ORIGIN sea solo un origen (sin ruta ni barra final)', () => {
    expect(() => loadEnv({ PUBLIC_ORIGIN: 'http://localhost:5173/' })).toThrow(/PUBLIC_ORIGIN/);
    expect(() => loadEnv({ PUBLIC_ORIGIN: 'localhost' })).toThrow(/PUBLIC_ORIGIN/);
  });
});

describe('buildAppConfig', () => {
  it('marca la cookie como Secure solo con origen https', () => {
    expect(buildAppConfig(loadEnv({})).cookieSecure).toBe(false);
    expect(buildAppConfig(loadEnv({ PUBLIC_ORIGIN: 'https://app.example.com', NODE_ENV: 'test' })).cookieSecure).toBe(true);
  });

  it('expone los limites del contrato de GET /me', () => {
    expect(buildAppConfig(loadEnv({})).limits).toEqual({ customExercises: 200, routines: 100, noteChars: 1000, pendingInvitations: 5 });
  });

  it('expone los topes de volumen con valores generosos y los lee de LIMIT_* (S-03)', () => {
    expect(buildAppConfig(loadEnv({})).volume).toEqual({ workouts: 20000, exercisesPerWorkout: 100, setsPerExercise: 100, shareEvents: 5000 });
    expect(
      buildAppConfig(loadEnv({ LIMIT_WORKOUTS: '7', LIMIT_EXERCISES_PER_WORKOUT: '8', LIMIT_SETS_PER_EXERCISE: '9', LIMIT_SHARE_EVENTS: '10' })).volume,
    ).toEqual({ workouts: 7, exercisesPerWorkout: 8, setsPerExercise: 9, shareEvents: 10 });
  });

  it('el tope de solicitudes de conexion por minuto es 10 y se lee de RATE_LIMIT_CONNECTION_REQUESTS_PER_MIN (S-15)', () => {
    expect(buildAppConfig(loadEnv({})).connectionRequestsPerMin).toBe(10);
    expect(buildAppConfig(loadEnv({ RATE_LIMIT_CONNECTION_REQUESTS_PER_MIN: '3' })).connectionRequestsPerMin).toBe(3);
    expect(() => loadEnv({ RATE_LIMIT_CONNECTION_REQUESTS_PER_MIN: '0' })).toThrow(/RATE_LIMIT_CONNECTION_REQUESTS_PER_MIN/);
  });
});
