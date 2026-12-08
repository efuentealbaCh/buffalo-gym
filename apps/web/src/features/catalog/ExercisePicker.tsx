import { Search } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { t } from '../../i18n/index.ts';
import { BodyArt } from './BodyArt.tsx';
import { type ExerciseView, NO_FILTERS, filterExercises, sortForPicker } from './exercises.ts';
import { muscleLabel } from './labels.ts';
import { useExercises } from './useExercises.ts';

/** Selector de ejercicios (rutinas y sesión): favoritos y los más usados primero (CA-13). */
export function ExercisePicker({ open, onOpenChange, onPick, title = t('picker.title'), only }: { open: boolean; onOpenChange: (open: boolean) => void; onPick: (exercise: ExerciseView) => void; title?: string; only?: (exercise: ExerciseView) => boolean }) {
  const { views, lastUsed, loading } = useExercises();
  const [query, setQuery] = useState('');
  const id = useId();
  const items = useMemo(
    () => sortForPicker(filterExercises(only ? views.filter(only) : views, { ...NO_FILTERS, query }, { myGymEnabled: false, equipment: [] }), lastUsed),
    [views, query, lastUsed, only],
  );
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={title}>
      <div className="field">
        <label htmlFor={id} className="sr-only">
          {t('catalog.search.label')}
        </label>
        <div className="search">
          <Search size={20} aria-hidden="true" />
          <input id={id} className="in" type="search" value={query} placeholder={t('catalog.search.placeholder')} onChange={(e) => setQuery(e.target.value)} />
        </div>
      </div>
      <p className="hint">{t('picker.hint')}</p>
      {loading ? null : items.length === 0 ? (
        <p className="muted" role="status">
          {t('catalog.empty.title')}
        </p>
      ) : (
        <ul className="pick-list">
          {items.map((exercise) => (
            <li key={exercise.id}>
              <button
                type="button"
                className="ex-row"
                style={{ width: '100%', background: 'none', border: 0, textAlign: 'left', cursor: 'pointer', font: 'inherit' }}
                onClick={() => {
                  onPick(exercise);
                  onOpenChange(false);
                  setQuery('');
                }}
              >
                <BodyArt bodyPart={exercise.bodyPart} />
                <span>
                  <b>{exercise.name}</b>
                  <small>{muscleLabel(exercise.primaryMuscle)}</small>
                </span>
                <span />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}
