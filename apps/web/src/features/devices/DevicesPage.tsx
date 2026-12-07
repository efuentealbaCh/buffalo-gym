import type { Device } from '@app/shared';
import { Link } from '@tanstack/react-router';
import { ArrowLeft, Laptop, Smartphone, Tablet } from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { ApiError } from '../../api/client.ts';
import { PageTitle } from '../../app/PageTitle.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { TextField } from '../../components/ui/Field.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { SelectField } from '../../components/ui/Select.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { SkeletonList } from '../../components/ui/Skeleton.tsx';
import { detectDevice, readEnv } from '../../device/detect.ts';
import { formatDateTime } from '../../i18n/format.ts';
import { t } from '../../i18n/index.ts';
import { useOnline } from '../../pwa/online.ts';
import { useApi, useSession } from '../auth/session.tsx';
import { FORM_FACTORS, OPERATING_SYSTEMS, appModeLabel, deviceKind, formFactorLabel, osLabel } from './labels.ts';

const STALE_MS = 7 * 86_400_000;
const NAME_MAX = 40;

type Load = { state: 'loading' } | { state: 'error' } | { state: 'ready'; devices: Device[] };

/** El dispositivo de este equipo según lo detectado: lo único que se ve sin conexión o si la lista falla. */
function localDevice(deviceId: string | null): Device {
  const d = detectDevice(readEnv());
  return { id: deviceId ?? 'local', name: d.name, formFactor: d.formFactor, os: d.os, osMajor: d.osMajor || null, appMode: d.appMode, userCorrected: false, lastSeenAt: new Date().toISOString(), lastPushAt: null, lastPullAt: null, pendingCount: 0, hasSession: true, current: true };
}

function lastSync(device: Device): string | null {
  const times = [device.lastPushAt, device.lastPullAt].filter((v): v is string => v !== null);
  return times.length === 0 ? null : times.reduce((a, b) => (Date.parse(a) >= Date.parse(b) ? a : b));
}

const KIND_ICON = { phone: Smartphone, tablet: Tablet, desktop: Laptop, unknown: Smartphone } as const;

/** «Mis dispositivos» (CA-70 a CA-72, RD-02): estado de sincronización, corrección del reconocimiento y quitar otros equipos. */
export function DevicesPage() {
  const api = useApi();
  const { deviceId } = useSession();
  const online = useOnline();
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [editing, setEditing] = useState<Device | null>(null);
  const [removing, setRemoving] = useState<Device | null>(null);

  const fetchList = useCallback(async () => {
    setLoad({ state: 'loading' });
    try {
      let devices = await api.devices.list();
      // `appMode` se mantiene solo (por ejemplo al instalar la PWA); el resto lo corrige la persona.
      const current = devices.find((d) => d.current);
      const mode = detectDevice(readEnv()).appMode;
      if (current && current.appMode !== mode) {
        const { device } = await api.devices.patch(current.id, { appMode: mode });
        devices = devices.map((d) => (d.id === device.id ? device : d));
      }
      setLoad({ state: 'ready', devices });
    } catch {
      setLoad({ state: 'error' });
    }
  }, [api]);

  useEffect(() => {
    if (online) void fetchList();
  }, [online, fetchList]);

  const showLocal = !online || load.state === 'error';
  const devices = showLocal ? [localDevice(deviceId)] : load.state === 'ready' ? load.devices : [];

  return (
    <div>
      <div className="top">
        <Link to="/cuenta" className="ib" aria-label={t('common.back')}>
          <ArrowLeft aria-hidden="true" />
        </Link>
        <PageTitle className="h-s">{t('devices.title')}</PageTitle>
        <span />
      </div>

      {!online ? <Notice tone="warn">{t('devices.offline')}</Notice> : null}
      {online && load.state === 'error' ? (
        <Notice tone="danger">
          <span>{t('devices.error')}</span>
          <Button variant="secondary" size="s" onClick={() => void fetchList()}>
            {t('common.retry')}
          </Button>
        </Notice>
      ) : null}
      {online && load.state === 'loading' ? <SkeletonList rows={2} height={120} /> : null}

      <ul className="stack" aria-label={t('devices.list.label')} style={{ marginTop: 'var(--s4)' }}>
        {devices.map((device) => (
          <DeviceCard key={device.id} device={device} onEdit={() => setEditing(device)} onRemove={() => setRemoving(device)} canChange={online && !showLocal} />
        ))}
      </ul>

      <EditSheet device={editing} onClose={() => setEditing(null)} online={online} onSaved={(saved) => setLoad((l) => (l.state === 'ready' ? { state: 'ready', devices: l.devices.map((d) => (d.id === saved.id ? saved : d)) } : l))} />
      <RemoveSheet device={removing} onClose={() => setRemoving(null)} onRemoved={(id) => setLoad((l) => (l.state === 'ready' ? { state: 'ready', devices: l.devices.filter((d) => d.id !== id) } : l))} online={online} />
    </div>
  );
}

