import { type Connection, type ConnectionListResponse, usernameSchema } from '@app/shared';
import { Link } from '@tanstack/react-router';
import { ChevronRight } from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { ApiError } from '../../api/client.ts';
import { Button } from '../../components/ui/Button.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { TextField } from '../../components/ui/Field.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { SkeletonList } from '../../components/ui/Skeleton.tsx';
import { errorKey, t } from '../../i18n/index.ts';
import { useApi, useSession } from '../auth/session.tsx';
import { Bold, Header, LoadError } from './parts.tsx';
import { useRemote } from './useRemote.ts';

function viewText(share: { records: boolean; consistency: boolean }): string {
  if (share.records && share.consistency) return t('friends.view.both');
  if (share.records) return t('friends.view.records');
  return t(share.consistency ? 'friends.view.consistency' : 'friends.view.none');
}

function rowSummary({ mine, theirs }: Connection): string {
  if (!mine || !theirs) return '';
  if (!mine.records && !mine.consistency && !theirs.records && !theirs.consistency) return t('friends.row.none');
  // Las dos apariciones de `{vista}`: primero lo que veo, después lo que me ven.
  return t('friends.row.sees').replace('{vista}', viewText(theirs)).replace('{vista}', viewText(mine));
}

/** Amigos y conexiones (HU-15, CA-51, CA-55): solicitudes, conectados, invitaciones enviadas y avisos. */
export function ConnectionsPage() {
  const api = useApi();
  const load = useCallback(() => api.connections.list(), [api]);
  const { remote, reload, online } = useRemote<ConnectionListResponse>(load);
  const [inviting, setInviting] = useState(false);
  const [reviewing, setReviewing] = useState<Connection | null>(null);
  const [declined, setDeclined] = useState(false);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  /** Una acción sobre la lista; si la conexión ya no existe, la recarga corrige la pantalla. */
  async function act(action: () => Promise<unknown>): Promise<boolean> {
    if (busy) return false;
    setBusy(true);
    setFailed(false);
    setDeclined(false);
    let done = false;
    try {
      await action();
      done = true;
    } catch (error) {
      if (!(error instanceof ApiError && error.code === 'NOT_FOUND')) setFailed(true);
    }
    await reload({ quiet: true });
    setBusy(false);
    return done;
  }

  const data = online && remote.state === 'ready' ? remote.data : null;
  const of = (status: Connection['status']) => data?.connections.filter((c) => c.status === status) ?? [];
  const incoming = of('pending_incoming');
  const active = of('active');
  const outgoing = of('pending_outgoing');

  return (
    <div className="stack-l">
      <Header title={t('friends.title')} to="/cuenta" />
      {!online ? <Notice tone="warn">{t('friends.offline')}</Notice> : null}
      {online && remote.state === 'loading' ? <SkeletonList rows={3} /> : null}
      {online && remote.state === 'error' ? <LoadError title={t('friends.error')} onRetry={() => void reload()} /> : null}
      {failed ? <Notice tone="danger">{t('friends.action.error')}</Notice> : null}
      {declined ? <Notice tone="ok">{t('share.incoming.declined')}</Notice> : null}

      {data?.notices.length ? (
        <div>
          {data.notices.map((notice) => (
            <Notice key={notice.id}>
              <span style={{ display: 'block' }}>
                {notice.peerDisplayName === null ? t('share.notice.endedDeleted') : t('share.notice.ended', { nombre: notice.peerDisplayName })}
              </span>
              <Button variant="secondary" size="s" onClick={() => void act(() => api.connections.ackNotices([notice.id]))}>
                {t('friends.notice.ack')}
              </Button>
            </Notice>
          ))}
        </div>
      ) : null}

      {incoming.length > 0 ? (
        <section aria-labelledby="friends-requests">
          <h2 className="h-s" id="friends-requests">
            {t('friends.requests')}
          </h2>
          <p className="muted sm">{t('friends.request.body')}</p>
          <ul>
            {incoming.map((c) => (
              <li key={c.id} className="li">
                <b>{c.peer.displayName}</b>
                <Button size="s" onClick={() => setReviewing(c)}>
                  {t('friends.request.review')}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {active.length > 0 ? (
        <section aria-labelledby="friends-connected">
          <h2 className="h-s" id="friends-connected">
            {t('friends.connected')}
          </h2>
          <ul>
            {active.map((c) => (
              <li key={c.id}>
                <Link to="/amigos/$connectionId" params={{ connectionId: c.id }} className="li">
                  <span>
                    <b>{c.peer.displayName}</b>
                    <small>{rowSummary(c)}</small>
                  </span>
                  <ChevronRight aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {outgoing.length > 0 ? (
        <section aria-labelledby="friends-sent">
          <h2 className="h-s" id="friends-sent">
            {t('friends.sent')}
          </h2>
          <ul>
            {outgoing.map((c) => (
              <li key={c.id} className="li">
                <span>
                  <b>{c.peer.displayName}</b>
                  <small>{t('friends.sent.waiting')}</small>
                </span>
                <Button variant="secondary" size="s" onClick={() => void act(() => api.connections.remove(c.id))}>
                  {t('friends.sent.cancel')}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {data && data.connections.length === 0 ? (
        <EmptyState title={t('friends.empty.title')}>{t('friends.empty.body')}</EmptyState>
      ) : null}

      {data ? (
        <>
          <Button onClick={() => setInviting(true)}>{t('friends.invite')}</Button>
          <Link to="/amigos/registro" className="btn txt">
            {t('sharingLog.title')}
          </Link>
        </>
      ) : null}

      <InviteSheet open={inviting && online} onClose={() => setInviting(false)} onSent={() => void reload({ quiet: true })} />

      <Sheet
        open={reviewing !== null && online}
        onOpenChange={(open) => !open && !busy && setReviewing(null)}
        title={t('friends.accept.title', { nombre: reviewing?.peer.displayName ?? '' })}
      >
        <p>
          <Bold text={t('share.incoming.body')} />
        </p>
        <div className="stack" style={{ marginTop: 'var(--s4)' }}>
          <Button
            busy={busy}
            onClick={() => {
              const id = reviewing!.id;
              void act(() => api.connections.accept(id)).then(() => setReviewing(null));
            }}
          >
            {t('share.incoming.accept')}
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              const id = reviewing!.id;
              void act(() => api.connections.remove(id)).then((done) => {
                setReviewing(null);
                setDeclined(done);
              });
            }}
          >
            {t('share.incoming.decline')}
          </Button>
        </div>
      </Sheet>
    </div>
  );
}

function InviteSheet({ open, onClose, onSent }: { open: boolean; onClose: () => void; onSent: () => void }) {
  const api = useApi();
  const { user } = useSession();
  const [username, setUsername] = useState('');
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setUsername('');
    setFieldError(undefined);
    setError(null);
  }, [open]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setFieldError(undefined);
    setError(null);
    const parsed = usernameSchema.safeParse(username.trim().toLowerCase());
    if (!parsed.success) return setFieldError(t('friends.invite.invalid'));
    if (parsed.data === user?.username) return setFieldError(t('friends.invite.self'));
    setBusy(true);
    try {
      await api.connections.create(parsed.data);
      onSent();
      onClose();
    } catch (caught) {
      const code = caught instanceof ApiError ? caught.code : 'INTERNAL';
      if (code === 'NOT_FOUND') setFieldError(t('share.request.notFound'));
      else if (code === 'CONNECTION_EXISTS') setFieldError(t('share.request.exists'));
      else setError(t(errorKey(code)));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={(next) => !next && !busy && onClose()} title={t('share.request.title')} description={t('share.request.help')}>
      <form onSubmit={onSubmit} noValidate>
        {error ? <Notice tone="danger">{error}</Notice> : null}
        <TextField
          label={t('share.request.field')}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          error={fieldError}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
        />
        <div className="stack" style={{ marginTop: 'var(--s4)' }}>
          <Button type="submit" busy={busy}>
            {t('share.request.send')}
          </Button>
          <Button variant="secondary" size="m" onClick={onClose}>
            {t('common.cancel')}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}
