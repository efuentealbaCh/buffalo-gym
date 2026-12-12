import { describe, expect, it } from 'vitest';
import { candidate } from './fixtures.ts';
import { buildPlan, type ExistingExercise } from './plan.ts';

function existing(over: Partial<ExistingExercise> = {}): ExistingExercise {
  return {
    id: '00000000-0000-4000-8000-000000000001',
    sourceKey: 'barbell-bench-press',
    name: 'Press de banca con barra',
    nameEn: 'Barbell bench press',
    aliases: [],
    bodyPart: 'chest',
    primaryMuscle: 'pectorals',
    secondaryMuscles: [],
    equipment: ['barbell', 'bench'],
    trackingType: 'weight_reps',
    isCore: false,
    instructions: [],
    textReviewed: false,
    status: 'published',
    replacedBy: null,
    ...over,
  };
}
const B = candidate();
const P = candidate({ row: 3, sourceKey: 'pull-up', name: 'Dominadas', nameEn: 'Pull-up' });

describe('buildPlan', () => {
  it('base vacia: todo es nuevo', () => {
    const plan = buildPlan([], [B, P], [], true);
    expect(plan.inserts.map((c) => c.sourceKey)).toEqual(['barbell-bench-press', 'pull-up']);
    expect(plan.changed).toBe(true);
  });
  it('sin diferencias no hay cambios (idempotencia)', () => {
    const plan = buildPlan([existing()], [B], [], true);
    expect(plan).toMatchObject({ inserts: [], updates: [], retires: [], unchanged: 1, changed: false });
  });
  it('un campo distinto genera un update con los campos cambiados', () => {
    const plan = buildPlan([existing({ name: 'Press banca' })], [B], [], true);
    expect(plan.updates).toEqual([expect.objectContaining({ id: existing().id, changedFields: ['name'] })]);
  });
  it('compara listas por contenido y orden (aliases, equipment)', () => {
    const plan = buildPlan([existing({ equipment: ['bench', 'barbell'] })], [B], [], true);
    expect(plan.updates[0]?.changedFields).toEqual(['equipment']);
  });
  it('publicar o retirar consejos genera un update de instructions; repetir no cambia nada', () => {
    const tips: [string, string, string, string] = ['Uno.', 'Dos.', 'Tres.', 'Cuatro.'];
    const published = buildPlan([existing()], [candidate({ instructions: tips })], [], true);
    expect(published.updates[0]?.changedFields).toEqual(['instructions']);
    const again = buildPlan([existing({ instructions: tips })], [candidate({ instructions: tips })], [], true);
    expect(again.changed).toBe(false);
    const withdrawn = buildPlan([existing({ instructions: tips })], [B], [], true);
    expect(withdrawn.updates[0]?.changedFields).toEqual(['instructions']);
  });
  it('lo que desaparece de la fuente se retira, nunca se borra', () => {
    const plan = buildPlan([existing(), existing({ id: 'id-2', sourceKey: 'gone' })], [B], [], true);
    expect(plan.retires).toEqual([{ id: 'id-2', sourceKey: 'gone', replacedByKey: null }]);
  });
  it('con rechazos no retira nada (podria ser una fila rechazada)', () => {
    const plan = buildPlan([existing(), existing({ id: 'id-2', sourceKey: 'gone' })], [B], [], false);
    expect(plan.retires).toEqual([]);
    expect(plan.retirementSkipped).toBe(true);
  });
  it('un reemplazo retira la clave vieja apuntando a la nueva', () => {
    const plan = buildPlan([existing({ id: 'old', sourceKey: 'old-key' })], [B], [{ oldKey: 'old-key', newKey: 'barbell-bench-press', row: 2 }], true);
    expect(plan.retires).toEqual([{ id: 'old', sourceKey: 'old-key', replacedByKey: 'barbell-bench-press' }]);
  });
  it('un reemplazo se aplica aunque se omita el retiro general', () => {
    const plan = buildPlan([existing({ id: 'old', sourceKey: 'old-key' }), existing({ id: 'g', sourceKey: 'gone' })], [B], [{ oldKey: 'old-key', newKey: 'barbell-bench-press', row: 2 }], false);
    expect(plan.retires.map((r) => r.sourceKey)).toEqual(['old-key']);
  });
  it('un retirado que vuelve a la fuente se reactiva', () => {
    const plan = buildPlan([existing({ status: 'retired', replacedBy: 'x' })], [B], [], true);
    expect(plan.updates[0]?.changedFields).toEqual(expect.arrayContaining(['status', 'replacedBy']));
  });
  it('un ya retirado y sin cambios no se vuelve a retirar', () => {
    const plan = buildPlan([existing({ id: 'g', sourceKey: 'gone', status: 'retired' }), existing()], [B], [], true);
    expect(plan.retires).toEqual([]);
    expect(plan.changed).toBe(false);
  });
  it('completa replaced_by de un retirado cuando se agrega el reemplazo despues', () => {
    const plan = buildPlan(
      [existing({ id: 'old', sourceKey: 'old-key', status: 'retired' }), existing({ id: 'new' })],
      [B],
      [{ oldKey: 'old-key', newKey: 'barbell-bench-press', row: 2 }],
      true,
    );
    expect(plan.retires).toEqual([{ id: 'old', sourceKey: 'old-key', replacedByKey: 'barbell-bench-press' }]);
  });
});
