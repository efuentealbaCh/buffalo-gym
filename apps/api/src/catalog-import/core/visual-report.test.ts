import { describe, expect, it } from 'vitest';
import { candidate } from './fixtures.ts';
import { buildMuscleMapReport } from './visual-report.ts';

describe('buildMuscleMapReport (CA-92)', () => {
  it('cuenta resaltados, no dibujables, sin secundarios y principal profundo', () => {
    const report = buildMuscleMapReport([
      candidate({ sourceKey: 'a', row: 2, primaryMuscle: 'pectorals' }),
      candidate({ sourceKey: 'b', row: 3, bodyPart: 'cardio', primaryMuscle: 'cardiovascular' }),
      candidate({ sourceKey: 'c', row: 4, bodyPart: 'shoulders', primaryMuscle: 'rotator_cuff', secondaryMuscles: ['rear_delts'] }),
      candidate({ sourceKey: 'd', row: 5, bodyPart: 'full_body', primaryMuscle: 'full_body' }),
    ]);
    expect(report).toMatchObject({ total: 4, highlighted: 3, notDrawable: 1, withoutSecondaries: 3, deepPrimary: 1 });
  });

  it('marca primary_group_mismatch salvo que la parte sea cuerpo completo', () => {
    const report = buildMuscleMapReport([
      candidate({ sourceKey: 'a', row: 2, bodyPart: 'back', primaryMuscle: 'pectorals' }),
      candidate({ sourceKey: 'b', row: 3, bodyPart: 'full_body', primaryMuscle: 'quadriceps' }),
      candidate({ sourceKey: 'c', row: 4, bodyPart: 'chest', primaryMuscle: 'pectorals' }),
    ]);
    expect(report.review).toEqual([{ row: 2, name: 'Press de banca con barra', reasons: ['primary_group_mismatch'] }]);
  });

  it('señala secundario no dibujable, secundarios ocultos por CA-89 y secundario redundante', () => {
    const report = buildMuscleMapReport([
      candidate({ sourceKey: 'a', row: 2, primaryMuscle: 'pectorals', secondaryMuscles: ['thoracic_spine'] }),
      candidate({ sourceKey: 'b', row: 3, bodyPart: 'cardio', primaryMuscle: 'cardiovascular', secondaryMuscles: ['quadriceps', 'ankle'] }),
      candidate({ sourceKey: 'c', row: 4, primaryMuscle: 'pectorals', secondaryMuscles: ['upper_pectorals'] }),
    ]);
    expect(report.review.map((r) => [r.row, r.reasons])).toEqual([
      [2, ['secondary_not_drawable']],
      [3, ['secondary_not_drawable', 'secondaries_hidden']],
      [4, ['secondary_redundant']],
    ]);
  });

  it('lista vacía da ceros', () => {
    expect(buildMuscleMapReport([])).toEqual({ total: 0, highlighted: 0, notDrawable: 0, withoutSecondaries: 0, deepPrimary: 0, review: [] });
  });
});
