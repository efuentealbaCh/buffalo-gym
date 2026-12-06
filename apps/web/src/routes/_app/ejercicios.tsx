import { createFileRoute } from '@tanstack/react-router';
import { TabPlaceholder } from '../../shell/TabPlaceholder.tsx';

export const Route = createFileRoute('/_app/ejercicios')({ component: () => <TabPlaceholder title="nav.exercises" /> });
