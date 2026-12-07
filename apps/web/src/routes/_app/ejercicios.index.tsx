import { createFileRoute } from '@tanstack/react-router';
import { CatalogPage } from '../../features/catalog/CatalogPage.tsx';

/** `?gym=1` abre «Mi gimnasio» de entrada (lo usa la guía de instalación). */
export const Route = createFileRoute('/_app/ejercicios/')({
  validateSearch: (search: Record<string, unknown>): { gym?: 1 } => (Number(search.gym) === 1 ? { gym: 1 } : {}),
  component: function CatalogRoute() {
    const { gym } = Route.useSearch();
    return <CatalogPage openGym={gym === 1} />;
  },
});
