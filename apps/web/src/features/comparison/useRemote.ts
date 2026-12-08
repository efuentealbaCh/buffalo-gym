import { useCallback, useEffect, useRef, useState } from 'react';
import { useOnline } from '../../pwa/online.ts';

export type Remote<T> = { state: 'loading' } | { state: 'error'; error: unknown } | { state: 'ready'; data: T };

/**
 * Consulta en línea sin caché (ADR 0009): vive en la memoria del componente. Al quedarse sin red se descarta
 * (CA-57), salvo `keepOffline`, que es solo para lo propio.
 */
export function useRemote<T>(load: () => Promise<T>, { keepOffline = false } = {}) {
  const online = useOnline();
  const [remote, setRemote] = useState<Remote<T>>({ state: 'loading' });
  const latest = useRef(0);

  const reload = useCallback(
    async ({ quiet = false } = {}) => {
      const turn = ++latest.current;
      if (!quiet) setRemote({ state: 'loading' });
      try {
        const data = await load();
        if (turn === latest.current) setRemote({ state: 'ready', data });
      } catch (error) {
        if (turn === latest.current) setRemote({ state: 'error', error });
      }
    },
    [load],
  );

  useEffect(() => {
    if (online) void reload();
    else {
      latest.current += 1;
      if (!keepOffline) setRemote({ state: 'loading' });
    }
  }, [online, reload, keepOffline]);

  const setData = useCallback((data: T) => setRemote({ state: 'ready', data }), []);
  return { remote, reload, setData, online };
}
