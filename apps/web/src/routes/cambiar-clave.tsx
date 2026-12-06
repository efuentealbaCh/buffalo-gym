import { createFileRoute } from '@tanstack/react-router';
import { ChangePasswordPage } from '../features/auth/ChangePasswordPage.tsx';
import { RequireAuth } from '../features/auth/guards.tsx';

export const Route = createFileRoute('/cambiar-clave')({
  component: () => (
    <RequireAuth gate="/cambiar-clave">
      <ChangePasswordPage />
    </RequireAuth>
  ),
});
