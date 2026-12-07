import { createFileRoute } from '@tanstack/react-router';
import { RoutineEditorPage } from '../../features/routines/RoutineEditorPage.tsx';

export const Route = createFileRoute('/_app/rutinas/$routineId')({
  component: function RoutineRoute() {
    const { routineId } = Route.useParams();
    return <RoutineEditorPage routineId={routineId} />;
  },
});
