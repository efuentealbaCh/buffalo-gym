import { Timer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { t } from '../../i18n/index.ts';

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** Franja «Descanso 1:12 · sigue corriendo» sobre la hoja de la sesión: el descanso se calcula desde su hora de término. */
export function RestStrip({ endsAt }: { endsAt: number | null | undefined }) {
  const [, tick] = useState(0);
  useEffect(() => {
    if (!endsAt) return;
    const id = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [endsAt]);
  const left = endsAt ? Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)) : 0;
  if (left <= 0) return null;
  return (
    <p className="exec-rest" role="timer" aria-live="off">
      <Timer size={18} aria-hidden="true" />
      <span>{t('execution.rest', { tiempo: clock(left) })}</span>
    </p>
  );
}