function DeviceCard({ device, onEdit, onRemove, canChange }: { device: Device; onEdit: () => void; onRemove: () => void; canChange: boolean }) {
  const Icon = KIND_ICON[device.formFactor];
  const synced = lastSync(device);
  const stale = device.pendingCount > 0 && (synced === null || Date.now() - Date.parse(synced) > STALE_MS);
  return (
    <li className="card device-card" aria-label={device.name}>
      <div className="between">
        <span className="device-title">
          <Icon aria-hidden="true" />
          <b>{device.name}</b>
        </span>
        <span className="tags" style={{ marginTop: 0 }}>
          {device.current ? <span className="tag pr">{t('devices.current')}</span> : null}
          {!device.hasSession ? <span className="tag">{t('devices.noSession')}</span> : null}
          {device.userCorrected ? <span className="tag">{t('devices.corrected')}</span> : null}
        </span>
      </div>
      <p className="muted sm">{deviceKind(device)}</p>
      <p className="muted sm">{appModeLabel(device.appMode)}</p>
      <p className="muted sm">{synced ? t('devices.lastSync', { fecha: formatDateTime(synced) }) : t('devices.lastSync.never')}</p>
      {device.pendingCount > 0 ? <p className="sm">{t('devices.pending', { n: device.pendingCount })}</p> : null}
      {stale ? <Notice tone="warn">{t('devices.stale', { n: device.pendingCount })}</Notice> : null}
      {canChange ? (
        <div className="item-actions">
          <Button variant="secondary" size="s" onClick={onEdit}>
            {t('devices.rename')}
          </Button>
          {device.current ? null : (
            <Button variant="dangerOutline" size="s" onClick={onRemove}>
              {t('devices.remove')}
            </Button>
          )}
        </div>
      ) : null}
    </li>
  );
}

function EditSheet({ device, onClose, online, onSaved }: { device: Device | null; onClose: () => void; online: boolean; onSaved: (device: Device) => void }) {
  const api = useApi();
  const [name, setName] = useState('');
  const [formFactor, setFormFactor] = useState<Device['formFactor']>('unknown');
  const [os, setOs] = useState<Device['os']>('other');
  const [nameError, setNameError] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!device) return;
    setName(device.name);
    setFormFactor(device.formFactor);
    setOs(device.os);
    setNameError(undefined);
    setError(null);
  }, [device]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!device || busy || !online) return;
    const trimmed = name.trim();
    if (trimmed.length === 0 || trimmed.length > NAME_MAX) return setNameError(t('devices.edit.nameRequired'));
    setNameError(undefined);
    setError(null);
    setBusy(true);
    try {
      const patch = {
        ...(trimmed !== device.name ? { name: trimmed } : {}),
        ...(formFactor !== device.formFactor ? { formFactor } : {}),
        ...(os !== device.os ? { os } : {}),
      };
      if (Object.keys(patch).length === 0) return onClose();
      const { device: saved } = await api.devices.patch(device.id, patch);
      onSaved(saved);
      onClose();
    } catch {
      setError(t('devices.edit.error'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet open={device !== null} onOpenChange={(open) => !open && !busy && onClose()} title={t('devices.edit.title')}>
      <form onSubmit={onSubmit} noValidate>
        {error ? <Notice tone="danger">{error}</Notice> : null}
        <TextField label={t('devices.edit.name')} value={name} onChange={(e) => setName(e.target.value)} error={nameError} maxLength={NAME_MAX + 10} autoComplete="off" />
        <SelectField label={t('devices.edit.type')} value={formFactor} onChange={(e) => setFormFactor(e.target.value as Device['formFactor'])}>
          {FORM_FACTORS.map((value) => (
            <option key={value} value={value}>
              {formFactorLabel(value)}
            </option>
          ))}
        </SelectField>
        <SelectField label={t('devices.edit.os')} value={os} onChange={(e) => setOs(e.target.value as Device['os'])}>
          {OPERATING_SYSTEMS.map((value) => (
            <option key={value} value={value}>
              {osLabel(value)}
            </option>
          ))}
        </SelectField>
        <div className="stack" style={{ marginTop: 'var(--s4)' }}>
          <Button type="submit" busy={busy} disabled={!online} aria-describedby={online ? undefined : 'device-offline'}>
            {t('devices.edit.save')}
          </Button>
          {online ? null : (
            <p className="hint" id="device-offline">
              {t('devices.edit.offline')}
            </p>
          )}
          <Button variant="secondary" size="m" onClick={onClose}>
            {t('common.cancel')}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

function RemoveSheet({ device, onClose, onRemoved, online }: { device: Device | null; onClose: () => void; onRemoved: (id: string) => void; online: boolean }) {
  const api = useApi();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setError(null), [device]);

  async function remove() {
    if (!device || busy || !online) return;
    setBusy(true);
    setError(null);
    try {
      await api.devices.remove(device.id);
      onRemoved(device.id);
      onClose();
    } catch (caught) {
      // Otro equipo ya lo quitó: la lista se corrige sola.
      if (caught instanceof ApiError && caught.code === 'NOT_FOUND') {
        onRemoved(device.id);
        onClose();
      } else setError(t('devices.remove.error'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet open={device !== null} onOpenChange={(open) => !open && !busy && onClose()} title={t('devices.remove.title')} description={t('devices.remove.body')}>
      {error ? <Notice tone="danger">{error}</Notice> : null}
      <div className="stack" style={{ marginTop: 'var(--s4)' }}>
        <Button variant="danger" busy={busy} disabled={!online} onClick={() => void remove()}>
          {t('devices.remove.cta')}
        </Button>
        <Button variant="secondary" size="m" onClick={onClose}>
          {t('common.cancel')}
        </Button>
      </div>
    </Sheet>
  );
}
