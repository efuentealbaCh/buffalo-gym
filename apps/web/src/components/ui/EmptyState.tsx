import type { ReactNode } from 'react';

export function EmptyState({ title, children, art, actions }: { title: string; children?: ReactNode; art?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="empty">
      {art}
      <h2 className="h-m">{title}</h2>
      {children ? <p>{children}</p> : null}
      {actions}
    </div>
  );
}
