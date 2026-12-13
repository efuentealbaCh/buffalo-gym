// Datos de las tres plantillas de referencia (poses clave por articulación, ciclo, músculos, equipo y vista de 3 fases).
// Fuente de verdad de maqueta.html. La maqueta lo incrusta entre los marcadores DATOS de inicio y fin, sin el `export`. Ángulos en grados; ver ../figura.md.
// Compacto: pose plana { t, c, S, E, r, g, H, K, P }; el ancla ['tobillo', x] fija el pie cercano en el suelo; el resto (alt, etiquetas, nombre) son textos de relleno.
/*DATOS-INICIO*/
const EJEMPLOS = {
  'press-banca': {
    nombre: 'Press de banca con barra', patron: 'T01 press horizontal', ejercicio: 'Barbell bench press',
    ancla: ['tobillo', 260], props: [{ tipo: 'banco', a: -128, b: 38 }, { tipo: 'barra', en: 'mano' }],
    poses: {
      arriba: { t: -90, S: 80, E: 5, r: 1, H: 0, K: 90 },
      media: { t: -90, S: 28, E: 62, r: 0.85, H: 0, K: 90 },
      abajo: { t: -90, S: -25, E: 105, r: 0.7, H: 0, K: 90 },
    },
    ciclo: [
      { n: 'Bajada', dur: 900, de: 'arriba', a: 'media', act: [0.6, 0.75], sec: 0.7 },
      { n: 'Bajada', dur: 800, de: 'media', a: 'abajo', act: [0.75, 0.9], sec: 0.7 },
      { n: 'Pausa abajo', dur: 400, de: 'abajo', a: 'abajo', act: [0.9, 0.9], sec: 0.7 },
      { n: 'Subida', dur: 750, de: 'abajo', a: 'media', act: [1, 0.95], sec: 0.7 },
      { n: 'Subida', dur: 750, de: 'media', a: 'arriba', act: [0.95, 0.85], sec: 0.7 },
      { n: 'Pausa arriba', dur: 800, de: 'arriba', a: 'arriba', act: [0.5, 0.5], sec: 0.7 },
    ],
    musculos: { primario: ['pectoral-upper', 'pectoral-lower'], secundario: ['deltoid-front', 'triceps'] },
    fases3: ['arriba', 'media', 'abajo'], sigue: 'mano', flecha: [-46, 0],
    etiquetas: { primario: 'Pectoral', secundario: 'Deltoides anterior, tríceps' },
    alt: 'Animación de press de banca con barra, vista lateral: la persona, tumbada en un banco, baja la barra hasta el pecho y la empuja hacia arriba hasta estirar los brazos. Se ilumina el pectoral; ayudan el deltoides anterior y el tríceps.',
  },
  sentadilla: {
    nombre: 'Sentadilla con barra', patron: 'T18 sentadilla', ejercicio: 'Barbell back squat',
    ancla: ['tobillo', 160], props: [{ tipo: 'barra', en: 'mano' }],
    poses: {
      arriba: { t: 10, c: -10, S: -5, E: 145, r: 0.7, g: -1, H: 10, K: 0 },
      media: { t: 35, c: -20, S: -5, E: 145, r: 0.7, g: -1, H: 90, K: 70 },
      fondo: { t: 40, c: -25, S: -5, E: 145, r: 0.7, g: -1, H: 130, K: 110 },
    },
    ciclo: [
      { n: 'Bajada', dur: 1000, de: 'arriba', a: 'media', act: [0.5, 0.75], sec: 0.7, ease: 'in' },
      { n: 'Bajada', dur: 900, de: 'media', a: 'fondo', act: [0.75, 1], sec: 0.7, ease: 'out' },
      { n: 'Pausa abajo', dur: 400, de: 'fondo', a: 'fondo', act: [1, 1], sec: 0.7 },
      { n: 'Subida', dur: 700, de: 'fondo', a: 'media', act: [1, 0.9], sec: 0.7, ease: 'in' },
      { n: 'Subida', dur: 700, de: 'media', a: 'arriba', act: [0.9, 0.6], sec: 0.7, ease: 'out' },
      { n: 'Pausa arriba', dur: 700, de: 'arriba', a: 'arriba', act: [0.5, 0.5], sec: 0.7 },
    ],
    musculos: { primario: ['quadriceps'], secundario: ['glutes', 'lower-back'] },
    fases3: ['arriba', 'media', 'fondo'], sigue: 'cadera', flecha: [-48, 0],
    etiquetas: { primario: 'Cuádriceps', secundario: 'Glúteos, erectores (aductores: no se ven de lado)' },
    alt: 'Animación de sentadilla con barra, vista lateral: la persona de pie, con la barra sobre la espalda alta, baja flexionando rodillas y caderas hasta dejar los muslos paralelos al suelo y vuelve a subir. Se ilumina el cuádriceps; ayudan los glúteos y la zona lumbar.',
  },
  curl: {
    nombre: 'Curl con mancuernas', patron: 'T16 curl de codo', ejercicio: 'Dumbbell curl',
    ancla: ['tobillo', 150], props: [{ tipo: 'mancuerna', en: 'mano' }],
    poses: {
      abajo: { t: 0, S: 5, E: 5, H: 0, K: 0 },
      medio: { t: 0, S: 8, E: 85, H: 0, K: 0 },
      arriba: { t: 0, S: 12, E: 140, H: 0, K: 0 },
    },
    ciclo: [
      { n: 'Subida', dur: 700, de: 'abajo', a: 'medio', act: [0.5, 0.85], sec: 0.8, ease: 'in' },
      { n: 'Subida', dur: 700, de: 'medio', a: 'arriba', act: [0.85, 1], sec: 0.8, ease: 'out' },
      { n: 'Pausa arriba', dur: 500, de: 'arriba', a: 'arriba', act: [1, 1], sec: 0.8 },
      { n: 'Bajada', dur: 1900, de: 'arriba', a: 'abajo', act: [1, 0.5], sec: 0.8 },
      { n: 'Pausa abajo', dur: 600, de: 'abajo', a: 'abajo', act: [0.5, 0.5], sec: 0.8 },
    ],
    musculos: { primario: ['biceps'], secundario: ['brachialis', 'forearm-front', 'brachioradialis'] },
    fases3: ['abajo', 'medio', 'arriba'], sigue: 'mano', flecha: [38, 0],
    etiquetas: { primario: 'Bíceps', secundario: 'Braquial, braquiorradial, antebrazo' },
    alt: 'Animación de curl de bíceps con mancuernas, vista lateral: la persona, de pie, con los codos pegados al cuerpo, sube las mancuernas doblando los codos hasta los hombros y las baja con control. Se ilumina el bíceps; ayudan el braquial y el antebrazo.',
  },
};
/*DATOS-FIN*/

export { EJEMPLOS };
