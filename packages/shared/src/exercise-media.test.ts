import { describe, expect, it } from 'vitest';
import {
  activeMediaFiles,
  DEMO_EXCLUDED_PRIMARY,
  EMPTY_MEDIA_MANIFEST,
  executionMediaOf,
  exerciseMediaManifestSchema,
  exerciseMediaSchema,
  isDemoEligible,
  MEDIA_LICENSES,
  MEDIA_LIMITS,
  type ExerciseMediaManifest,
} from './exercise-media.ts';

type Item = ExerciseMediaManifest['items'][number];
type File = Item['files'][number];

const hex = (c: string) => c.repeat(64);

function file(role: 'pose1' | 'pose2' | 'clip', slug: string, c = 'a', over: Partial<File> = {}): File {
  const sha = hex(c);
  const clip = role === 'clip';
  const ext = clip ? 'mp4' : 'png';
  return {
    role,
    upstreamPath: `data/${slug}-${role}.${ext}`,
    file: `${slug}-${role}.${sha.slice(0, 12)}.${ext}`,
    mime: clip ? 'video/mp4' : 'image/png',
    sha256: sha,
    bytes: 50_000,
    width: 480,
    height: 480,
    ...(clip ? { durationMs: 5_000 } : {}),
    ...over,
  };
}

function item(nameEn: string, slug: string, c: string, over: Partial<Item> = {}): Item {
  return {
    nameEn,
    sourceId: 'everkinetic',
    creditId: 'everkinetic-cc',
    files: [file('pose1', slug, c), file('pose2', slug, c === 'a' ? 'b' : 'a')],
    status: 'active',
    ...over,
  };
}

function manifest(items: Item[] = [item('Squat', 'squat', 'a')]): ExerciseMediaManifest {
  return {
    schemaVersion: 1,
    sources: [
      {
        id: 'everkinetic',
        name: 'Everkinetic',
        repoUrl: 'https://github.com/everkinetic/data',
        commit: 'a'.repeat(40),
        licenseFiles: [{ path: 'LICENSE', sha256: hex('c') }],
        consultedAt: '2026-12-01',
        legalApproval: { ref: 'docs/legal/media.md', approvedAt: '2026-12-02', humanReviewer: 'Revisor' },
      },
    ],
    credits: [
      {
        id: 'everkinetic-cc',
        author: 'Everkinetic',
        licenseName: 'CC BY-SA 3.0',
        licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
        originUrl: 'https://example.com/origin',
        changes: 'Sin cambios',
      },
    ],
    items,
  };
}

const ok = (m: unknown) => exerciseMediaManifestSchema.safeParse(m);
const messages = (m: unknown) => {
  const r = ok(m);
  return r.success ? [] : r.error.issues.map((i) => i.message);
};
const failsWith = (m: unknown, code: string) => messages(m).some((x) => x.startsWith(code));

describe('manifiesto válido', () => {
  it('acepta un manifiesto con poses', () => {
    expect(ok(manifest()).success).toBe(true);
  });
  it('acepta el manifiesto vacío', () => {
    expect(ok(EMPTY_MEDIA_MANIFEST).success).toBe(true);
    expect(ok({ schemaVersion: 1, sources: [], credits: [], items: [] }).success).toBe(true);
  });
  it('acepta un ejercicio con clip', () => {
    const it1 = item('Squat', 'squat', 'a', { files: [file('pose1', 'squat', 'a'), file('pose2', 'squat', 'b'), file('clip', 'squat', 'd')] });
    expect(ok(manifest([it1])).success).toBe(true);
  });
  it('rechaza otra versión de esquema', () => {
    expect(ok({ ...manifest(), schemaVersion: 2 }).success).toBe(false);
  });
});

