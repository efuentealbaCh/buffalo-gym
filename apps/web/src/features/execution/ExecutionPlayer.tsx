import { Link } from '@tanstack/react-router';
import type { ResolvedAnimation } from '@app/shared';
import { Check, Dumbbell, Download } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/ui/Button.tsx';
import { focusById } from '../../app/focus.ts';
import { Notice } from '../../components/ui/Notice.tsx';
import { t } from '../../i18n/index.ts';
import { useOnline } from '../../pwa/online.ts';
import { AnimationPlayer, type AnimationMuscles } from './animation/AnimationPlayer.tsx';
import type { DemoMedia } from './availability.ts';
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
  media: DemoMedia | null;
  /** Falso mientras la pestaña está oculta: la animación se detiene. */
  active: boolean;
  /** Aviso «orientativo» (en escritorio se muestra una vez, junto a los consejos). */
  showNotice: boolean;
  /** Cambia a la pestaña de consejos; solo existe cuando hay pestañas. */
  onGoTips?: () => void;
  /** Elemento al que vuelve el foco cuando el botón que lo tenía desaparece (Reintentar, Descargar, Quitar). */
  focusId?: string;
  /** El ejercicio tiene consejos publicados: solo entonces la alternativa de texto remite a ellos (1.1.1). */
  hasTips?: boolean;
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
export function ExecutionPlayer({ animation, muscles, ...props }: Props & { /** Animación propia (ADR 0016 D4): gana sobre `media` y no necesita red. */ animation?: ResolvedAnimation | null | undefined; muscles?: AnimationMuscles | undefined }) {
  const reduced = useReducedMotion();
  if (animation) return <AnimationPlayer key={animation.nameEn} anim={animation} exerciseName={props.exerciseName} muscles={muscles} reduced={reduced} active={props.active} showNotice={props.showNotice} />;
  return <MediaPlayer {...props} />;
}

function MediaPlayer({ exerciseName, media, active, showNotice, onGoTips, focusId, hasTips = true }: Props) {
  const online = useOnline();
  const reduced = useReducedMotion();
  const [saveOn] = useSaveDemos();
  const { access, download, remove, retry } = useClipAccess(media?.clip ?? null, { online, saveOn });
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState<null | 'poses' | 'clip'>(null);

  // El botón pulsado desaparece al cambiar de estado: el foco pasa a un destino estable (2.4.3).
  const keepFocus = () => {
    if (focusId) focusById(focusId);
  };
  const clipStatus = media?.clip ? access.status : null;
  const slotOn = clipStatus === 'checking' || clipStatus === 'saving' || (access.status === 'ready' && clipStatus === 'ready' && (access.saved || online) && failed === null);
  const slotText = clipStatus === 'checking' ? t('execution.loading') : clipStatus === 'saving' ? t('execution.downloading') : '';
  const view = () => {
    if (!media) return <NoDemo {...(onGoTips ? { onGoTips } : {})} />;
    const clip = media.clip;
    const again = () => {
      keepFocus();
      setFailed(null);
      setAttempt((n) => n + 1);
      if (access.status === 'failed') retry();
    };
    const notice = showNotice ? <OrientativeNotice /> : null;

    // Clip: primero saber si está guardado o guardarlo.
    if (clip && access.status === 'checking') return <StageShell text={t('execution.loading')} />;
    if (clip && access.status === 'saving') return <StageShell text={t('execution.downloading')} />;
    // El clip no se pudo guardar: sin conexión las poses guardadas lo reemplazan con su aviso; con conexión también, sin aviso.
    if (clip && access.status === 'failed') return <PosesView {...{ hasTips, media, exerciseName, reduced, active, online, onGoTips, attempt, failed, setFailed, again, notice, offlineClip: !online }} />;

    // Con conexión, un vídeo que falla cae a las poses; el error con reintento solo sale si también fallan ellas.
    const clipAvailable = clip !== null && access.status === 'ready' && (access.saved || online) && failed === null;
    if (clipAvailable && access.status === 'ready') {
      const quota = access.quota;
      return (
        <>
          <ClipPlayer key={attempt} media={media} exerciseName={exerciseName} reduced={reduced} active={active} hasTips={hasTips} onError={() => setFailed('clip')} />
          {access.saved ? null : quota ? (
            <Notice tone="warn" title={t('execution.error.space.title')}>
              {t('execution.error.space.body')}
              <Link to="/cuenta" className="btn m sec" style={{ marginTop: 'var(--s2)' }}>
                {t('execution.error.space.cta')}
              </Link>
            </Notice>
          ) : (
            <div style={{ marginTop: 'var(--s3)' }}>
              <Button size="s" variant="secondary" onClick={() => {
                  keepFocus();
                  void download();
                }}>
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
    return <PosesView {...{ hasTips, media, exerciseName, reduced, active, online, onGoTips, attempt, failed, setFailed, again, notice, offlineClip: clip !== null && !online }} />;
  };
  // Región siempre montada mientras el clip está en juego: un texto solo se anuncia si la región ya estaba en la página (4.1.3).
  return (
    <>
      {view()}
      {slotOn ? (
        <div role="status">
          {slotText ? <span className="sr-only">{slotText}</span> : null}
          {access.status === 'ready' && clipStatus === 'ready' && access.saved ? (
            <div className="exec-saved">
              <Check size={18} aria-hidden="true" />
              <span>{t('execution.saved')}</span>
              <Button
                variant="text"
                size="s"
                aria-label={t('execution.saved.remove.aria')}
                onClick={() => {
                  keepFocus();
                  void remove();
                }}
              >
                {t('execution.saved.remove')}
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

function StageShell({ text }: { text: string }) {
  return (
    <>
      <div className="exec-stage">
        <StageSkeleton text={text} />
      </div>
    </>
  );
}

interface PosesViewProps {
  hasTips: boolean;
  media: DemoMedia;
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

function PosesView({ hasTips, media, exerciseName, reduced, active, online, onGoTips, attempt, failed, setFailed, again, notice, offlineClip }: PosesViewProps) {
  if (failed === 'poses') return online ? <ErrorState onRetry={again} /> : <OfflineState {...(onGoTips ? { onGoTips } : {})} />;
  return (
    <>
      {offlineClip ? <Notice tone="warn">{t('execution.offline.poses')}</Notice> : null}
      <PoseViewer key={attempt} hasTips={hasTips} media={media} exerciseName={exerciseName} reduced={reduced} active={active} onError={() => setFailed('poses')} />
      <ExecutionCredit media={media} />
      {notice}
    </>
  );
}
