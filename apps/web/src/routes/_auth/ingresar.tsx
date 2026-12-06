import { createFileRoute } from '@tanstack/react-router';
import { LoginPage } from '../../features/auth/LoginPage.tsx';

export const Route = createFileRoute('/_auth/ingresar')({ component: LoginPage });
