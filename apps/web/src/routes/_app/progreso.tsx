import { createFileRoute } from '@tanstack/react-router';
import { TabPlaceholder } from '../../shell/TabPlaceholder.tsx';

export const Route = createFileRoute('/_app/progreso')({ component: () => <TabPlaceholder title="nav.progress" /> });
