// Rig lateral de la figura de Buffalo Gym («Brasa», v2): personaje de proporciones llenas, cámara por plantilla y equipo con volumen.
// Sin dependencias; válido en Node (módulo ES) y en el navegador (la maqueta lo incrusta entre los marcadores RIG de inicio y fin, sin `export`).
// Convenciones (detalle en ../figura.md):
//   - Escenario 320 x 320 (1:1); la figura mira a +x; y crece hacia abajo; suelo en y = 300 (unidades de «mundo»).
//   - La cámara (encuadre) escala y traslada el mundo para que la figura y el equipo de la plantilla llenen el escenario.
//   - Ángulo de segmento «desde abajo, hacia delante»: dir(phi) = (sen phi, cos phi). 0 = hacia el suelo, 90 = horizontal hacia delante, 180 = hacia arriba.
//   - t (tronco): inclinación de cadera a hombro desde la vertical; + hacia delante, - hacia atrás (tumbado de espaldas con la cabeza a la izquierda = -90).
//   - c (cabeza): flexión del cuello respecto del tronco. S (hombro): flexión del brazo respecto del tronco (0 = colgando hacia la cadera, 180 = junto a la oreja).
//   - E (codo): flexión. g = -1 pliega el codo hacia atrás (húmero rotado hacia fuera). r: factor de proyección del brazo (codos fuera del plano).
//   - H (cadera): flexión del muslo respecto del tronco. K (rodilla): flexión. P: orientación absoluta del pie, + puntas arriba.
//   - Pose plana: { t, c?, S, E, r?, g?, H, K, P? } y, para el lado lejano si difiere, S2, E2, r2, H2, K2, P2.

/*RIG-INICIO*/
const ESCENARIO = { w: 320, h: 320, suelo: 300, margen: 16, util: 288, llenado: 265 };
const L = {
  torso: 60, cuello: 64, cabeza: 40, cabezaR: 20, brazo: 44, antebrazo: 38, manoOff: 12, muslo: 60, pierna: 58,
  pieAtras: 6, pieAdelante: 26, pieNormal: 7,
  wTorso: 34, wCuello: 12, wBrazo: 17, wAnte: 15, wMano: 15, wMuslo: 26, wPierna: 20, wPie: 14, pelvisR: 18, contorno: 6,
};
const LEJANO = [-9, -7]; // desplazamiento del lado lejano (da profundidad)
const LIMITES = { t: [-115, 140], c: [-30, 45], S: [-60, 180], E: [0, 150], H: [-30, 135], K: [0, 150], A: [-50, 30], rho: [0.4, 1] };
const SUELO_TOBILLO = ESCENARIO.suelo - (L.pieNormal + L.wPie / 2 + L.contorno / 2); // tobillo con el pie plano apoyado: 283
const BARRA = { lejos: [-21, -16.6], cerca: [12, 9.6], r: 26, rx: 7, tubo: 8 };
const MANCUERNA = { lejos: [-9, -8], cerca: [8, 7], r: 16, rx: 6, tubo: 7 };

const rad = (d) => (d * Math.PI) / 180;
const dir = (phi) => [Math.sin(rad(phi)), Math.cos(rad(phi))];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const mul = (a, k) => [a[0] * k, a[1] * k];
const f = (n) => String(Math.round(n * 100) / 100);
const P = (p) => `${f(p[0])} ${f(p[1])}`;
const anclaDe = (ej) => ({ punto: ej.ancla[0], x: ej.ancla[1], y: SUELO_TOBILLO });

function brazoFK(sh, psi, b) {
  const rho = b.r ?? 1, g = b.g ?? 1;
  const fua = -psi + b.S, ffa = fua + g * b.E;
  const el = add(sh, mul(dir(fua), L.brazo * rho));
  const wr = add(el, mul(dir(ffa), L.antebrazo * rho));
  return { fua, ffa, sh, el, wr, hd: add(wr, mul(dir(ffa), L.manoOff)), rho };
}
function piernaFK(hip, psi, q) {
  const fth = -psi + q.H, fsh = fth - q.K, th = q.P ?? 0;
  const kn = add(hip, mul(dir(fth), L.muslo)), an = add(kn, mul(dir(fsh), L.pierna));
  const fd = [Math.cos(rad(th)), -Math.sin(rad(th))], nd = [Math.sin(rad(th)), Math.cos(rad(th))];
  return {
    fth, fsh, hip, kn, an, th,
    talon: add(add(an, mul(fd, -L.pieAtras)), mul(nd, L.pieNormal)),
    dedo: add(add(an, mul(fd, L.pieAdelante)), mul(nd, L.pieNormal)),
  };
}

