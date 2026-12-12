import { describe, expect, it } from 'vitest';
import { exerciseMap, MAP_REGIONS, MAP_VIEWS, MUSCLE_MAP, regionLevel, type MuscleMapEntry } from './muscle-map.ts';
import { MUSCLES, type Muscle } from './taxonomy.ts';

const ALL_MUSCLES = MUSCLES.map((m) => m.code);
const entry = (m: Muscle): MuscleMapEntry => MUSCLE_MAP[m];

describe('MUSCLE_MAP (CA-91)', () => {
  it('cada código de MUSCLES tiene entrada y no sobran claves', () => {
    expect(ALL_MUSCLES).toHaveLength(34);
    expect(Object.keys(MUSCLE_MAP).sort()).toEqual([...ALL_MUSCLES].sort());
  });

  it('una entrada de regiones tiene al menos una y todas pertenecen a su vista', () => {
    for (const code of ALL_MUSCLES) {
      const e = entry(code);
      if (e.kind !== 'regions') continue;
      expect(e.front.length + e.back.length, code).toBeGreaterThan(0);
      for (const r of e.front) expect(MAP_REGIONS.front as readonly string[], code).toContain(r);
      for (const r of e.back) expect(MAP_REGIONS.back as readonly string[], code).toContain(r);
    }
  });

  it('no hay regiones huérfanas: todas las de MAP_REGIONS las usa algún músculo', () => {
    for (const view of MAP_VIEWS) {
      const used = new Set<string>();
      for (const code of ALL_MUSCLES) {
        const e = entry(code);
        if (e.kind === 'regions') for (const r of e[view]) used.add(r);
      }
      expect([...used].sort()).toEqual([...MAP_REGIONS[view]].sort());
    }
  });

  it('cuenta 16 regiones frontales y 14 posteriores, con ids válidos', () => {
    expect(MAP_REGIONS.front).toHaveLength(16);
    expect(MAP_REGIONS.back).toHaveLength(14);
    for (const id of [...MAP_REGIONS.front, ...MAP_REGIONS.back]) expect(id).toMatch(/^[a-z]+(-[a-z]+)*$/u);
  });

  it('resumen de regiones.md: 26 directos, 4 profundos, 1 cuerpo completo y 3 no dibujables', () => {
    const kinds = ALL_MUSCLES.map(entry);
    expect(kinds.filter((e) => e.kind === 'regions' && e.depth === 'surface')).toHaveLength(26);
    expect(kinds.filter((e) => e.kind === 'regions' && e.depth === 'deep')).toHaveLength(4);
    expect(kinds.filter((e) => e.kind === 'whole_figure')).toHaveLength(1);
    expect(kinds.filter((e) => e.kind === 'not_drawable')).toHaveLength(3);
    const deep = ALL_MUSCLES.filter((c) => {
      const e = entry(c);
      return e.kind === 'regions' && e.depth === 'deep';
    });
    expect(deep.sort()).toEqual(['brachialis', 'hip_flexors', 'rotator_cuff', 'soleus']);
  });

  it('filas representativas copiadas de regiones.md', () => {
    expect(MUSCLE_MAP.forearms).toEqual({
      kind: 'regions', front: ['forearm-front', 'brachioradialis'], back: ['forearm-back'], depth: 'surface',
    });
    expect(MUSCLE_MAP.core).toEqual({
      kind: 'regions', front: ['abs-upper', 'abs-lower', 'obliques'], back: ['lower-back'], depth: 'surface',
    });
    expect(MUSCLE_MAP.thoracic_spine).toEqual({ kind: 'not_drawable', reason: 'mobility' });
    expect(MUSCLE_MAP.ankle).toEqual({ kind: 'not_drawable', reason: 'mobility' });
    expect(MUSCLE_MAP.cardiovascular).toEqual({ kind: 'not_drawable', reason: 'systemic' });
    expect(MUSCLE_MAP.full_body).toEqual({ kind: 'whole_figure' });
  });
});

