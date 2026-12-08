import { EQUIPMENT, type Equipment } from '@app/shared';
import { Button } from '../../components/ui/Button.tsx';
import { Checkbox } from '../../components/ui/Checkbox.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { t } from '../../i18n/index.ts';
import { useSettings } from '../user-data/useSettings.ts';

/** Equipamiento propio para «Mi gimnasio» (CA-15). Cada cambio se guarda al instante, también sin conexión. */
export function MyGymSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { settings, update, locked } = useSettings();
  const toggle = (code: Equipment) => {
    const next = settings.equipment.includes(code) ? settings.equipment.filter((c) => c !== code) : [...settings.equipment, code];
    void update({ equipment: next });
  };
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={t('catalog.myGym')} description={t('catalog.myGym.intro')}>
      <fieldset>
        <legend className="sr-only">{t('catalog.myGym')}</legend>
        {EQUIPMENT.filter((e) => e.group !== 'none').map((e) => (
          <Checkbox key={e.code} checked={settings.equipment.includes(e.code)} disabled={locked} onChange={() => toggle(e.code)}>
            {e.label}
          </Checkbox>
        ))}
      </fieldset>
      {locked ? <p className="hint">{t('sync.first.locked')}</p> : null}
      <Button variant="secondary" size="m" onClick={() => onOpenChange(false)} style={{ marginTop: 'var(--s4)' }}>
        {t('common.close')}
      </Button>
    </Sheet>
  );
}
