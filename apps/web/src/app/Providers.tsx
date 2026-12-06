import type { ReactNode } from 'react';
import { SessionProvider } from '../features/auth/session.tsx';
import { ThemeProvider } from '../features/theme/ThemeProvider.tsx';
import { ToastProvider } from '../components/ui/Toast.tsx';

/** Proveedores globales. `fetch` permite inyectar la API simulada (VITE_API_MOCK) o la de pruebas. */
export function Providers({ children, fetch }: { children: ReactNode; fetch?: typeof globalThis.fetch }) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <SessionProvider {...(fetch ? { fetch } : {})}>{children}</SessionProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
