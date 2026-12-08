import { formatWeight, summarizeRecords, toNanoKg } from '@app/shared';
import { Link } from '@tanstack/react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, Star } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { PageTitle } from '../../app/PageTitle.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { ErrorText, TextField } from '../../components/ui/Field.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { SkeletonList } from '../../components/ui/Skeleton.tsx';
import { TextAreaField } from '../../components/ui/TextArea.tsx';
import { useToast } from '../../components/ui/Toast.tsx';
import { formatDate } from '../../i18n/format.ts';
import { t } from '../../i18n/index.ts';
import { applyWrites } from '../../local-db/writes.ts';
import { MAX_ROUTINE_ITEMS, defaultItem } from '../routines/routines.ts';
import { formatSet } from '../workout/format.ts';
import { exerciseHistory } from '../workout/history.ts';
import { useUserData } from '../user-data/UserData.tsx';
import { NotSyncedError, savePref } from '../user-data/settings.ts';
import { useSettings } from '../user-data/useSettings.ts';
import { BodyArt } from './BodyArt.tsx';
import { bodyPartLabel, equipmentLabel, muscleLabel, trackingLabel } from './labels.ts';
import { useExercises } from './useExercises.ts';

const ALIAS_MAX = 10;

/** Ficha (HU-05, CA-10, CA-14): datos, favorito, nota y alias propios, historial, instrucciones y créditos. */
export function ExerciseDetailPage({ exerciseId }: { exerciseId: string }) {
  const { db, deps, limits } = useUserData();
  const { byId, loading, catalog } = useExercises();
  const { settings, locked } = useSettings();
  const toast = useToast();
  const exercise = byId.get(exerciseId);
  const history = useLiveQuery(() => exerciseHistory(db, exerciseId), [db, exerciseId]);
  const routines = useLiveQuery(() => db.routines.orderBy('position').toArray(), [db]);
  const [note, setNote] = useState('');
  const [alias, setAlias] = useState('');
  const [picking, setPicking] = useState(false);
  const [aliasError, setAliasError] = useState<string | null>(null);
  const [routineFull, setRoutineFull] = useState(false);
  const aliasForm = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setNote(exercise?.note ?? '');
  }, [exercise?.id, exercise?.note]);

  if (loading) return <SkeletonList rows={4} height={72} />;
  if (!exercise) {
    return (
      <div>
        <Link to="/ejercicios" className="ib" aria-label={t('common.back')}>
          <ArrowLeft aria-hidden="true" />
        </Link>
        <EmptyState title={t('exercise.notfound.title')} actions={<Link to="/ejercicios" className="btn m">{t('exercise.notfound.cta')}</Link>}>
          {t('exercise.notfound.body')}
        </EmptyState>
      </div>
    );
  }

  const ref = { id: exercise.id, source: exercise.source };
  // Un ejercicio propio nace aquí; el del catálogo espera al primer pull para no pisar lo que ya guardó el servidor (B1).
  const prefsLocked = locked && exercise.source === 'catalog';
  async function run(action: () => Promise<void>) {
    setError(null);
    try {
      await action();
    } catch (failure) {
      setError(failure instanceof NotSyncedError ? t('sync.first.locked') : t('session.error.storage'));
    }
  }
  const source = catalog.sources.find((s) => s.id === 'own') ?? catalog.sources[0];
  const records = history ? summarizeRecords(exercise.trackingType, history.flatMap((s) => s.sets.map((x) => ({ isWarmup: x.isWarmup, doneAt: x.doneAt, weight: x.weight, reps: x.reps, durationS: x.durationS, distanceM: x.distanceM })))) : null;

  return (
    <div className="stack-l">
      <div className="top">
        <Link to="/ejercicios" className="ib" aria-label={t('common.back')}>
          <ArrowLeft aria-hidden="true" />
        </Link>
        <PageTitle className="h-s">{exercise.name}</PageTitle>
        <button type="button" className="ib" aria-pressed={exercise.favorite} aria-label={t('exercise.favorite')} disabled={prefsLocked} onClick={() => void run(() => savePref(db, deps, ref, { favorite: !exercise.favorite }))}>
          <Star className={exercise.favorite ? 'fav' : ''} fill={exercise.favorite ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
      </div>

      <section>
        <BodyArt bodyPart={exercise.bodyPart} size="large" />
        {exercise.nameEn ? <p className="muted center">{exercise.nameEn}</p> : null}
        <div className="tags">
          <span className="tag">{bodyPartLabel(exercise.bodyPart)}</span>
          <span className="tag">{muscleLabel(exercise.primaryMuscle)}</span>
          {exercise.secondaryMuscles.map((m) => (
            <span key={m} className="tag">
              {muscleLabel(m)}
            </span>
          ))}
        </div>
        <div className="tags">
          {exercise.equipment.map((e) => (
            <span key={e} className="tag">
              {equipmentLabel(e)}
            </span>
          ))}
          <span className="tag">{trackingLabel(exercise.trackingType)}</span>
          {exercise.source === 'custom' ? <span className="tag pr">{t('exercise.personal')}</span> : null}
        </div>
      </section>

      <Button onClick={() => setPicking(true)}>{t('exercise.addToRoutine')}</Button>

      {error ? <ErrorText>{error}</ErrorText> : null}
      {prefsLocked ? <p className="hint">{t('sync.first.locked')}</p> : null}

      <section className="card">
        <h2 className="h-s">{t('exercise.note')}</h2>
        <TextAreaField
          label={t('exercise.field.note')}
          hint={t('exercise.field.note.hint')}
          value={note}
          maxLength={limits.noteChars}
          disabled={prefsLocked}
          onChange={(e) => setNote(e.target.value)}
          onBlur={() => {
            const next = note.trim() === '' ? null : note.trim();
            if (next !== exercise.note) void run(() => savePref(db, deps, ref, { note: next }));
          }}
        />
        <h3 className="lbl" style={{ marginTop: 'var(--s4)' }}>
          {t('exercise.field.alias')}
        </h3>
        {exercise.userAliases.length > 0 ? (
          <ul className="tags">
            {exercise.userAliases.map((a) => (
              <li key={a} className="tag">
                {a}
                <button type="button" className="ib" style={{ width: 44, height: 44, background: 'transparent' }} aria-label={t('exercise.alias.remove', { alias: a })} disabled={prefsLocked} onClick={() => {
                  // El botón desaparece con el alias: el foco pasa al campo de nuevo alias (A2).
                  aliasForm.current?.querySelector('input')?.focus();
                  setAliasError(null);
                  void run(() => savePref(db, deps, ref, { aliases: exercise.userAliases.filter((x) => x !== a) }));
                }}>
                  ×
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <form
          ref={aliasForm}
          className="row"
          style={{ alignItems: 'flex-end' }}
          onSubmit={(e) => {
            e.preventDefault();
            const value = alias.trim();
            if (value === '') return;
            // Nada se ignora en silencio: el motivo queda escrito junto al campo (M8).
            if (exercise.userAliases.includes(value)) return void setAliasError(t('exercise.alias.error.duplicate'));
            if (exercise.userAliases.length >= ALIAS_MAX) return void setAliasError(t('exercise.alias.error.limit', { n: ALIAS_MAX }));
            setAliasError(null);
            setAlias('');
            void run(() => savePref(db, deps, ref, { aliases: [...exercise.userAliases, value] }));
          }}
        >
          <div style={{ flex: 1 }}>
            <TextField label={t('exercise.alias.new')} hint={t('exercise.field.alias.hint')} value={alias} maxLength={40} disabled={prefsLocked} error={aliasError ?? undefined} onChange={(e) => { setAlias(e.target.value); setAliasError(null); }} />
          </div>
          <Button type="submit" variant="secondary" size="s" disabled={prefsLocked} style={{ marginBottom: 24 }}>
            {t('exercise.alias.add')}
          </Button>
        </form>
      </section>

      {exercise.instructions.length > 0 ? (
        <section>
          <h2 className="h-s">{t('exercise.howTo')}</h2>
          <ol className="steps">
            {exercise.instructions.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </section>
      ) : null}

      <section>
        <h2 className="h-s">{t('exercise.history')}</h2>
        {history === undefined ? null : history.length === 0 ? (
          <p className="muted">{t('exercise.history.empty')}</p>
        ) : (
          <>
            {records?.bestWeight ? (
              <p>
                <span className="tag pr">{t('summary.record.weight')}</span> {formatWeight(toNanoKg(records.bestWeight.weight), settings.weightUnit)} {settings.weightUnit} × {records.bestWeight.reps}
              </p>
            ) : null}
            <ul>
              {history.slice(0, 5).map((s) => (
                <li key={s.workoutId} className="li">
                  <span>
                    <b>{formatDate(s.startedAt)}</b>
                    <small>{s.sets.map((x) => formatSet(x, settings.weightUnit)).join(' · ')}</small>
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {exercise.source === 'catalog' && source ? (
        <p className="hint">{t('exercise.attribution', { fuente: source.name, licencia: source.licenseName })}</p>
      ) : null}

      <Sheet open={picking} onOpenChange={(open) => { setPicking(open); if (!open) setRoutineFull(false); }} title={t('exercise.addToRoutine.title')}>
        {routineFull ? <ErrorText>{t('routines.error.maxItems', { n: MAX_ROUTINE_ITEMS })}</ErrorText> : null}
        {routines === undefined || routines.length === 0 ? (
          <>
            <p className="muted">{t('exercise.addToRoutine.none')}</p>
            <Link to="/rutinas/nueva" className="btn m" style={{ marginTop: 'var(--s3)' }}>
              {t('routines.new')}
            </Link>
          </>
        ) : (
          <ul>
            {routines.map((routine) => (
              <li key={routine.id}>
                <button
                  type="button"
                  className="menu-row"
                  style={{ gridTemplateColumns: '1fr' }}
                  onClick={() => {
                    if (routine.items.length >= MAX_ROUTINE_ITEMS) return void setRoutineFull(true);
                    setRoutineFull(false);
                    setPicking(false);
                    void run(async () => {
                      await applyWrites(db, deps, [{ entity: 'routine', op: 'upsert', data: { ...routine, items: [...routine.items, defaultItem({ id: exercise.id, source: exercise.source, trackingType: exercise.trackingType })] } }]);
                      toast(t('exercise.addedToRoutine', { rutina: routine.name }));
                    });
                  }}
                >
                  <b>{routine.name}</b>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Sheet>
    </div>
  );
}
