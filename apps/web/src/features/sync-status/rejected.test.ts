import { describe, expect, it } from 'vitest';
import { rejectedReason } from './rejected.ts';

describe('motivo de un rechazo', () => {
  it('el límite de ejercicios propios usa el texto con su tope (CA-48)', () => {
    expect(rejectedReason({ code: 'LIMIT_EXCEEDED', details: { limit: 'customExercises', max: 200 } })).toBe('Llegaste al límite de 200 ejercicios propios. Borra alguno para crear otro.');
  });
  it('el límite de rutinas usa su texto', () => {
    expect(rejectedReason({ code: 'LIMIT_EXCEEDED', details: { limit: 'routines', max: 100 } })).toBe('Llegaste al límite de 100 rutinas.');
  });
  it('un límite sin detalle usa el texto general', () => {
    expect(rejectedReason({ code: 'LIMIT_EXCEEDED' })).toBe('Llegaste al límite permitido. Borra algo para seguir.');
  });
  it('un código desconocido no muestra detalles técnicos', () => {
    expect(rejectedReason({ code: 'RARO' })).toBe('Un cambio no se pudo guardar. Revisa tus registros y vuelve a enviar.');
  });
  it('cada código de sincronización tiene su texto', () => {
    expect(rejectedReason({ code: 'PARENT_NOT_FOUND' })).toBe('Un cambio depende de algo que ya no existe.');
  });
});
