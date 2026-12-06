import type { ReactNode } from 'react';

/** Reemplaza `[etiqueta]` por el enlace que corresponda (`links[etiqueta]`); lo demás queda como texto. */
export function linkify(text: string, links: Record<string, (label: string) => ReactNode>): ReactNode[] {
  return text.split(/(\[[^\]]+\])/).map((part, index) => {
    const match = /^\[([^\]]+)\]$/.exec(part);
    const label = match?.[1];
    const render = label ? links[label] : undefined;
    return render && label ? <span key={index}>{render(label)}</span> : (label ?? part);
  });
}
