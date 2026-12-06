import { createFileRoute } from '@tanstack/react-router';
import { AdminPage } from '../../features/admin/AdminPage.tsx';

export const Route = createFileRoute('/_app/admin')({ component: AdminPage });
