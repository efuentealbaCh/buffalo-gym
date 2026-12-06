import { createFileRoute } from '@tanstack/react-router';
import { RequireAuth } from '../features/auth/guards.tsx';
import { LegalUpdatePage } from '../features/auth/LegalUpdatePage.tsx';

export const Route = createFileRoute('/legal/aceptar')({
  component: () => (
    <RequireAuth gate="/legal/aceptar">
      <LegalUpdatePage />
    </RequireAuth>
  ),
});
