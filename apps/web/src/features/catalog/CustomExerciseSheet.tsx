import { BODY_PARTS, EQUIPMENT, MUSCLES, TRACKING_TYPES, type BodyPart, type Equipment, type Muscle, type TrackingType } from '@app/shared';
import { useState } from 'react';
import { Button } from '../../components/ui/Button.tsx';
import { Checkbox } from '../../components/ui/Checkbox.tsx';
import { ErrorText, TextField } from '../../components/ui/Field.tsx';
import { SelectField } from '../../components/ui/Select.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { t } from '../../i18n/index.ts';
import { useOnline } from '../../pwa/online.ts';
import { applyWrites } from '../../local-db/writes.ts';
import { useUserData } from '../user-data/UserData.tsx';
import { savePref } from '../user-data/settings.ts';

interface Errors {
  name?: string;
  muscle?: string;
  equipment?: string;
  limit?: string;
  save?: string;
}

/** Ejercicio propio (CA-12): se crea y se usa sin conexión; solo lo ve quien lo creó. */
export function CustomExerciseSheet({ open, onOpenChange, currentCount, onCreated }: { open: boolean; onOpenChange: (open: boolean) => void; currentCount: number; onCreated: (id: string) => void }) {
  const { db, deps, limits } = useUserData();
  const online = useOnline();
  const [name, setName] = useState('');
  const [bodyPart, setBodyPart] = useState<BodyPart>('chest');
  const [muscle, setMuscle] = useState<Muscle | ''>('');
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [trackingType, setTrackingType] = useState<TrackingType>('weight_reps');
  const [alias, setAlias] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  function reset() {
    setName('');
    setMuscle('');
    setEquipment([]);
    setAlias('');
    setErrors({});
  }

  async function submit() {
    const next: Errors = {};
    if (name.trim() === '') next.name = t('exercise.error.name');
    if (muscle === '') next.muscle = t('exercise.error.muscle');
    if (equipment.length === 0) next.equipment = t('exercise.error.equipment');
    if (currentCount >= limits.customExercises) next.limit = t('exercise.error.limit', { n: limits.customExercises });
    setErrors(next);
    if (Object.keys(next).length > 0 || muscle === '') return;
    setBusy(true);
    try {
      const id = deps.uuid();
      await applyWrites(db, deps, [
        { entity: 'customExercise', op: 'upsert', data: { id, name: name.trim(), bodyPart, primaryMuscle: muscle, secondaryMuscles: [], equipment, trackingType } },
      ]);
      if (alias.trim() !== '') await savePref(db, deps, { id, source: 'custom' }, { aliases: [alias.trim()] });
      reset();
      onOpenChange(false);
      onCreated(id);
    } catch {
      setErrors({ save: t('session.error.storage') });
    } finally {
      setBusy(false);
    }
  }

  const muscles = MUSCLES.filter((m) => m.group === bodyPart);
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={t('exercise.new.title')}>
      {online ? null : <p className="hint">{t('exercise.offline')}</p>}
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <TextField label={t('exercise.field.name')} value={name} maxLength={80} error={errors.name} onChange={(e) => setName(e.target.value)} />
        <SelectField
          label={t('catalog.filter.bodyPart')}
          value={bodyPart}
          onChange={(e) => {
            setBodyPart(e.target.value as BodyPart);
            setMuscle('');
          }}
        >
          {BODY_PARTS.map((b) => (
            <option key={b.code} value={b.code}>
              {b.label}
            </option>
          ))}
        </SelectField>
        <SelectField label={t('exercise.field.muscle')} value={muscle} error={errors.muscle} onChange={(e) => setMuscle(e.target.value as Muscle | '')}>
          <option value="">{t('catalog.filter.choose')}</option>
          {muscles.map((m) => (
            <option key={m.code} value={m.code}>
              {m.label}
            </option>
          ))}
        </SelectField>
        <SelectField label={t('exercise.field.type')} value={trackingType} onChange={(e) => setTrackingType(e.target.value as TrackingType)}>
          {TRACKING_TYPES.map((tt) => (
            <option key={tt.code} value={tt.code}>
              {tt.label}
            </option>
          ))}
        </SelectField>
        <fieldset className="field" aria-describedby={errors.equipment ? 'ce-equipment-err' : undefined}>
          <legend className="lbl">{t('exercise.field.equipment')}</legend>
          {EQUIPMENT.map((e) => (
            <Checkbox key={e.code} checked={equipment.includes(e.code)} onChange={() => setEquipment((cur) => (cur.includes(e.code) ? cur.filter((c) => c !== e.code) : [...cur, e.code]))}>
              {e.label}
            </Checkbox>
          ))}
          {errors.equipment ? <ErrorText id="ce-equipment-err">{errors.equipment}</ErrorText> : null}
        </fieldset>
        <TextField label={t('exercise.field.alias')} hint={t('exercise.field.alias.hint')} value={alias} maxLength={40} onChange={(e) => setAlias(e.target.value)} />
        {errors.limit ? <ErrorText>{errors.limit}</ErrorText> : null}
        {errors.save ? <ErrorText>{errors.save}</ErrorText> : null}
        <Button type="submit" busy={busy} style={{ marginTop: 'var(--s4)' }}>
          {t('exercise.save')}
        </Button>
        <Button variant="secondary" size="m" onClick={() => onOpenChange(false)}>
          {t('common.cancel')}
        </Button>
      </form>
    </Sheet>
  );
}
