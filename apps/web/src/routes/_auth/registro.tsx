import { createFileRoute } from '@tanstack/react-router';
import { AccountForm } from '../../features/auth/AccountForm.tsx';

/** Alta con invitación. El enlace de invitación lleva el código en `?codigo=`. */
export const Route = createFileRoute('/_auth/registro')({
  validateSearch: (search: Record<string, unknown>): { codigo?: string } =>
    typeof search.codigo === 'string' && search.codigo.length > 0 ? { codigo: search.codigo } : {},
  component: RegisterRoute,
});

function RegisterRoute() {
  const { codigo } = Route.useSearch();
  return <AccountForm mode="invite" initialCode={codigo ?? ''} />;
}
