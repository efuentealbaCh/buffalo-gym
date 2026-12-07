import { createFileRoute } from '@tanstack/react-router';
import { RequireAuth } from '../features/auth/guards.tsx';
import { CatalogProvider } from '../features/catalog/CatalogProvider.tsx';
import { ThemeSync } from '../features/theme/ThemeSync.tsx';
import { SyncProvider } from '../features/sync-status/SyncProvider.tsx';
import { UserDataProvider } from '../features/user-data/UserData.tsx';
import { AppShell } from '../shell/AppShell.tsx';

export const Route = createFileRoute('/_app')({
  component: () => (
    <RequireAuth>
      <UserDataProvider>
        <CatalogProvider>
          <SyncProvider>
            <ThemeSync />
            <AppShell />
          </SyncProvider>
        </CatalogProvider>
      </UserDataProvider>
    </RequireAuth>
  ),
});
