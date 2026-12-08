import { Minus, Plus } from 'lucide-react';
import { useId, useState } from 'react';
import { formatWeight, parseWeightInput, toNanoKg, type TrackingType, type Weight, type WeightUnit, type WorkoutSetData } from '@app/shared';
import { ErrorText } from '../../components/ui/Field.tsx';
import { t } from '../../i18n/index.ts';

export const DEFAULT_STEP: Record<WeightUnit, number> = { kg: 2.5, lb: 5 };

const round2 = (n: number) => Math.round(n * 100) / 100;

function Stepper({ id, label, value, error, errorText, onText, onBlur, onStep }: { id: string; label: string; value: string; error: boolean; errorText: string; onText: (text: string) => void; onBlur: () => void; onStep: (delta: 1 | -1) => void }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="stepper">
        <button type="button" className="ib" aria-label={`${t('session.field.decrease')}: ${label}`} onClick={() => onStep(-1)}>
          <Minus aria-hidden="true" />
        </button>
        <input id={id} className="in" inputMode="decimal" autoComplete="off" value={value} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-err` : undefined} onChange={(e) => onText(e.target.value)} onBlur={onBlur} />
        <button type="button" className="ib" aria-label={`${t('session.field.increase')}: ${label}`} onClick={() => onStep(1)}>
          <Plus aria-hidden="true" />
        </button>
      </div>
      {error ? <ErrorText id={`${id}-err`}>{errorText}</ErrorText> : null}
    </div>
  );
}

/**
 * Texto del valor guardado, adelantado a lo recién confirmado mientras la base no lo refleja: así «+», «−» y el
 * siguiente cambio parten de lo escrito y no del valor anterior.
 */
function useCommitted(stored: string): [string, (next: string) => void] {
  const [pending, setPending] = useState<{ from: string; to: string } | null>(null);
  if (pending && pending.from !== stored) setPending(null);
  return [pending?.from === stored ? pending.to : stored, (to) => setPending({ from: stored, to })];
}

/**
 * Peso de una serie en la unidad elegida (CA-60 a CA-66). Mostrar un peso guardado en la otra unidad no lo
 * modifica: solo se guarda lo que la persona edita (CA-62, CA-64).
 */
export function WeightInput({ value, unit, step, onCommit }: { value: Weight | null; unit: WeightUnit; step: number; onCommit: (weight: Weight | null) => void }) {
  const id = useId();
  const format = (weight: Weight | null) => (weight ? formatWeight(toNanoKg(weight), unit) : '');
  const [display, setCommitted] = useCommitted(format(value));
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  const text = draft ?? display;

  function save(weight: Weight | null) {
    setCommitted(format(weight));
    onCommit(weight);
  }

  function commit(raw: string) {
    if (raw === display) {
      setDraft(null);
      setInvalid(false);
      return;
    }
    if (raw.trim() === '') {
      setDraft(null);
      setInvalid(false);
      save(null);
      return;
    }
    const parsed = parseWeightInput(raw, unit);
    if (!parsed.ok) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    setDraft(null);
    save(parsed.weight);
  }

  function stepBy(delta: 1 | -1) {
    const current = parseWeightInput(text, unit);
    const base = current.ok ? current.weight.amount : text.trim() === '' ? 0 : Number.NaN;
    if (Number.isNaN(base)) return;
    const next = parseWeightInput(String(round2(base + delta * step)), unit);
    if (!next.ok) return; // por debajo de 0 o sobre el tope: no cambia
    setInvalid(false);
    setDraft(null);
    save(next.weight);
  }

  return <Stepper id={id} label={t('session.field.weight', { unit })} value={text} error={invalid} errorText={t('session.error.invalidNumber')} onText={setDraft} onBlur={() => draft !== null && commit(draft)} onStep={stepBy} />;
}

/** Entero acotado (repeticiones, segundos). Vacío = sin valor; no numérico o fuera de rango = error y no se guarda. */
export function IntInput({ label, value, max, onCommit, step = 1 }: { label: string; value: number | null; max: number; onCommit: (value: number | null) => void; step?: number }) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  const format = (n: number | null) => (n === null ? '' : String(n));
  const [display, setCommitted] = useCommitted(format(value));
  const text = draft ?? display;

  function save(next: number | null) {
    setCommitted(format(next));
    onCommit(next);
  }

  function commit(raw: string) {
    if (raw === display) {
      setDraft(null);
      setInvalid(false);
      return;
    }
    if (raw.trim() === '') {
      setDraft(null);
      save(null);
      return;
    }
    const n = /^\d+$/u.test(raw.trim()) ? Number(raw) : Number.NaN;
    if (Number.isNaN(n) || n > max) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    setDraft(null);
    save(n);
  }

  function stepBy(delta: 1 | -1) {
    const base = /^\d+$/u.test(text.trim()) ? Number(text) : text.trim() === '' ? 0 : Number.NaN;
    if (Number.isNaN(base)) return;
    const next = Math.min(max, Math.max(0, base + delta * step));
    setInvalid(false);
    setDraft(null);
    save(next);
  }

  return <Stepper id={id} label={label} value={text} error={invalid} errorText={t('session.error.invalidValue')} onText={setDraft} onBlur={() => draft !== null && commit(draft)} onStep={stepBy} />;
}

/** Metros con hasta 2 decimales, coma o punto. */
export function DistanceInput({ value, onCommit }: { value: number | null; onCommit: (value: number | null) => void }) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  const format = (n: number | null) => (n === null ? '' : String(n).replace('.', ','));
  const [display, setCommitted] = useCommitted(format(value));
  const text = draft ?? display;

  function save(next: number | null) {
    setCommitted(format(next));
    onCommit(next);
  }

  function commit(raw: string) {
    if (raw === display) {
      setDraft(null);
      return;
    }
    if (raw.trim() === '') {
      setDraft(null);
      save(null);
      return;
    }
    const match = /^(\d+)(?:[.,](\d{1,2}))?$/u.exec(raw.trim());
    const n = match ? Number(`${match[1] ?? '0'}.${match[2] ?? '0'}`) : Number.NaN;
    if (Number.isNaN(n) || n > 1_000_000) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    setDraft(null);
    save(n);
  }

  return (
    <div className="field">
      <label htmlFor={id}>{t('session.field.distance')}</label>
      <input id={id} className="in" inputMode="decimal" autoComplete="off" value={text} aria-invalid={invalid ? true : undefined} aria-describedby={invalid ? `${id}-err` : undefined} onChange={(e) => setDraft(e.target.value)} onBlur={() => draft !== null && commit(draft)} />
      {invalid ? <ErrorText id={`${id}-err`}>{t('session.error.invalidValue')}</ErrorText> : null}
    </div>
  );
}

/** Los campos de una serie según el tipo de ejercicio (sesión activa y corrección del historial). */
export function SetValueFields({ type, set, unit, step, onPatch }: { type: TrackingType; set: WorkoutSetData; unit: WeightUnit; step: number; onPatch: (patch: Partial<Pick<WorkoutSetData, 'weight' | 'reps' | 'durationS' | 'distanceM'>>) => void }) {
  return (
    <div className="s-fields">
      {type === 'weight_reps' ? <WeightInput value={set.weight} unit={unit} step={step} onCommit={(weight) => onPatch({ weight })} /> : null}
      {type === 'weight_reps' || type === 'reps' ? <IntInput label={t('session.reps.unit')} value={set.reps} max={1000} onCommit={(reps) => onPatch({ reps })} /> : null}
      {type === 'time' || type === 'distance_time' ? <IntInput label={t('session.field.duration')} value={set.durationS} max={86400} step={5} onCommit={(durationS) => onPatch({ durationS })} /> : null}
      {type === 'distance_time' ? <DistanceInput value={set.distanceM} onCommit={(distanceM) => onPatch({ distanceM })} /> : null}
    </div>
  );
}
