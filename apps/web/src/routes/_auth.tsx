import { Outlet, createFileRoute } from '@tanstack/react-router';
import { RedirectIfAuthenticated } from '../features/auth/guards.tsx';

export const Route = createFileRoute('/_auth')({
  component: () => (
    <RedirectIfAuthenticated>
      <Outlet />
    </RedirectIfAuthenticated>
  ),
});
