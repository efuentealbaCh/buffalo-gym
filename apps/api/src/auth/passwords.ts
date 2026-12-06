import argon2 from 'argon2';

/** argon2id con m = 19 MiB, t = 2, p = 1 (ADR 0005). */
const OPTIONS = { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;

export function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, OPTIONS);
}

export async function verifyPassword(hash: string, password: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false; // hash corrupto: no verifica, sin detalles
  }
}

let dummyHash: Promise<string> | undefined;

/**
 * Para igualar tiempos cuando la cuenta no existe (CA-05): hace el mismo trabajo que verificar
 * una clave real y siempre devuelve false.
 */
export async function verifyDummyPassword(password: string): Promise<false> {
  dummyHash ??= hashPassword('buffalo-gym-dummy-password');
  await verifyPassword(await dummyHash, password);
  return false;
}
