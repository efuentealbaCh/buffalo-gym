import { createFileRoute } from '@tanstack/react-router';
import { ExerciseDetailPage } from '../../features/catalog/ExerciseDetailPage.tsx';

export const Route = createFileRoute('/_app/ejercicios/$exerciseId')({
  component: function ExerciseRoute() {
    const { exerciseId } = Route.useParams();
    return <ExerciseDetailPage exerciseId={exerciseId} />;
  },
});
