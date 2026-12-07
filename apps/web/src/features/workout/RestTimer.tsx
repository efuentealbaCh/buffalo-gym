import type { UserDb } from '../../local-db/user-db.ts';
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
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

  if (!endsAt) return null;
  const left = remainingSeconds(endsAt, now());
  const shift = async (ms: number) => {
    const current = (await getRestEnd(db)) ?? endsAt; // el valor guardado, no el de este render: dos toques seguidos suman los dos
    await setRestEnd(db, Math.max(now(), current + ms));
  };

  return (
    <section className="rest" aria-label={t('session.rest.title')}>
      <div className="rest-in">
        <div>
          <span className="kicker">{t('session.rest.title')}</span>
          {left > 0 ? (
            <div className="time" role="timer" aria-live="off">
              {clock(left)}
            </div>
          ) : (
            <div className="time" role="status">
              {t('session.rest.done')}
            </div>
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
          <Button variant={left > 0 ? 'text' : 'primary'} size="s" onClick={() => void setRestEnd(db, null)}>
            {left > 0 ? t('session.rest.skip') : t('common.close')}
          </Button>
        </div>
      </div>
    </section>
  );
}
