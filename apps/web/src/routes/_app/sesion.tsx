import { createFileRoute } from '@tanstack/react-router';
import { SessionPage } from '../../features/workout/SessionPage.tsx';

export const Route = createFileRoute('/_app/sesion')({ component: SessionPage });
