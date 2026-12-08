import type { WeightUnit, WorkoutExerciseData, WorkoutSetData } from '@app/shared';
import { Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '../../components/ui/Button.tsx';
import { Checkbox } from '../../components/ui/Checkbox.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { t } from '../../i18n/index.ts';
import { useUserData } from '../user-data/UserData.tsx';
import { DEFAULT_STEP, SetValueFields } from '../workout/SetFields.tsx';
import { type SetPatch, type WorkoutDetail, addSet, removeSet, updateSet } from '../workout/workout.ts';

/**
 * Corrección de una sesión terminada (CA-33): sus series, con peso, repeticiones o tiempo. Cada cambio se escribe
 * al momento en IndexedDB con su outbox (sin red); la sesión sigue terminada y conserva sus horas.
 */
export function SessionEditor({ detail, unit }: { detail: WorkoutDetail; unit: WeightUnit }) {
  const { db, deps } = useUserData();
  const [error, setError] = useState(false);
  const addButtons = useRef(new Map<string, HTMLButtonElement>());
  const doneAt = detail.workout.endedAt ?? detail.workout.startedAt;

  async function guard(action: () => Promise<void>) {
    try {
      await action();
      setError(false);
    } catch {
      setError(true);
    }
  }

  function remove(exercise: WorkoutExerciseData, set: WorkoutSetData) {
    // El botón desaparece con la serie: el foco pasa a «Agregar serie» del mismo ejercicio.
    addButtons.current.get(exercise.id)?.focus();
    void guard(() => removeSet(db, deps, set));
  }

  const patch = (set: WorkoutSetData, change: SetPatch) => void guard(() => updateSet(db, deps, set, change));

  return (
    <>
      <p className="hint">{t('history.edit.hint')}</p>
      {error ? <Notice tone="danger">{t('history.edit.error')}</Notice> : null}
      {detail.exercises.map(({ exercise, sets }) => (
        <section key={exercise.id} className="s-ex" aria-labelledby={`h-${exercise.id}`}>
          <h2 id={`h-${exercise.id}`}>{exercise.exerciseName}</h2>
          <ol>
            {sets.map((set, i) => (
              <li key={set.id} className="s-set">
                <div role="group" aria-labelledby={`s-${set.id} h-${exercise.id}`}>
                  <div className="s-set-top">
                    <b id={`s-${set.id}`}>{t('session.set.label', { n: i + 1, total: sets.length })}</b>
                    <button type="button" className="ib" aria-label={t('history.edit.removeSet', { n: String(i + 1), ejercicio: exercise.exerciseName })} onClick={() => remove(exercise, set)}>
                      <Trash2 aria-hidden="true" />
                    </button>
                  </div>
                  <SetValueFields type={exercise.trackingType} set={set} unit={unit} step={DEFAULT_STEP[unit]} onPatch={(change) => patch(set, change)} />
                  {exercise.trackingType === 'weight_reps' || exercise.trackingType === 'reps' ? (
                    <Checkbox checked={set.isWarmup} onChange={(e) => patch(set, { isWarmup: e.target.checked })}>
                      {t('session.set.warmup')}
                    </Checkbox>
                  ) : null}
                  <Checkbox checked={set.doneAt !== null} onChange={(e) => patch(set, { doneAt: e.target.checked ? doneAt : null })}>
                    {t('session.set.done')}
                  </Checkbox>
                </div>
              </li>
            ))}
          </ol>
          <Button
            ref={(node: HTMLButtonElement | null) => {
              if (node) addButtons.current.set(exercise.id, node);
              else addButtons.current.delete(exercise.id);
            }}
            variant="secondary"
            size="m"
            onClick={() => void guard(() => addSet(db, deps, exercise.id, doneAt))}
          >
            {t('session.set.add')}
          </Button>
        </section>
      ))}
    </>
  );
}
