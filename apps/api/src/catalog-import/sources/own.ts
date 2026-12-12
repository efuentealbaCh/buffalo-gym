import { mapCsvBodyPart, mapCsvEquipment, mapCsvMuscle, type Equipment } from '@app/shared';
import { readDelimitedFile } from '../core/csv.ts';
import { slugify, splitList } from '../core/text.ts';
import type { CatalogCandidate, MapError, RawRecord, SourceAdapter } from '../core/types.ts';

export const OWN_FILE = 'nombres-ejercicios.csv';
export const OWN_HEADER = ['nombre', 'nombre_en', 'parte_cuerpo', 'musculo_principal', 'equipamiento', 'alias'] as const;

const MAX_NAME = 80;
const MAX_ALIASES = 20;
const MAX_ALIAS_LENGTH = 40;

/** Lista propia (fase 1, CA-74): `catalog/own/nombres-ejercicios.csv`. */
export const ownAdapter: SourceAdapter = {
  id: 'own',
  fileLabel: OWN_FILE,
  meta: {
    name: 'Lista propia de Buffalo Gym',
    licenseName: 'Apache-2.0',
    licenseUrl: 'https://www.apache.org/licenses/LICENSE-2.0',
    attributionText: 'Nombres de ejercicios escritos para Buffalo Gym',
    attributionUrl: null,
    redistributable: true,
  },
  async *read(path: string) {
    yield* await readDelimitedFile(path, OWN_HEADER, OWN_FILE);
  },
  map: mapOwnRecord,
};

function mapOwnRecord(raw: RawRecord): CatalogCandidate | MapError {
  const fail = (field: string | undefined, message: string, value?: string): MapError => ({
    file: OWN_FILE,
    row: raw.row,
    ...(field === undefined ? {} : { field }),
    ...(value === undefined ? {} : { value }),
    message,
  });
  if (raw.columnError !== undefined) return fail(undefined, `columnas: ${raw.columnError}`);

  const f = raw.fields;
  const name = f.nombre ?? '';
  if (name === '') return fail('nombre', 'el nombre esta vacio');
  if (name.length > MAX_NAME) return fail('nombre', `el nombre tiene ${name.length} caracteres (maximo ${MAX_NAME})`, name);

  const nameEn = f.nombre_en ?? '';
  if (nameEn === '') return fail('nombre_en', 'el nombre en ingles esta vacio (es la clave estable)');
  if (nameEn.length > MAX_NAME) return fail('nombre_en', `tiene ${nameEn.length} caracteres (maximo ${MAX_NAME})`, nameEn);
  const sourceKey = slugify(nameEn);
  if (!/^[a-z0-9-]{2,100}$/u.test(sourceKey)) return fail('nombre_en', 'no permite formar una clave valida', nameEn);

  const bodyPartRaw = f.parte_cuerpo ?? '';
  const bodyPart = mapCsvBodyPart(bodyPartRaw);
  if (bodyPart === undefined) return fail('parte_cuerpo', 'parte del cuerpo sin mapeo en la taxonomia', bodyPartRaw);

  const muscleRaw = f.musculo_principal ?? '';
  const primaryMuscle = mapCsvMuscle(muscleRaw);
  if (primaryMuscle === undefined) return fail('musculo_principal', 'musculo sin mapeo en la taxonomia', muscleRaw);

  const equipmentRaw = splitList(f.equipamiento ?? '');
  if (equipmentRaw.length === 0) return fail('equipamiento', 'el ejercicio no tiene equipamiento');
  const equipment: Equipment[] = [];
  for (const value of equipmentRaw) {
    const code = mapCsvEquipment(value);
    if (code === undefined) return fail('equipamiento', 'equipamiento sin mapeo en la taxonomia', value);
    if (!equipment.includes(code)) equipment.push(code);
  }

  const aliases = splitList(f.alias ?? '');
  if (aliases.length > MAX_ALIASES) return fail('alias', `hay ${aliases.length} alias (maximo ${MAX_ALIASES})`);
  const tooLong = aliases.find((a) => a.length > MAX_ALIAS_LENGTH);
  if (tooLong !== undefined) return fail('alias', `un alias tiene ${tooLong.length} caracteres (maximo ${MAX_ALIAS_LENGTH})`, tooLong);

  return {
    row: raw.row,
    sourceKey,
    name,
    nameEn,
    aliases,
    bodyPart,
    primaryMuscle,
    secondaryMuscles: [],
    equipment,
    trackingType: 'weight_reps',
    isCore: false,
    instructions: [],
    textReviewed: false,
    trackingFromOverride: false,
  };
}