// an = { punto: 'cadera'|'hombro'|'tobillo'|'muneca'|'mano', x, y }: el punto del lado cercano que queda fijo en el mundo.
function resolver(p, an) {
  const psi = p.t, c = p.c ?? 0;
  const ut = [Math.sin(rad(psi)), -Math.cos(rad(psi))], vt = [Math.cos(rad(psi)), Math.sin(rad(psi))];
  const un = [Math.sin(rad(psi + c)), -Math.cos(rad(psi + c))], vn = [Math.cos(rad(psi + c)), Math.sin(rad(psi + c))];
  const hip = [0, 0], sh = mul(ut, L.torso), nb = mul(ut, L.cuello);
  const bn = { S: p.S, E: p.E, r: p.r, g: p.g }, bl = { S: p.S2 ?? p.S, E: p.E2 ?? p.E, r: p.r2 ?? p.r, g: p.g };
  const qn = { H: p.H, K: p.K, P: p.P }, ql = { H: p.H2 ?? p.H, K: p.K2 ?? p.K, P: p.P2 ?? p.P };
  const j = {
    psi, ut, vt, un, vn, hip, sh, nb, t1: mul(ut, 14), t2: mul(ut, 50), cab: add(nb, mul(un, L.cabeza)),
    n: { b: brazoFK(sh, psi, bn), p: piernaFK(hip, psi, qn) },
    l: { b: brazoFK(sh, psi, bl), p: piernaFK(hip, psi, ql) },
  };
  const ref = { cadera: j.hip, hombro: j.sh, tobillo: j.n.p.an, muneca: j.n.b.wr, mano: j.n.b.hd }[an.punto];
  const d = [an.x - ref[0], an.y - ref[1]];
  for (const k of ['hip', 'sh', 'nb', 't1', 't2', 'cab']) j[k] = add(j[k], d);
  for (const lado of ['n', 'l']) {
    const o = lado === 'l' ? LEJANO : [0, 0];
    for (const k of ['sh', 'el', 'wr', 'hd']) j[lado].b[k] = add(add(j[lado].b[k], d), o);
    for (const k of ['hip', 'kn', 'an', 'talon', 'dedo']) j[lado].p[k] = add(add(j[lado].p[k], d), o);
  }
  return j;
}

// Ángulos derivados (los que se documentan y se comparan con LIMITES). A = dorsiflexión del tobillo.
function derivados(p) {
  const j = resolver(p, { punto: 'cadera', x: 0, y: 0 });
  return { t: p.t, c: p.c ?? 0, S: p.S, E: p.E, H: p.H, K: p.K, A: (p.P ?? 0) - j.n.p.fsh, rho: p.r ?? 1 };
}
function fueraDeLimites(p) {
  const d = derivados(p), fuera = [];
  for (const [k, [lo, hi]] of Object.entries(LIMITES)) if (d[k] < lo - 1e-9 || d[k] > hi + 1e-9) fuera.push(`${k}=${f(d[k])} fuera de [${lo}, ${hi}]`);
  return fuera;
}
// Punto más bajo del pie cercano, con su contorno (contacto con el suelo).
function sueloPie(j) { return Math.max(j.n.p.talon[1], j.n.p.dedo[1]) + L.wPie / 2 + L.contorno / 2; }

