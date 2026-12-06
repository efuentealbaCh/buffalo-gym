import { Tabs } from '@base-ui/react/tabs';
import { Link } from '@tanstack/react-router';
import { ArrowLeft, Lock, Minus, Plus, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { apiErrorMessage } from '../../api/errors.ts';
import { ApiError } from '../../api/client.ts';
import { PageTitle } from '../../app/PageTitle.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { SkeletonList } from '../../components/ui/Skeleton.tsx';
import { formatCount, formatDate } from '../../i18n/format.ts';
import { type MessageKey, t } from '../../i18n/index.ts';
import { useOnline } from '../../pwa/online.ts';
import { useApi, useSession } from '../auth/session.tsx';
import fullBody from '../../assets/illustrations/full_body.svg';
import { InviteSheet } from './InviteSheet.tsx';
import { DeactivateSheet, ResetPasswordSheet, TransferSheet } from './UserSheets.tsx';
import { type AdminSettings, type AdminUser, type Invitation, useAdminData } from './useAdminData.ts';

const MAX_PENDING_INVITATIONS = 5;

export function AdminPage() {
  const { user } = useSession();
  if (user?.role !== 'owner') {
    return (
      <EmptyState
        title={t('admin.denied.title')}
        art={<Lock size={48} aria-hidden="true" />}
        actions={
          <Link to="/" className="btn">
            {t('common.back.home')}
          </Link>
        }
      >
        {t('admin.denied.body')}
      </EmptyState>
    );
  }
  return <OwnerAdmin ownerId={user.id} />;
}

function OwnerAdmin({ ownerId }: { ownerId: string }) {
  const online = useOnline();
  const api = useApi();
  const { data, reload, retry } = useAdminData();
  const [inviting, setInviting] = useState(false);
  const [resetting, setResetting] = useState<AdminUser | null>(null);
  const [deactivating, setDeactivating] = useState<AdminUser | null>(null);
  const [transferring, setTransferring] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  async function guarded(action: () => Promise<unknown>, onError?: (e: unknown) => string) {
    setActionError(null);
    try {
      await action();
      await reload();
    } catch (e) {
      setActionError(onError ? onError(e) : apiErrorMessage(e));
    }
  }

  const setCap = (settings: AdminSettings, delta: number) => guarded(() => api.admin.setMaxAccounts(Math.min(50, Math.max(1, settings.maxAccounts + delta))));
  const reactivate = (target: AdminUser) =>
    guarded(
      () => api.admin.reactivate(target.id),
      (e) => (e instanceof ApiError && e.code === 'ACCOUNT_LIMIT_REACHED' ? t('admin.invite.cap') : apiErrorMessage(e)),
    );
  const revoke = (inv: Invitation) => guarded(() => api.invitations.revoke(inv.id));

  return (
    <div>
      <div className="top">
        <Link to="/cuenta" className="ib" aria-label={t('common.back')}>
          <ArrowLeft aria-hidden="true" />
        </Link>
        <PageTitle className="h-s">{t('admin.title')}</PageTitle>
        <span />
      </div>

      {!online ? <Notice tone="warn">{t('admin.offline')}</Notice> : null}
      {actionError ? <Notice tone="danger">{actionError}</Notice> : null}

      {data.status === 'loading' ? <SkeletonList rows={3} /> : null}
      {data.status === 'error' ? (
        <Notice tone="danger" title={t('admin.error')}>
          <Button size="s" variant="secondary" onClick={retry}>
            {t('common.retry')}
          </Button>
        </Notice>
      ) : null}

      {data.status === 'ready' ? (
        <>
          <section className="card" style={{ marginTop: 'var(--s3)' }} aria-labelledby="cap-label">
            <div className="between">
              <span>
                <b id="cap-label">{t('admin.cap.label')}</b>
                <span className="muted sm" style={{ display: 'block' }}>
                  {t('admin.cap.hint')}
                </span>
              </span>
              <span className="num h-m">{t('admin.cap.value', { n: data.settings.activeAccounts, max: data.settings.maxAccounts })}</span>
            </div>
            <div className="row" style={{ marginTop: 'var(--s2)' }}>
              <Button size="s" variant="secondary" aria-label={t('admin.cap.down')} disabled={!online || data.settings.maxAccounts <= 1} onClick={() => setCap(data.settings, -1)}>
                <Minus size={18} aria-hidden="true" />
              </Button>
              <Button size="s" variant="secondary" aria-label={t('admin.cap.up')} disabled={!online || data.settings.maxAccounts >= 50} onClick={() => setCap(data.settings, 1)}>
                <Plus size={18} aria-hidden="true" />
              </Button>
            </div>
          </section>

          <Tabs.Root defaultValue="invites" style={{ marginTop: 'var(--s4)' }}>
            <Tabs.List className="seg" aria-label={t('admin.title')}>
              <Tabs.Tab value="invites">{t('admin.tab.invites')}</Tabs.Tab>
              <Tabs.Tab value="users">{t('admin.tab.users')}</Tabs.Tab>
              <Tabs.Tab value="limits">{t('admin.tab.limits')}</Tabs.Tab>
            </Tabs.List>

            <Tabs.Panel value="invites">
              <div style={{ marginTop: 'var(--s3)' }}>
                <Button size="m" disabled={!online} onClick={() => setInviting(true)}>
                  <UserPlus size={18} aria-hidden="true" />
                  {t('admin.invite.new')}
                </Button>
              </div>
              {data.invitations.length === 0 ? (
                <EmptyState title={t('admin.invite.empty.title')} art={<img src={fullBody} alt="" />}>
                  {t('admin.invite.empty.body')}
                </EmptyState>
              ) : (
                <ul style={{ marginTop: 'var(--s3)' }}>
                  {data.invitations.map((inv) => (
                    <InvitationRow key={inv.id} invitation={inv} online={online} onRevoke={() => revoke(inv)} />
                  ))}
                </ul>
              )}
              <p className="hint">{t('admin.invite.limit', { n: MAX_PENDING_INVITATIONS })}</p>
            </Tabs.Panel>

            <Tabs.Panel value="users">
              {data.users.length <= 1 ? <EmptyState title={t('admin.users.empty')} /> : null}
              <ul>
                {data.users.map((u) => (
                  <UserRow key={u.id} user={u} isSelf={u.id === ownerId} online={online} onReset={() => setResetting(u)} onDeactivate={() => setDeactivating(u)} onReactivate={() => reactivate(u)} />
                ))}
              </ul>
              {data.users.some((u) => u.id !== ownerId && u.status === 'active') ? (
                <div style={{ marginTop: 'var(--s4)' }}>
                  <Button size="m" variant="dangerOutline" disabled={!online} onClick={() => setTransferring(true)}>
                    {t('admin.transfer.open')}
                  </Button>
                </div>
              ) : null}
              <p className="hint">{t('admin.users.note')}</p>
            </Tabs.Panel>

            <Tabs.Panel value="limits">
              <ul style={{ marginTop: 'var(--s3)' }}>
                <LimitRow label="admin.limit.exercises" value={data.settings.limits.customExercises} />
                <LimitRow label="admin.limit.routines" value={data.settings.limits.routines} />
                <LimitRow label="admin.limit.note" value={data.settings.limits.noteChars} />
                <LimitRow label="admin.limit.invites" value={data.settings.limits.pendingInvitations} />
              </ul>
              <p className="hint">{t('admin.limit.hint')}</p>
            </Tabs.Panel>
          </Tabs.Root>

          <InviteSheet
            open={inviting}
            onClose={() => {
              setInviting(false);
              void reload();
            }}
          />
          <ResetPasswordSheet user={resetting} onClose={() => setResetting(null)} onChanged={() => void reload()} />
          <DeactivateSheet user={deactivating} onClose={() => setDeactivating(null)} onChanged={() => void reload()} />
          <TransferSheet open={transferring} candidates={data.users.filter((u) => u.id !== ownerId && u.status === 'active')} onClose={() => setTransferring(false)} />
        </>
      ) : null}
    </div>
  );
}

const STATUS_LABEL: Record<Invitation['status'], MessageKey> = {
  pending: 'admin.invite.status.pending',
  used: 'admin.invite.status.used',
  expired: 'admin.invite.status.expired',
  revoked: 'admin.invite.status.revoked',
};

function InvitationRow({ invitation, online, onRevoke }: { invitation: Invitation; online: boolean; onRevoke: () => void }) {
  return (
    <li className="li">
      <span>
        <b>{t('admin.invite.created', { fecha: formatDate(invitation.createdAt) })}</b>
        <small>
          {invitation.usedBy
            ? t('admin.invite.usedBy', { nombre: invitation.usedBy.displayName })
            : t('admin.invite.expires', { fecha: formatDate(invitation.expiresAt) })}
        </small>
      </span>
      <span className="row" style={{ gap: 6 }}>
        <span className={invitation.status === 'used' ? 'tag ok' : invitation.status === 'pending' ? 'tag' : 'tag wn'}>{t(STATUS_LABEL[invitation.status])}</span>
        {invitation.status === 'pending' ? (
          <Button size="s" variant="secondary" disabled={!online} onClick={onRevoke}>
            {t('admin.invite.revoke')}
          </Button>
        ) : null}
      </span>
    </li>
  );
}

function UserRow({ user, isSelf, online, onReset, onDeactivate, onReactivate }: { user: AdminUser; isSelf: boolean; online: boolean; onReset: () => void; onDeactivate: () => void; onReactivate: () => void }) {
  const active = user.status === 'active';
  return (
    <li className="card" style={{ marginTop: 'var(--s2)' }}>
      <div className="between">
        <b>{user.displayName}</b>
        <span className="row" style={{ gap: 6 }}>
          <span className={user.role === 'owner' ? 'tag pr' : 'tag'}>{t(user.role === 'owner' ? 'account.role.owner' : 'account.role.member')}</span>
          <span className={active ? 'tag ok' : 'tag dg'}>{t(active ? 'admin.user.active' : 'admin.user.disabled')}</span>
        </span>
      </div>
      <div className="sm muted" style={{ marginTop: 4 }}>
        {t('admin.user.meta', { usuario: user.username, fecha: formatDate(user.createdAt), n: user.deviceCount })}
      </div>
      {isSelf ? null : (
        <div className="row wrap" style={{ marginTop: 'var(--s2)' }}>
          <Button size="s" variant="secondary" disabled={!online} onClick={onReset}>
            {t('admin.reset.title')}
          </Button>
          {active ? (
            <Button size="s" variant="dangerOutline" disabled={!online} onClick={onDeactivate}>
              {t('admin.deactivate.cta')}
            </Button>
          ) : (
            <Button size="s" variant="secondary" disabled={!online} onClick={onReactivate}>
              {t('admin.user.reactivate')}
            </Button>
          )}
        </div>
      )}
    </li>
  );
}

function LimitRow({ label, value }: { label: MessageKey; value: number }) {
  return (
    <li className="li">
      <span>{t(label)}</span>
      <span className="num h-s">{formatCount(value)}</span>
    </li>
  );
}