describe('R1: roles y tipos', () => {
  const parse = (files: File[]) => exerciseMediaSchema.safeParse({ ...item('Squat', 'squat', 'a'), files });
  it('rechaza dos pose1', () => {
    expect(parse([file('pose1', 's', 'a'), file('pose1', 's', 'b')]).success).toBe(false);
  });
  it('rechaza si falta pose2', () => {
    expect(parse([file('pose1', 's', 'a'), file('clip', 's', 'b')]).success).toBe(false);
  });
  it('rechaza dos clips', () => {
    expect(parse([file('pose1', 's', 'a'), file('clip', 's', 'b'), file('clip', 's', 'c')]).success).toBe(false);
  });
  it('rechaza menos de 2 y más de 3 archivos', () => {
    expect(parse([file('pose1', 's', 'a')]).success).toBe(false);
    expect(parse([file('pose1', 's', 'a'), file('pose2', 's', 'b'), file('clip', 's', 'c'), file('clip', 's', 'd')]).success).toBe(false);
  });
  it('rechaza una pose en video/mp4', () => {
    const bad = file('pose2', 's', 'b', { mime: 'video/mp4', file: `s.${hex('b').slice(0, 12)}.mp4` });
    expect(parse([file('pose1', 's', 'a'), bad]).success).toBe(false);
  });
  it('rechaza un clip que no es video/mp4', () => {
    const bad = file('clip', 's', 'c', { mime: 'image/webp', file: `s.${hex('c').slice(0, 12)}.webp` });
    expect(parse([file('pose1', 's', 'a'), file('pose2', 's', 'b'), bad]).success).toBe(false);
  });
  it('acepta poses webp', () => {
    const w = (r: 'pose1' | 'pose2', c: string) =>
      file(r, 's', c, { mime: 'image/webp', file: `s-${r}.${hex(c).slice(0, 12)}.webp` });
    expect(parse([w('pose1', 'a'), w('pose2', 'b')]).success).toBe(true);
  });
});

describe('R2: tamaños, duración y dimensiones', () => {
  const parse = (files: File[]) => exerciseMediaSchema.safeParse({ ...item('Squat', 'squat', 'a'), files });
  const withPose = (over: Partial<File>) => parse([file('pose1', 's', 'a', over), file('pose2', 's', 'b')]);
  const withClip = (over: Partial<File>) => parse([file('pose1', 's', 'a'), file('pose2', 's', 'b'), file('clip', 's', 'c', over)]);

  it('imagen: límite exacto válido y +1 inválido', () => {
    expect(withPose({ bytes: MEDIA_LIMITS.imageMaxBytes }).success).toBe(true);
    expect(withPose({ bytes: MEDIA_LIMITS.imageMaxBytes + 1 }).success).toBe(false);
  });
  it('clip: bytes en el límite válido y +1 inválido', () => {
    expect(withClip({ bytes: MEDIA_LIMITS.clipMaxBytes }).success).toBe(true);
    expect(withClip({ bytes: MEDIA_LIMITS.clipMaxBytes + 1 }).success).toBe(false);
  });
  it('clip: duración 2000 y 10000 válidas; 1999 y 10001 inválidas', () => {
    expect(withClip({ durationMs: MEDIA_LIMITS.clipMinMs }).success).toBe(true);
    expect(withClip({ durationMs: MEDIA_LIMITS.clipMaxMs }).success).toBe(true);
    expect(withClip({ durationMs: MEDIA_LIMITS.clipMinMs - 1 }).success).toBe(false);
    expect(withClip({ durationMs: MEDIA_LIMITS.clipMaxMs + 1 }).success).toBe(false);
  });
  it('clip sin durationMs es inválido', () => {
    const { durationMs: _d, ...rest } = file('clip', 's', 'c');
    expect(parse([file('pose1', 's', 'a'), file('pose2', 's', 'b'), rest as File]).success).toBe(false);
  });
  it('durationMs en una imagen es inválido', () => {
    expect(withPose({ durationMs: 3_000 }).success).toBe(false);
  });
  it('clip: 854x480 y 480x854 válidos; 855x480 y 854x481 inválidos', () => {
    expect(withClip({ width: 854, height: 480 }).success).toBe(true);
    expect(withClip({ width: 480, height: 854 }).success).toBe(true);
    expect(withClip({ width: 855, height: 480 }).success).toBe(false);
    expect(withClip({ width: 854, height: 481 }).success).toBe(false);
  });
  it('rechaza bytes en 0, no enteros y dimensiones no positivas', () => {
    expect(withPose({ bytes: 0 }).success).toBe(false);
    expect(withPose({ bytes: 10.5 }).success).toBe(false);
    expect(withPose({ width: 0 }).success).toBe(false);
    expect(withPose({ height: -1 }).success).toBe(false);
  });
});

