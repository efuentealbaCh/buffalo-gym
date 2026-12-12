import type { SourceAdapter } from '../core/types.ts';
import { ownAdapter } from './own.ts';

export interface SourceConfig {
  adapter: SourceAdapter;
  /** Rutas relativas a la raiz del repositorio. */
  sourcePath: string;
  overridesPath: string;
  techniquePath: string;
  replacementsPath: string;
}

/** Fuentes conocidas. La fase 2 agregaria `repdb` leyendo de `data/repdb/` (fuera del repositorio). */
export const SOURCES: Record<string, SourceConfig> = {
  own: {
    adapter: ownAdapter,
    sourcePath: 'catalog/own/nombres-ejercicios.csv',
    overridesPath: 'catalog/own/overrides.csv',
    techniquePath: 'catalog/own/tecnica.csv',
    replacementsPath: 'catalog/own/reemplazos.csv',
  },
};
