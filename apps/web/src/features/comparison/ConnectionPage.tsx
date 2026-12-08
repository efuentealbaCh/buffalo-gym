import { type Connection, MAX_HIDDEN_EXERCISES, type PutSharingRequest, type ShareCategory } from '@app/shared';
import { Link, useNavigate } from '@tanstack/react-router';
import { useCallback, useState } from 'react';
import { ApiError } from '../../api/client.ts';
import { Button } from '../../components/ui/Button.tsx';
import { Checkbox } from '../../components/ui/Checkbox.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { SkeletonList } from '../../components/ui/Skeleton.tsx';
import { useToast } from '../../components/ui/Toast.tsx';
import { t } from '../../i18n/index.ts';
import { useApi, useSession } from '../auth/session.tsx';
import { ExercisePicker } from '../catalog/ExercisePicker.tsx';
import type { ExerciseView } from '../catalog/exercises.ts';
import { useExercises } from '../catalog/useExercises.ts';
import { SHARING_CONSENT_VERSION } from './consent.ts';
import { Header, LoadError } from './parts.tsx';
import { useRemote } from './useRemote.ts';

type Active = Connection & { mine: PutSharingRequest; theirs: { records: boolean; consistency: boolean } };

const isActive = (c: Connection): c is Active => c.status === 'active' && c.mine !== undefined && c.theirs !== undefined;

const CATEGORIES = [
  { key: 'records', label: 'share.mine.records', help: 'share.mine.records.help', title: 'share.consent.records.title', body: 'share.consent.records.body' },
  { key: 'consistency', label: 'share.mine.consistency', help: 'share.mine.consistency.help', title: 'share.consent.consistency.title', body: 'share.consent.consistency.body' },
] as const;

