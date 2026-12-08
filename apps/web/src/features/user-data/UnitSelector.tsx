import { useId } from 'react';
import { t } from '../../i18n/index.ts';
import { useSettings } from './useSettings.ts';

const UNITS = ['kg', 'lb'] as const;

/** Unidad de peso (CA-60): solo cambia cómo se ve; lo guardado no se toca (CA-61). Se guarda en los ajustes propios. */
export function UnitSelector() {
  const { settings, update, locked } = useSettings();
  const name = useId();
  return (
    <fieldset className="seg-group">
      <legend className="lbl">{t('account.units')}</legend>
      <div className="seg">
        {UNITS.map((unit) => (
          <label key={unit} className="seg-option">
            <input type="radio" name={name} value={unit} checked={settings.weightUnit === unit} disabled={locked} onChange={() => void update({ weightUnit: unit })} />
            <span>{unit}</span>
          </label>
        ))}
      </div>
      <p className="hint">{locked ? t('sync.first.locked') : t('account.units.hint')}</p>
    </fieldset>
  );
}
