import type { RoutineItem } from '@app/shared';
import { Link, useNavigate } from '@tanstack/react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowDown, ArrowLeft, ArrowUp, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { focusById } from '../../app/focus.ts';
import { PageTitle } from '../../app/PageTitle.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { ErrorText, TextField } from '../../components/ui/Field.tsx';
import { SkeletonList } from '../../components/ui/Skeleton.tsx';
import { t } from '../../i18n/index.ts';
import { applyWrites } from '../../local-db/writes.ts';
import { ExercisePicker } from '../catalog/ExercisePicker.tsx';
import { useExercises } from '../catalog/useExercises.ts';
import { ExecutionButton } from '../execution/ExecutionButton.tsx';
import { useUserData } from '../user-data/UserData.tsx';
import { MAX_ROUTINE_ITEMS, ROUTINE_NAME_MAX, defaultItem, moveItem, validateRoutine } from './routines.ts';

/** Texto de un campo numérico → entero en un rango, o `undefined` si está vacío o no vale. */
function toInt(text: string, max: number): number | undefined {
  if (!/^\d+$/u.test(text.trim())) return undefined;
  const n = Number(text);
  return n <= max ? n : undefined;
}

/**
 * Campo numérico de la rutina. Un valor que no es entero en el rango NO se descarta en silencio: se queda escrito,
 * el campo se marca inválido con su mensaje y el padre sabe que hay que corregirlo antes de guardar (A4).
 */
function NumberField({
  label,
  value,
  max,
  min = 0,
  onChange,
  onValidity,
}: {
  label: string;
  value: number | undefined;
  max: number;
  min?: number;
  onChange: (value: number | undefined) => void;
  onValidity: (id: string, invalid: boolean) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? (value === undefined ? '' : String(value));
  const invalid = draft !== null && draft.trim() !== '' && (() => {
    const n = toInt(draft, max);
    return n === undefined || n < min;
  })();
  useEffect(() => {
    onValidity(id, invalid);
    return () => onValidity(id, false);
  }, [id, invalid, onValidity]);
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        className="in num-in"
        inputMode="numeric"
        value={shown}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={invalid ? `${id}-err` : undefined}
        onChange={(e) => {
          setDraft(e.target.value);
          const n = toInt(e.target.value, max);
          if (e.target.value.trim() === '') onChange(undefined);
          else if (n !== undefined && n >= min) onChange(n);
        }}
        onBlur={() => !invalid && setDraft(null)}
      />
      {invalid ? <ErrorText id={`${id}-err`}>{t('routines.error.number', { min, max })}</ErrorText> : null}
    </div>
  );
}

