import { useState } from 'react';
import { t } from '../../i18n/index.ts';
import type { DemoMedia } from './availability.ts';
import { mediaUrl } from './media-cache.ts';
import { usePoseCycle } from './pose-cycle.ts';
import { PlayerControls, ReducedControls } from './PlayerControls.tsx';
import { StageSkeleton, StageStatus } from './StageSkeleton.tsx';

/**
 * Las dos poses alternadas (ADR 0015 D5): dos <img> superpuestas y un temporizador. Las dos se piden al abrir la hoja;
 * los controles aparecen cuando las dos llegaron. Con movimiento reducido no arranca sola.
 */
export function PoseViewer({ media, exerciseName, reduced, active, hasTips, onError }: { media: DemoMedia; exerciseName: string; reduced: boolean; active: boolean; hasTips: boolean; onError: () => void }) {
  const [loaded, setLoaded] = useState({ first: false, second: false });
  const ready = loaded.first && loaded.second;
  const cycle = usePoseCycle({ reduced, active: active && ready });

  return (
    <>
      <StageStatus text={ready ? '' : t('execution.loading')} />
      <div className="exec-stage poses" role="img" aria-label={t(hasTips ? 'execution.stage.alt' : 'execution.stage.alt.notips', { ejercicio: exerciseName })}>
        <img className="exec-media" src={mediaUrl(media.pose1.file)} alt="" aria-hidden="true" onLoad={() => setLoaded((l) => ({ ...l, first: true }))} onError={onError} />
        <img
          className="exec-media exec-second"
          data-show={cycle.showSecond}
          style={{ transitionDuration: cycle.fading ? `${cycle.fadeMs}ms` : '0ms' }}
          src={mediaUrl(media.pose2.file)}
          alt=""
          aria-hidden="true"
          onLoad={() => setLoaded((l) => ({ ...l, second: true }))}
          onError={onError}
        />
        {ready ? (
          <div className="exec-chips" aria-hidden="true">
            <span className="exec-chip" data-on={cycle.pose === 1}>
              {t('execution.pose.1')}
            </span>
            <span className="exec-chip" data-on={cycle.pose === 2}>
              {t('execution.pose.2')}
            </span>
          </div>
        ) : (
          <StageSkeleton text={t('execution.loading')} />
        )}
      </div>
      {ready ? (
        reduced ? (
          <ReducedControls pose={cycle.pose} onPose={(n) => cycle.choose(n === 2 ? 2 : 1)} playing={cycle.playing} started={cycle.once} onPlay={cycle.playOnce} onToggle={cycle.toggle} />
        ) : (
          <PlayerControls playing={cycle.playing} onToggle={cycle.toggle} onRestart={cycle.restart} speed={cycle.speed} onSpeed={cycle.setSpeed} />
        )
      ) : null}
    </>
  );
}
