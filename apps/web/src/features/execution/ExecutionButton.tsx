import { Play } from 'lucide-react';
import { useState } from 'react';
import { t } from '../../i18n/index.ts';
import { AnimationCredit } from './animation/AnimationCredit.tsx';
import { AnimationPoster } from './animation/AnimationPoster.tsx';
import { useAnimationLibrary } from './animation/library.ts';
import type { ExerciseView } from '../catalog/exercises.ts';
import { executionAvailability } from './availability.ts';
import { ExecutionCredit } from './ExecutionCredit.tsx';
import { ExecutionSheet } from './ExecutionSheet.tsx';
import { mediaUrl } from './media-cache.ts';
import { useMediaManifest } from './manifest.ts';

type Subject = Pick<ExerciseView, 'source' | 'name' | 'nameEn' | 'bodyPart' | 'primaryMuscle' | 'instructions'> & Partial<Pick<ExerciseView, 'secondaryMuscles'>>;

interface Props {
  exercise: Subject;
  /** `poster`: ficha (póster con la pose 1); `pill`: rutina («▶ Ver»); `inline`: sesión («▶ Ver ejecución»). */
  variant: 'poster' | 'pill' | 'inline';
  /** Hora de término del descanso: la hoja de la sesión muestra la franja de descanso. */
  restEndsAt?: number | null;
}

/**
 * Botón «Ver ejecución» con su hoja (ADR 0015 D8). Sin manifiesto o sin nada que mostrar no se dibuja;
 * ni siquiera pide la imagen. El nombre accesible es siempre «Ver ejecución: {ejercicio}» (2.5.3).
 */
export function ExecutionButton({ exercise, variant, restEndsAt }: Props) {
  const loaded = useMediaManifest();
  const animations = useAnimationLibrary();
  const [open, setOpen] = useState(false);
  if (!loaded || !animations) return null;
  const { media, animation, visible } = executionAvailability(exercise, loaded.manifest, animations.index);
  if (!visible || (variant === 'poster' && !media && !animation)) return null;
  const aria = t('execution.view.aria', { ejercicio: exercise.name });

  const sheet = <ExecutionSheet open={open} onOpenChange={setOpen} exerciseName={exercise.name} instructions={exercise.instructions} media={media} animation={animation} muscles={{ primary: exercise.primaryMuscle, secondary: exercise.secondaryMuscles ?? [] }} restEndsAt={restEndsAt} />;

  if (variant === 'poster' && animation) {
    return (
      <div className="exec-poster-wrap">
        <button type="button" className="exec-poster" aria-label={aria} onClick={() => setOpen(true)}>
          <span className="pv own">
            <AnimationPoster anim={animation} primary={exercise.primaryMuscle} secondary={exercise.secondaryMuscles ?? []} />
            <span className="play" aria-hidden="true">
              <Play size={28} fill="currentColor" />
            </span>
          </span>
          <span className="pl">
            <b>{t('execution.view')}</b>
            <small>{t('execution.poster.hint.own')}</small>
          </span>
        </button>
        <AnimationCredit author={animation.author} />
        {sheet}
      </div>
    );
  }

  if (variant === 'poster' && media) {
    return (
      <div className="exec-poster-wrap">
        <button type="button" className="exec-poster" aria-label={aria} onClick={() => setOpen(true)}>
          <span className="pv">
            <img src={mediaUrl(media.pose1.file)} alt={t('execution.poster.alt', { ejercicio: exercise.name })} loading="lazy" decoding="async" />
            <span className="play" aria-hidden="true">
              <Play size={28} fill="currentColor" />
            </span>
          </span>
          <span className="pl">
            <b>{t('execution.view')}</b>
            <small>{t(media.clip ? 'execution.poster.hint.clip' : 'execution.poster.hint')}</small>
          </span>
        </button>
        <ExecutionCredit media={media} />
        {sheet}
      </div>
    );
  }

  return (
    <>
      <button type="button" className="exec-pill" aria-label={aria} onClick={() => setOpen(true)}>
        <Play size={18} fill="currentColor" aria-hidden="true" />
        <span>{t(variant === 'inline' ? 'execution.view' : 'execution.view.short')}</span>
      </button>
      {sheet}
    </>
  );
}