/** Crear o editar una rutina (CA-16): ejercicios en orden, series, repeticiones o tiempo, y descanso. Todo local. */
export function RoutineEditorPage({ routineId }: { routineId: string | null }) {
  const { db, deps, limits } = useUserData();
  const navigate = useNavigate();
  const { byId, loading } = useExercises();
  const stored = useLiveQuery(async () => (routineId ? ((await db.routines.get(routineId)) ?? null) : null), [db, routineId]);
  const count = useLiveQuery(() => db.routines.count(), [db]);
  const [name, setName] = useState('');
  const [items, setItems] = useState<RoutineItem[]>([]);
  const [ready, setReady] = useState(routineId === null);
  const [picking, setPicking] = useState(false);
  const [errors, setErrors] = useState<{ name?: true; exercises?: true; limit?: true; save?: true }>({});
  const [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  /** Campos numéricos con un valor que no vale: bloquean el guardado hasta corregirlos (A4). */
  const [invalidFields, setInvalidFields] = useState<ReadonlySet<string>>(new Set());
  const [attempt, setAttempt] = useState(0);
  const markInvalid = useCallback((id: string, invalid: boolean) => {
    setInvalidFields((cur) => {
      if (cur.has(id) === invalid) return cur;
      const next = new Set(cur);
      if (invalid) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  // Tras un intento de guardar con errores, el foco va al primer campo inválido (o al botón que resuelve el error).
  useEffect(() => {
    if (attempt === 0) return;
    const first = form.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    (first ?? addButton.current)?.focus();
  }, [attempt]);

  useEffect(() => {
    if (routineId !== null && stored !== undefined && !ready) {
      if (stored) {
        setName(stored.name);
        setItems(stored.items);
      }
      setReady(true);
    }
  }, [routineId, stored, ready]);

  if (!ready || loading || count === undefined) return <SkeletonList rows={4} height={96} />;
  if (routineId !== null && stored === null) {
    return (
      <EmptyState title={t('routines.notfound.title')} actions={<Link to="/rutinas" className="btn m">{t('common.back')}</Link>}>
        {t('routines.notfound.body')}
      </EmptyState>
    );
  }

  const full = items.length >= MAX_ROUTINE_ITEMS;
  const update = (index: number, patch: Partial<RoutineItem>) => setItems((cur) => cur.map((it, i) => (i === index ? { ...it, ...patch } : it)));
  const updateTarget = (index: number, patch: Record<string, number | undefined>) =>
    setItems((cur) =>
      cur.map((it, i) => {
        if (i !== index) return it;
        const target = { ...(it.target ?? {}), ...patch };
        for (const key of Object.keys(target) as (keyof typeof target)[]) if (target[key] === undefined) delete target[key];
        return { ...it, target };
      }),
    );

  async function save() {
    const found = validateRoutine({ name, items }, { count: count ?? 0, max: limits.routines, creating: routineId === null });
    setErrors(found);
    if (Object.keys(found).length > 0 || invalidFields.size > 0) {
      setAttempt((n) => n + 1);
      return;
    }
    setBusy(true);
    try {
      const position = stored?.position ?? Math.max(-1, ...(await db.routines.toArray()).map((r) => r.position)) + 1;
      await applyWrites(db, deps, [{ entity: 'routine', op: 'upsert', data: { id: routineId ?? deps.uuid(), name: name.trim(), notes: stored?.notes ?? null, position, items } }]);
      void navigate({ to: '/rutinas' });
    } catch {
      setErrors({ save: true });
      setBusy(false);
    }
  }

  return (
    <form
      ref={form}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <div className="top">
        <Link to="/rutinas" className="ib" aria-label={t('common.back')}>
          <ArrowLeft aria-hidden="true" />
        </Link>
        <PageTitle className="h-s">{routineId ? t('routines.edit') : t('routines.new')}</PageTitle>
        <span />
      </div>

      <TextField label={t('routines.field.name')} value={name} maxLength={ROUTINE_NAME_MAX} error={errors.name ? t('routines.error.name') : undefined} onChange={(e) => setName(e.target.value)} />

      <section className="section" aria-labelledby="rt-ex">
        <h2 className="h-s" id="rt-ex" tabIndex={-1}>
          {t('routines.exercises')}
        </h2>
        {items.length === 0 ? <p className="muted">{t('routines.noExercises')}</p> : null}
        <ol>
          {items.map((item, index) => {
            const view = byId.get(item.exerciseId);
            const tracking = view?.trackingType ?? 'weight_reps';
            return (
              <li key={`${item.exerciseId}-${index}`} className="item-card">
                <div role="group" aria-labelledby={`rt-item-${index}`}>
                  <b id={`rt-item-${index}`}>{view?.name ?? t('routines.exercise.unavailable')}</b>
                  {view ? <ExecutionButton exercise={view} variant="pill" /> : null}
                  <div className="item-fields">
                    <NumberField label={t('routines.field.sets')} value={item.target?.sets} min={1} max={99} onChange={(v) => updateTarget(index, { sets: v })} onValidity={markInvalid} />
                    {tracking === 'weight_reps' || tracking === 'reps' ? (
                      <NumberField label={t('routines.field.reps')} value={item.target?.reps} max={1000} onChange={(v) => updateTarget(index, { reps: v })} onValidity={markInvalid} />
                    ) : (
                      <NumberField label={t('routines.field.duration')} value={item.target?.durationS} max={86400} onChange={(v) => updateTarget(index, { durationS: v })} onValidity={markInvalid} />
                    )}
                    {tracking === 'distance_time' ? <NumberField label={t('routines.field.distance')} value={item.target?.distanceM} max={1000000} onChange={(v) => updateTarget(index, { distanceM: v })} onValidity={markInvalid} /> : null}
                    <NumberField label={t('routines.field.rest')} value={item.restS ?? undefined} max={900} onChange={(v) => update(index, { restS: v ?? null })} onValidity={markInvalid} />
                  </div>
                  <div className="item-actions">
                    <button type="button" className="ib" aria-label={t('routines.item.up')} aria-disabled={index === 0} onClick={() => index > 0 && setItems((cur) => moveItem(cur, index, index - 1))}>
                      <ArrowUp aria-hidden="true" />
                    </button>
                    <button type="button" className="ib" aria-label={t('routines.item.down')} aria-disabled={index === items.length - 1} onClick={() => index < items.length - 1 && setItems((cur) => moveItem(cur, index, index + 1))}>
                      <ArrowDown aria-hidden="true" />
                    </button>
                    <button type="button" className="ib" aria-label={t('routines.item.remove')} onClick={() => {
                        // El botón desaparece con el ejercicio: el foco pasa al título de la sección antes de quitarlo (A2).
                        focusById('rt-ex');
                        setItems((cur) => cur.filter((_, i) => i !== index));
                      }}>
                      <Trash2 aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
        {errors.exercises ? <ErrorText id="rt-ex-err">{t('routines.error.exercises')}</ErrorText> : null}
        {full ? (
          <p className="hint" id="rt-ex-full">
            {t('routines.error.maxItems', { n: MAX_ROUTINE_ITEMS })}
          </p>
        ) : null}
        <Button
          ref={addButton}
          variant="secondary"
          size="m"
          style={{ marginTop: 'var(--s3)' }}
          disabled={full}
          aria-describedby={[errors.exercises ? 'rt-ex-err' : null, full ? 'rt-ex-full' : null].filter(Boolean).join(' ') || undefined}
          onClick={() => setPicking(true)}
        >
          {t('routines.addExercise')}
        </Button>
      </section>

      <p className="hint">{t('routines.history.note')}</p>
      {errors.limit ? <ErrorText>{t('routines.error.limit', { n: limits.routines })}</ErrorText> : null}
      {errors.save ? <ErrorText>{t('session.error.storage')}</ErrorText> : null}
      <Button type="submit" busy={busy} style={{ marginTop: 'var(--s4)' }}>
        {t('routines.save')}
      </Button>

      <ExercisePicker
        open={picking}
        onOpenChange={setPicking}
        onPick={(exercise) => setItems((cur) => [...cur, defaultItem({ id: exercise.id, source: exercise.source, trackingType: exercise.trackingType })])}
      />
    </form>
  );
}
