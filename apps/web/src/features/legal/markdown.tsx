/**
 * Mínimo de Markdown para los textos legales de `docs/legal/` (títulos `###`, párrafos, listas, tablas,
 * citas, **negrita**, `código` y enlaces). Todo se genera como elementos de React: el HTML del texto
 * se muestra como texto y los enlaces `javascript:` no se crean.
 */
import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';

const INTERNAL: Record<string, '/legal/terminos' | '/legal/privacidad'> = {
  'terminos-de-uso.md': '/legal/terminos',
  'aviso-de-privacidad.md': '/legal/privacidad',
};

/** «Versión completa» del documento, sin las «Notas para la revisión» (no se muestran en la app). */
export function extractFullVersion(source: string): string {
  const start = source.indexOf('## Versión completa');
  if (start < 0) return '';
  const rest = source.slice(start + '## Versión completa'.length);
  const end = rest.search(/\n## /);
  const body = end < 0 ? rest : rest.slice(0, end);
  const kept: string[] = [];
  let skippingNote = false;
  for (const line of body.split('\n')) {
    if (/^>\s*Nota para la revisión/.test(line)) {
      skippingNote = true;
      continue;
    }
    if (skippingNote && line.startsWith('>')) continue;
    skippingNote = false;
    kept.push(line);
  }
  return kept.join('\n').replace(/\n---\s*$/m, '').trim();
}

function inline(text: string, keyPrefix: string): ReactNode[] {
  const out: ReactNode[] = [];
  const pattern = /\*\*([^*]+)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^()\s]*(?:\([^()]*\)[^()\s]*)*)\)/g;
  let last = 0;
  let index = 0;
  for (let match = pattern.exec(text); match; match = pattern.exec(text)) {
    if (match.index > last) out.push(text.slice(last, match.index));
    const key = `${keyPrefix}-${index++}`;
    if (match[1] !== undefined) out.push(<strong key={key}>{inline(match[1], key)}</strong>);
    else if (match[2] !== undefined) out.push(<code key={key}>{match[2]}</code>);
    else {
      const label = match[3] ?? '';
      const href = (match[4] ?? '').trim();
      const internal = INTERNAL[href.split('#')[0] ?? ''];
      if (internal) out.push(<Link key={key} to={internal}>{label}</Link>);
      else if (/^https:\/\//i.test(href)) out.push(<a key={key} href={href} target="_blank" rel="noopener noreferrer">{label}</a>);
      else out.push(label);
    }
    last = match.index + match[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const cells = (line: string) => line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

export function Markdown({ source }: { source: string }) {
  const lines = source.split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;
  let n = 0;
  while (i < lines.length) {
    const line = lines[i] ?? '';
    const key = `b${n++}`;
    if (line.trim() === '') {
      i++;
    } else if (/^#{1,4}\s/.test(line)) {
      blocks.push(<h3 key={key}>{inline(line.replace(/^#{1,4}\s+/, ''), key)}</h3>);
      i++;
    } else if (/^\s*[-*]\s/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s/.test(lines[i] ?? '')) items.push((lines[i] ?? '').replace(/^\s*[-*]\s+/, '')), i++;
      blocks.push(<ul key={key}>{items.map((item, j) => <li key={j}>{inline(item, `${key}-${j}`)}</li>)}</ul>);
    } else if (line.trim().startsWith('|')) {
      const rows: string[][] = [];
      while (i < lines.length && (lines[i] ?? '').trim().startsWith('|')) {
        const row = lines[i] ?? '';
        if (!/^\s*\|[\s:|-]+\|\s*$/.test(row)) rows.push(cells(row));
        i++;
      }
      const [head = [], ...body] = rows;
      blocks.push(
        <div className="table-wrap" key={key}>
          <table>
            <thead><tr>{head.map((c, j) => <th key={j} scope="col">{inline(c, `${key}h${j}`)}</th>)}</tr></thead>
            <tbody>{body.map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k}>{inline(c, `${key}r${j}c${k}`)}</td>)}</tr>)}</tbody>
          </table>
        </div>,
      );
    } else if (line.startsWith('>')) {
      const quote: string[] = [];
      while (i < lines.length && (lines[i] ?? '').startsWith('>')) quote.push((lines[i] ?? '').replace(/^>\s?/, '')), i++;
      blocks.push(<blockquote key={key}>{inline(quote.join(' '), key)}</blockquote>);
    } else {
      const para: string[] = [];
      while (i < lines.length && (lines[i] ?? '').trim() !== '' && !/^(#{1,4}\s|\s*[-*]\s|\||>)/.test(lines[i] ?? '')) para.push(lines[i] ?? ''), i++;
      blocks.push(<p key={key}>{inline(para.join(' '), key)}</p>);
    }
  }
  return <div className="prose">{blocks}</div>;
}
