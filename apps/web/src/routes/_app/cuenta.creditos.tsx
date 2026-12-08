import { createFileRoute } from '@tanstack/react-router';
import { CreditsPage } from '../../features/account/CreditsPage.tsx';

export const Route = createFileRoute('/_app/cuenta/creditos')({ component: CreditsPage });
