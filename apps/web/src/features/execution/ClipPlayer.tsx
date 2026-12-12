import type { ExecutionMedia } from '@app/shared';
import { useEffect, useRef, useState } from 'react';
import { t } from '../../i18n/index.ts';
import { mediaUrl } from './media-cache.ts';
import { PlayerControls, ReducedControls } from './PlayerControls.tsx';

/**
 * Clip sin sonido (ADR 0015 D5): `<video>` del mismo origen, sin `controls` ni `autoplay`. La hoja llama a `play()` al
 * abrirse (por el toque de la persona) salvo con movimiento reducido, que muestra las poses y reproduce una sola vez.
 */
export function ClipPlayer({ media, exerciseName, reduced, active, onError }: { media: ExecutionMedia; exerciseName: string; reduced: boolean; active: boolean; onError: () => void }) {
  const clip = media.clip;
  const video = useRef<HTMLVideoElement>(null);
  const [wantPlay, setWantPlay] = useState(!reduced);
  const [speed, setSpeed] = useState<0.5 | 1>(1);
  const [pose, setPose] = useState<1 | 2>(1);
  const [once, setOnce] = useState(false);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    if (wantPlay && active) {
      void Promise.resolve(element.play()).catch(() => setWantPlay(false));
    } else {
      element.pause();
    }
  }, [wantPlay, active]);

  useEffect(() => {
    if (video.current) video.current.playbackRate = speed;
  }, [speed]);

  if (!clip) return null;
  const showPoses = reduced && !once;
  return (
    <>
      <div className="exec-stage" role="img" aria-label={t('execution.stage.alt.clip', { ejercicio: exerciseName })}>
        <video
          ref={video}
          className="exec-media"
          hidden={showPoses}
          src={mediaUrl(clip.file)}
          poster={mediaUrl(media.pose1.file)}
          muted
          playsInline
          loop={!reduced}
          preload="none"
          crossOrigin="anonymous"
          disablePictureInPicture
          disableRemotePlayback
          aria-hidden="true"
          onError={onError}
          onEnded={() => {
            if (!reduced) return;
            setOnce(false);
            setWantPlay(false);
          }}
        />
        {showPoses ? <img className="exec-media" src={mediaUrl(pose === 2 ? media.pose2.file : media.pose1.file)} alt="" aria-hidden="true" /> : null}
        {showPoses ? (
          <div className="exec-chips" aria-hidden="true">
            <span className="exec-chip" data-on="true">
              {t(pose === 2 ? 'execution.pose.2' : 'execution.pose.1')}
            </span>
          </div>
        ) : null}
      </div>
      {reduced ? (
        <ReducedControls
          pose={pose}
          onPose={(next) => {
            setPose(next);
            setOnce(false);
            setWantPlay(false);
          }}
          playing={once && wantPlay}
          onPlay={() => {
            if (video.current) video.current.currentTime = 0;
            setOnce(true);
            setWantPlay(true);
          }}
          onToggle={() => setWantPlay((p) => !p)}
        />
      ) : (
        <PlayerControls
          playing={wantPlay}
          onToggle={() => setWantPlay((p) => !p)}
          onRestart={() => {
            if (video.current) video.current.currentTime = 0;
            setWantPlay(true);
          }}
          speed={speed}
          onSpeed={setSpeed}
        />
      )}
    </>
  );
}
