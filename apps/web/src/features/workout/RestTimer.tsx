import type { UserDb } from '../../local-db/user-db.ts';
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useRef, useState } from 'react';
import { focusPageTitle } from '../../app/focus.ts';
import { Button } from '../../components/ui/Button.tsx';
import { t } from '../../i18n/index.ts';
import { getRestEnd, remainingSeconds, setRestEnd } from './workout.ts';

function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** Descanso (CA-24, CA-25): se calcula desde la hora de término, así sigue bien al bloquear el teléfono y volver. */
export function RestTimer({ db, now = () => Date.now() }: { db: UserDb; now?: () => number }) {
  const endsAt = useLiveQuery(() => getRestEnd(db), [db]);
  const [, setTick] = useState(0);
  const bar = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!endsAt) return;
    const refresh = () => setTick((n) => n + 1);
    const interval = setInterval(refresh, 1000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [endsAt, now]);

  // La barra es fija y tapa el final de la página: su alto real reserva espacio y margen de desplazamiento (A1).
  const shown = Boolean(endsAt);
  useEffect(() => {
    const element = bar.current;
    if (!shown || !element) return;
    const root = document.documentElement;
    const measure = () => root.style.setProperty('--rest-h', `${element.offsetHeight}px`);
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(element);
    return () => {
      observer?.disconnect();
      root.style.removeProperty('--rest-h');
    };
  }, [shown]);

  const left = endsAt ? remainingSeconds(endsAt, now()) : 0;
  const finished = Boolean(endsAt) && left <= 0;
  const shift = async (ms: number) => {
    const current = (await getRestEnd(db)) ?? endsAt ?? now(); // el valor guardado, no el de este render: dos toques seguidos suman los dos
    await setRestEnd(db, Math.max(now(), current + ms));
  };
  const close = () => {
    // La barra desaparece con el botón que tenía el foco: pasa al título de la pantalla (A2).
    focusPageTitle();
    void setRestEnd(db, null);
  };

  return (
    <>
      {/* Región siempre montada: un aviso solo se anuncia si la región ya estaba en la página (M5). */}
      <div role="status" className="sr-only" data-region="rest">
        {finished ? t('session.rest.done') : ''}
      </div>
      {endsAt ? (
        <section ref={bar} className="rest" aria-label={t('session.rest.title')}>
          <div className="rest-in">
            <div>
              <span className="kicker">{t('session.rest.title')}</span>
              {left > 0 ? (
                <div className="time" role="timer" aria-live="off">
                  {clock(left)}
                </div>
              ) : (
                <div className="time">{t('session.rest.done')}</div>
              )}
            </div>
            <div className="row">
              {left > 0 ? (
                <>
                  <Button variant="secondary" size="s" onClick={() => void shift(-15_000)} aria-label={t('session.rest.minus')}>
                    −15 s
                  </Button>
                  <Button variant="secondary" size="s" onClick={() => void shift(15_000)} aria-label={t('session.rest.plus')}>
                    +15 s
                  </Button>
                </>
              ) : null}
              <Button variant={left > 0 ? 'text' : 'primary'} size="s" onClick={close}>
                {left > 0 ? t('session.rest.skip') : t('common.close')}
              </Button>
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
