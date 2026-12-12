import type { ExecutionMedia } from '@app/shared';
import { Link } from '@tanstack/react-router';
import { Check, Dumbbell, Download } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/ui/Button.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { t } from '../../i18n/index.ts';
import { useOnline } from '../../pwa/online.ts';
import { ClipPlayer } from './ClipPlayer.tsx';
import { ExecutionCredit } from './ExecutionCredit.tsx';
import { OrientativeNotice } from './OrientativeNotice.tsx';
import { formatSize } from './format-size.ts';
import { PoseViewer } from './PoseViewer.tsx';
import { useSaveDemos } from './save-setting.ts';
import { StageSkeleton } from './StageSkeleton.tsx';
import { useReducedMotion } from './useMediaQuery.ts';
import { useClipAccess } from './useClipAccess.ts';

interface Props {
  exerciseName: string;
  /** `null`: el ejercicio no tiene demostración (estado «Sin demostración todavía»). */
  media: ExecutionMedia | null;
  /** Falso mientras la pestaña está oculta: la animación se detiene. */
  active: boolean;
  /** Aviso «orientativo» (en escritorio se muestra una vez, junto a los consejos). */
  showNotice: boolean;
  /** Cambia a la pestaña de consejos; solo existe cuando hay pestañas. */
  onGoTips?: () => void;
}

function NoDemo({ onGoTips }: { onGoTips?: () => void }) {
  return (
    <div className="empty">
      <span className="exec-circ" aria-hidden="true">
        <Dumbbell size={32} />
      </span>
      <h3 className="h-s">{t('execution.nodemo.title')}</h3>
      <p className="muted">{t('execution.nodemo.body')}</p>
      {onGoTips ? (
        <Button size="m" variant="secondary" onClick={onGoTips}>
          {t('execution.goTips')}
        </Button>
      ) : null}
    </div>
  );
}

function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <>
      <Notice tone="danger" title={t('execution.error.title')}>
        {t('execution.error.body')}
      </Notice>
      <div style={{ marginTop: 'var(--s3)' }}>
        <Button size="m" onClick={onRetry}>
          {t('common.retry')}
        </Button>
      </div>
    </>
  );
}

function OfflineState({ onGoTips }: { onGoTips?: () => void }) {
  return (
    <>
      <Notice tone="warn" title={t('execution.offline.title')}>
        {t('execution.offline.body')}
      </Notice>
      {onGoTips ? (
        <div style={{ marginTop: 'var(--s3)' }}>
          <Button size="m" variant="secondary" onClick={onGoTips}>
            {t('execution.goTips')}
          </Button>
        </div>
      ) : null}
    </>
  );
}

/**
 * Pestaña «Ejecución» (D5 y D6 del ADR 0015): cargando, listo, error con reintento, sin conexión, sin demostración,
 * guardada y movimiento reducido. Nunca hay error rojo por falta de red.
 */
export function ExecutionPlayer({ exerciseName, media, active, showNotice, onGoTips }: Props) {
  const online = useOnline();
  const reduced = useReducedMotion();
  const [saveOn] = useSaveDemos();
  const { access, download, remove, retry } = useClipAccess(media?.clip ?? null, { online, saveOn });
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState<null | 'poses' | 'clip'>(null);

  if (!media) return <NoDemo {...(onGoTips ? { onGoTips } : {})} />;
  const clip = media.clip;
  const again = () => {
    setFailed(null);
    setAttempt((n) => n + 1);
    if (access.status === 'failed') retry();
  };
  const notice = showNotice ? <OrientativeNotice /> : null;

  // Clip: primero saber si está guardado o guardarlo.
  if (clip && access.status === 'checking') return <StageShell text={t('execution.loading')} />;
  if (clip && access.status === 'saving') return <StageShell text={t('execution.downloading')} />;
  if (clip && access.status === 'failed') return online ? <ErrorState onRetry={again} /> : <PosesView {...{ media, exerciseName, reduced, active, online, onGoTips, attempt, failed, setFailed, again, notice, offlineClip: true }} />;

  const clipAvailable = clip !== null && access.status === 'ready' && (access.saved || online) && failed !== 'clip';
  if (clip && !clipAvailable && failed === 'clip' && online) return <ErrorState onRetry={again} />;
  if (clipAvailable && access.status === 'ready') {
    const quota = access.quota;
    return (
      <>
        <ClipPlayer key={attempt} media={media} exerciseName={exerciseName} reduced={reduced} active={active} onError={() => setFailed('clip')} />
        {access.saved ? (
          <div className="exec-saved">
            <Check size={18} aria-hidden="true" />
            <span>{t('execution.saved')}</span>
            <Button variant="text" size="s" aria-label={t('execution.saved.remove.aria')} onClick={() => void remove()}>
              {t('execution.saved.remove')}
            </Button>
          </div>
        ) : quota ? (
          <Notice tone="warn" title={t('execution.error.space.title')}>
            {t('execution.error.space.body')}
            <Link to="/cuenta" className="btn m sec" style={{ marginTop: 'var(--s2)' }}>
              {t('execution.error.space.cta')}
            </Link>
          </Notice>
        ) : (
          <div style={{ marginTop: 'var(--s3)' }}>
            <Button size="s" variant="secondary" onClick={() => void download()}>
              <Download size={18} aria-hidden="true" />
              {t('execution.download', { size: formatSize(clip.bytes) })}
            </Button>
          </div>
        )}
        <ExecutionCredit media={media} />
        {notice}
      </>
    );
  }
  return <PosesView {...{ media, exerciseName, reduced, active, online, onGoTips, attempt, failed, setFailed, again, notice, offlineClip: clip !== null }} />;
}

function StageShell({ text }: { text: string }) {
  return (
    <div className="exec-stage">
      <StageSkeleton text={text} />
    </div>
  );
}

interface PosesViewProps {
  media: ExecutionMedia;
  exerciseName: string;
  reduced: boolean;
  active: boolean;
  online: boolean;
  onGoTips: (() => void) | undefined;
  attempt: number;
  failed: null | 'poses' | 'clip';
  setFailed: (value: null | 'poses' | 'clip') => void;
  again: () => void;
  notice: React.ReactNode;
  /** Hay clip pero no se puede ver: las poses lo reemplazan con su aviso. */
  offlineClip: boolean;
}

function PosesView({ media, exerciseName, reduced, active, online, onGoTips, attempt, failed, setFailed, again, notice, offlineClip }: PosesViewProps) {
  if (failed === 'poses') return online ? <ErrorState onRetry={again} /> : <OfflineState {...(onGoTips ? { onGoTips } : {})} />;
  return (
    <>
      {offlineClip ? <Notice tone="warn">{t('execution.offline.poses')}</Notice> : null}
      <PoseViewer key={attempt} media={media} exerciseName={exerciseName} reduced={reduced} active={active} onError={() => setFailed('poses')} />
      <ExecutionCredit media={media} />
      {notice}
    </>
  );
}
