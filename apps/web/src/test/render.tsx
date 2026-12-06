import { RouterProvider, createMemoryHistory, createRootRoute, createRoute, createRouter } from '@tanstack/react-router';
import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { Providers } from '../app/Providers.tsx';
import { routeTree } from '../routeTree.gen.ts';

/** La aplicación completa en una ruta, con la API (simulada o de prueba) inyectada. */
export async function renderApp(path: string, fetchImpl?: typeof fetch) {
  const router = createRouter({ routeTree, history: createMemoryHistory({ initialEntries: [path] }) });
  await router.load();
  const result = render(
    <Providers {...(fetchImpl ? { fetch: fetchImpl } : {})}>
      <RouterProvider router={router} />
    </Providers>,
  );
  return { router, ...result };
}

/** Un componente suelto dentro de un router mínimo (para `Link`, sin las rutas reales). */
export async function renderInRouter(ui: ReactNode) {
  const root = createRootRoute({ component: () => <>{ui}</> });
  const index = createRoute({ getParentRoute: () => root, path: '/' });
  const router = createRouter({ routeTree: root.addChildren([index]), history: createMemoryHistory({ initialEntries: ['/'] }) });
  await router.load();
  return render(<RouterProvider router={router} />);
}
