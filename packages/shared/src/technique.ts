/** Consejos de técnica (ADR 0014, D1): tupla fija de 4 textos en `instructions`. */
import { z } from 'zod';

/** Orden de la tupla en `instructions` (CA-97). El índice es el contrato. */
export const TECHNIQUE_SECTIONS = ['startPosition', 'execution', 'commonMistakes', 'breathing'] as const;
export type TechniqueSection = (typeof TECHNIQUE_SECTIONS)[number];

/** CA-98: valores de `pm`, recalibrables con la muestra de 10. */
export const TECHNIQUE_LIMITS = { sectionMaxChars: 200, totalMaxChars: 700, sentenceMaxWords: 20 } as const;

/** Tope en el contrato de red: holgado para recalibrar CA-98 sin que un cliente con JS viejo rechace el catálogo. */
export const INSTRUCTION_WIRE_MAX_CHARS = 1000;

/** Caracteres medidos por punto de código. */
export function charCount(text: string): number {
  return Array.from(text).length;
}

/** Frases: cortes tras . ! ? … seguidos de espacio. */
export function splitSentences(text: string): string[] {
  return text.trim().split(/(?<=[.!?…])\s+/u).filter(Boolean);
}

/** Palabras: tokens separados por espacio que contienen al menos una letra o un dígito. */
export function countWords(sentence: string): number {
  return sentence.split(/\s+/u).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

/** Una sección: 1..200 caracteres, sin caracteres de control, termina en . ! ? o …, y ninguna frase pasa de 20 palabras. */
export const techniqueSectionSchema: z.ZodType<string> = z
  .string()
  .refine((t) => charCount(t) >= 1, { message: 'El texto no puede estar vacío' })
  .refine((t) => charCount(t) <= TECHNIQUE_LIMITS.sectionMaxChars, {
    message: `El texto no puede pasar de ${TECHNIQUE_LIMITS.sectionMaxChars} caracteres`,
  })
  .refine((t) => !/\p{Cc}/u.test(t), { message: 'El texto no puede llevar caracteres de control' })
  .refine((t) => /[.!?…]$/u.test(t), { message: 'El texto debe terminar en . ! ? o …' })
  .refine((t) => splitSentences(t).every((s) => countWords(s) <= TECHNIQUE_LIMITS.sentenceMaxWords), {
    message: `Ninguna frase puede pasar de ${TECHNIQUE_LIMITS.sentenceMaxWords} palabras`,
  });

/** Las 4 secciones, con un total de 700 caracteres como máximo. Es lo que valida el importador (estricto). */
export const techniqueTipsSchema: z.ZodType<[string, string, string, string]> = z
  .tuple([techniqueSectionSchema, techniqueSectionSchema, techniqueSectionSchema, techniqueSectionSchema])
  .refine((tips) => tips.reduce((sum, t) => sum + charCount(t), 0) <= TECHNIQUE_LIMITS.totalMaxChars, {
    message: `El total no puede pasar de ${TECHNIQUE_LIMITS.totalMaxChars} caracteres`,
  });
export type TechniqueTips = z.infer<typeof techniqueTipsSchema>;

const wireText = z
  .string()
  .refine((t) => charCount(t) >= 1 && charCount(t) <= INSTRUCTION_WIRE_MAX_CHARS, {
    message: `Cada texto lleva de 1 a ${INSTRUCTION_WIRE_MAX_CHARS} caracteres`,
  });

/** Contrato de red de `CatalogExercise.instructions` (tolerante): [] o 4 textos de 1..1000 caracteres. */
export const catalogInstructionsSchema: z.ZodType<[] | [string, string, string, string]> = z.union([
  z.tuple([]),
  z.tuple([wireText, wireText, wireText, wireText]),
]);

/** Para la UI: null si no hay consejos; si hay, las secciones con nombre. */
export function techniqueTipsOf(instructions: readonly string[]): Record<TechniqueSection, string> | null {
  if (instructions.length !== TECHNIQUE_SECTIONS.length) return null;
  const [startPosition, execution, commonMistakes, breathing] = instructions as [string, string, string, string];
  return { startPosition, execution, commonMistakes, breathing };
}
