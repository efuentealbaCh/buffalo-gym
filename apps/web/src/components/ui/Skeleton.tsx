import { t } from '../../i18n/index.ts';

/** Esqueleto de carga; el texto solo para lectores de pantalla. Con movimiento reducido queda fijo (CSS). */
export function SkeletonList({ rows = 3, height = 64 }: { rows?: number; height?: number }) {
  return (
    <div role="status" aria-busy="true" aria-live="polite">
      <span className="sr-only">{t('app.loading')}</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skel" aria-hidden="true" style={{ height, marginTop: i === 0 ? 12 : 8 }} />
      ))}
    </div>
  );
}
