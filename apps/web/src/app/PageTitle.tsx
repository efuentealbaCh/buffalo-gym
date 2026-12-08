import clsx from 'clsx';
import { type ReactNode, useEffect, useRef } from 'react';
import { t } from '../i18n/index.ts';

/**
 * Título de pantalla: al montarse recibe el foco (orden de foco al cambiar de pantalla, sistema de diseño §14)
 * y da nombre a la pestaña (`document.title`, WCAG 2.4.2).
 */
export function PageTitle({ children, className = 'h-l', id }: { children: ReactNode; className?: string; id?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    const text = ref.current?.textContent?.trim();
    document.title = text ? `${text} · ${t('app.name')}` : t('app.name');
  });
  return (
    <h1 ref={ref} id={id} tabIndex={-1} className={clsx(className)}>
      {children}
    </h1>
  );
}
