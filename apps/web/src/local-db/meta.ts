/** IndexedDB `bg-meta` (docs/architecture.md, «Modelo de datos (dispositivo)»): usuario actual, dispositivo y límites. */
import Dexie, { type Table } from 'dexie';

export interface StoredUser {
  id: string;
  username: string;
  displayName: string;
  role: 'owner' | 'member';
}

export interface StoredLimits {
  customExercises: number;
  routines: number;
  noteChars: number;
}

/** Límites por defecto cuando el servidor aún no los ha informado (primer ingreso sin `GET /me`). */
export const DEFAULT_LIMITS: StoredLimits = { customExercises: 200, routines: 100, noteChars: 1000 };

export interface Meta {
  currentUser: StoredUser;
  deviceId: string;
  limits: StoredLimits;
}

interface MetaRow {
  key: keyof Meta;
  value: Meta[keyof Meta];
}

class MetaDb extends Dexie {
  meta!: Table<MetaRow, string>;

  constructor() {
    super('bg-meta');
    this.version(1).stores({ meta: 'key' });
  }
}

let db: MetaDb | null = null;

export function openMetaDb(): Dexie {
  db ??= new MetaDb();
  return db;
}

function table(): Table<MetaRow, string> {
  return (openMetaDb() as MetaDb).meta;
}

export async function readMeta(): Promise<Meta | null> {
  const rows = await table().toArray();
  const byKey = new Map(rows.map((row) => [row.key, row.value]));
  const currentUser = byKey.get('currentUser') as StoredUser | undefined;
  const deviceId = byKey.get('deviceId') as string | undefined;
  const limits = byKey.get('limits') as StoredLimits | undefined;
  return currentUser && deviceId && limits ? { currentUser, deviceId, limits } : null;
}

export async function writeMeta(meta: Meta): Promise<void> {
  const { id, username, displayName, role } = meta.currentUser;
  await table().bulkPut([
    { key: 'currentUser', value: { id, username, displayName, role } },
    { key: 'deviceId', value: meta.deviceId },
    { key: 'limits', value: meta.limits },
  ]);
}

export async function clearMeta(): Promise<void> {
  await table().clear();
}
