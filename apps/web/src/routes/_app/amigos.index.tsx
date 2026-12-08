import { createFileRoute } from '@tanstack/react-router';
import { ConnectionsPage } from '../../features/comparison/ConnectionsPage.tsx';

export const Route = createFileRoute('/_app/amigos/')({ component: ConnectionsPage });
