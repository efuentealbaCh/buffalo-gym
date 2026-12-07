import type { RoutineItem } from '@app/shared';
import { Link, useNavigate } from '@tanstack/react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowDown, ArrowLeft, ArrowUp, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PageTitle } from '../../app/PageTitle.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { ErrorText, TextField } from '../../components/ui/Field.tsx';
import { SkeletonList } from '../../components/ui/Skeleton.tsx';
import { t } from '../../i18n/index.ts';
import { applyWrites } from '../../local-db/writes.ts';
import { ExercisePicker } from '../catalog/ExercisePicker.tsx';
import { useExercises } from '../catalog/useExercises.ts';
import { useUserData } from '../user-data/UserData.tsx';
import { MAX_ROUTINE_ITEMS, ROUTINE_NAME_MAX, defaultItem, moveItem, validateRoutine } from './routines.ts';

/** Texto de un campo numérico → entero en un rango, o `undefined` si está vacío o no vale. */
function toInt(text: string, max: number): number | undefined {
  if (!/^\d+$/u.test(text.trim())) return undefined;
  const n = Number(text);
  return n <= max ? n : undefined;
}

function NumberField({ label, value, max, min = 0, onChange }: { label: string; value: number | undefined; max: number; min?: number; onChange: (value: number | undefined) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? (value === undefined ? '' : String(value));
  return (
    <div className="field">
      <label>
        {label}
        <input
          className="in num-in"
          inputMode="numeric"
          value={shown}
          onChange={(e) => {
            setDraft(e.target.value);
            const n = toInt(e.target.value, max);
            if (e.target.value.trim() === '') onChange(undefined);
            else if (n !== undefined && n >= min) onChange(n);
          }}
          onBlur={() => setDraft(null)}
        />
      </label>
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
    if (Object.keys(found).length > 0) return;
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
        <h2 className="h-s" id="rt-ex">
          {t('routines.exercises')}
        </h2>
        {items.length === 0 ? <p className="muted">{t('routines.noExercises')}</p> : null}
        <ol>
          {items.map((item, index) => {
            const view = byId.get(item.exerciseId);
            const tracking = view?.trackingType ?? 'weight_reps';
            return (
              <li key={`${item.exerciseId}-${index}`} className="item-card">
                <b>{view?.name ?? t('routines.exercise.unavailable')}</b>
                <div className="item-fields">
                  <NumberField label={t('routines.field.sets')} value={item.target?.sets} min={1} max={99} onChange={(v) => updateTarget(index, { sets: v })} />
                  {tracking === 'weight_reps' || tracking === 'reps' ? (
                    <NumberField label={t('routines.field.reps')} value={item.target?.reps} max={1000} onChange={(v) => updateTarget(index, { reps: v })} />
                  ) : (
                    <NumberField label={t('routines.field.duration')} value={item.target?.durationS} max={86400} onChange={(v) => updateTarget(index, { durationS: v })} />
                  )}
                  {tracking === 'distance_time' ? <NumberField label={t('routines.field.distance')} value={item.target?.distanceM} max={1000000} onChange={(v) => updateTarget(index, { distanceM: v })} /> : null}
                  <NumberField label={t('routines.field.rest')} value={item.restS ?? undefined} max={900} onChange={(v) => update(index, { restS: v ?? null })} />
                </div>
                <div className="item-actions">
                  <button type="button" className="ib" aria-label={t('routines.item.up')} aria-disabled={index === 0} onClick={() => index > 0 && setItems((cur) => moveItem(cur, index, index - 1))}>
                    <ArrowUp aria-hidden="true" />
                  </button>
                  <button type="button" className="ib" aria-label={t('routines.item.down')} aria-disabled={index === items.length - 1} onClick={() => index < items.length - 1 && setItems((cur) => moveItem(cur, index, index + 1))}>
                    <ArrowDown aria-hidden="true" />
                  </button>
                  <button type="button" className="ib" aria-label={t('routines.item.remove')} onClick={() => setItems((cur) => cur.filter((_, i) => i !== index))}>
                    <Trash2 aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
        {errors.exercises ? <ErrorText>{t('routines.error.exercises')}</ErrorText> : null}
        <Button variant="secondary" size="m" style={{ marginTop: 'var(--s3)' }} aria-disabled={items.length >= MAX_ROUTINE_ITEMS} onClick={() => setPicking(true)}>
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
