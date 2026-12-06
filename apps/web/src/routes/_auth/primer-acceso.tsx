import { createFileRoute } from '@tanstack/react-router';
import { AccountForm } from '../../features/auth/AccountForm.tsx';

export const Route = createFileRoute('/_auth/primer-acceso')({ component: () => <AccountForm mode="owner" /> });
