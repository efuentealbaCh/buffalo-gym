import { Pause, Play, RotateCcw } from 'lucide-react';
import { useId } from 'react';
import { Button } from '../../components/ui/Button.tsx';
import { t } from '../../i18n/index.ts';

/** Pausar o Reanudar (siempre visible, WCAG 2.2.2), Reiniciar y velocidad 0,5× / 1×. */
export function PlayerControls({ playing, onToggle, onRestart, speed, onSpeed }: { playing: boolean; onToggle: () => void; onRestart: () => void; speed: 0.5 | 1; onSpeed: (speed: 0.5 | 1) => void }) {
  const label = useId();
  return (
    <>
      <div className="exec-ctl">
        <Button size="m" onClick={onToggle}>
          {playing ? <Pause aria-hidden="true" fill="currentColor" /> : <Play aria-hidden="true" fill="currentColor" />}
          {playing ? t('execution.pause') : t('execution.resume')}
        </Button>
        <Button size="m" variant="secondary" onClick={onRestart}>
          <RotateCcw aria-hidden="true" />
          {t('execution.restart')}
        </Button>
      </div>
      <div className="exec-speed">
        <span className="kicker" id={label}>
          {t('execution.speed')}
        </span>
        <div className="seg" role="group" aria-labelledby={label}>
          <button type="button" aria-pressed={speed === 0.5} aria-label={t('execution.speed.half.aria')} onClick={() => onSpeed(0.5)}>
            {t('execution.speed.half')}
          </button>
          <button type="button" aria-pressed={speed === 1} aria-label={t('execution.speed.one.aria')} onClick={() => onSpeed(1)}>
            {t('execution.speed.one')}
          </button>
        </div>
      </div>
    </>
  );
}

/** Con movimiento reducido: aviso, selector «Ver posición 1 / 2» (cambio instantáneo) y «Reproducir» un solo ciclo. */
export function ReducedControls({ pose, onPose, playing, started, onPlay, onToggle }: { pose: 1 | 2; onPose: (pose: 1 | 2) => void; playing: boolean; /** Hay un ciclo a medias (pausado): el botón lo retoma en vez de empezar otro. */ started: boolean; onPlay: () => void; onToggle: () => void }) {
  const label = useId();
  return (
    <>
      <p className="exec-note">{t('execution.reduce.note')}</p>
      <div className="exec-speed">
        <span className="kicker" id={label}>
          {t('execution.reduce.pose')}
        </span>
        <div className="seg" role="group" aria-labelledby={label}>
          <button type="button" aria-pressed={pose === 1} onClick={() => onPose(1)}>
            {t('execution.pose.1')}
          </button>
          <button type="button" aria-pressed={pose === 2} onClick={() => onPose(2)}>
            {t('execution.pose.2')}
          </button>
        </div>
      </div>
      <div style={{ marginTop: 'var(--s3)' }}>
        <Button size="m" onClick={playing || started ? onToggle : onPlay}>
          {playing ? <Pause aria-hidden="true" fill="currentColor" /> : <Play aria-hidden="true" fill="currentColor" />}
          {playing ? t('execution.pause') : started ? t('execution.resume') : t('execution.play')}
        </Button>
      </div>
    </>
  );
}
