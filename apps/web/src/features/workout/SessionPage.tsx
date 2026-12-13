import { WEIGHT_STEPS, findLastTime, formatWeight, toNanoKg, type WeightUnit, type WorkoutExerciseData, type WorkoutSetData } from '@app/shared';
import { Link, useNavigate } from '@tanstack/react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, Check, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { focusById } from '../../app/focus.ts';
import { PageTitle } from '../../app/PageTitle.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { Checkbox } from '../../components/ui/Checkbox.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { SkeletonList } from '../../components/ui/Skeleton.tsx';
import { Chip } from '../../components/ui/Chip.tsx';
import { TextAreaField } from '../../components/ui/TextArea.tsx';
import { useToast } from '../../components/ui/Toast.tsx';
import { formatCount } from '../../i18n/format.ts';
import { t } from '../../i18n/index.ts';
import { useOnline } from '../../pwa/online.ts';
import { ExercisePicker } from '../catalog/ExercisePicker.tsx';
import { ExecutionButton } from '../execution/ExecutionButton.tsx';
import { useExercises } from '../catalog/useExercises.ts';
import { useUserData } from '../user-data/UserData.tsx';
import { useSettings } from '../user-data/useSettings.ts';
import { exerciseRefOf } from '../routines/refs.ts';
import { formatSet } from './format.ts';
import { RestTimer } from './RestTimer.tsx';
import { DEFAULT_STEP, SetValueFields } from './SetFields.tsx';
import {
  addExercise,
  addSet,
  discardWorkout,
  finishWorkout,
  findActiveWorkout,
  getRestEnd,
  loadLastTimeEntries,
  loadWorkout,
  recordsInWorkout,
  removeExercise,
  removeSet,
  setDone,
  setRestEnd,
  setWorkoutNotes,
  swapExercise,
  updateSet,
  type SetPatch,
} from './workout.ts';

function stepText(step: number): string {
  return String(step).replace('.', ',');
}

