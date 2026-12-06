import { createFileRoute } from '@tanstack/react-router';
import { RequireAuth } from '../features/auth/guards.tsx';
import { AppShell } from '../shell/AppShell.tsx';

export const Route = createFileRoute('/_app')({
  component: () => (
    <RequireAuth>
      <AppShell />
    </RequireAuth>
  ),
});
