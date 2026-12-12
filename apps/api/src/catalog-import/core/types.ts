import type { BodyPart, Equipment, Muscle, TrackingType } from '@app/shared';

/** Fila cruda de una fuente. `row` es el numero de linea en el archivo (la cabecera es la 1). */
export interface RawRecord {
  row: number;
  fields: Record<string, string>;
  /** La fila no tiene la cantidad de columnas esperada; el adaptador la rechaza con este motivo. */
  columnError?: string;
}

/** Candidato ya mapeado a la taxonomia; todavia sin validar contra las reglas CAT. */
export interface CatalogCandidate {
  row: number;
  sourceKey: string;
  name: string;
  nameEn: string;
  aliases: string[];
  bodyPart: BodyPart;
  primaryMuscle: Muscle;
  secondaryMuscles: Muscle[];
  equipment: Equipment[];
  trackingType: TrackingType;
  isCore: boolean;
  /** `[]` o los 4 consejos de tecnica publicados (`tecnica.csv`, ADR 0014). */
  instructions: string[];
  textReviewed: boolean;
  /** `true` si el tipo de registro viene de `overrides.csv` (no es el valor por defecto). */
  trackingFromOverride: boolean;
}

/** Fila rechazada: dice donde (archivo, fila, campo), que valor y por que. */
export interface MapError {
  file: string;
  row: number;
  field?: string;
  value?: string;
  message: string;
}

export interface SourceMeta {
  name: string;
  licenseName: string;
  licenseUrl: string | null;
  attributionText: string;
  attributionUrl: string | null;
  redistributable: boolean;
}

/** Contrato del adaptador (ADR 0007). El nucleo no conoce ninguna fuente concreta. */
export interface SourceAdapter {
  id: string;
  meta: SourceMeta;
  /** Nombre del archivo que se lee, para los mensajes de error. */
  fileLabel: string;
  read(path: string): AsyncIterable<RawRecord>;
  map(raw: RawRecord): CatalogCandidate | MapError;
}

/** Error que invalida un archivo completo (cabecera, permisos de lectura, ruta no permitida). */
export class CatalogFileError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CatalogFileError';
  }
}

export function isMapError(value: CatalogCandidate | MapError): value is MapError {
  return 'message' in value;
}
