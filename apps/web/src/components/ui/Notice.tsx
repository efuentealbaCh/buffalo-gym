import clsx from 'clsx';
import { AlertTriangle, CheckCircle2, CloudOff, Info } from 'lucide-react';
import type { ReactNode } from 'react';

export type NoticeTone = 'info' | 'warn' | 'danger' | 'ok';

const ICON = { info: Info, warn: CloudOff, danger: AlertTriangle, ok: CheckCircle2 } as const;

/** Aviso con icono y texto (nunca solo color). Los de error usan `role="alert"`; el resto, `status`. */
export function Notice({ tone = 'info', title, children, icon }: { tone?: NoticeTone; title?: string; children?: ReactNode; icon?: 'alert' }) {
  const Icon = icon === 'alert' ? AlertTriangle : ICON[tone];
  return (
    <div className={clsx('notice', tone !== 'info' && tone)} role={tone === 'danger' ? 'alert' : 'status'}>
      <Icon size={22} aria-hidden="true" />
      <div>
        {title ? <b>{title}</b> : null}
        {children}
      </div>
    </div>
  );
}
