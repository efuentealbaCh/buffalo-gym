import { Check } from 'lucide-react';
import { useCallback, useEffect, useId, useState } from 'react';
import { Button } from '../../components/ui/Button.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { t } from '../../i18n/index.ts';
import { formatSize } from './format-size.ts';
import { useMediaManifest } from './manifest.ts';
import { clearMedia, mediaUsage } from './media-cache.ts';
import { useSaveDemos } from './save-setting.ts';

/** Ajustes › Demostraciones: guardar para usar sin conexión (por dispositivo), uso de espacio y borrar. */
export function SavedDemosCard() {
  const loaded = useMediaManifest();
  const [saveOn, setSaveOn] = useSaveDemos();
  const [usage, setUsage] = useState<{ exercises: number; bytes: number } | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const headingId = useId();
  const manifest = loaded?.manifest;

  const refresh = useCallback(async () => {
    if (manifest) setUsage(await mediaUsage(manifest));
  }, [manifest]);
  useEffect(() => {
    void refresh();
  }, [refresh]);

  if (!manifest) return null;
  const active = manifest.items.filter((it) => it.status === 'active');
  if (active.length === 0) return null;

  // Lo que ocupa una demostración: el clip si lo hay; si no, sus dos poses.
  const sizes = active.map((it) => {
    const clip = it.files.find((f) => f.role === 'clip');
    return clip ? clip.bytes : it.files.filter((f) => f.role !== 'clip').reduce((sum, f) => sum + f.bytes, 0);
  });
  const typical = Math.round(sizes.reduce((a, b) => a + b, 0) / sizes.length);
  const nothing = !usage || usage.bytes === 0;

  return (
    <section className="card" aria-labelledby={headingId} style={{ marginTop: 'var(--s4)' }}>
      <h2 className="h-s" id={headingId}>
        {t('execution.settings.title')}
      </h2>
      <button type="button" role="switch" aria-checked={saveOn} className="swrow" style={{ marginTop: 6 }} onClick={() => setSaveOn(!saveOn)}>
        <span>
          <span>{t('execution.settings.save')}</span>
          <span className={saveOn ? 'swst' : 'swst off'}>
            {saveOn ? <Check size={18} aria-hidden="true" /> : null}
            {t(saveOn ? 'execution.settings.on' : 'execution.settings.off')}
          </span>
        </span>
        <span className="trk" aria-hidden="true">
          <i />
        </span>
      </button>
      <p className="hint" style={{ marginBottom: 'var(--s3)' }}>
        {t('execution.settings.hint', { size: formatSize(typical) })}
      </p>
      <p className="sm" role="status" style={{ marginBottom: 'var(--s3)' }}>
        {t('execution.settings.used', { n: usage?.exercises ?? 0, size: formatSize(usage?.bytes ?? 0) })}
      </p>
      <Button variant="dangerOutline" size="m" disabled={nothing} onClick={() => setConfirming(true)}>
        {t('execution.settings.clear')}
      </Button>
      <Sheet open={confirming} onOpenChange={(open) => !busy && setConfirming(open)} title={t('execution.settings.clear.title')}>
        <p>{t('execution.settings.clear.body', { size: formatSize(usage?.bytes ?? 0) })}</p>
        <div className="stack" style={{ marginTop: 'var(--s4)' }}>
          <Button
            variant="danger"
            size="m"
            busy={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await clearMedia(manifest);
                await refresh();
              } finally {
                setBusy(false);
                setConfirming(false);
              }
            }}
          >
            {t('execution.settings.clear.ok')}
          </Button>
          <Button variant="secondary" size="m" onClick={() => setConfirming(false)}>
            {t('common.cancel')}
          </Button>
        </div>
      </Sheet>
    </section>
  );
}
