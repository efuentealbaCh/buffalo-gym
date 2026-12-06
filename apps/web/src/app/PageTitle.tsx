import clsx from 'clsx';
import { type ReactNode, useEffect, useRef } from 'react';

/** Título de pantalla: al montarse recibe el foco (orden de foco al cambiar de pantalla, sistema de diseño §14). */
export function PageTitle({ children, className = 'h-l', id }: { children: ReactNode; className?: string; id?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);
  return (
    <h1 ref={ref} id={id} tabIndex={-1} className={clsx(className)}>
      {children}
    </h1>
  );
}
