import './zod-config.ts';
import { RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Providers } from './app/Providers.tsx';
import { captureInstallPrompt } from './pwa/install-prompt.ts';
import { router } from './router';
import './styles.css';

const root = document.getElementById('root');
if (!root) throw new Error('Falta el elemento #root');

/**
 * Por defecto la app habla con la API real (`/api`, proxy de Vite en desarrollo). `VITE_API_MOCK=1` usa la
 * API simulada del navegador y queda reservada a las pruebas E2E (ver playwright.config.ts).
 */
async function start() {
  // El aviso de instalación del navegador llega una sola vez y pronto: se guarda para la guía.
  captureInstallPrompt();
  let fetchImpl: typeof fetch | undefined;
  if (import.meta.env.VITE_API_MOCK === '1') {
    const { createMockApi } = await import('./api/mock/index.ts');
    // Datos de demostración (api/mock/demo.ts): solo con VITE_API_MOCK_DEMO=1 o `?demo=1` en la URL.
    const demo = import.meta.env.VITE_API_MOCK_DEMO === '1' || new URLSearchParams(location.search).get('demo') === '1';
    fetchImpl = createMockApi({ storage: localStorage, networkAware: true, demo }).fetch;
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
