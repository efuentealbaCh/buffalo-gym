import { createFileRoute } from '@tanstack/react-router';
import { RoutineEditorPage } from '../../features/routines/RoutineEditorPage.tsx';

export const Route = createFileRoute('/_app/rutinas/nueva')({ component: () => <RoutineEditorPage routineId={null} /> });
