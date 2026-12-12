import { describe, expect, it } from 'vitest';
import {
  catalogInstructionsSchema,
  charCount,
  countWords,
  INSTRUCTION_WIRE_MAX_CHARS,
  splitSentences,
  TECHNIQUE_LIMITS,
  TECHNIQUE_SECTIONS,
  techniqueSectionSchema,
  techniqueTipsOf,
  techniqueTipsSchema,
} from './technique.ts';

const tips = ['Apoya los pies.', 'Baja con control.', 'Evita rebotar.', 'Exhala al subir.'] as const;

describe('contadores', () => {
  it('charCount mide por punto de código', () => {
    expect(charCount('añ😀')).toBe(3);
  });
  it('splitSentences corta tras . ! ? … seguidos de espacio', () => {
    expect(splitSentences('Uno. Dos! ¿Tres? Cuatro… Cinco.')).toEqual(['Uno.', 'Dos!', '¿Tres?', 'Cuatro…', 'Cinco.']);
    expect(splitSentences('   ')).toEqual([]);
  });
  it('countWords ignora tokens sin letras ni dígitos', () => {
    expect(countWords('Baja - 2 segundos .')).toBe(3);
  });
});

describe('techniqueSectionSchema', () => {
  it('acepta una frase corta que termina en puntuación', () => {
    expect(techniqueSectionSchema.safeParse('Baja con control.').success).toBe(true);
    expect(techniqueSectionSchema.safeParse('¿Listo?').success).toBe(true);
    expect(techniqueSectionSchema.safeParse('Sigue…').success).toBe(true);
  });
  it('rechaza vacío, sin puntuación final y caracteres de control', () => {
    expect(techniqueSectionSchema.safeParse('').success).toBe(false);
    expect(techniqueSectionSchema.safeParse('Baja con control').success).toBe(false);
    expect(techniqueSectionSchema.safeParse('Baja.\nSube.').success).toBe(false);
  });
  it('límite de 200 caracteres: 200 pasa y 201 no', () => {
    const s200 = `${'b'.repeat(199)}.`;
    expect(charCount(s200)).toBe(200);
    expect(techniqueSectionSchema.safeParse(s200).success).toBe(true);
    expect(techniqueSectionSchema.safeParse(`${'b'.repeat(200)}.`).success).toBe(false);
  });
  it('una frase de 20 palabras pasa y de 21 no', () => {
    const words = (n: number) => `${Array.from({ length: n }, () => 'ab').join(' ')}.`;
    expect(techniqueSectionSchema.safeParse(words(20)).success).toBe(true);
    expect(techniqueSectionSchema.safeParse(words(21)).success).toBe(false);
  });
});

describe('techniqueTipsSchema', () => {
  it('acepta la tupla de 4 y conserva el orden', () => {
    expect(techniqueTipsSchema.parse([...tips])).toEqual([...tips]);
  });
  it('rechaza 3 o 5 elementos', () => {
    expect(techniqueTipsSchema.safeParse(tips.slice(0, 3)).success).toBe(false);
    expect(techniqueTipsSchema.safeParse([...tips, 'Otra.']).success).toBe(false);
  });
  it('el total no pasa de 700 caracteres', () => {
    const sec = (n: number) => `${'b'.repeat(n - 1)}.`;
    expect(TECHNIQUE_LIMITS.totalMaxChars).toBe(700);
    // 4 secciones de 175 = 700 pasa; 176 en una sola pasa el total
    expect(techniqueTipsSchema.safeParse([sec(175), sec(175), sec(175), sec(175)]).success).toBe(true);
    expect(techniqueTipsSchema.safeParse([sec(176), sec(175), sec(175), sec(175)]).success).toBe(false);
  });
});

describe('catalogInstructionsSchema (red tolerante)', () => {
  it('acepta [] y 4 textos, rechaza 1, 3 y 5', () => {
    expect(catalogInstructionsSchema.safeParse([]).success).toBe(true);
    expect(catalogInstructionsSchema.safeParse([...tips]).success).toBe(true);
    expect(catalogInstructionsSchema.safeParse(['a']).success).toBe(false);
    expect(catalogInstructionsSchema.safeParse(['a', 'b', 'c']).success).toBe(false);
    expect(catalogInstructionsSchema.safeParse(['a', 'b', 'c', 'd', 'e']).success).toBe(false);
  });
  it('tolera textos de hasta 1000 caracteres aunque no cumplan CA-98', () => {
    const long = 'x'.repeat(INSTRUCTION_WIRE_MAX_CHARS);
    expect(catalogInstructionsSchema.safeParse([long, 'b', 'c', 'd']).success).toBe(true);
    expect(catalogInstructionsSchema.safeParse([`${long}x`, 'b', 'c', 'd']).success).toBe(false);
    expect(catalogInstructionsSchema.safeParse(['', 'b', 'c', 'd']).success).toBe(false);
  });
});

describe('techniqueTipsOf', () => {
  it('null sin consejos y secciones con nombre con 4 textos', () => {
    expect(techniqueTipsOf([])).toBeNull();
    expect(techniqueTipsOf(['a', 'b', 'c'])).toBeNull();
    expect(techniqueTipsOf([...tips])).toEqual({
      startPosition: tips[0],
      execution: tips[1],
      commonMistakes: tips[2],
      breathing: tips[3],
    });
    expect(TECHNIQUE_SECTIONS).toHaveLength(4);
  });
});