// Músculos como formas de huso: [segmento, u0, u1, v, semiancho]. u a lo largo del segmento desde su articulación proximal; v > 0 = cara anterior.
// Segmentos: t tronco (desde la cadera), a brazo, f antebrazo, m muslo, p pierna. Caben dentro del grosor del segmento.
const ZONAS = {
  'pectoral-upper': ['t', 42, 62, 9, 8], 'pectoral-lower': ['t', 28, 48, 10, 7],
  'abs-upper': ['t', 24, 42, 10, 6], 'abs-lower': ['t', 6, 26, 9, 6], obliques: ['t', 16, 40, 0, 7],
  'lower-back': ['t', 4, 28, -11, 5], lats: ['t', 20, 52, -9, 7],
  'trapezius-upper': ['t', 50, 68, -9, 6], 'trapezius-mid': ['t', 34, 56, -11, 5],
  glutes: ['t', -4, 16, -12, 8], 'glute-medius': ['t', 4, 18, -8, 6], 'hip-front': ['t', 0, 14, 12, 6],
  'deltoid-front': ['a', 0, 22, 3, 6], 'deltoid-side': ['a', 0, 22, 0, 6.5], 'deltoid-rear': ['a', 0, 22, -3, 6],
  biceps: ['a', 10, 36, 3.5, 5.5], triceps: ['a', 10, 36, -3.5, 5.5], brachialis: ['a', 26, 42, 4, 3.5],
  'forearm-front': ['f', 4, 30, 3, 5], 'forearm-back': ['f', 4, 30, -3, 5], brachioradialis: ['f', 2, 22, 3.5, 4],
  quadriceps: ['m', 8, 54, 4, 8.5], hamstrings: ['m', 8, 54, -4, 8.5],
  calves: ['p', 8, 42, -3.5, 7], soleus: ['p', 22, 48, -3, 5], tibialis: ['p', 10, 46, 4, 4.5],
};
function huso(u0, u1, v, h) {
  const a = u0 + (u1 - u0) * 0.28, b = u0 + (u1 - u0) * 0.72, k = h * 1.33;
  return `M${f(u0)} ${f(v)}C${f(a)} ${f(v + k)} ${f(b)} ${f(v + k)} ${f(u1)} ${f(v)}C${f(b)} ${f(v - k)} ${f(a)} ${f(v - k)} ${f(u0)} ${f(v)}Z`;
}
// Matriz SVG [a b c d e f] del marco (u, v) de cada segmento: u va por el eje del segmento y v hacia su cara anterior.
function marco(j, seg) {
  if (seg === 't') return [...j.ut, ...j.vt, ...j.hip];
  const n = j.n;
  const m = { a: [n.b.sh, n.b.fua, n.b.rho], f: [n.b.el, n.b.ffa, n.b.rho], m: [n.p.hip, n.p.fth, 1], p: [n.p.kn, n.p.fsh, 1] }[seg];
  const s = Math.sin(rad(m[1])), c = Math.cos(rad(m[1]));
  return [s * m[2], c * m[2], c, -s, m[0][0], m[0][1]];
}
function zona(j, region, clase, a, uid) {
  const z = ZONAS[region];
  if (!z) return '';
  const relleno = clase === 'm2' ? ` fill="url(#h-${uid})"` : '';
  return `<path class="${clase}"${relleno} data-region="${region}" d="${huso(z[1], z[2], z[3], z[4])}" transform="matrix(${marco(j, z[0]).map(f).join(' ')})" fill-opacity="${f(a)}"/>`;
}

// Equipo. en: 'mano' o {u, v} en el marco del tronco (desde la cadera). Barra y mancuerna se ven en perspectiva oblicua: el eje va en profundidad.
function centro(j, en) { return en === 'mano' ? j.n.b.hd : add(add(j.hip, mul(j.ut, en.u)), mul(j.vt, en.v)); }
function bancoGeo(pr, j) { return { y: j.hip[1] + L.pelvisR + L.contorno / 2, x0: j.hip[0] + pr.a, x1: j.hip[0] + pr.b }; }
const seg = (a, b, w, cls) => `<path class="${cls}" stroke-width="${f(w)}" d="M${P(a)}L${P(b)}"/>`;
function pesa(c, k) {
  const a = add(c, mul(k.lejos, 1.18)), b = add(c, mul(k.cerca, 1.18)), pl = add(c, k.lejos), pc = add(c, k.cerca);
  const disco = (p) => `<ellipse class="pr" cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(k.rx)}" ry="${f(k.r)}"/><ellipse class="pm" cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(k.rx * 0.45)}" ry="${f(k.r * 0.28)}"/>`;
  return { atras: `${seg(a, b, k.tubo + L.contorno, 'ol')}${seg(a, b, k.tubo, 'tm')}${disco(pl)}`, frente: disco(pc) };
}
function prop(pr, j) {
  if (pr.tipo === 'barra') return pesa(centro(j, pr.en), BARRA);
  if (pr.tipo === 'mancuerna') return pesa(centro(j, pr.en), MANCUERNA);
  if (pr.tipo === 'banco') { // pad con patas, con su lado lejano detrás para dar volumen
    const { y, x0, x1 } = bancoGeo(pr, j), suelo = ESCENARIO.suelo;
    const patas = (o, cls) => [x0 + 16, x1 - 22].map((x) => `<rect class="${cls}" x="${f(x - 4.5 + o[0])}" y="${f(y + 10 + o[1])}" width="9" height="${f(suelo + o[1] - y - 10)}" rx="2"/>`).join('');
    const pad = (o, cls) => `<rect class="${cls}" x="${f(x0 + o[0])}" y="${f(y + o[1])}" width="${f(x1 - x0)}" height="16" rx="8"/>`;
    return { atras: `${patas(LEJANO, 'pf')}${pad(LEJANO, 'pf')}${patas([0, 0], 'pm')}${pad([0, 0], 'pd')}`, frente: '' };
  }
  return { atras: '', frente: '' };
}
// Extremos del equipo para la cámara: [x, y, margen].
function extProp(pr, j) {
  if (pr.tipo === 'banco') { const { y, x0, x1 } = bancoGeo(pr, j); return [[x0 - 9, y - 7, 2], [x1, y + 16, 2], [x0, ESCENARIO.suelo, 0]]; }
  const c = centro(j, pr.en), k = pr.tipo === 'barra' ? BARRA : MANCUERNA;
  return [add(c, mul(k.lejos, 1.18)), add(c, mul(k.cerca, 1.18))].map((p) => [p[0], p[1], k.r + 3]);
}

