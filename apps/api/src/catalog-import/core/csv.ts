import { readFile } from 'node:fs/promises';
import { CatalogFileError, type RawRecord } from './types.ts';

const SEPARATOR = ';';

/**
 * Lee un CSV con separador `;` (sin comillas: el formato es propio, ADR 0007).
 * La cabecera debe ser exacta; si no, falla todo el archivo. Las lineas en blanco se saltan,
 * pero los numeros de fila siguen siendo los de la linea real del archivo.
 */
export function parseDelimited(text: string, header: readonly string[], fileLabel: string): RawRecord[] {
  const lines = text.replace(/^﻿/u, '').split(/\r?\n/u);
  const first = lines[0] ?? '';
  if (first.trim() !== header.join(SEPARATOR)) {
    throw new CatalogFileError(
      `${fileLabel}: cabecera invalida. Se esperaba "${header.join(SEPARATOR)}" y esta "${first.trim()}"`,
    );
  }
  const records: RawRecord[] = [];
  lines.forEach((line, index) => {
    if (index === 0 || line.trim() === '') return;
    const cells = line.split(SEPARATOR);
    if (cells.length !== header.length) {
      records.push({ row: index + 1, fields: {}, columnError: `se esperaban ${header.length} columnas y hay ${cells.length}` });
      return;
    }
    const fields: Record<string, string> = {};
    header.forEach((name, i) => {
      fields[name] = (cells[i] ?? '').trim();
    });
    records.push({ row: index + 1, fields });
  });
  return records;
}

export async function readDelimitedFile(path: string, header: readonly string[], fileLabel: string): Promise<RawRecord[]> {
  let text: string;
  try {
    text = await readFile(path, 'utf8');
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    throw new CatalogFileError(`${fileLabel}: no se pudo leer el archivo (${code ?? 'error'})`);
  }
  return parseDelimited(text, header, fileLabel);
}
