import './zod-config.ts';
import { RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Providers } from './app/Providers.tsx';
import { router } from './router';
import './styles.css';

const root = document.getElementById('root');
if (!root) throw new Error('Falta el elemento #root');

/**
 * `VITE_API_MOCK=1` usa la API simulada en el navegador (fase 1, sin la API de 15a). El cierre contra la
 * API real es no definir esa variable: el cliente usa `fetch` contra `/api` (proxy de Vite).
 */
async function start() {
  let fetchImpl: typeof fetch | undefined;
  if (import.meta.env.VITE_API_MOCK === '1') {
    const { createMockApi } = await import('./api/mock/index.ts');
    fetchImpl = createMockApi({ storage: localStorage }).fetch;
  }
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    const { registerServiceWorker } = await import('./pwa/register.ts');
    registerServiceWorker();
  }
  createRoot(root as HTMLElement).render(
    <StrictMode>
      <Providers {...(fetchImpl ? { fetch: fetchImpl } : {})}>
        <RouterProvider router={router} />
      </Providers>
    </StrictMode>,
  );
}

void start();
