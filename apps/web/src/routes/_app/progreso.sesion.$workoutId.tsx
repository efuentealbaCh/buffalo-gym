import { createFileRoute } from '@tanstack/react-router';
import { SessionDetailPage } from '../../features/history/SessionDetailPage.tsx';

export const Route = createFileRoute('/_app/progreso/sesion/$workoutId')({
  component: function SessionDetailRoute() {
    const { workoutId } = Route.useParams();
    return <SessionDetailPage workoutId={workoutId} />;
  },
});
