import { createFileRoute } from '@tanstack/react-router';
import { ComparePage } from '../../features/comparison/ComparePage.tsx';

export const Route = createFileRoute('/_app/amigos/$connectionId/comparar')({ component: Page });

function Page() {
  return <ComparePage connectionId={Route.useParams().connectionId} />;
}
