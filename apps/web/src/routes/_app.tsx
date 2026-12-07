import { createFileRoute } from '@tanstack/react-router';
import { RequireAuth } from '../features/auth/guards.tsx';
import { CatalogProvider } from '../features/catalog/CatalogProvider.tsx';
import { UserDataProvider } from '../features/user-data/UserData.tsx';
import { AppShell } from '../shell/AppShell.tsx';

export const Route = createFileRoute('/_app')({
  component: () => (
    <RequireAuth>
      <UserDataProvider>
        <CatalogProvider>
          <AppShell />
        </CatalogProvider>
      </UserDataProvider>
    </RequireAuth>
  ),
});