const partesBrazo = (b) => [[b.sh, b.el, L.wBrazo], [b.el, b.wr, L.wAnte], [b.wr, b.hd, L.wMano]];
const partesPierna = (q) => [[q.hip, q.kn, L.wMuslo], [q.kn, q.an, L.wPierna], [q.talon, q.dedo, L.wPie]];
function trazos(partes, circulos = []) { // contornos primero y rellenos después: la unión no deja costuras internas
  const cir = (cls, d) => circulos.map(([c, r]) => `<circle class="${cls}" cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r + d)}"/>`).join('');
  return partes.map(([a, b, w]) => seg(a, b, w + L.contorno, 'ol')).join('') + cir('oc', L.contorno / 2)
    + partes.map(([a, b, w]) => seg(a, b, w, 'cf')).join('') + cir('cc', 0);
}
const puntoDe = (j, que) => ({ mano: j.n.b.hd, cadera: j.hip, rodilla: j.n.p.kn }[que]);
// Flecha discreta de a a b (puntos del mundo): asta y cabeza abierta.
function flecha(a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, u = [dx / len, dy / len], n = [-u[1], u[0]];
  const s = add(a, mul(u, len * 0.08)), e = add(a, mul(u, len * 0.92));
  const h1 = add(add(e, mul(u, -12)), mul(n, 7)), h2 = add(add(e, mul(u, -12)), mul(n, -7));
  return `<path class="fl" d="M${P(s)}L${P(e)}"/><path class="fl" d="M${P(h1)}L${P(e)}L${P(h2)}"/>`;
}
// Segmento de la flecha entre dos poses de una plantilla: sigue un punto del cuerpo y lo desplaza ej.flecha para no tapar la figura.
function flechaEntre(ej, idA, idB) {
  const an = anclaDe(ej), a = puntoDe(resolver(ej.poses[idA], an), ej.sigue), b = puntoDe(resolver(ej.poses[idB], an), ej.sigue);
  return [add(a, ej.flecha), add(b, ej.flecha)];
}

// Cámara de la plantilla: caja de todas sus poses, su equipo, las flechas y el suelo; escala para llenar el escenario y asienta el suelo.
function encuadre(ej) {
  const an = anclaDe(ej), fig = [], extra = [];
  for (const p of Object.values(ej.poses)) {
    const j = resolver(p, an);
    fig.push([...j.cab, L.cabezaR + 3], [...j.hip, L.pelvisR + 3], [...j.t2, 20]);
    for (const lado of ['n', 'l']) {
      for (const k of ['sh', 'el', 'wr', 'hd']) fig.push([...j[lado].b[k], 12]);
      for (const k of ['kn', 'an']) fig.push([...j[lado].p[k], 15]);
      for (const k of ['talon', 'dedo']) fig.push([...j[lado].p[k], 11]);
    }
    for (const pr of ej.props) fig.push(...extProp(pr, j));
  }
  const ids = ej.fases3;
  ids.forEach((id, i) => extra.push(...flechaEntre(ej, id, ids[(i + 1) % ids.length]).map((q) => [q[0], q[1], 9])));
  const caja = (pts) => pts.reduce((c, [x, y, m]) => [Math.min(c[0], x - m), Math.min(c[1], y - m), Math.max(c[2], x + m), Math.max(c[3], y + m)], [1e9, 1e9, -1e9, -1e9]);
  const cf = caja([...fig, [fig[0][0], ESCENARIO.suelo, 0]]), c = caja([...fig, ...extra, [fig[0][0], ESCENARIO.suelo + 2, 0]]);
  const s = Math.min(1.4, Math.max(1, ESCENARIO.llenado / Math.max(c[2] - c[0], c[3] - c[1])));
  const alto = ((cf[3] - cf[1]) * s) / ESCENARIO.util, ancho = ((cf[2] - cf[0]) * s) / ESCENARIO.util;
  return { s, tx: ESCENARIO.w / 2 - (s * (c[0] + c[2])) / 2, ty: ESCENARIO.h - ESCENARIO.margen - s * c[3], alto, ancho, grosorMin: Math.min(L.wBrazo, L.wAnte, L.wMano, L.wMuslo, L.wPierna, L.wPie) * s };
}