describe('exerciseMap', () => {
  it('no lanza con ningún músculo como principal ni con todos como secundarios (CA-92)', () => {
    for (const code of ALL_MUSCLES) {
      expect(() => exerciseMap(code, ALL_MUSCLES)).not.toThrow();
      expect(() => exerciseMap(code, [])).not.toThrow();
    }
  });

  it('regla 2: principal con regiones las pone en primary', () => {
    const m = exerciseMap('pectorals', []);
    expect(m.mode).toBe('highlight');
    expect(m.front).toEqual({ 'pectoral-upper': 'primary', 'pectoral-lower': 'primary' });
    expect(m.back).toEqual({});
    expect(m.wholeFigure).toBeNull();
  });

  it('regla 1 / CA-89: principal cardiovascular no resalta nada, ni los secundarios dibujables', () => {
    const m = exerciseMap('cardiovascular', ['quadriceps', 'calves', 'ankle']);
    expect(m).toEqual({
      mode: 'not_drawable',
      wholeFigure: null,
      front: {},
      back: {},
      deepMuscles: [],
      notDrawableMuscles: ['cardiovascular', 'ankle'],
    });
  });

  it('principal no dibujable sin secundarios: no_drawable y lista de texto', () => {
    const m = exerciseMap('ankle', []);
    expect(m.mode).toBe('not_drawable');
    expect(m.notDrawableMuscles).toEqual(['ankle']);
  });

  it('secundario: regiones en secondary, sin pisar una primary', () => {
    const m = exerciseMap('forearms', ['brachioradialis', 'biceps']);
    expect(m.front['brachioradialis']).toBe('primary');
    expect(m.front['forearm-front']).toBe('primary');
    expect(m.front['biceps']).toBe('secondary');
  });

  it('secundario redundante no cambia el resultado', () => {
    expect(exerciseMap('quadriceps', ['quadriceps'])).toEqual(exerciseMap('quadriceps', []));
  });

  it('secundario no dibujable se nombra en texto y no marca nada', () => {
    const m = exerciseMap('lats', ['thoracic_spine']);
    expect(m.mode).toBe('highlight');
    expect(m.back).toEqual({ lats: 'primary' });
    expect(m.notDrawableMuscles).toEqual(['thoracic_spine']);
  });

  it('core principal: cuatro regiones en primary', () => {
    const m = exerciseMap('core', []);
    expect(m.front).toEqual({ 'abs-upper': 'primary', 'abs-lower': 'primary', obliques: 'primary' });
    expect(m.back).toEqual({ 'lower-back': 'primary' });
  });

  it('cuerpo completo como principal: wholeFigure primary; como secundario: secondary; una región explícita gana', () => {
    expect(exerciseMap('full_body', []).wholeFigure).toBe('primary');
    const sec = exerciseMap('quadriceps', ['full_body']);
    expect(sec.wholeFigure).toBe('secondary');
    expect(sec.front['quadriceps']).toBe('primary');
    expect(exerciseMap('full_body', ['full_body', 'biceps']).wholeFigure).toBe('primary');
  });

  it('deepMuscles en orden, sin repetir, con principal y secundarios', () => {
    const m = exerciseMap('soleus', ['brachialis', 'soleus', 'brachialis', 'rotator_cuff']);
    expect(m.deepMuscles).toEqual(['soleus', 'brachialis', 'rotator_cuff']);
  });

  it('ignora secundarios repetidos en notDrawableMuscles', () => {
    expect(exerciseMap('lats', ['ankle', 'ankle']).notDrawableMuscles).toEqual(['ankle']);
  });
});

describe('regionLevel (regla 4)', () => {
  it('región explícita, luego figura completa, luego sin resaltar', () => {
    const m = exerciseMap('quadriceps', ['full_body']);
    expect(regionLevel(m, 'front', 'quadriceps')).toBe('primary');
    expect(regionLevel(m, 'back', 'lats')).toBe('secondary');
    const n = exerciseMap('lats', []);
    expect(regionLevel(n, 'back', 'lats')).toBe('primary');
    expect(regionLevel(n, 'front', 'biceps')).toBeNull();
  });
});
