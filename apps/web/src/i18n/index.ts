import { type ErrorCode, ERROR_CODES } from '@app/shared';
import { type MessageKey, messages } from './es-CL.ts';

export type { MessageKey } from './es-CL.ts';

type Vars = Record<string, string | number>;

/**
 * Texto de interfaz con variables `{x}`. Si hay `n` y el texto trae «forma uno / forma otros»,
 * elige la forma según `n` (1 = singular). Los demás textos no se parten.
 */
export function t(key: MessageKey, vars: Vars = {}): string {
  let text: string = messages[key];
  const n = vars.n;
  if (typeof n === 'number' && text.includes(' / ')) {
    const [one = '', other = ''] = text.split(' / ');
    text = n === 1 ? one : other;
  }
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in vars ? String(vars[name]) : whole));
}

/** Clave `error.<CODE>`; un código desconocido muestra `error.INTERNAL` (errores-api.md). */
export function errorKey(code: string): MessageKey {
  const key = `error.${code}`;
  return (ERROR_CODES as readonly string[]).includes(code) && key in messages ? (key as MessageKey) : 'error.INTERNAL';
}

export function isErrorCode(code: string): code is ErrorCode {
  return (ERROR_CODES as readonly string[]).includes(code);
}