// estados: { region: ['primary'|'secondary', actividad 0..1] }; o = { ancla, props, cam, uid, flecha? } -> { defs, cuerpo }
function escena(pose, estados, o) {
  const uid = o.uid ?? 'a', cam = o.cam, suelo = ESCENARIO.suelo;
  const j = resolver(pose, o.ancla);
  const props = o.props.map((pr) => prop(pr, j));
  const zonas = (segs) => Object.entries(estados).filter(([r]) => ZONAS[r] && segs.includes(ZONAS[r][0]))
    .map(([r, [k, a]]) => zona(j, r, k === 'primary' ? 'm1' : 'm2', a, uid)).join('');
  const g = (cls, html) => `<g class="${cls}">${html}</g>`;
  const nariz = add(add(j.cab, mul(j.vn, L.cabezaR - 1)), mul(j.un, -2)), ojo = add(add(j.cab, mul(j.vn, 9)), mul(j.un, 4));
  const n = j.n;
  const art = [[n.b.sh, 8], [n.b.el, 6.5], [n.b.wr, 5.5], [n.p.hip, 8], [n.p.kn, 7.5], [n.p.an, 6]]
    .map(([p, r]) => `<circle class="jt" cx="${f(p[0])}" cy="${f(p[1])}" r="${r}"/>`).join('');
  const x1 = (12 - cam.tx) / cam.s, x2 = (308 - cam.tx) / cam.s;
  const cuerpo = [
    `<line class="sl" x1="${f(x1)}" y1="${suelo}" x2="${f(x2)}" y2="${suelo}"/>`,
    props.map((p) => p.atras).join(''),
    g('bf', trazos(partesBrazo(j.l.b))), g('bf', trazos(partesPierna(j.l.p))),
    g('bt', trazos([[j.t1, j.t2, L.wTorso], [j.nb, add(j.nb, mul(j.un, 26)), L.wCuello]], [[j.hip, L.pelvisR]])),
    g('bn', trazos([], [[j.cab, L.cabezaR], [nariz, 5.5]]) + `<circle class="ey" cx="${f(ojo[0])}" cy="${f(ojo[1])}" r="2.8"/>`),
    g('bn', trazos(partesPierna(n.p))),
    zonas(['t', 'm', 'p']),
    g('bn', trazos(partesBrazo(n.b))),
    zonas(['a', 'f']),
    art,
    props.map((p) => p.frente).join(''),
    o.flecha ? flecha(o.flecha[0], o.flecha[1]) : '',
  ].join('\n');
  return { defs: HATCH(uid), cuerpo: `<g transform="translate(${f(cam.tx)} ${f(cam.ty)}) scale(${f(cam.s)})">${cuerpo}</g>` };
}

