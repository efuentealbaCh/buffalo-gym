import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

/** SHA-256 de un texto: el hash que se guarda de tokens de sesion y codigos de invitacion. */
export function sha256(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

/** Token opaco de 32 bytes para la cookie `bg_session` (ADR 0004). */
export function generateSessionToken(): string {
  return randomBytes(32).toString('base64url');
}

/** Codigo de invitacion de 128 bits (ADR 0005). */
export function generateInvitationCode(): string {
  return randomBytes(16).toString('base64url');
}

// Sin 0/O/1/l/I para que se pueda dictar o copiar sin errores.
const TEMP_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

/** Clave temporal de 16 caracteres aleatorios (CA-47). */
export function generateTemporaryPassword(): string {
  let out = '';
  for (let i = 0; i < 16; i++) out += TEMP_ALPHABET[randomInt(TEMP_ALPHABET.length)];
  return out;
}

/** Comparacion en tiempo constante, tambien cuando los largos difieren. */
export function safeEqual(a: string, b: string): boolean {
  return timingSafeEqual(sha256(a), sha256(b));
}