describe('R3: nombre de archivo', () => {
  const parse = (over: Partial<File>) =>
    exerciseMediaSchema.safeParse({ ...item('Squat', 'squat', 'a'), files: [file('pose1', 's', 'a', over), file('pose2', 's', 'b')] });
  it('rechaza un nombre sin el patrón <slug>.<12 hex>.<ext>', () => {
    for (const f of ['squat.png', 'Squat.aaaaaaaaaaaa.png', 'squat.aaaaaaaaaaa.png', 'squat.aaaaaaaaaaaa.gif', '../squat.aaaaaaaaaaaa.png', 'a.aaaaaaaaaaaa.png']) {
      expect(parse({ file: f }).success, f).toBe(false);
    }
  });
  it('rechaza si los 12 hex no son los de sha256', () => {
    expect(parse({ file: 's-pose1.bbbbbbbbbbbb.png' }).success).toBe(false);
  });
  it('rechaza si la extensión no coincide con mime', () => {
    expect(parse({ file: `s-pose1.${hex('a').slice(0, 12)}.webp` }).success).toBe(false);
  });
  it('rechaza sha256 mal formado', () => {
    expect(parse({ sha256: 'A'.repeat(64) }).success).toBe(false);
    expect(parse({ sha256: 'a'.repeat(63) }).success).toBe(false);
  });
});

describe('R4: retirados', () => {
  it('retired sin retiredReason es inválido', () => {
    expect(failsWith(manifest([item('Squat', 'squat', 'a', { status: 'retired' })]), 'R4')).toBe(true);
  });
  it('retired con retiredReason es válido', () => {
    expect(ok(manifest([item('Squat', 'squat', 'a', { status: 'retired', retiredReason: 'Reclamo del autor' })])).success).toBe(true);
  });
  it('retiredReason vacío es inválido', () => {
    expect(ok(manifest([item('Squat', 'squat', 'a', { status: 'retired', retiredReason: '' })])).success).toBe(false);
  });
});

describe('R5: un solo crédito por ejercicio', () => {
  it('el ejercicio exige creditId y un crédito existente', () => {
    const { creditId: _c, ...sin } = item('Squat', 'squat', 'a');
    expect(ok(manifest([sin as Item])).success).toBe(false);
    expect(failsWith(manifest([item('Squat', 'squat', 'a', { creditId: 'otro' })]), 'R6')).toBe(true);
  });
});

describe('R6: ids y referencias', () => {
  it('rechaza fuentes duplicadas', () => {
    const m = manifest();
    expect(failsWith({ ...m, sources: [m.sources[0], m.sources[0]] }, 'R6')).toBe(true);
  });
  it('rechaza créditos duplicados', () => {
    const m = manifest();
    expect(failsWith({ ...m, credits: [m.credits[0], m.credits[0]] }, 'R6')).toBe(true);
  });
  it('rechaza sourceId inexistente', () => {
    expect(failsWith(manifest([item('Squat', 'squat', 'a', { sourceId: 'nope' })]), 'R6')).toBe(true);
  });
  it('rechaza creditId inexistente', () => {
    expect(failsWith(manifest([item('Squat', 'squat', 'a', { creditId: 'nope' })]), 'R6')).toBe(true);
  });
});

describe('R7: nameEn único entre activos', () => {
  it('rechaza dos activos con el mismo nameEn', () => {
    expect(failsWith(manifest([item('Squat', 'sq1', 'a'), item('Squat', 'sq2', 'c')]), 'R7')).toBe(true);
  });
  it('permite un activo y un retirado con el mismo nameEn', () => {
    const m = manifest([item('Squat', 'sq1', 'a'), item('Squat', 'sq2', 'c', { status: 'retired', retiredReason: 'x' })]);
    expect(ok(m).success).toBe(true);
  });
});