// Tokens --an-*: el componente solo lee estas variables; los valores de respaldo son los del tema claro y, con prefers-color-scheme, los del oscuro.
const ESTILO = `.an{--_ink:var(--an-ink,#000000);--_halo:var(--an-halo,#FFFFFF);--_near:var(--an-near,#877A6E);--_torso:var(--an-torso,#66594F);--_far:var(--an-far,#473C34);--_plate:var(--an-plate,#5C6670);--_pad:var(--an-pad,#6B7782);--_metal:var(--an-metal,#7B8791);--_line:var(--an-line,#857568);--_pri:var(--an-primary,#E8590C);--_sec:var(--an-secondary,#E8590C);--_arrow:var(--an-arrow,#1A1412)}
@media (prefers-color-scheme:dark){.an{--_ink:var(--an-ink,#000000);--_halo:var(--an-halo,#FFFFFF);--_near:var(--an-near,#9E9083);--_torso:var(--an-torso,#877A6E);--_far:var(--an-far,#7A6D61);--_plate:var(--an-plate,#6E7A86);--_pad:var(--an-pad,#8793A0);--_metal:var(--an-metal,#AEBAC4);--_line:var(--an-line,#8A7A6E);--_pri:var(--an-primary,#F26A21);--_sec:var(--an-secondary,#F26A21);--_arrow:var(--an-arrow,#F6F1E8)}}
.an .ol{fill:none;stroke:var(--_ink);stroke-linecap:round;stroke-linejoin:round}
.an .cf{fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round}
.an .tm{fill:none;stroke:var(--_metal);stroke-linecap:round}
.an .oc{fill:var(--_ink)}.an .cc{fill:currentColor}.an .ey{fill:var(--_ink)}
.an .bn{color:var(--_near)}.an .bt{color:var(--_torso)}.an .bf{color:var(--_far)}
.an .jt{fill:var(--_near);stroke:var(--_ink);stroke-width:2.4}
.an .pr,.an .pd,.an .pm,.an .pf{stroke:var(--_ink);stroke-width:3;stroke-linejoin:round}
.an .pr{fill:var(--_plate)}.an .pd{fill:var(--_pad)}.an .pm{fill:var(--_metal)}.an .pf{fill:var(--_far)}
.an .sl{stroke:var(--_line);stroke-width:3;stroke-linecap:round}
.an .m1{fill:var(--_pri);stroke:var(--_halo);stroke-width:3;stroke-linejoin:round}
.an .m2{stroke:var(--_halo);stroke-width:2.4;stroke-dasharray:5 3}
.an .ph{fill:var(--_sec)}
.an .fl{fill:none;stroke:var(--_arrow);stroke-width:3.5;stroke-linecap:round;stroke-linejoin:round}
@media (forced-colors:active){.an .ol,.an .pr,.an .pd,.an .pm,.an .pf,.an .sl,.an .jt{stroke:CanvasText}.an .oc,.an .ey{fill:CanvasText}.an .bn,.an .bt,.an .bf{color:Canvas}.an .pr,.an .pd,.an .pm,.an .pf,.an .jt{fill:Canvas}.an .tm{stroke:GrayText}.an .m1{fill:Highlight;stroke:CanvasText}.an .m2{stroke:Highlight}.an .ph{fill:Highlight}.an .fl{stroke:CanvasText}}`;
function HATCH(uid) { return `<pattern id="h-${uid}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect class="ph" width="3.6" height="8"/></pattern>`; }

// Animación. ej = { poses: {id: pose}, ciclo: [{n, dur, de, a, act: [a0, a1], sec?}], musculos: {primario: [region], secundario: [region]} }
const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
function lerpObj(a, b, u) {
  if (typeof a === 'number') return a + (b - a) * u;
  if (a && typeof a === 'object') { const r = {}; for (const k of Object.keys(a)) r[k] = k in b ? lerpObj(a[k], b[k], u) : a[k]; return r; }
  return a;
}
function duracion(ciclo) { return ciclo.reduce((s, x) => s + x.dur, 0); }
function enInstante(ej, ms) {
  const total = duracion(ej.ciclo);
  let t = ((ms % total) + total) % total, idx = 0;
  while (t >= ej.ciclo[idx].dur) { t -= ej.ciclo[idx].dur; idx++; }
  const ph = ej.ciclo[idx], u = ph.dur ? t / ph.dur : 0;
  const k = ph.ease === 'in' ? u * u : ph.ease === 'out' ? 1 - (1 - u) * (1 - u) : ph.ease === 'lin' ? u : ease(u);
  const pose = ph.de === ph.a ? ej.poses[ph.de] : lerpObj(ej.poses[ph.de], ej.poses[ph.a], k);
  const act = ph.act[0] + (ph.act[1] - ph.act[0]) * u;
  const estados = {};
  for (const r of ej.musculos.primario) estados[r] = ['primary', act];
  for (const r of ej.musculos.secundario) if (!(r in estados)) estados[r] = ['secondary', Math.min(1, act * (ph.sec ?? 1))];
  return { pose, estados, fase: ph, idx, u };
}
/*RIG-FIN*/

export { ESCENARIO, L, LEJANO, LIMITES, ZONAS, ESTILO, HATCH, SUELO_TOBILLO, anclaDe, resolver, derivados, fueraDeLimites, sueloPie, encuadre, flechaEntre, escena, ease, lerpObj, duracion, enInstante };
