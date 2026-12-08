import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { UserDb } from '../../local-db/user-db.ts';
import { buildExport, csvCell } from './export.ts';

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const USER = uid(1);
const NOW = new Date('2026-12-07T15:00:00.000Z');
let db: UserDb;

beforeEach(async () => {
  db = new UserDb(`x-${Math.random()}`);
  await db.userSettings.put({ userId: USER, weightUnit: 'lb', theme: 'dark', equipment: [], myGymEnabled: false });
  await db.routines.put({ id: uid(5), name: 'Pecho, "pesado"', notes: null, position: 0, items: [] });
  await db.workouts.put({ id: uid(10), routineId: null, routineName: '=HYPERLINK("x")', startedAt: '2026-12-06T15:00:00.000Z', endedAt: '2026-12-06T16:00:00.000Z', status: 'finished', notes: null });
  await db.workoutExercises.put({ id: uid(11), workoutId: uid(10), position: 0, exerciseId: uid(500), exerciseSource: 'catalog', exerciseName: 'Press banca', trackingType: 'weight_reps', restS: null, target: null });
  await db.workoutSets.bulkPut([
    { id: uid(111), workoutExerciseId: uid(11), position: 0, isWarmup: false, weight: { amount: 135, unit: 'lb' }, reps: 5, durationS: null, distanceM: null, doneAt: '2026-12-06T15:20:00.000Z' },
    { id: uid(112), workoutExerciseId: uid(11), position: 1, isWarmup: true, weight: { amount: 60, unit: 'kg' }, reps: 8, durationS: null, distanceM: null, doneAt: null },
  ]);
});

const person = { username: 'dueno', displayName: 'Dueña' };

describe('exportar mis datos (CA-36, ADR 0010)', () => {
  it('el JSON lleva el peso ingresado y el kg exacto como texto, y la unidad preferida', async () => {
    const { json } = await buildExport({ db, user: person, now: NOW, remote: { sharingLog: [], devices: [] } });
    const data = JSON.parse(json);
    expect(data.preferredUnit).toBe('lb');
    expect(data.exportedAt).toBe(NOW.toISOString());
    const sets = data.workouts[0].exercises[0].sets;
    expect(sets[0].weightEntered).toEqual({ amount: 135, unit: 'lb' });
    expect(sets[0].weightKg).toBe('61.23496995');
    expect(sets[1].weightKg).toBe('60');
  });

  it('incluye rutinas, ajustes y los cambios pendientes y rechazados que siguen en el teléfono', async () => {
    await db.outbox.add({ mutationId: uid(900), entity: 'routine', op: 'upsert', id: uid(5), clientUpdatedAt: NOW.toISOString(), data: {} });
    await db.rejected.put({ mutationId: uid(901), entity: 'routine', id: uid(6), code: 'LIMIT_EXCEEDED', data: { id: uid(6), name: 'Rutina rechazada' }, at: NOW.toISOString() });
    const data = JSON.parse((await buildExport({ db, user: person, now: NOW, remote: { sharingLog: [], devices: [] } })).json);
    expect(data.routines[0].name).toBe('Pecho, "pesado"');
    expect(data.settings.weightUnit).toBe('lb');
    expect(data.pendingChanges).toBe(1);
    expect(data.rejectedChanges).toMatchObject([{ code: 'LIMIT_EXCEEDED', data: { name: 'Rutina rechazada' } }]);
  });

  it('con conexión suma el registro de compartidos y los dispositivos; sin ella lo dice en el archivo', async () => {
    const online = JSON.parse((await buildExport({ db, user: person, now: NOW, remote: { sharingLog: [{ event: 'connection_accepted', counterpart: { displayName: 'Ana' }, at: NOW.toISOString() }], devices: [] } })).json);
    expect(online.sharingLog).toHaveLength(1);
    expect(online.notIncluded).toEqual([]);
    const offline = JSON.parse((await buildExport({ db, user: person, now: NOW, remote: null })).json);
    expect(offline.sharingLog).toBeNull();
    expect(offline.devices).toBeNull();
    expect(offline.notIncluded).toEqual(['sharingLog', 'devices']);
  });

  it('el CSV trae una fila por serie, con kg exacto, y escapa comas, comillas y fórmulas', async () => {
    const { csv } = await buildExport({ db, user: person, now: NOW, remote: null });
    const lines = csv.trim().split('\r\n');
    expect(lines[0]).toBe('fecha,sesion,ejercicio,serie,calentamiento,hecha,peso_ingresado,unidad,peso_kg,repeticiones,duracion_s,distancia_m');
    expect(lines).toHaveLength(3);
    // La rutina empieza con «=»: se neutraliza con ' y, como lleva comillas, se entrecomilla.
    expect(lines[1]).toBe('2026-12-06T15:00:00.000Z,"\'=HYPERLINK(""x"")",Press banca,1,no,si,135,lb,61.23496995,5,,');
    expect(lines[2]).toBe('2026-12-06T15:00:00.000Z,"\'=HYPERLINK(""x"")",Press banca,2,si,no,60,kg,60,8,,');
  });

  it('un nombre de archivo con la fecha de Chile', async () => {
    const out = await buildExport({ db, user: person, now: NOW, remote: null });
    expect(out.jsonName).toBe('buffalo-gym-2026-12-07.json');
    expect(out.csvName).toBe('buffalo-gym-series-2026-12-07.csv');
  });
});

describe('celdas CSV', () => {
  it('escapa y neutraliza fórmulas', () => {
    expect(csvCell('hola')).toBe('hola');
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('dice "hola"')).toBe('"dice ""hola"""');
    expect(csvCell('línea\nnueva')).toBe('"línea\nnueva"');
    expect(csvCell('=SUMA(A1)')).toBe("'=SUMA(A1)");
    expect(csvCell('+1')).toBe("'+1");
    expect(csvCell('@x')).toBe("'@x");
    expect(csvCell(null)).toBe('');
    expect(csvCell(5)).toBe('5');
  });
});
