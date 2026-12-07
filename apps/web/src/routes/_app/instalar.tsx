import { createFileRoute } from '@tanstack/react-router';
import { InstallGuidePage } from '../../features/install-guide/InstallGuidePage.tsx';

export const Route = createFileRoute('/_app/instalar')({ component: InstallGuidePage });