describe('R8: tope de clips y de biblioteca', () => {
  // Cada ejercicio usa hashes distintos para que R10 no interfiera.
  const uniq = (n: number, over: Partial<Item> = {}): Item => {
    const h = (k: number) => n.toString(16).padStart(4, '0') + k.toString(16).padStart(8, '0');
    const mk = (role: 'pose1' | 'pose2' | 'clip', k: number): File => {
      const sha = (h(k) + 'e'.repeat(64)).slice(0, 64);
      const clip = role === 'clip';
      return { ...file(role, `ex${n}`, 'a'), sha256: sha, file: `ex${n}-${role}.${sha.slice(0, 12)}.${clip ? 'mp4' : 'png'}` };
    };
    return item(`Ex ${n}`, `ex${n}`, 'a', { files: [mk('pose1', 1), mk('pose2', 2), mk('clip', 3)], ...over });
  };

  it('30 clips activos válidos, 31 inválido', () => {
    expect(ok(manifest(Array.from({ length: MEDIA_LIMITS.maxActiveClips }, (_, i) => uniq(i)))).success).toBe(true);
    expect(failsWith(manifest(Array.from({ length: MEDIA_LIMITS.maxActiveClips + 1 }, (_, i) => uniq(i))), 'R8')).toBe(true);
  });
  it('los clips retirados no cuentan', () => {
    const items = [
      ...Array.from({ length: MEDIA_LIMITS.maxActiveClips }, (_, i) => uniq(i)),
      uniq(99, { status: 'retired', retiredReason: 'x' }),
    ];
    expect(ok(manifest(items)).success).toBe(true);
  });
  it('suma de bytes activos: límite exacto válido y +1 inválido', () => {
    const poseOnly = (n: number, b1: number, b2: number): Item => {
      const base = uniq(n);
      return { ...base, files: base.files.filter((f) => f.role !== 'clip').map((f, i) => ({ ...f, bytes: i === 0 ? b1 : b2 })) };
    };
    // Cada ejercicio con poses de 100_000 B max (tope de imagen 102_400): 200_000 por ejercicio.
    const n = 124; // 124 * 200_000 = 24_800_000
    const base = Array.from({ length: n }, (_, i) => poseOnly(i, 100_000, 100_000));
    const rest = MEDIA_LIMITS.libraryMaxBytes - n * 200_000; // 200_000
    const exact = [...base, poseOnly(n, 100_000, rest - 100_000)];
    expect(ok(manifest(exact)).success).toBe(true);
    const over = [...base, poseOnly(n, 100_000, rest - 100_000 + 1)];
    expect(failsWith(manifest(over), 'R8')).toBe(true);
  });
  it('los archivos retirados no suman a la biblioteca', () => {
    const poseOnly = (n: number, status: 'active' | 'retired'): Item => {
      const base = uniq(n);
      return {
        ...base,
        files: base.files.filter((f) => f.role !== 'clip').map((f) => ({ ...f, bytes: 100_000 })),
        status,
        ...(status === 'retired' ? { retiredReason: 'x' } : {}),
      };
    };
    const items = [...Array.from({ length: 130 }, (_, i) => poseOnly(i, 'retired')), poseOnly(500, 'active')];
    expect(ok(manifest(items)).success).toBe(true);
  });
});

describe('R9 y licencias', () => {
  const credit = (over: Record<string, unknown>) => {
    const m = manifest();
    return { ...m, credits: [{ ...m.credits[0], ...over }] };
  };
  it('licenseUrl es obligatorio salvo Public domain', () => {
    const { licenseUrl: _u, ...sinUrl } = manifest().credits[0]!;
    const m = { ...manifest(), credits: [sinUrl] };
    expect(failsWith(m, 'R9')).toBe(true);
    expect(ok(credit({ licenseName: 'Public domain', licenseUrl: undefined })).success).toBe(true);
  });
  it('acepta cada licencia admitida (con URL)', () => {
    for (const licenseName of MEDIA_LICENSES) {
      expect(ok(credit({ licenseName })).success, licenseName).toBe(true);
    }
  });
  it('rechaza licencias no admitidas', () => {
    for (const licenseName of ['CC BY-NC 4.0', 'CC BY-ND 4.0', 'CC BY-SA 2.0', 'All rights reserved', 'MIT', '']) {
      expect(ok(credit({ licenseName })).success, licenseName).toBe(false);
    }
  });
  it('rechaza URL inválida y author vacío', () => {
    expect(ok(credit({ originUrl: 'no-es-url' })).success).toBe(false);
    expect(ok(credit({ author: '' })).success).toBe(false);
    expect(ok(credit({ changes: '' })).success).toBe(false);
  });
});

