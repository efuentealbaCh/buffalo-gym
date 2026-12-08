import { createFileRoute } from '@tanstack/react-router';
import { SharingLogPage } from '../../features/comparison/SharingLogPage.tsx';

export const Route = createFileRoute('/_app/amigos/registro')({ component: SharingLogPage });