/** Una conexión: qué comparto (CA-54), qué veo, y retirar o terminar (CA-55). */
export function ConnectionPage({ connectionId }: { connectionId: string }) {
  const api = useApi();
  const find = useCallback(async () => (await api.connections.list()).connections.filter(isActive).find((c) => c.id === connectionId) ?? null, [api, connectionId]);
  const { remote, reload, setData, online } = useRemote<Active | null>(find, { keepOffline: true });
  const { user } = useSession();
  const { byId } = useExercises();
  const toast = useToast();
  const navigate = useNavigate();
  const [consent, setConsent] = useState<ShareCategory | null>(null);
  const [picking, setPicking] = useState(false);
  const [stop, setStop] = useState<'menu' | 'end' | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [changed, setChanged] = useState(false);
  const onlyCatalog = useCallback((exercise: ExerciseView) => exercise.source === 'catalog', []);

  const connection = remote.state === 'ready' ? remote.data : null;
  const name = connection?.peer.displayName ?? '';

  /**
   * El `PUT` reemplaza todo el estado: el cambio se aplica sobre lo vigente en el servidor para no volver a
   * conceder algo retirado desde otro dispositivo.
   */
  async function save(change: (mine: PutSharingRequest) => PutSharingRequest): Promise<boolean> {
    if (busy || !online) return false;
    setBusy(true);
    setFailed(false);
    setChanged(false);
    try {
      const fresh = await find();
      if (!fresh) {
        setData(null);
        return false;
      }
      const { mine } = await api.connections.putSharing(fresh.id, change(fresh.mine));
      setData({ ...fresh, mine });
      setChanged(true);
      return true;
    } catch (error) {
      if (error instanceof ApiError && error.code === 'NOT_FOUND') await reload();
      else setFailed(true);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function toggle(category: (typeof CATEGORIES)[number], on: boolean) {
    if (!online || busy) return;
    if (on) return setConsent(category.key);
    if (await save((mine) => ({ ...mine, [category.key]: false }))) {
      // El texto de `legal` usa `{categoría}`, que `t()` no reconoce por la tilde.
      toast(t('share.revoke.category.done', { nombre: name }).replace('{categoría}', t(category.label)));
    }
  }

  async function end() {
    if (busy || !online) return;
    setBusy(true);
    setFailed(false);
    try {
      await api.connections.remove(connectionId);
    } catch (error) {
      if (!(error instanceof ApiError && error.code === 'NOT_FOUND')) {
        setBusy(false);
        setStop(null);
        return setFailed(true);
      }
    }
    await navigate({ to: '/amigos' });
  }

  const asked = CATEGORIES.find((c) => c.key === consent);
  const offlineProps = online ? {} : { 'aria-disabled': true as const };

  return (
    <div className="stack-l">
      <Header title={name || t('friends.title')} to="/amigos" />
      {!online ? <Notice tone="warn">{t('friend.offline')}</Notice> : null}
      {online && remote.state === 'loading' ? <SkeletonList rows={3} /> : null}
      {online && remote.state === 'error' ? <LoadError title={t('friends.error')} onRetry={() => void reload()} /> : null}
      {remote.state === 'ready' && remote.data === null ? <Notice tone="danger">{t('compare.notFound')}</Notice> : null}
      {failed ? (
        <Notice tone="danger" title={t('friend.error')}>
          {t('friend.error.body')}
        </Notice>
      ) : null}

      {connection ? (
        <>
          <p className="muted">{t('friend.lead', { nombre: name })}</p>

          <section className="card compare-block" aria-labelledby="share-mine">
            <h2 className="h-s" id="share-mine">
              {t('share.mine.title', { nombre: name })}
            </h2>
            {CATEGORIES.map((category) => (
              <Checkbox
                key={category.key}
                role="switch"
                checked={connection.mine[category.key]}
                onChange={(e) => void toggle(category, e.target.checked)}
                {...offlineProps}
              >
                <b>{t(category.label)}</b>
                <small className="muted sm" style={{ display: 'block' }}>
                  {t(category.help)}
                </small>
              </Checkbox>
            ))}
            {changed ? (
              <p className="hint" role="status">
                {t('share.delay', { nombre: name })}
              </p>
            ) : null}
          </section>

          <section className="card compare-block" aria-labelledby="share-hidden">
            <h2 className="h-s" id="share-hidden">
              {t('share.hidden.title', { nombre: name })}
            </h2>
            <p className="muted sm">{t('share.hidden.help', { nombre: name })}</p>
            {connection.mine.hiddenExerciseIds.length === 0 ? <p className="sm">{t('share.hidden.empty')}</p> : null}
            {connection.mine.hiddenExerciseIds.map((id) => (
              <Checkbox
                key={id}
                role="switch"
                checked
                onChange={() => void save((mine) => ({ ...mine, hiddenExerciseIds: mine.hiddenExerciseIds.filter((x) => x !== id) }))}
                {...offlineProps}
              >
                {byId.get(id)?.name ?? t('sharingLog.exercise')}
              </Checkbox>
            ))}
            {connection.mine.hiddenExerciseIds.length >= MAX_HIDDEN_EXERCISES ? (
              <p className="hint">{t('share.hidden.limit', { n: MAX_HIDDEN_EXERCISES })}</p>
            ) : (
              <Button variant="secondary" size="m" disabled={!online} onClick={() => setPicking(true)}>
                {t('share.hidden.add')}
              </Button>
            )}
          </section>

          <Notice title={t('share.never.title')}>{t('share.never.body')}</Notice>

          {online ? (
            <section className="card compare-block" aria-labelledby="share-theirs">
              <h2 className="h-s" id="share-theirs">
                {t('friend.sees.her', { nombre: name })}
              </h2>
              {connection.theirs.records || connection.theirs.consistency ? (
                <ul>
                  {connection.theirs.records ? <li>{t('friend.sees.records')}</li> : null}
                  {connection.theirs.consistency ? <li>{t('friend.sees.consistency')}</li> : null}
                </ul>
              ) : (
                <p className="muted">{t('friend.sees.nothing')}</p>
              )}
              <Link to="/amigos/$connectionId/comparar" params={{ connectionId }} className="btn m">
                {t('friend.compare', { nombre: name })}
              </Link>
            </section>
          ) : null}

          <section className="compare-block" aria-labelledby="share-stop">
            <h2 className="h-s" id="share-stop">
              {t('friend.stop.title')}
            </h2>
            <Button variant="dangerOutline" size="m" disabled={!online} onClick={() => setStop('menu')}>
              {t('friend.stop')}
            </Button>
          </section>
        </>
      ) : null}

      <Sheet
        open={asked !== undefined && online}
        onOpenChange={(open) => !open && !busy && setConsent(null)}
        title={asked ? t(asked.title, { nombre: name }) : ''}
        description={asked ? t(asked.body, { nombre: name }) : ''}
      >
        <p className="hint">{t('share.consent.version', { v: SHARING_CONSENT_VERSION })}</p>
        <div className="stack" style={{ marginTop: 'var(--s4)' }}>
          <Button
            busy={busy}
            onClick={() => {
              const category = asked!.key;
              void save((mine) => ({ ...mine, [category]: true })).then(() => setConsent(null));
            }}
          >
            {t('share.consent.confirm')}
          </Button>
          <Button variant="secondary" onClick={() => setConsent(null)}>
            {t('share.consent.cancel')}
          </Button>
        </div>
      </Sheet>

      <Sheet
        open={stop !== null && online}
        onOpenChange={(open) => !open && !busy && setStop(null)}
        title={stop === 'end' ? t('share.end.confirm.title', { nombre: name }) : t('friend.revoke.title', { nombre: name })}
        {...(stop === 'end' ? { description: t('share.end.confirm.body', { nombre: name }).replace('{tu nombre}', user?.displayName ?? '') } : {})}
      >
        <div className="stack" style={{ marginTop: 'var(--s4)' }}>
          {stop === 'end' ? (
            <Button variant="danger" busy={busy} onClick={() => void end()}>
              {t('share.end.confirm.ok')}
            </Button>
          ) : (
            <>
              <Button busy={busy} onClick={() => void save((mine) => ({ ...mine, records: false, consistency: false })).then(() => setStop(null))}>
                {t('friend.revoke.all')}
              </Button>
              <Button variant="dangerOutline" onClick={() => setStop('end')}>
                {t('share.end.button')}
              </Button>
            </>
          )}
          <Button variant="secondary" size="m" onClick={() => setStop(null)}>
            {t('common.cancel')}
          </Button>
        </div>
      </Sheet>

      <ExercisePicker
        open={picking && online}
        onOpenChange={setPicking}
        title={t('share.hidden.add')}
        only={onlyCatalog}
        onPick={(exercise) => void save((mine) => ({ ...mine, hiddenExerciseIds: [...new Set([...mine.hiddenExerciseIds, exercise.id])] }))}
      />
    </div>
  );
}
