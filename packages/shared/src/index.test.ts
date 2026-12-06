import { describe, expect, it } from 'vitest';
import { healthzResponseSchema } from './index.ts';

describe('healthzResponseSchema', () => {
  it('acepta la respuesta de salud', () => {
    expect(healthzResponseSchema.parse({ status: 'ok' })).toEqual({ status: 'ok' });
  });

  it('rechaza otros estados', () => {
    expect(healthzResponseSchema.safeParse({ status: 'down' }).success).toBe(false);
  });
});
