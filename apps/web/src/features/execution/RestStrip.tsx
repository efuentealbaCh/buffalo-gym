import { Timer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { t } from '../../i18n/index.ts';

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** Franja «Descanso 1:12 · sigue corriendo» sobre la hoja de la sesión: el descanso se calcula desde su hora de término. */
export function RestStrip({ endsAt }: { endsAt: number | null | undefined }) {
  const [, tick] = useState(0);
  const [done, setDone] = useState(false);
  useEffect(() => {
    setDone(false);
    if (!endsAt || endsAt <= Date.now()) return;
    const id = setInterval(() => {
      tick((n) => n + 1);
      if (Date.now() >= endsAt) {
        setDone(true);
        clearInterval(id);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [endsAt]);
  const left = endsAt ? Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)) : 0;
  return (
    <>
      {/* La región de estado está siempre montada: los lectores de pantalla solo anuncian el texto que entra en una región ya existente. */}
      <p className="sr-only" role="status">
        {done && left <= 0 ? t('execution.rest.done') : ''}
      </p>
      {left > 0 ? (
        <p className="exec-rest" role="timer" aria-live="off">
          <Timer size={18} aria-hidden="true" />
          <span>{t('execution.rest', { tiempo: clock(left) })}</span>
        </p>
      ) : null}
    </>
  );
}
