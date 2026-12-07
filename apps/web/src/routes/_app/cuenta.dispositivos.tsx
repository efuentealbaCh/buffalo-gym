import { createFileRoute } from '@tanstack/react-router';
import { DevicesPage } from '../../features/devices/DevicesPage.tsx';

export const Route = createFileRoute('/_app/cuenta/dispositivos')({ component: DevicesPage });
