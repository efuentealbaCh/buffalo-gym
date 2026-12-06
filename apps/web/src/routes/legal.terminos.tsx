import { createFileRoute } from '@tanstack/react-router';
import { LegalPage } from '../features/legal/LegalPage.tsx';

export const Route = createFileRoute('/legal/terminos')({ component: () => <LegalPage document="terms" /> });
