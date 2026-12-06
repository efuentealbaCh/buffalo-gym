import type { z } from 'zod';
import type { adminSettingsResponseSchema, adminUserSchema, invitationSchema } from '@app/shared';
import { useCallback, useEffect, useState } from 'react';
import { useApi } from '../auth/session.tsx';

export type AdminSettings = z.infer<typeof adminSettingsResponseSchema>;
export type AdminUser = z.infer<typeof adminUserSchema>;
export type Invitation = z.infer<typeof invitationSchema>;

export type AdminData =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; settings: AdminSettings; users: AdminUser[]; invitations: Invitation[] };

/** Carga cupo, usuarios e invitaciones juntos; `reload` vuelve a pedirlos sin volver al esqueleto. */
export function useAdminData() {
  const api = useApi();
  const [data, setData] = useState<AdminData>({ status: 'loading' });

  const load = useCallback(async () => {
    try {
      const [settings, users, invitations] = await Promise.all([api.admin.settings(), api.admin.users(), api.invitations.list()]);
      setData({ status: 'ready', settings, users, invitations });
    } catch {
      setData({ status: 'error' });
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const retry = useCallback(() => {
    setData({ status: 'loading' });
    void load();
  }, [load]);

  return { data, reload: load, retry };
}