describe('S-02: las URL solo admiten https', () => {
  const bad = ['javascript:alert(1)', 'data:text/html,<script>1</script>', 'file:///etc/passwd', 'http://example.com/x', 'ftp://example.com/x'];
  const credit = (over: Record<string, unknown>) => {
    const m = manifest();
    return { ...m, credits: [{ ...m.credits[0], ...over }] };
  };
  const source = (over: Record<string, unknown>) => {
    const m = manifest();
    return { ...m, sources: [{ ...m.sources[0], ...over }] };
  };
  it.each(bad)('originUrl rechaza %s', (u) => {
    expect(ok(credit({ originUrl: u })).success).toBe(false);
  });
  it.each(bad)('licenseUrl rechaza %s', (u) => {
    expect(ok(credit({ licenseUrl: u })).success).toBe(false);
  });
  it.each(bad)('repoUrl rechaza %s', (u) => {
    expect(ok(source({ repoUrl: u })).success).toBe(false);
  });
  it('acepta https en originUrl, licenseUrl y repoUrl', () => {
    expect(ok(credit({ originUrl: 'https://commons.wikimedia.org/wiki/File:X.png', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/' })).success).toBe(true);
    expect(ok(source({ repoUrl: 'https://github.com/owner/repo' })).success).toBe(true);
  });
});

describe('R10: file único en todo el manifiesto', () => {
  it('rechaza el mismo file en dos ejercicios activos', () => {
    expect(failsWith(manifest([item('Squat', 'squat', 'a'), item('Lunge', 'squat', 'a')]), 'R10')).toBe(true);
  });
  it('rechaza reutilizar el file de un retirado', () => {
    const m = manifest([item('Squat', 'squat', 'a', { status: 'retired', retiredReason: 'x' }), item('Lunge', 'squat', 'a')]);
    expect(failsWith(m, 'R10')).toBe(true);
  });
  it('rechaza el mismo file repetido dentro de un ejercicio', () => {
    const f = file('pose1', 's', 'a');
    const m = manifest([item('Squat', 'squat', 'a', { files: [f, { ...f, role: 'pose2' }] })]);
    expect(failsWith(m, 'R10')).toBe(true);
  });
});

describe('fuentes: legalApproval y commit', () => {
  const src = (over: Record<string, unknown>) => {
    const m = manifest();
    return { ...m, sources: [{ ...m.sources[0], ...over }] };
  };
  it('legalApproval es obligatorio', () => {
    const { legalApproval: _l, ...sin } = manifest().sources[0]!;
    expect(ok({ ...manifest(), sources: [sin] }).success).toBe(false);
  });
  it('legalApproval.ref debe ser docs/legal/<archivo>.md', () => {
    const la = manifest().sources[0]!.legalApproval;
    for (const ref of ['docs/legal/', 'docs/legal/a/b.md', 'docs/otro/a.md', '../docs/legal/a.md', 'docs/legal/a.txt']) {
      expect(ok(src({ legalApproval: { ...la, ref } })).success, ref).toBe(false);
    }
  });
  it('legalApproval exige humanReviewer y fecha ISO', () => {
    const la = manifest().sources[0]!.legalApproval;
    expect(ok(src({ legalApproval: { ...la, humanReviewer: '' } })).success).toBe(false);
    expect(ok(src({ legalApproval: { ...la, approvedAt: '12/12/2026' } })).success).toBe(false);
  });
  it('commit fijo de 40 hex, licenseFiles no vacío y repoUrl URL', () => {
    expect(ok(src({ commit: 'main' })).success).toBe(false);
    expect(ok(src({ commit: 'a'.repeat(39) })).success).toBe(false);
    expect(ok(src({ licenseFiles: [] })).success).toBe(false);
    expect(ok(src({ repoUrl: 'github.com/x/y' })).success).toBe(false);
  });
  it('rechaza consultedAt que no es fecha', () => {
    expect(ok(src({ consultedAt: '2026-13-45' })).success).toBe(false);
  });
});

describe('executionMediaOf', () => {
  const withClip = item('Squat', 'squat', 'a', { files: [file('pose1', 'squat', 'a'), file('pose2', 'squat', 'b'), file('clip', 'squat', 'd')] });
  it('devuelve poses, crédito y clip null cuando no hay clip', () => {
    const m = manifest();
    const r = executionMediaOf(m, 'Squat');
    expect(r?.nameEn).toBe('Squat');
    expect(r?.pose1.role).toBe('pose1');
    expect(r?.pose2.role).toBe('pose2');
    expect(r?.clip).toBeNull();
    expect(r?.credit.id).toBe('everkinetic-cc');
  });
  it('devuelve el clip cuando existe', () => {
    expect(executionMediaOf(manifest([withClip]), 'Squat')?.clip?.role).toBe('clip');
  });
  it('null sin nameEn (ejercicio propio)', () => {
    expect(executionMediaOf(manifest(), undefined)).toBeNull();
    expect(executionMediaOf(manifest(), '')).toBeNull();
  });
  it('null si el ejercicio no está en el manifiesto o difiere en mayúsculas', () => {
    expect(executionMediaOf(manifest(), 'Lunge')).toBeNull();
    expect(executionMediaOf(manifest(), 'squat')).toBeNull();
  });
  it('null si está retirado', () => {
    const m = manifest([item('Squat', 'squat', 'a', { status: 'retired', retiredReason: 'x' })]);
    expect(executionMediaOf(m, 'Squat')).toBeNull();
  });
  it('usa el activo cuando hay uno retirado con el mismo nombre', () => {
    const m = manifest([item('Squat', 'old', 'c', { status: 'retired', retiredReason: 'x' }), item('Squat', 'squat', 'a')]);
    expect(executionMediaOf(m, 'Squat')?.pose1.file.startsWith('squat-')).toBe(true);
  });
  it('null con el manifiesto vacío', () => {
    expect(executionMediaOf(EMPTY_MEDIA_MANIFEST, 'Squat')).toBeNull();
  });
});

describe('activeMediaFiles', () => {
  it('vacío para el manifiesto vacío', () => {
    expect(activeMediaFiles(EMPTY_MEDIA_MANIFEST).size).toBe(0);
  });
  it('incluye los archivos activos y excluye los retirados', () => {
    const a = item('Squat', 'squat', 'a');
    const r = item('Lunge', 'lunge', 'c', { status: 'retired', retiredReason: 'x' });
    const set = activeMediaFiles(manifest([a, r]));
    expect(set).toEqual(new Set(a.files.map((f) => f.file)));
  });
  it('incluye el clip', () => {
    const a = item('Squat', 'squat', 'a', { files: [file('pose1', 's', 'a'), file('pose2', 's', 'b'), file('clip', 's', 'd')] });
    expect(activeMediaFiles(manifest([a])).size).toBe(3);
  });
});

describe('isDemoEligible', () => {
  const row = { bodyPart: 'chest', primaryMuscle: 'pectorals', nameEn: 'Bench Press' } as const;
  it('elegible: fuerza normal', () => {
    expect(isDemoEligible(row)).toBe(true);
  });
  it('excluye cardio por bodyPart', () => {
    expect(isDemoEligible({ ...row, bodyPart: 'cardio' })).toBe(false);
  });
  it('excluye los músculos de cardio y movilidad', () => {
    expect(DEMO_EXCLUDED_PRIMARY).toEqual(['cardiovascular', 'thoracic_spine', 'ankle']);
    for (const primaryMuscle of DEMO_EXCLUDED_PRIMARY) {
      expect(isDemoEligible({ ...row, primaryMuscle }), primaryMuscle).toBe(false);
    }
  });
  it('excluye estiramientos y movilidad por nombre, sin distinguir mayúsculas', () => {
    for (const nameEn of ['Hamstring Stretch', 'hip mobility drill', 'STRETCH', 'Ankle Mobility']) {
      expect(isDemoEligible({ ...row, nameEn }), nameEn).toBe(false);
    }
  });
  it("excluye Child's pose y Cat-cow (estiramiento y movilidad), sin distinguir mayúsculas", () => {
    for (const nameEn of ["Child's pose", "child's pose", 'Cat-cow', 'CAT-COW']) {
      expect(isDemoEligible({ ...row, bodyPart: 'back', primaryMuscle: 'spinal_erectors', nameEn }), nameEn).toBe(false);
    }
  });
  it('no excluye nombres que solo contienen esos textos', () => {
    for (const nameEn of ["Child's pose row", 'Cat-cow bridge', 'Bobcat-cow']) {
      expect(isDemoEligible({ ...row, nameEn }), nameEn).toBe(true);
    }
  });
  it('no confunde palabras parecidas', () => {
    for (const nameEn of ['Stretcher Carry', 'Immobility Hold']) {
      expect(isDemoEligible({ ...row, nameEn }), nameEn).toBe(true);
    }
  });
});
