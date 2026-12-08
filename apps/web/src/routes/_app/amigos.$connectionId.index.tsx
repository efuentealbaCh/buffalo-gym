import { createFileRoute } from '@tanstack/react-router';
import { ConnectionPage } from '../../features/comparison/ConnectionPage.tsx';

export const Route = createFileRoute('/_app/amigos/$connectionId/')({ component: Page });

function Page() {
  return <ConnectionPage connectionId={Route.useParams().connectionId} />;
}