function weekday(iso: string): string {
  const text = new Intl.DateTimeFormat('es-CL', { timeZone: 'America/Santiago', weekday: 'long' }).format(new Date(iso));
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Sesión de entrenamiento (HU-08, HU-09, HU-10): todo se registra en IndexedDB, sin esperar a la red. */
export function SessionPage() {
  const { db, deps } = useUserData();
  // La hoja «Ver ejecución» muestra el descanso que sigue corriendo (UX §3.3).
  const restEndsAt = useLiveQuery(() => getRestEnd(db), [db]);
  const navigate = useNavigate();
  const toast = useToast();
  const online = useOnline();
  const { byId } = useExercises();
  const { settings } = useSettings();
  const unit = settings.weightUnit;
  const state = useLiveQuery(async () => {
    const active = await findActiveWorkout(db);
    if (!active) return { detail: null };
    const detail = await loadWorkout(db, active.id);
    const entries = await loadLastTimeEntries(db, active.id);
    const lastTimes = new Map((detail?.exercises ?? []).map((e) => [e.exercise.exerciseId, findLastTime(e.exercise.exerciseId, entries)]));
    return { detail, records: await recordsInWorkout(db, detail), lastTimes };
  }, [db]);
  const [mode, setMode] = useState<'session' | 'summary'>('session');
  const [step, setStep] = useState<number | null>(null);
  const [picker, setPicker] = useState<{ kind: 'add' } | { kind: 'swap'; id: string } | null>(null);
  const [discarding, setDiscarding] = useState(false);
  const [menuFor, setMenuFor] = useState<WorkoutExerciseData | null>(null);
  const [storageError, setStorageError] = useState(false);
  const [saving, setSaving] = useState(false);
  /** Borrador de las notas: el campo no depende de IndexedDB mientras se teclea (M3). `null` = sin cambios. */
  const [notesDraft, setNotesDraft] = useState<string | null>(null);
  /** A dónde vuelve el foco al cerrar el menú de un ejercicio: su título (el botón del menú puede desaparecer con él). */
  const lastMenuFocus = useRef('');
  const flushNotes = useRef<() => Promise<boolean>>(async () => true);
  // Al salir de la pantalla (atrás del sistema, otra pestaña de la app) lo escrito se guarda.
  useEffect(() => () => void flushNotes.current(), []);

  async function guard(action: () => Promise<unknown>): Promise<boolean> {
    try {
      await action();
      setStorageError(false);
      return true;
    } catch (error) {
      if (!(error instanceof Error) || !/Mutación inválida/u.test(error.message)) setStorageError(true);
      return false;
    }
  }

  if (state === undefined) return <div className="screen-pad"><SkeletonList rows={4} height={96} /></div>;
  const detail = state.detail;
  if (!detail) {
    return (
      <div className="screen-pad">
        <EmptyState title={t('session.none.title')} actions={<Link to="/" className="btn m">{t('common.back.home')}</Link>}>
          {t('session.none.body')}
        </EmptyState>
      </div>
    );
  }

  const records = state.records ?? new Map();
  const activeStep = step ?? DEFAULT_STEP[unit];
  const title = detail.workout.routineName ?? t('home.freeSession');
  const doneCount = detail.exercises.reduce((n, e) => n + e.sets.filter((s) => s.doneAt !== null).length, 0);

  flushNotes.current = async () => {
    if (notesDraft === null) return true;
    const next = notesDraft === '' ? null : notesDraft;
    if (next === detail.workout.notes) {
      setNotesDraft(null);
      return true;
    }
    const ok = await guard(() => setWorkoutNotes(db, deps, detail.workout, next));
    if (ok) setNotesDraft(null);
    return ok;
  };

  const patchSet = (set: WorkoutSetData, patch: SetPatch) => guard(() => updateSet(db, deps, set, patch));

  async function toggleDone(exercise: WorkoutExerciseData, set: WorkoutSetData) {
    const done = set.doneAt === null;
    const ok = await guard(() => setDone(db, deps, set, done));
    if (ok && done && exercise.restS !== null) void setRestEnd(db, deps.now().getTime() + exercise.restS * 1000);
  }

  if (mode === 'summary') {
    const minutes = Math.max(1, Math.round((deps.now().getTime() - Date.parse(detail.workout.startedAt)) / 60000));
    const doneSets = detail.exercises.flatMap((e) => e.sets.filter((s) => s.doneAt !== null && !s.isWarmup).map((s) => ({ e: e.exercise, s })));
    let volume = 0;
    for (const { s } of doneSets) if (s.weight && s.reps) volume += toNanoKg(s.weight) * s.reps;
    const volumeText = formatCount(Number(formatWeight(volume, unit).split(',')[0]));
    const recordSets = doneSets.filter(({ s }) => records.has(s.id));
    return (
      <div className="screen-pad stack-l">
        <div className="top">
          <button type="button" className="ib" aria-label={t('summary.edit')} onClick={() => setMode('session')}>
            <ArrowLeft aria-hidden="true" />
          </button>
          <PageTitle key="summary" className="h-s">{t('summary.title')}</PageTitle>
          <span />
        </div>
        {doneCount === 0 ? (
          <EmptyState
            title={t('summary.empty.title')}
            actions={
              <>
                <Button size="m" onClick={() => setMode('session')}>{t('summary.empty.back')}</Button>
                <Button variant="dangerOutline" size="m" onClick={() => setDiscarding(true)}>{t('session.discard')}</Button>
              </>
            }
          >
            {t('summary.empty.body')}
          </EmptyState>
        ) : (
          <>
            <section className="card">
              <p className="kicker">
                {t('home.date', { fecha: `${weekday(detail.workout.startedAt)} ${new Date(detail.workout.startedAt).toLocaleDateString('es-CL', { timeZone: 'America/Santiago', day: '2-digit', month: '2-digit', year: 'numeric' }).replaceAll('/', '-')}` })} · {title}
              </p>
              <div className="stat-grid">
                <div className="stat">
                  <b>{minutes}</b>
                  <span>{t('summary.min')}</span>
                </div>
                <div className="stat">
                  <b>{doneCount}</b>
                  <span>{t('summary.sets')}</span>
                </div>
              </div>
              <p className="muted" style={{ marginTop: 'var(--s3)' }}>
                {t('summary.volume', { n: volumeText, unit })}
              </p>
            </section>
            {recordSets.length > 0 ? (
              <section>
                <h2 className="h-s">{t('summary.records')}</h2>
                <ul>
                  {recordSets.map(({ e, s }) => (
                    <li key={s.id} className="li">
                      <span>
                        <b>{e.exerciseName}</b>
                        <small>{formatSet(s, unit)}</small>
                      </span>
                      <span className="tag pr">{t('session.record.tag')}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            <section>
              <h2 className="h-s">{t('summary.exercises')}</h2>
              <ul>
                {detail.exercises.map(({ exercise, sets }) => (
                  <li key={exercise.id} className="li">
                    <span>
                      <b>{exercise.exerciseName}</b>
                      <small>{sets.filter((s) => s.doneAt !== null).map((s) => formatSet(s, unit)).join(' · ') || '—'}</small>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
            <TextAreaField label={t('summary.notes')} value={notesDraft ?? detail.workout.notes ?? ''} maxLength={1000} onChange={(e) => setNotesDraft(e.target.value)} onBlur={() => void flushNotes.current()} />
            {storageError ? <Notice tone="danger" title={t('summary.error.title')} /> : null}
            <Button
              busy={saving}
              onClick={async () => {
                setSaving(true);
                const ok = (await flushNotes.current()) && (await guard(() => finishWorkout(db, deps, detail.workout.id)));
                setSaving(false);
                if (!ok) return;
                toast(online ? t('summary.saved') : t('summary.saved.offline'));
                void navigate({ to: '/' });
              }}
            >
              {t('summary.save')}
            </Button>
            <Button variant="secondary" size="m" onClick={() => { void flushNotes.current(); setMode('session'); }}>{t('summary.edit')}</Button>
            <Button variant="dangerOutline" size="m" onClick={() => setDiscarding(true)}>{t('session.discard')}</Button>
          </>
        )}
        <DiscardSheet open={discarding} onOpenChange={setDiscarding} onConfirm={async () => { if (await guard(() => discardWorkout(db, deps, detail.workout.id))) void navigate({ to: '/' }); }} />
      </div>
    );
  }

  return (
    <div className="screen-pad session">
      <div className="s-head">
        <Link to="/" className="ib" aria-label={t('common.back.home')}>
          <ArrowLeft aria-hidden="true" />
        </Link>
        <PageTitle key="session" className="h-s">{title}</PageTitle>
        <Button variant="secondary" size="s" onClick={() => setMode('summary')}>
          {t('session.finish')}
        </Button>
      </div>

      {online ? null : <Notice tone="warn">{t('session.offline')}</Notice>}
      {storageError ? (
        <Notice tone="danger" title={t('session.error.storage.title')}>
          <span>{t('session.error.storage')}</span>
        </Notice>
      ) : null}

      <div className="step-chips" role="group" aria-label={t('session.step.label')}>
        <span className="kicker">{t('session.step.label')}</span>
        {WEIGHT_STEPS[unit].map((s) => (
          <Chip key={s} pressed={activeStep === s} onClick={() => setStep(s)}>
            {stepText(s)} {unit}
          </Chip>
        ))}
      </div>

      {detail.exercises.length === 0 ? (
        <EmptyState title={t('session.empty.title')}>{t('session.empty.body')}</EmptyState>
      ) : (
        detail.exercises.map(({ exercise, sets }, index) => {
          const view = byId.get(exercise.exerciseId);
          const last = state.lastTimes?.get(exercise.exerciseId);
          const lastSet = last?.sets.filter((s) => !s.isWarmup)[0];
          return (
            <section key={exercise.id} className="s-ex" aria-labelledby={`ex-${exercise.id}`}>
              <div className="between">
                <span className="kicker">{t('session.exercise.pos', { n: index + 1, total: detail.exercises.length })}</span>
                <Button variant="text" size="s" onClick={() => { lastMenuFocus.current = `ex-${exercise.id}`; setMenuFor(exercise); }}>
                  {t('session.exercise.menu')}
                </Button>
              </div>
              <h2 id={`ex-${exercise.id}`} tabIndex={-1}>
                {exercise.exerciseName}
              </h2>
              {view?.note ? <p className="muted sm">{t('session.note', { nota: view.note })}</p> : null}
              {view || (lastSet && lastSet.reps !== null) ? (
                <div className="exec-inline-row">
                  {view ? <ExecutionButton exercise={view} variant="inline" restEndsAt={restEndsAt} /> : null}
                  {lastSet && lastSet.reps !== null ? (
                    <p className="muted sm">{t('session.last', { peso: lastSet.weight ? `${formatWeight(toNanoKg(lastSet.weight), unit)} ${unit}` : '—', reps: lastSet.reps })}</p>
                  ) : null}
                </div>
              ) : null}
              <ol>
                {sets.map((set, i) => {
                  const done = set.doneAt !== null;
                  const record = records.get(set.id);
                  return (
                    <li key={set.id} className={done ? 's-set done' : 's-set'}>
                      <div role="group" aria-label={t('session.set.group', { ejercicio: exercise.exerciseName, n: i + 1, total: sets.length })}>
                        <div className="s-set-top">
                          <b>{t('session.set.label', { n: i + 1, total: sets.length })}</b>
                          {record ? <span className="tag pr">{t('session.record.tag')}</span> : null}
                          <button type="button" className="ib" aria-label={`${t('session.set.remove')} ${i + 1}`} onClick={() => {
                              // El botón desaparece con la serie: el foco pasa al ejercicio antes de quitarla.
                              focusById(`ex-${exercise.id}`);
                              void guard(() => removeSet(db, deps, set));
                            }}>
                            <Trash2 aria-hidden="true" />
                          </button>
                        </div>
                        <SetValueFields type={exercise.trackingType} set={set} unit={unit} step={activeStep} onPatch={(patch) => void patchSet(set, patch)} />
                        {exercise.trackingType === 'weight_reps' || exercise.trackingType === 'reps' ? (
                          <Checkbox checked={set.isWarmup} onChange={(e) => void patchSet(set, { isWarmup: e.target.checked })}>
                            {t('session.set.warmup')}
                          </Checkbox>
                        ) : null}
                        <Button variant={done ? 'secondary' : 'primary'} onClick={() => void toggleDone(exercise, set)}>
                          {done ? <Check aria-hidden="true" /> : null}
                          {done ? t('session.set.undo') : t('session.set.done')}
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ol>
              <Button variant="secondary" size="m" onClick={() => void guard(() => addSet(db, deps, exercise.id))}>
                {t('session.set.add')}
              </Button>
            </section>
          );
        })
      )}

      <Button variant="secondary" size="m" style={{ marginTop: 'var(--s4)' }} onClick={() => setPicker({ kind: 'add' })}>
        {t('session.exercise.add')}
      </Button>
      <Button style={{ marginTop: 'var(--s3)' }} onClick={() => setMode('summary')}>
        {t('session.finish.cta')}
      </Button>
      <Button variant="dangerOutline" size="m" style={{ marginTop: 'var(--s3)' }} onClick={() => setDiscarding(true)}>
        {t('session.discard')}
      </Button>

      <RestTimer db={db} />

      <ExercisePicker
        open={picker !== null}
        onOpenChange={(open) => !open && setPicker(null)}
        onPick={(exercise) => {
          const ref = exerciseRefOf(exercise);
          if (!ref || !picker) return;
          void guard(() => (picker.kind === 'add' ? addExercise(db, deps, detail.workout.id, ref) : swapExercise(db, deps, picker.id, ref)));
        }}
      />

      <Sheet open={menuFor !== null} onOpenChange={(open) => !open && setMenuFor(null)} title={menuFor?.exerciseName ?? ''} finalFocus={() => document.getElementById(lastMenuFocus.current) ?? document.querySelector<HTMLElement>('h1')}>
        {menuFor ? (
          <>
            <Button
              variant="secondary"
              size="m"
              onClick={() => {
                setPicker({ kind: 'swap', id: menuFor.id });
                setMenuFor(null);
              }}
            >
              {t('session.exercise.swap')}
            </Button>
            <Button
              variant="dangerOutline"
              size="m"
              onClick={() => {
                void guard(() => removeExercise(db, deps, menuFor.id));
                setMenuFor(null);
              }}
            >
              {t('session.exercise.remove')}
            </Button>
          </>
        ) : null}
      </Sheet>

      <DiscardSheet open={discarding} onOpenChange={setDiscarding} onConfirm={async () => { if (await guard(() => discardWorkout(db, deps, detail.workout.id))) void navigate({ to: '/' }); }} />
    </div>
  );
}

function DiscardSheet({ open, onOpenChange, onConfirm }: { open: boolean; onOpenChange: (open: boolean) => void; onConfirm: () => void }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={t('session.discard.title')} description={t('session.discard.confirm')}>
      <Button variant="secondary" size="m" onClick={() => onOpenChange(false)}>
        {t('session.discard.keep')}
      </Button>
      <Button
        variant="danger"
        size="m"
        onClick={() => {
          onOpenChange(false);
          onConfirm();
        }}
      >
        {t('session.discard.cta')}
      </Button>
    </Sheet>
  );
}
