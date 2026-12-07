import { createFileRoute } from '@tanstack/react-router';
import { RoutinesPage } from '../../features/routines/RoutinesPage.tsx';

export const Route = createFileRoute('/_app/rutinas/')({ component: RoutinesPage });
