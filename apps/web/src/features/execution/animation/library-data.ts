/**
 * Los patrones de animación (ADR 0016 D3), uno por archivo. `eager` los deja en el mismo chunk que este módulo, que solo se
 * importa de forma diferida desde `library.ts`. Sin archivos, el glob queda vacío y la app compila igual.
 */
const files = import.meta.glob('../../../assets/exercise-animation/patterns/*.json', { eager: true, import: 'default' });

export const rawPatterns: unknown[] = Object.keys(files)
  .sort()
  .map((path) => files[path]);
