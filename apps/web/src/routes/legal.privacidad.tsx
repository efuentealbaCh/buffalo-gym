import { createFileRoute } from '@tanstack/react-router';
import { LegalPage } from '../features/legal/LegalPage.tsx';

export const Route = createFileRoute('/legal/privacidad')({ component: () => <LegalPage document="privacy" /> });
