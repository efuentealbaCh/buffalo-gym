import { createFileRoute } from '@tanstack/react-router';
import { ProgressPage } from '../../features/history/ProgressPage.tsx';

export const Route = createFileRoute('/_app/progreso/')({ component: ProgressPage });
