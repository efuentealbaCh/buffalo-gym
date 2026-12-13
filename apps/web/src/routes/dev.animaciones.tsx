import { createFileRoute, redirect } from '@tanstack/react-router';
import { DevAnimationGallery } from '../features/execution/animation/DevAnimationGallery.tsx';

/** Galería de revisión de las animaciones (ADR 0016 D2). Solo en desarrollo: en producción redirige a `/`. */
export const Route = createFileRoute('/dev/animaciones')({
  beforeLoad: () => {
    if (!import.meta.env.DEV) throw redirect({ to: '/' });
  },
  component: DevAnimationGallery,
});
