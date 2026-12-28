// 47. The lamp is drying it.
// A drop of pond water under a microscope. The lamp that lets you see it is
// the thing that dries it up. Nothing here is data: the organisms are real
// kinds drawn from general knowledge, at roughly their real sizes, and every
// individual is invented.
'use strict';
(() => {
const TAU = Math.PI * 2;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const hyp = Math.hypot;
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.15;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (id) => document.getElementById(id);

const cv = $('c'), cx = cv.getContext('2d');
const panel = $('panel'), wheel = $('wheel'), lampEl = $('lamp'), pipEl = $('pip'), nextEl = $('next');
const digits = [...$('count').children], live = $('live'), slideEl = $('slideno');
const objBtns = [...document.querySelectorAll('.obj')];

// ---------- the instrument ----------
const R0 = 2400;                    // radius of the fresh drop, in micrometres
const FIELD = [4500, 1800, 450];    // width of the view at each objective
const BRIGHT = [1, 0.9, 0.72];     // higher powers pass less light
const DOF = [1, 3, 7];              // and have a shallower depth of field
const BAR = [1000, 500, 100];
const sh = [rnd(TAU), rnd(TAU), rnd(TAU)];
const shape = (t) => 1 + 0.07 * Math.sin(2 * t + sh[0]) + 0.05 * Math.sin(3 * t + sh[1]) + 0.03 * Math.sin(5 * t + sh[2]);

let store = {};
try { store = JSON.parse(localStorage.getItem('l47') || '{}') || {}; } catch (e) { store = {}; }
const save = () => { try { localStorage.setItem('l47', JSON.stringify(store)); } catch (e) {} };
if (!store.slide) store.slide = 1;

const S = { a: 1, L: 0.3, T: 0, focus: 0.6, obj: 1, vx: 0, vy: 0, drops: 3, dry: false, t: 0,
  swap: 0, rip: 1, taps: [], R: R0, thick: 1, dryT: 0, joltCool: 0 };

let bact, algae, eug, para, didi, amo, vort, roti, tard, daph, diat, fila, detr, bub, husks, dots, rings, specks, cryst, tips, nutrient, lastRing, uid = 1;

const edgeAt = (x, y) => S.R * shape(Math.atan2(y, x));
const inWater = (x, y, m = 0) => hyp(x, y) < edgeAt(x, y) - m;
function spot(rmax, rmin = 0) { const t = rnd(TAU), r = Math.sqrt(rnd(rmin * rmin, rmax * rmax)); return [Math.cos(t) * r * shape(t), Math.sin(t) * r * shape(t)]; }

function mk(kind, x, y, s, o) { return Object.assign({ id: uid++, kind, x, y, s, a: rnd(TAU), z: rnd(0.12, 0.9), ph: rnd(TAU), ix: 0, iy: 0, dead: 0 }, o); }
const mkBact = (x, y) => mk('bact', x, y, rnd(2.5, 5));
const mkAlga = (x, y) => mk('alga', x, y, rnd(5, 8));
const mkEug = (x, y) => mk('eug', x, y, rnd(55, 75), { meta: 0 });
const mkPara = (x, y) => mk('para', x, y, rnd(170, 240), { en: rnd(0, 8), st: 'fwd', tm: 0, green: 0, cv: rnd(TAU) });
const mkDidi = (x, y) => mk('didi', x, y, rnd(100, 125), { st: 'hunt', tm: 0, full: 0, meals: 0, hungry: 0, prey: null });

function newSlide() {
  S.a = 1; S.T = 0; S.drops = 3; S.dry = false; S.dryT = 0; S.R = R0; S.thick = 1; S.rip = 1;
  bact = []; algae = []; eug = []; para = []; didi = []; amo = []; vort = []; roti = []; diat = []; fila = []; detr = []; bub = [];
  husks = []; dots = []; rings = []; specks = []; cryst = []; tips = []; nutrient = 0; lastRing = 1;
  for (let i = 0; i < 3; i++) sh[i] = rnd(TAU);

  // detritus, and one clump of moss with somebody in it
  for (let i = 0; i < 9; i++) {
    const [x, y] = spot(R0 * 0.85, 300), lumps = [];
    const n = 5 + (rnd(6) | 0), s = rnd(120, 260);
    for (let j = 0; j < n; j++) lumps.push([gauss() * s * 0.6, gauss() * s * 0.6, rnd(0.25, 0.6) * s, rnd(0.12, 0.3)]);
    detr.push(mk('detr', x, y, s, { lumps, z: rnd(0.1, 0.45), moss: false }));
  }
  {
    const t = rnd(TAU), x = Math.cos(t) * 620, y = Math.sin(t) * 620, lumps = [], leaves = [];
    for (let j = 0; j < 7; j++) lumps.push([gauss() * 150, gauss() * 150, rnd(70, 150), rnd(0.12, 0.25)]);
    for (let j = 0; j < 30; j++) { const st = (j / 30) * TAU * 3; leaves.push([Math.cos(st) * (70 + j * 8), Math.sin(st) * (70 + j * 8), st + rnd(-0.6, 0.6), rnd(40, 70)]); }
    const m = mk('detr', x, y, 330, { lumps, leaves, z: 0.16, moss: true });
    detr.push(m);
    tard = mk('tard', x + 60, y - 40, 300, { z: 0.36, u: 0, home: m, tx: x, ty: y, legs: rnd(TAU) });
  }
  for (let i = 0; i < 3; i++) { const [x, y] = spot(R0 * 0.8, 500); bub.push(mk('bub', x, y, rnd(110, 260), { z: 0.95 })); }

  // bell animalcules on stalks, in colonies on the detritus
  for (let c = 0; c < 4; c++) {
    const d = detr[c], base = rnd(TAU);
    for (let j = 0; j < 4 + (c === 0 ? 2 : 0); j++) {
      const ang = base + (j - 2) * 0.42 + rnd(-0.1, 0.1);
      vort.push(mk('vort', d.x + Math.cos(ang) * d.s * 0.55, d.y + Math.sin(ang) * d.s * 0.55, rnd(58, 76),
        { ang, len: rnd(170, 260), ext: 1, wait: 0, z: d.z + rnd(-0.03, 0.03), next: rnd(6, 20), bx: 0, by: 0 }));
    }
  }
  for (let i = 0; i < 26; i++) { const [x, y] = spot(R0 * 0.93); diat.push(mk('diat', x, y, rnd(55, 110), { z: rnd(0.02, 0.3), glide: i < 4 ? rnd(4, 9) : 0, wet: true })); }
  for (let i = 0; i < 3; i++) {
    let [x, y] = spot(R0 * 0.6); let a = rnd(TAU); const cells = [], curl = rnd(-0.05, 0.05), w = rnd(34, 42);
    for (let j = 0; j < 15; j++) { cells.push({ x, y, a, wet: true }); x += Math.cos(a) * 112; y += Math.sin(a) * 112; a += curl + rnd(-0.03, 0.03); }
    fila.push(mk('fila', cells[7].x, cells[7].y, 900, { cells, w, z: rnd(0.3, 0.7) }));
  }
  for (let i = 0; i < 3; i++) { const [x, y] = spot(R0 * 0.7, 300); amo.push(mk('amo', x, y, rnd(170, 230), { z: 0.04, dir: rnd(TAU), vac: [] })); }
  for (let i = 0; i < 3; i++) { const [x, y] = spot(R0 * 0.8); roti.push(mk('roti', x, y, rnd(230, 280), { gut: 0.3 })); }
  { const [x, y] = spot(R0 * 0.5, 200); daph = mk('daph', x, y, 1350, { z: 0.5, v: 0, hop: 0, hp: 0, beat: 1, st: 'alive', gut: 0.4, tm: 0 }); }
  for (let i = 0; i < 300; i++) { const d = i < 110 ? detr[i % detr.length] : null; const [x, y] = d ? [d.x + gauss() * 220, d.y + gauss() * 220] : spot(R0 * 0.95); if (inWater(x, y, 10)) bact.push(mkBact(x, y)); }
  for (let i = 0; i < 110; i++) { const [x, y] = spot(R0 * 0.95); algae.push(mkAlga(x, y)); }
  for (let i = 0; i < 26; i++) { const [x, y] = spot(R0 * 0.9); eug.push(mkEug(x, y)); }
  for (let i = 0; i < 22; i++) { const [x, y] = spot(R0 * 0.9); para.push(mkPara(x, y)); }
  for (let i = 0; i < 2; i++) { const [x, y] = spot(R0 * 0.8); didi.push(mkDidi(x, y)); }
  // salt and silt that will be left on the glass wherever the water has been
  for (let i = 0; i < 900; i++) { const [x, y] = spot(R0 * 1.02); specks.push([x, y, rnd(1.5, 5), hyp(x, y) / shape(Math.atan2(y, x))]); }

  const v0 = vort[0];
  S.vx = v0.x + Math.cos(v0.ang) * 200; S.vy = v0.y + Math.sin(v0.ang) * 200;
  S.focus = clamp(v0.z + 0.3, 0, 1.1);
  slideEl.textContent = 'slide ' + store.slide;
  nextEl.hidden = true;
  syncUI();
}

// ---------- food lookup ----------
const GC = 160, GD = 42, GO = -GC * GD / 2;
const gridB = Array.from({ length: GD * GD }, () => []), gridA = Array.from({ length: GD * GD }, () => []);
function fillGrid(grid, list) {
  for (const c of grid) c.length = 0;
  for (const e of list) { const i = ((e.x - GO) / GC) | 0, j = ((e.y - GO) / GC) | 0; if (i >= 0 && j >= 0 && i < GD && j < GD) grid[j * GD + i].push(e); }
}
function near(grid, x, y, r, fn) {
  const i0 = Math.max(0, ((x - r - GO) / GC) | 0), i1 = Math.min(GD - 1, ((x + r - GO) / GC) | 0);
  const j0 = Math.max(0, ((y - r - GO) / GC) | 0), j1 = Math.min(GD - 1, ((y + r - GO) / GC) | 0);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const c = grid[j * GD + i];
    for (let n = 0; n < c.length; n++) { const e = c[n]; if (e.dead) continue; const dx = e.x - x, dy = e.y - y, d2 = dx * dx + dy * dy; if (d2 < r * r) fn(e, d2, dx, dy); }
  }
}

// ---------- living and dying ----------
function husk(e, burst) {
  if (husks.length > 420) husks.shift();
  husks.push({ id: e.id, kind: e.kind, x: e.x, y: e.y, a: e.a, s: e.s * (e.full ? 1.2 : 1), born: S.t, burst, u: e.u, cells: null });
  nutrient += e.s * 0.15;
}
function kill(e, burst = true) { if (e.dead) return; e.dead = 1; husk(e, burst); }
function dot(e, c) { if (dots.length > 1400) dots.shift(); dots.push([e.x, e.y, e.s, c]); }

function edgeHit(e, m) {
  const r = hyp(e.x, e.y); if (r < 1e-6) return false;
  const ed = Math.max(4, edgeAt(e.x, e.y) - m);
  if (r > ed) { e.x *= ed / r; e.y *= ed / r; return true; }
  return false;
}
function bump(e, rad) {
  let hit = false;
  for (const o of bub) { const dx = e.x - o.x, dy = e.y - o.y, d = hyp(dx, dy), m = o.s + rad; if (d < m && d > 0.01) { e.x = o.x + dx / d * m; e.y = o.y + dy / d * m; hit = true; } }
  for (const o of detr) { const dx = e.x - o.x, dy = e.y - o.y, d = hyp(dx, dy), m = o.s * 0.6 + rad; if (d < m && d > 0.01) { e.x = o.x + dx / d * m; e.y = o.y + dy / d * m; hit = true; } }
  return hit;
}
function push(e, dt) { if (e.ix || e.iy) { e.x += e.ix * dt; e.y += e.iy * dt; const f = Math.exp(-3 * dt); e.ix *= f; e.iy *= f; if (Math.abs(e.ix) + Math.abs(e.iy) < 1) e.ix = e.iy = 0; } }
function lightAt(x, y) { const fr = FIELD[S.obj] * 0.55; return hyp(x - S.vx, y - S.vy) < fr ? S.L : S.L * 0.3; }

function jolt(x, y, rad) {
  for (const v of vort) if (hyp(v.bx - x, v.by - y) < rad) { v.ext = 0.06; v.wait = rnd(0.5, 1.4); }
  for (const p of para) if (p.st === 'fwd' && hyp(p.x - x, p.y - y) < rad) { p.st = 'back'; p.tm = rnd(0.25, 0.5); }
  for (const e of eug) if (hyp(e.x - x, e.y - y) < rad) e.meta = 1;
  for (const r of roti) if (hyp(r.x - x, r.y - y) < rad) r.shy = 1.5;
  if (daph && daph.st === 'alive' && hyp(daph.x - x, daph.y - y) < rad + 600) { daph.v = 420; daph.a += rnd(-1, 1); }
}

function step(dt) {
  S.t += dt;
  const sp = (1 + 0.6 * S.T) * (reduce ? 0.55 : 1);
  S.T += (S.L - S.T) * 0.03 * dt;
  if (!S.dry) {
    S.a -= (0.04 + 0.62 * S.L + 0.34 * S.T) / 210 * dt;
    if (S.a <= 0.004) dryOut();
  } else S.dryT += dt;
  S.R = S.dry ? 0 : R0 * Math.sqrt(Math.max(S.a, 0));
  S.thick = clamp(Math.sqrt(Math.max(S.a, 0)) * 1.05, 0.06, 1);
  if (!S.dry && S.a < lastRing - nextGap) { lastRing = S.a; nextGap = rnd(0.03, 0.11); rings.push([S.R, rnd(0.12, 0.34), rnd(TAU)]); }
  S.joltCool -= dt;
  const stress = (S.a < 0.12 ? (0.12 - S.a) / 0.12 : 0) + Math.max(0, S.T - 0.9) * 0.15;
  const dying = (k) => stress > 0 && Math.random() < stress * k * dt;

  fillGrid(gridB, bact); fillGrid(gridA, algae);

  // bacteria
  for (const b of bact) {
    b.x += gauss() * 26 * Math.sqrt(dt) * sp; b.y += gauss() * 26 * Math.sqrt(dt) * sp; b.a += gauss() * 0.4; push(b, dt);
    if (!inWater(b.x, b.y, 2)) b.dead = 1;
  }
  if (!S.dry) {
    const cap = 120 + 420 * S.a + nutrient;
    let births = (bact.length + 6) * 0.06 * (1 - bact.length / cap) * dt * sp + (nutrient > 1 ? 0.6 * dt : 0);
    nutrient *= Math.exp(-0.01 * dt);
    while (births > 0 && bact.length < 900) {
      if (Math.random() < births) {
        const src = husks.length && Math.random() < 0.5 ? husks[(rnd(husks.length)) | 0] : bact[(rnd(bact.length)) | 0];
        if (src) { const x = src.x + gauss() * 30, y = src.y + gauss() * 30; if (inWater(x, y, 6)) bact.push(mkBact(x, y)); }
      }
      births--;
    }
  }
  // algae: they divide in the light, which is wherever you are looking
  const capA = 420 * Math.max(S.a, 0.05);
  for (let i = algae.length - 1; i >= 0; i--) {
    const g = algae[i];
    g.x += gauss() * 9 * Math.sqrt(dt) + Math.cos(g.a) * 5 * dt; g.y += gauss() * 9 * Math.sqrt(dt) + Math.sin(g.a) * 5 * dt; g.a += gauss() * 0.3; push(g, dt);
    if (!inWater(g.x, g.y, 3)) { g.dead = 1; dot(g, 0); continue; }
    if (Math.random() < 0.1 * lightAt(g.x, g.y) * (1 - algae.length / capA) * dt) algae.push(mkAlga(g.x + gauss() * 10, g.y + gauss() * 10));
  }
  // euglena: toward a moderate light, away from a fierce one
  for (let i = eug.length - 1; i >= 0; i--) {
    const e = eug[i]; if (e.dead) continue;
    const dx = S.vx - e.x, dy = S.vy - e.y, d = hyp(dx, dy), fr = FIELD[S.obj] * 0.5;
    let want = null;
    if (S.L > 0.86 && d < fr * 1.1) want = Math.atan2(-dy, -dx);
    else if (S.L > 0.18 && S.L <= 0.86 && d > fr * 0.45) want = Math.atan2(dy, dx);
    if (want !== null) { let da = want - e.a; da = Math.atan2(Math.sin(da), Math.cos(da)); e.a += clamp(da, -1, 1) * 0.7 * dt; }
    e.a += Math.sin(S.t * 4 + e.ph) * 0.9 * dt + gauss() * 0.15 * dt;
    e.meta = Math.max(stress, e.meta - dt * 0.6);
    const v = 55 * sp * (1 - 0.8 * Math.min(1, e.meta));
    e.x += Math.cos(e.a) * v * dt; e.y += Math.sin(e.a) * v * dt; push(e, dt);
    if (edgeHit(e, 20) || bump(e, 12)) e.a += Math.PI * rnd(0.6, 1.1);
    if (dying(0.2)) { kill(e); continue; }
    if (eug.length < 70 * Math.max(S.a, 0.2) && Math.random() < 0.012 * lightAt(e.x, e.y) * dt) eug.push(mkEug(e.x + 20, e.y));
  }
  // paramecia
  for (let i = para.length - 1; i >= 0; i--) {
    const p = para[i]; if (p.dead) continue;
    p.cv += dt * 1.4 * sp; push(p, dt);
    if (p.st === 'caught') { p.a += Math.sin(S.t * 22 + p.ph) * 9 * dt; continue; }
    if (p.st === 'div') { p.tm -= dt; if (p.tm <= 0) { p.st = 'fwd'; p.s *= 0.72; p.en = 3; const q = mkPara(p.x - Math.cos(p.a) * p.s * 0.5, p.y - Math.sin(p.a) * p.s * 0.5); q.s = p.s; q.a = p.a + Math.PI * 0.2; q.z = p.z; q.en = 3; para.push(q); p.x += Math.cos(p.a) * p.s * 0.5; p.y += Math.sin(p.a) * p.s * 0.5; } continue; }
    if (p.s < 200) p.s += 1.2 * dt;
    let v = 240 * sp;
    if (p.st === 'back') { v = -170 * sp; p.tm -= dt; if (p.tm <= 0) { p.st = 'fwd'; p.a += rnd(0.5, 1.9) * (Math.random() < 0.5 ? -1 : 1); } }
    p.a += (Math.sin(S.t * 2.3 + p.ph) * 0.5 + gauss() * 0.3) * dt;
    p.x += Math.cos(p.a) * v * dt; p.y += Math.sin(p.a) * v * dt;
    if ((edgeHit(p, p.s * 0.4) || bump(p, p.s * 0.3)) && p.st === 'fwd') { p.st = 'back'; p.tm = rnd(0.25, 0.6); }
    p.eatT = (p.eatT || 0) - dt; let ate = p.eatT > 0 ? 2 : 0;
    const mx = p.x + Math.cos(p.a + 0.6) * p.s * 0.18, my = p.y + Math.sin(p.a + 0.6) * p.s * 0.18;
    near(gridB, mx, my, 34, (b) => { if (ate < 1) { b.dead = 1; ate++; p.en += 1.6; } });
    near(gridA, mx, my, 30, (g) => { if (ate < 2) { g.dead = 1; ate++; p.en += 2.5; p.green = Math.min(1, p.green + 0.25); } });
    if (ate && p.eatT <= 0) p.eatT = 0.5;
    p.en -= 0.03 * dt * sp; p.green = Math.max(0, p.green - 0.01 * dt);
    if (p.en > 16 && para.length < 64 * Math.max(S.a, 0.25)) { p.st = 'div'; p.tm = 3.5; p.s *= 1.3; }
    if (p.en < -14 || dying(0.22)) kill(p);
  }
  // didinium, which eats paramecia whole
  for (let i = didi.length - 1; i >= 0; i--) {
    const d = didi[i]; if (d.dead) continue; push(d, dt);
    d.full = Math.max(0, d.full - dt / 14);
    if (d.st === 'cyst') { if (dying(0.1)) kill(d, false); continue; }
    if (d.st === 'eat') {
      d.tm -= dt; const q = d.prey;
      if (q && !q.dead) { q.x = d.x + Math.cos(d.a) * (d.s * 0.5 + q.s * 0.45 * Math.max(0, d.tm / 3)); q.y = d.y + Math.sin(d.a) * (d.s * 0.5 + q.s * 0.45 * Math.max(0, d.tm / 3)); q.eaten = 1 - Math.max(0, d.tm / 3); }
      if (d.tm <= 0) { if (q) q.dead = 1; d.prey = null; d.st = 'hunt'; d.full = 1; d.meals++; d.hungry = 0;
        if (d.meals >= 3 && didi.length < 5) { d.meals = 0; const n = mkDidi(d.x + 40, d.y); n.z = d.z; didi.push(n); } }
      continue;
    }
    d.hungry += dt;
    if (d.hungry > 150) { d.st = 'cyst'; continue; }
    const v = (d.full > 0.3 ? 120 : 300) * sp;
    d.a += (Math.sin(S.t * 3.1 + d.ph) * 1.2 + gauss() * 0.5) * dt;
    d.x += Math.cos(d.a) * v * dt; d.y += Math.sin(d.a) * v * dt;
    if (edgeHit(d, d.s * 0.5) || bump(d, d.s * 0.4)) d.a += rnd(1.5, 3);
    d.cool = Math.max(0, (d.cool || 0) - dt);
    if (d.full < 0.3 && d.cool <= 0) for (const q of para) {
      if (q.dead || q.st === 'caught' || q.st === 'div') continue;
      if (hyp(q.x - d.x, q.y - d.y) < d.s * 0.5 + q.s * 0.3) { if (Math.random() > 0.4) { d.cool = 2.5; q.st = 'back'; q.tm = 0.5; d.a += rnd(1, 2); break; } q.st = 'caught'; d.st = 'eat'; d.tm = 3; d.prey = q; d.a = Math.atan2(q.y - d.y, q.x - d.x); d.z = q.z; break; }
    }
    if (dying(0.22)) { if (d.prey) d.prey.st = 'fwd'; kill(d); }
  }
  // amoebae, on the glass
  for (const m of amo) {
    if (m.dead) continue;
    m.dir += gauss() * 0.25 * dt + Math.sin(S.t * 0.13 + m.ph) * 0.1 * dt;
    m.x += Math.cos(m.dir) * 11 * sp * dt; m.y += Math.sin(m.dir) * 11 * sp * dt;
    if (edgeHit(m, m.s * 0.9) || bump(m, m.s * 0.2)) m.dir += 1.2 * dt * 6;
    if (Math.random() < 1.2 * dt) {
      const take = (e, c) => { if (m.vac.length < 9 && Math.random() < 0.5) { e.dead = 1; m.vac.push([rnd(TAU), rnd(0.1, 0.55), c, S.t]); } };
      near(gridA, m.x, m.y, m.s * 0.7, (e) => take(e, 1)); near(gridB, m.x, m.y, m.s * 0.7, (e) => take(e, 0));
    }
    if (m.vac.length && S.t - m.vac[0][3] > 40) m.vac.shift();
    for (const p of para) if (p.st === 'fwd' && hyp(p.x - m.x, p.y - m.y) < m.s * 0.8) { p.st = 'back'; p.tm = 0.4; }
    if (!inWater(m.x, m.y, 0) || dying(0.1)) kill(m, false);
  }
  // vorticella
  for (const v of vort) {
    if (v.dead) continue;
    v.next -= dt; if (v.next <= 0) { v.next = rnd(7, 24); v.ext = 0.06; v.wait = rnd(0.4, 1); }
    if (v.wait > 0) v.wait -= dt; else v.ext = Math.min(1, v.ext + dt * (0.22 + 0.5 * v.ext));
    const sway = Math.sin(S.t * 0.7 + v.ph) * 0.12 * v.ext, a = v.ang + sway, L = 26 + v.len * v.ext;
    v.bx = v.x + Math.cos(a) * L; v.by = v.y + Math.sin(a) * L; v.ba = a;
    if (v.ext > 0.9) {
      const mx = v.bx + Math.cos(a) * v.s * 0.6, my = v.by + Math.sin(a) * v.s * 0.6;
      near(gridB, mx, my, 120, (b, d2, dx, dy) => { const d = Math.sqrt(d2) + 0.01; if (d < 16) { b.dead = 1; return; } const pull = 38 * dt; b.x -= dx / d * pull + dy / d * pull * 0.8; b.y -= dy / d * pull - dx / d * pull * 0.8; });
    }
    if (!inWater(v.x, v.y, 0) || !inWater(v.bx, v.by, 0) || dying(0.12)) { const h = { id: v.id, kind: 'vort', x: v.bx, y: v.by, a: v.ba, s: v.s }; v.dead = 1; husk(h, true); }
  }
  // rotifers
  for (const r of roti) {
    if (r.dead) continue; push(r, dt);
    r.shy = Math.max(0, (r.shy || 0) - dt);
    r.a += (Math.sin(S.t * 0.9 + r.ph) * 0.5 + gauss() * 0.2) * dt;
    const v = (r.shy > 0 ? 0 : 42) * sp;
    r.x += Math.cos(r.a) * v * dt; r.y += Math.sin(r.a) * v * dt;
    if (edgeHit(r, r.s * 0.5) || bump(r, r.s * 0.3)) r.a += rnd(1.5, 3);
    if (r.shy <= 0) near(gridA, r.x + Math.cos(r.a) * r.s * 0.5, r.y + Math.sin(r.a) * r.s * 0.5, 55, (g) => { if (Math.random() < 0.3) { g.dead = 1; r.gut = Math.min(1, r.gut + 0.12); } });
    r.gut = Math.max(0.1, r.gut - 0.004 * dt);
    if (dying(0.18)) kill(r, false);
  }
  // the water flea, far too big for this
  if (daph && !daph.dead) {
    const d = daph; d.hp += TAU * (2.6 + 3.6 * S.T) * d.beat * dt;
    if (d.st === 'alive') {
      d.hop -= dt * sp; if (d.hop <= 0) { d.hop = rnd(0.45, 0.9); d.v = 300; d.a += gauss() * 0.5; }
      d.v *= Math.exp(-3.2 * dt); d.x += Math.cos(d.a) * d.v * dt; d.y += Math.sin(d.a) * d.v * dt;
      if (edgeHit(d, d.s * 0.45)) d.a = Math.atan2(-d.y, -d.x) + rnd(-0.8, 0.8);
      near(gridA, d.x + Math.cos(d.a) * 250, d.y + Math.sin(d.a) * 250, 330, (g) => { if (Math.random() < 0.07 * dt) { g.dead = 1; d.gut = Math.min(1, d.gut + 0.03); } });
      d.gut = Math.max(0.15, d.gut - 0.003 * dt);
      if (S.a < 0.24) { d.st = 'dying'; say('The water flea has stopped swimming.'); }
    } else { d.beat = Math.max(0, d.beat - dt / 11); if (d.beat <= 0 && d.st !== 'gone') { d.st = 'gone'; d.dead = 1; husk(d, false); } }
  }
  // diatoms and filaments just sit there
  for (const d of diat) { if (d.glide) { d.x += Math.cos(d.a) * d.glide * dt; d.y += Math.sin(d.a) * d.glide * dt; if (Math.sin(S.t * 0.2 + d.ph) > 0.98) d.a += Math.PI; } d.wet = inWater(d.x, d.y); }
  for (const f of fila) for (const c of f.cells) if (c.wet && !inWater(c.x, c.y)) c.wet = false;
  for (const b of bub) if (b.s < 330) b.s += 0.5 * S.L * dt * (S.dry ? 0 : 1);
  // the water bear
  if (tard) {
    const t = tard, wet = !S.dry && inWater(t.x, t.y, 30) && S.a > 0.05;
    if (wet) t.u = Math.max(0, t.u - dt / 9); else t.u = Math.min(1, t.u + dt / 5);
    if (t.u < 0.2) {
      if (hyp(t.tx - t.x, t.ty - t.y) < 30 || Math.random() < 0.05 * dt) { t.tx = t.home.x + gauss() * 260; t.ty = t.home.y + gauss() * 260; }
      let da = Math.atan2(t.ty - t.y, t.tx - t.x) - t.a; da = Math.atan2(Math.sin(da), Math.cos(da));
      t.a += clamp(da, -1, 1) * 0.5 * dt; const v = 16 * sp * (1 - t.u * 5);
      t.x += Math.cos(t.a) * v * dt; t.y += Math.sin(t.a) * v * dt; t.legs += dt * 3 * sp;
    }
  }
  // salt
  if (S.a < 0.1 && cryst.length < 2600) {
    if (tips.length < 10 && cryst.length < 2200 && Math.random() < 0.8 * dt) { const [x, y] = spot(760); if (!inWater(x, y, -10) || S.dry) for (let q = 0; q < 4; q++) tips.push([x, y, q * TAU / 4 + rnd(TAU), 0, rnd(18, 34)]); }
    let n = Math.ceil(46 * dt * (1 + tips.length * 0.2));
    while (n-- > 0 && tips.length) {
      const k = (rnd(tips.length)) | 0, tp = tips[k], nx = tp[0] + Math.cos(tp[2]) * 11, ny = tp[1] + Math.sin(tp[2]) * 11;
      if (!S.dry && inWater(nx, ny, -6)) continue;
      cryst.push([tp[0], tp[1], nx, ny, 4.5 - tp[3]]); tp[0] = nx; tp[1] = ny; tp[4]--;
      if (tp[3] < 3 && Math.random() < 0.42) tips.push([nx, ny, tp[2] + (Math.random() < 0.5 ? 1 : -1) * TAU / 6, tp[3] + 1, tp[4] * 0.55]);
      if (tp[4] <= 0) tips.splice(k, 1);
    }
  }

  compact();
}
function compact() {
  const f = (l) => { let j = 0; for (let i = 0; i < l.length; i++) if (!l[i].dead) l[j++] = l[i]; l.length = j; };
  f(bact); f(algae); f(eug); f(para); f(didi); f(amo); f(vort); f(roti);
}
function dryOut() {
  for (const l of [eug, para, didi, amo, roti]) for (const e of l) kill(e, false);
  for (const v of vort) if (!v.dead) { v.dead = 1; husk({ id: v.id, kind: 'vort', x: v.bx, y: v.by, a: v.ba, s: v.s }, false); }
  for (const g of algae) { g.dead = 1; dot(g, 0); }
  for (const b of bact) b.dead = 1;
  if (daph && !daph.dead) { daph.dead = 1; husk(daph, false); }
  for (const d of diat) d.wet = false;
  for (const f of fila) for (const c of f.cells) c.wet = false;
  S.a = 0; S.dry = true; S.dryT = 0; compact();
  say('The drop has dried. Nothing is moving.');
}
function addDrop() {
  if (S.drops <= 0) return;
  S.drops--; const was = S.dry;
  S.a = Math.min(1.08, S.a + 0.3); S.dry = false; S.R = R0 * Math.sqrt(S.a); lastRing = S.a;
  rings = rings.filter((r) => r[0] > S.R); cryst = cryst.filter((c) => !inWater(c[0], c[1])); tips = [];
  S.rip = 0;
  const imp = (l, k) => { for (const e of l) { const d = hyp(e.x, e.y) + 1, f = k * Math.exp(-d / 900); e.ix += e.x / d * f; e.iy += e.y / d * f; } };
  imp(bact, 700); imp(algae, 700); imp(eug, 500); imp(para, 400); imp(didi, 400); imp(roti, 200);
  jolt(0, 0, 9000);
  if (was) {
    // what comes back from a dried slide: spores, a few cysts, and one other thing
    for (let i = 0; i < 70; i++) { const h = husks[(rnd(husks.length)) | 0]; const [x, y] = h ? [h.x + gauss() * 40, h.y + gauss() * 40] : spot(S.R * 0.8); if (inWater(x, y, 6)) bact.push(mkBact(x, y)); }
    for (let i = 0; i < 7; i++) { const [x, y] = spot(S.R * 0.8); algae.push(mkAlga(x, y)); }
    nutrient = 260; say('Water. Most of it stays where it is.');
  } else {
    for (let i = 0; i < 70; i++) { const [x, y] = spot(500); bact.push(mkBact(x, y)); }
    for (let i = 0; i < 26; i++) { const [x, y] = spot(500); algae.push(mkAlga(x, y)); }
    for (let i = 0; i < 5; i++) { const [x, y] = spot(400); para.push(mkPara(x, y)); }
    { const [x, y] = spot(400); didi.push(mkDidi(x, y)); }
    say('A drop of water. ' + S.drops + ' left in the pipette.');
  }
  syncUI();
}

// ---------- drawing ----------
const INK = 'rgba(38,50,46,.8)';
let W = 0, H = 0, dpr = 1, FX = 0, FY = 0, FR = 100;
const BS = [1, 0.5, 0.34, 0.2, 0.11, 0.06, 0.035], BA = [1, 0.95, 0.84, 0.7, 0.54, 0.4, 0.28];
const bins = BS.map((s, i) => ({ s, list: [], can: i ? document.createElement('canvas') : null, ctx: null }));
const mid = document.createElement('canvas'), mctx = mid.getContext('2d');
bins[0].ctx = cx; for (let i = 1; i < bins.length; i++) bins[i].ctx = bins[i].can.getContext('2d');

function layout() {
  dpr = Math.min(window.devicePixelRatio || 1, innerWidth < 700 ? 2 : 1.5);
  W = cv.width = Math.round(innerWidth * dpr); H = cv.height = Math.round(innerHeight * dpr);
  const pr = panel.getBoundingClientRect(), portrait = pr.width > innerWidth * 0.8;
  const aw = portrait ? innerWidth : pr.left, ah = portrait ? pr.top : innerHeight;
  FR = Math.max(50, Math.min(aw, ah) / 2 - 8) * dpr; FX = aw / 2 * dpr; FY = ah / 2 * dpr;
  for (let i = 1; i < bins.length; i++) { const n = Math.ceil(2 * FR * bins[i].s) + 2; bins[i].can.width = bins[i].can.height = n; }
  mid.width = mid.height = (Math.ceil(2 * FR * BS[4]) + 2) * 3;
}

function circle(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); }
function blob(c, n, fn) { c.beginPath(); for (let i = 0; i < n; i++) { const p = fn(i / n * TAU, i); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); } c.closePath(); }
function hrand(seed) { let s = (seed * 2654435761) >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

function drawPara(c, e, pk) {
  const l = e.s, w = l * 0.15, px = l * pk, t = S.t;
  const pin = e.st === 'div' ? 1 - e.tm / 3.5 : 0, shrink = e.eaten ? 1 - e.eaten * 0.7 : 1;
  const f = (a) => { const xx = Math.cos(a) * l / 2; let yy = Math.sin(a) * w * (1 - 0.22 * Math.cos(a)); if (pin) yy *= 1 - 0.75 * pin * Math.exp(-((xx / (l * 0.1)) ** 2)); return [xx * shrink, yy]; };
  const n = px > 60 ? 30 : 12;
  blob(c, n, f); c.fillStyle = 'rgba(150,172,150,.3)'; c.fill();
  if (px < 14) return;
  c.strokeStyle = INK; c.lineWidth = Math.max(1 / pk, 1.6); c.stroke();
  if (px < 46) return;
  c.fillStyle = 'rgba(80,96,110,.34)'; c.beginPath(); c.ellipse(-l * 0.04, w * 0.1, l * 0.13, w * 0.42, 0.2, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(50,60,60,.5)'; c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(l * 0.34, -w * 0.5); c.quadraticCurveTo(l * 0.1, -w * 0.1, -l * 0.02, w * 0.55); c.stroke();
  for (let i = 0; i < 2; i++) { const r = w * 0.34 * (0.25 + 0.75 * ((e.cv / TAU + i * 0.5) % 1)); circle(c, i ? -l * 0.3 : l * 0.26, -w * 0.25, r); c.stroke(); }
  if (px > 90) {
    const rr = hrand(e.id);
    for (let i = 0; i < 6; i++) { c.fillStyle = i / 6 < e.green ? 'rgba(60,140,50,.5)' : 'rgba(120,105,70,.32)'; circle(c, (rr() - 0.5) * l * 0.6, (rr() - 0.5) * w, w * (0.1 + rr() * 0.12)); c.fill(); }
    c.strokeStyle = 'rgba(40,52,48,.5)'; c.lineWidth = Math.max(1 / pk, 0.8); c.beginPath();
    const m = 46;
    for (let i = 0; i < m; i++) { const a = i / m * TAU, p = f(a), q = f(a + 0.02), nx = q[1] - p[1], ny = -(q[0] - p[0]), nl = hyp(nx, ny) || 1, wv = Math.sin(t * 18 - i * 0.9) * 0.6, cl = 9; c.moveTo(p[0], p[1]); c.lineTo(p[0] + (nx / nl - wv * ny / nl) * cl, p[1] + (ny / nl + wv * nx / nl) * cl); }
    c.stroke();
  }
}
function drawDidi(c, e, pk) {
  const k = 1 + 0.35 * e.full, l = e.s * k, w = e.s * 0.4 * k, px = l * pk;
  if (e.st === 'cyst') { circle(c, 0, 0, e.s * 0.36); c.fillStyle = 'rgba(150,120,80,.45)'; c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); return; }
  c.beginPath(); c.ellipse(0, 0, l * 0.46, w, 0, 0, TAU); c.fillStyle = 'rgba(176,142,108,.4)'; c.fill();
  c.beginPath(); c.moveTo(l * 0.4, -w * 0.35); c.lineTo(l * 0.62, 0); c.lineTo(l * 0.4, w * 0.35); c.fill();
  if (px < 14) return;
  c.strokeStyle = INK; c.lineWidth = Math.max(1 / pk, 1.4); c.beginPath(); c.ellipse(0, 0, l * 0.46, w, 0, 0, TAU); c.stroke();
  if (px < 40) return;
  c.lineWidth = Math.max(1 / pk, 1); c.beginPath();
  for (const gx of [l * 0.26, -l * 0.08]) { const hw = w * Math.sqrt(1 - (gx / (l * 0.46)) ** 2); c.moveTo(gx, -hw); c.lineTo(gx, hw);
    for (const sgn of [-1, 1]) for (let j = 0; j < 4; j++) { const wv = Math.sin(S.t * 26 + j) * 5; c.moveTo(gx, sgn * hw); c.lineTo(gx - 8 + wv + j * 3, sgn * (hw + 11)); } }
  c.stroke();
  c.strokeStyle = 'rgba(90,70,60,.45)'; c.lineWidth = w * 0.22; c.beginPath(); c.arc(-l * 0.14, 0, w * 0.42, 0.8, 4.6); c.stroke();
}
function drawEug(c, e, pk) {
  const l = e.s, m = Math.min(1, e.meta), px = l * pk, wob = Math.sin(S.t * 3 + e.ph) * m;
  c.beginPath(); c.ellipse(0, 0, l * (0.5 - 0.2 * m), l * (0.13 + 0.14 * m + 0.03 * wob), 0, 0, TAU); c.fillStyle = 'rgba(70,150,48,.6)'; c.fill();
  if (px < 12) return;
  c.fillStyle = 'rgba(205,40,30,.9)'; circle(c, l * (0.34 - 0.14 * m), -l * 0.03, l * 0.045); c.fill();
  if (px < 30) return;
  c.strokeStyle = 'rgba(40,70,40,.6)'; c.lineWidth = Math.max(1 / pk, 0.8); c.beginPath(); c.moveTo(l * 0.5, 0);
  for (let i = 1; i <= 8; i++) c.lineTo(l * 0.5 + i * l * 0.07, Math.sin(S.t * 24 - i * 1.1 + e.ph) * l * 0.05 * (i / 8));
  c.stroke();
}
function drawAmo(c, e, pk) {
  const s = e.s, t = S.t, px = s * pk;
  const rad = (a) => { let d = a - e.dir; d = Math.atan2(Math.sin(d), Math.cos(d)); return s * (0.62 + 0.14 * Math.sin(a * 3 + t * 0.21 + e.ph) + 0.12 * Math.sin(a * 5 - t * 0.33 + e.ph * 2) + 0.09 * Math.sin(a * 2 + t * 0.4) + 0.55 * Math.exp(-d * d * 2.2) * (0.8 + 0.2 * Math.sin(t * 0.5 + e.ph))); };
  c.save(); c.rotate(-e.a);
  const n = 26, pts = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, r = rad(a); pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  c.beginPath(); for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; if (!i) c.moveTo(mx, my); else c.quadraticCurveTo(p[0], p[1], mx, my); }
  { const p = pts[0], q = pts[1]; c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
  c.fillStyle = 'rgba(128,150,172,.22)'; c.fill(); c.strokeStyle = 'rgba(50,64,76,.6)'; c.lineWidth = Math.max(1 / pk, 1.6); c.stroke();
  if (px > 40) {
    const rr = hrand(e.id), dx = Math.cos(e.dir), dy = Math.sin(e.dir);
    c.fillStyle = 'rgba(70,84,96,.4)';
    for (let i = 0; i < 26; i++) { const a = rr() * TAU, r = rr() * s * 0.42, fl = ((t * 0.05 + rr()) % 1) * s * 0.5; circle(c, Math.cos(a) * r + dx * fl, Math.sin(a) * r + dy * fl, 2.2 + rr() * 2.5); c.fill(); }
    c.fillStyle = 'rgba(80,90,120,.32)'; circle(c, -dx * s * 0.12, -dy * s * 0.12, s * 0.13); c.fill();
    c.strokeStyle = 'rgba(50,64,76,.5)'; circle(c, dy * s * 0.25, -dx * s * 0.25, s * 0.1 * (0.2 + 0.8 * ((t * 0.12 + e.ph) % 1))); c.stroke();
    for (const v of e.vac) { const age = (t - v[3]) / 40; c.fillStyle = v[2] ? `rgba(60,140,50,${0.6 * (1 - age)})` : `rgba(110,90,60,${0.45 * (1 - age)})`; circle(c, Math.cos(v[0]) * v[1] * s, Math.sin(v[0]) * v[1] * s, v[2] ? 9 : 5); c.fill(); c.strokeStyle = 'rgba(50,64,76,.35)'; circle(c, Math.cos(v[0]) * v[1] * s, Math.sin(v[0]) * v[1] * s, v[2] ? 14 : 9); c.stroke(); }
  }
  c.restore();
}
function drawVort(c, e, pk) {
  // drawn in world space from its foot
  const a = e.ba === undefined ? e.ang : e.ba, L = 26 + e.len * e.ext, px = e.s * pk, ca = Math.cos(a), sa = Math.sin(a);
  c.strokeStyle = 'rgba(60,70,50,.65)'; c.lineWidth = Math.max(1 / pk, 2.2); c.beginPath(); c.moveTo(e.x, e.y);
  const coil = 1 - e.ext, n = 26;
  for (let i = 1; i <= n; i++) { const u = i / n, off = Math.sin(u * 30 * coil + u * 2.5) * (3 + 15 * coil) * Math.sin(u * Math.PI); c.lineTo(e.x + ca * L * u - sa * off, e.y + sa * L * u + ca * off); }
  c.stroke();
  c.save(); c.translate(e.bx, e.by); c.rotate(a);
  const s = e.s, shut = clamp(1 - e.ext * 1.6, 0, 1);
  c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(s * 0.1, -s * 0.55, s * 0.7, -s * (0.42 - 0.1 * shut), s * 0.95, -s * (0.5 - 0.32 * shut));
  c.lineTo(s * 0.95, s * (0.5 - 0.32 * shut)); c.bezierCurveTo(s * 0.7, s * (0.42 - 0.1 * shut), s * 0.1, s * 0.55, 0, 0);
  c.fillStyle = 'rgba(150,165,118,.34)'; c.fill();
  if (px > 10) { c.strokeStyle = INK; c.lineWidth = Math.max(1 / pk, 1.5); c.stroke(); }
  if (px > 30) {
    c.strokeStyle = 'rgba(70,80,90,.45)'; c.lineWidth = s * 0.09; c.beginPath(); c.arc(s * 0.45, 0, s * 0.2, 1, 5); c.stroke();
    if (!shut) { c.strokeStyle = 'rgba(40,52,48,.55)'; c.lineWidth = Math.max(1 / pk, 0.9); c.beginPath(); for (let i = 0; i < 11; i++) { const y = (i / 10 - 0.5) * s, wv = Math.sin(S.t * 22 + i * 1.3) * 5; c.moveTo(s * 0.95, y); c.lineTo(s * 1.12, y + wv); } c.stroke(); }
  }
  c.restore();
}
function drawRoti(c, e, pk) {
  const tel = e.shy > 0 ? 0.62 : 0.9 + 0.1 * Math.sin(S.t * 1.3 + e.ph), s = e.s * tel, w = e.s * 0.17 / Math.sqrt(tel), px = s * pk;
  blob(c, 22, (a) => { const cxx = Math.cos(a), x = cxx * s * 0.42; const taper = cxx < 0 ? 1 - 0.5 * cxx * cxx : 1 - 0.15 * cxx * cxx; return [x, Math.sin(a) * w * taper]; });
  c.fillStyle = 'rgba(172,160,138,.32)'; c.fill();
  if (px < 14) return;
  c.strokeStyle = INK; c.lineWidth = Math.max(1 / pk, 1.4); c.stroke();
  c.beginPath(); c.moveTo(-s * 0.4, -w * 0.3); c.lineTo(-s * 0.62, -w * 0.25); c.moveTo(-s * 0.4, w * 0.3); c.lineTo(-s * 0.62, w * 0.25); c.stroke();
  if (px < 40) return;
  c.fillStyle = `rgba(70,140,50,${0.25 + 0.4 * e.gut})`; c.beginPath(); c.ellipse(-s * 0.05, 0, s * 0.16, w * 0.55, 0, 0, TAU); c.fill();
  const jaw = 0.3 + 0.3 * Math.sin(S.t * 11 + e.ph);
  c.strokeStyle = 'rgba(60,40,30,.7)'; c.lineWidth = 2.2; c.beginPath(); c.arc(s * 0.22, -w * 0.12, w * 0.3, jaw, jaw + 2); c.stroke(); c.beginPath(); c.arc(s * 0.22, w * 0.12, w * 0.3, -jaw - 2, -jaw); c.stroke();
  if (e.shy > 0) return;
  c.strokeStyle = 'rgba(40,52,48,.6)'; c.lineWidth = Math.max(1 / pk, 1);
  for (const sg of [-1, 1]) { const ox = s * 0.44, oy = sg * w * 0.62, r = w * 0.55; circle(c, ox, oy, r); c.stroke(); c.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + S.t * 7 * sg; c.moveTo(ox + Math.cos(a) * r, oy + Math.sin(a) * r); c.lineTo(ox + Math.cos(a + 0.4) * r * 1.45, oy + Math.sin(a + 0.4) * r * 1.45); } c.stroke(); }
}
function drawTard(c, e, pk) {
  const u = e.u, s = e.s, px = s * pk, sq = 1 - 0.56 * u, fat = 1 + 0.16 * u, ws = (1 - u) * Math.sin(e.legs) * 0.04;
  const col = `rgba(${lerp(178, 176, u) | 0},${lerp(128, 104, u) | 0},${lerp(104, 36, u) | 0},${lerp(0.56, 0.66, u)})`;
  const seg = [[-0.36, 0.165], [-0.14, 0.19], [0.08, 0.18], [0.28, 0.15], [0.43, 0.105]];
  c.fillStyle = col;
  if (px > 26 && u < 0.98) {
    c.strokeStyle = `rgba(170,132,96,${0.75 * (1 - u)})`; c.lineWidth = s * 0.07; c.lineCap = 'round'; c.beginPath();
    for (let i = 0; i < 4; i++) for (const sg of [-1, 1]) {
      const bx = seg[i][0] * s * sq, by = sg * seg[i][1] * s * 0.8, sw = Math.sin(e.legs + i * 1.6 + (sg > 0 ? Math.PI : 0)) * 0.5 * (1 - u), la = (i === 0 ? 2.5 : 1.57) * sg + sw * sg, ll = s * 0.09 * (1 - u);
      const ex = bx + Math.cos(la) * ll, ey = by + Math.sin(la) * ll; c.moveTo(bx, by); c.lineTo(ex, ey);
    }
    c.stroke(); c.lineCap = 'butt';
    if (px > 80) { c.strokeStyle = 'rgba(60,40,30,.7)'; c.lineWidth = Math.max(1 / pk, 1); c.beginPath();
      for (let i = 0; i < 4; i++) for (const sg of [-1, 1]) { const bx = seg[i][0] * s * sq, by = sg * seg[i][1] * s * 0.8, sw = Math.sin(e.legs + i * 1.6 + (sg > 0 ? Math.PI : 0)) * 0.5 * (1 - u), la = (i === 0 ? 2.5 : 1.57) * sg + sw * sg, ll = s * 0.115 * (1 - u), ex = bx + Math.cos(la) * ll, ey = by + Math.sin(la) * ll;
        for (let k = -1; k <= 1; k++) { c.moveTo(ex, ey); c.lineTo(ex + Math.cos(la + k * 0.6) * 9, ey + Math.sin(la + k * 0.6) * 9); } }
      c.stroke(); }
  }
  for (let i = 0; i < 5; i++) { const g = seg[i]; c.beginPath(); c.ellipse(g[0] * s * sq, Math.sin(e.legs * 0.5 + i) * ws * s, g[1] * s * (0.92 + 0.3 * u * (i === 4 ? 0.6 : 0)), g[1] * s * fat, 0, 0, TAU); c.fill(); }
  if (px < 26) return;
  c.strokeStyle = `rgba(80,56,36,${0.3 + 0.55 * u})`; c.lineWidth = Math.max(1 / pk, 1.6);
  c.beginPath(); c.ellipse(0.02 * s * sq, 0, s * (0.52 * sq + 0.04), s * 0.2 * fat, 0, 0, TAU); c.stroke();
  if (u > 0.5) { c.lineWidth = Math.max(1 / pk, 1); c.beginPath(); for (let i = -2; i <= 2; i++) { c.moveTo(i * s * 0.07, -s * 0.19 * fat); c.lineTo(i * s * 0.07, s * 0.19 * fat); } c.globalAlpha = (u - 0.5) * 1.4; c.stroke(); c.globalAlpha = 1; }
  else if (px > 50) { c.fillStyle = 'rgba(20,20,20,.8)'; circle(c, s * 0.45 * sq, -s * 0.045, s * 0.014); c.fill(); circle(c, s * 0.45 * sq, s * 0.045, s * 0.014); c.fill();
    c.strokeStyle = 'rgba(80,56,36,.5)'; c.lineWidth = s * 0.03; c.beginPath(); c.moveTo(s * 0.3 * sq, 0); c.lineTo(-s * 0.3 * sq, 0); c.stroke(); }
}
function daphShape(c, L) {
  c.beginPath(); c.ellipse(-0.08 * L, 0, 0.42 * L, 0.3 * L, 0, 0, TAU); c.moveTo(0.52 * L, 0.05 * L); c.ellipse(0.36 * L, 0.05 * L, 0.16 * L, 0.15 * L, 0, 0, TAU);
}
function drawDaph(c, e, pk) {
  const L = e.s, px = L * pk, t = S.t, alive = e.st === 'alive';
  daphShape(c, L); c.fillStyle = 'rgba(205,186,124,.13)'; c.fill();
  c.strokeStyle = 'rgba(60,56,40,.6)'; c.lineWidth = Math.max(1 / pk, 5); c.stroke();
  c.beginPath(); c.moveTo(-0.49 * L, -0.04 * L); c.lineTo(-0.68 * L, -0.1 * L); c.stroke();
  // gut
  c.strokeStyle = `rgba(${lerp(130, 60, e.gut) | 0},${lerp(110, 130, e.gut) | 0},50,.55)`; c.lineWidth = 0.05 * L; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0.3 * L, 0.1 * L); c.bezierCurveTo(0.1 * L, -0.12 * L, -0.25 * L, -0.1 * L, -0.33 * L, 0.04 * L); c.quadraticCurveTo(-0.35 * L, 0.16 * L, -0.22 * L, 0.2 * L); c.stroke(); c.lineCap = 'butt';
  // eye
  const jx = alive ? Math.sin(t * 13) * 0.004 * L : 0;
  c.fillStyle = 'rgba(12,12,14,.9)'; circle(c, 0.41 * L + jx, 0.06 * L, 0.048 * L); c.fill();
  if (px < 50) return;
  // heart
  const hb = Math.max(0, Math.sin(e.hp)) * (0.15 + 0.85 * Math.min(1, e.beat * 2));
  c.fillStyle = 'rgba(214,120,108,.4)'; c.beginPath(); c.ellipse(0.14 * L, -0.2 * L, 0.05 * L * (1 - 0.3 * hb), 0.038 * L * (1 - 0.22 * hb), 0.3, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(120,50,44,.6)'; c.lineWidth = Math.max(1 / pk, 2.5); c.stroke();
  // eggs
  c.fillStyle = 'rgba(120,130,90,.34)'; c.strokeStyle = 'rgba(60,56,40,.4)';
  for (const p of [[-0.14, -0.2], [-0.25, -0.15], [-0.04, -0.215]]) { circle(c, p[0] * L, p[1] * L, 0.043 * L); c.fill(); c.stroke(); }
  // antennae
  const sw = alive ? Math.max(0, e.v / 300) : 0;
  c.strokeStyle = 'rgba(60,56,40,.65)'; c.lineWidth = Math.max(1 / pk, 0.018 * L);
  for (const sg of [-1, 1]) {
    const a0 = sg * (1.75 - 0.9 * sw) , x1 = 0.3 * L + Math.cos(a0) * 0.24 * L, y1 = sg * 0.05 * L + Math.sin(a0) * 0.24 * L;
    c.beginPath(); c.moveTo(0.3 * L, sg * 0.05 * L); c.lineTo(x1, y1);
    for (const br of [-0.35, 0.35]) { const a1 = a0 + br, x2 = x1 + Math.cos(a1) * 0.22 * L, y2 = y1 + Math.sin(a1) * 0.22 * L; c.moveTo(x1, y1); c.lineTo(x2, y2);
      if (px > 160) for (let k = -1; k <= 1; k++) { c.moveTo(x2, y2); c.lineTo(x2 + Math.cos(a1 + k * 0.5) * 0.12 * L, y2 + Math.sin(a1 + k * 0.5) * 0.12 * L); } }
    c.stroke();
  }
  // filtering legs
  c.lineWidth = Math.max(1 / pk, 0.008 * L); c.strokeStyle = 'rgba(60,56,40,.4)'; c.beginPath();
  const beat = alive ? t * 9 : 0;
  for (let i = 0; i < 5; i++) { const x = (0.14 - i * 0.075) * L, sw2 = Math.sin(beat + i * 0.9) * 0.03 * L; for (let k = 0; k < 4; k++) { c.moveTo(x, 0.06 * L); c.quadraticCurveTo(x - 0.03 * L + sw2, 0.15 * L, x - 0.05 * L + sw2 * 2 + k * 0.012 * L, 0.24 * L); } }
  c.stroke();
}
function drawDiat(c, e, pk, dry) {
  const l = e.s, w = l * 0.16, px = l * pk;
  c.beginPath(); c.moveTo(-l / 2, 0); c.quadraticCurveTo(0, -w * 2, l / 2, 0); c.quadraticCurveTo(0, w * 2, -l / 2, 0);
  c.fillStyle = dry ? 'rgba(150,150,140,.16)' : 'rgba(196,152,46,.46)'; c.fill();
  if (px < 12) return;
  c.strokeStyle = 'rgba(60,50,24,.7)'; c.lineWidth = Math.max(1 / pk, 1.2); c.stroke();
  if (px < 34) return;
  c.lineWidth = Math.max(1 / pk, 0.7); c.beginPath(); c.moveTo(-l * 0.42, 0); c.lineTo(l * 0.42, 0);
  for (let i = -8; i <= 8; i++) { const x = i / 9 * l * 0.5, hh = w * (1 - (i / 9) ** 2) * 0.9; c.moveTo(x, -hh); c.lineTo(x, hh); }
  c.stroke();
}
function drawFila(c, e, pk) {
  const w = e.w, px = w * pk;
  for (const cell of e.cells) {
    if (hyp(cell.x - S.vx, cell.y - S.vy) > FIELD[S.obj] * 0.5 + 150) continue;
    c.save(); c.translate(cell.x, cell.y); c.rotate(cell.a);
    c.fillStyle = cell.wet ? 'rgba(170,200,150,.2)' : 'rgba(150,130,90,.22)'; c.fillRect(0, -w / 2, 112, w);
    if (px > 4) { c.strokeStyle = 'rgba(50,70,44,.6)'; c.lineWidth = Math.max(1 / pk, 1.4); c.strokeRect(0, -w / 2, 112, w); }
    c.strokeStyle = cell.wet ? 'rgba(50,140,40,.62)' : 'rgba(120,100,50,.5)'; c.lineWidth = Math.max(1 / pk, w * 0.2); c.beginPath();
    const n = px > 12 ? 20 : 12, amp = cell.wet ? 0.36 : 0.16;
    for (let i = 0; i <= n; i++) { const u = i / n, x = 4 + u * 104, y = Math.sin(u * TAU * 2.5) * w * amp; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
    c.stroke();
    c.restore();
  }
}
function drawDetr(c, e, pk) {
  for (const l of e.lumps) { c.fillStyle = `rgba(112,82,40,${l[3]})`; circle(c, l[0], l[1], l[2]); c.fill(); }
  if (e.s * pk > 40) { const rr = hrand(e.id); c.fillStyle = 'rgba(50,36,20,.5)'; for (let i = 0; i < 30; i++) { circle(c, (rr() - 0.5) * e.s * 1.6, (rr() - 0.5) * e.s * 1.6, 1.5 + rr() * 5); c.fill(); } }
  if (e.leaves) { const wet = inWater(e.x, e.y); c.fillStyle = wet ? 'rgba(70,130,40,.16)' : 'rgba(120,104,50,.3)'; c.strokeStyle = 'rgba(40,70,30,.45)'; c.lineWidth = Math.max(1 / pk, 1);
    for (const l of e.leaves) { c.beginPath(); c.ellipse(l[0], l[1], l[3], l[3] * 0.3, l[2], 0, TAU); c.fill(); if (e.s * pk > 60) c.stroke(); } }
}
function drawBub(c, e, pk) {
  const r = e.s;
  c.strokeStyle = 'rgba(16,20,22,.8)'; c.lineWidth = r * 0.11; circle(c, 0, 0, r * 0.945); c.stroke();
  c.strokeStyle = 'rgba(16,20,22,.3)'; c.lineWidth = r * 0.03; circle(c, 0, 0, r * 0.8); c.stroke();
}
function drawHusk(c, h, pk) {
  const age = S.t - h.born, s = h.s, px = s * pk;
  if (h.kind === 'daph') { daphShape(c, s); c.fillStyle = 'rgba(150,120,70,.16)'; c.fill(); c.strokeStyle = 'rgba(90,70,40,.5)'; c.lineWidth = Math.max(1 / pk, 5); c.stroke(); c.fillStyle = 'rgba(12,12,14,.75)'; circle(c, 0.41 * s, 0.06 * s, 0.04 * s); c.fill(); return; }
  const rr = hrand(h.id), asp = h.kind === 'para' ? 0.3 : h.kind === 'eug' ? 0.35 : h.kind === 'roti' ? 0.4 : 0.8, R = s * 0.5;
  if (h.burst && age < 1.6) { c.strokeStyle = `rgba(60,70,66,${0.6 * (1 - age / 1.6)})`; c.lineWidth = Math.max(1 / pk, 1.5); c.beginPath(); c.ellipse(0, 0, R * (1 + age * 0.35), R * asp * (1 + age * 0.9), 0, 0, TAU); c.stroke(); }
  const sprd = h.burst ? Math.min(1, age / 1.6) : 0.4;
  blob(c, 14, (a) => { const k = 0.62 + rr() * 0.36; return [Math.cos(a) * R * k * 0.9, Math.sin(a) * R * asp * k]; });
  c.fillStyle = 'rgba(128,100,62,.22)'; c.fill();
  if (px > 10) { c.strokeStyle = 'rgba(96,74,44,.55)'; c.lineWidth = Math.max(1 / pk, 1.2); c.stroke(); }
  if (px > 24) { c.fillStyle = 'rgba(90,70,44,.5)'; for (let i = 0; i < 16; i++) { const a = rr() * TAU, d = rr() * R * (0.4 + 1.1 * sprd); circle(c, Math.cos(a) * d, Math.sin(a) * d * (asp + (1 - asp) * sprd), 1.2 + rr() * 2.6); c.fill(); } }
}

function drawEdge(c, pk) {
  if (S.R < 2) return;
  const fr = FIELD[S.obj] * 0.5, d = hyp(S.vx, S.vy);
  let a0 = 0, a1 = TAU, full = true;
  if (d > fr * 1.5 + 60) { const half = Math.asin(Math.min(1, fr * 1.4 / d)) + 0.02, mid = Math.atan2(S.vy, S.vx); a0 = mid - half; a1 = mid + half; full = false; }
  const n = full ? 160 : 70;
  c.beginPath();
  for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n), r = S.R * shape(a); if (i) c.lineTo(Math.cos(a) * r, Math.sin(a) * r); else c.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  if (!full) { c.lineTo(0, 0); }
  c.closePath();
  c.fillStyle = 'rgba(206,226,190,.55)'; c.fill();
  c.beginPath();
  for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n), r = S.R * shape(a); if (i) c.lineTo(Math.cos(a) * r, Math.sin(a) * r); else c.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  c.strokeStyle = 'rgba(20,30,28,.28)'; c.lineWidth = Math.max(5 / pk, 34); c.stroke();
  c.strokeStyle = 'rgba(14,22,20,.8)'; c.lineWidth = Math.max(1.5 / pk, 7); c.stroke();
}
function drawGround(c, pk) {
  const fr = FIELD[S.obj] * 0.5 + 40, vx = S.vx, vy = S.vy, dv = hyp(vx, vy);
  // tide marks
  for (const r of rings) {
    if (Math.abs(dv - r[0]) > fr + r[0] * 0.16) continue;
    c.strokeStyle = `rgba(110,84,44,${r[1]})`; c.lineWidth = Math.max(1 / pk, 5); c.beginPath();
    let a0 = 0, a1 = TAU, n = 140; if (dv > fr * 1.5) { const half = Math.asin(Math.min(1, fr * 1.4 / dv)), mid = Math.atan2(vy, vx); a0 = mid - half; a1 = mid + half; n = 50; }
    for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n), rr = r[0] * shape(a) + Math.sin(a * 37 + r[2]) * 5; if (i) c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    c.stroke();
  }
  c.fillStyle = 'rgba(96,82,60,.5)';
  for (const s of specks) { if (s[3] < S.R || Math.abs(s[0] - vx) > fr || Math.abs(s[1] - vy) > fr || s[2] * pk < 0.35) continue; c.fillRect(s[0] - s[2] / 2, s[1] - s[2] / 2, s[2], s[2]); }
  for (const d of dots) { if (Math.abs(d[0] - vx) > fr || Math.abs(d[1] - vy) > fr) continue; c.fillStyle = 'rgba(100,112,50,.5)'; circle(c, d[0], d[1], d[2] * 0.8); c.fill(); }
  if (cryst.length) {
    c.strokeStyle = 'rgba(60,76,90,.5)'; c.lineCap = 'square';
    for (let w = 1; w <= 4; w++) { c.lineWidth = Math.max(1 / pk, w * 1.1); c.beginPath(); let any = false;
      for (const s of cryst) { if ((s[4] + 0.5 | 0) !== w || Math.abs(s[0] - vx) > fr || Math.abs(s[1] - vy) > fr) continue; c.moveTo(s[0], s[1]); c.lineTo(s[2], s[3]); any = true; }
      if (any) c.stroke(); }
    c.lineCap = 'butt';
  }
  for (const h of husks) { if (hyp(h.x - vx, h.y - vy) > fr + h.s) continue; c.save(); c.translate(h.x, h.y); c.rotate(h.a); drawHusk(c, h, pk); c.restore(); }
}

const DRAW = { para: drawPara, didi: drawDidi, eug: drawEug, amo: drawAmo, roti: drawRoti, tard: drawTard, daph: drawDaph, detr: drawDetr, bub: drawBub };
function drawEnt(c, e, pk) {
  switch (e.kind) {
    case 'bact': if (pk * 4 < 0.9) return; c.strokeStyle = 'rgba(60,60,50,.7)'; c.lineWidth = Math.max(1 / pk, 1.3); c.beginPath(); c.moveTo(e.x - Math.cos(e.a) * e.s / 2, e.y - Math.sin(e.a) * e.s / 2); c.lineTo(e.x + Math.cos(e.a) * e.s / 2, e.y + Math.sin(e.a) * e.s / 2); c.stroke(); return;
    case 'alga': c.fillStyle = 'rgba(64,152,58,.66)'; circle(c, e.x, e.y, e.s); c.fill(); if (e.s * pk > 5) { c.fillStyle = 'rgba(24,100,36,.5)'; c.beginPath(); c.arc(e.x, e.y, e.s * 0.8, e.a, e.a + 3.6); c.fill(); c.strokeStyle = 'rgba(30,60,30,.6)'; c.lineWidth = 1 / pk; circle(c, e.x, e.y, e.s); c.stroke(); } return;
    case 'vort': drawVort(c, e, pk); return;
    case 'fila': drawFila(c, e, pk); return;
    case 'edge': drawEdge(c, pk); return;
    case 'ground': drawGround(c, pk); return;
    case 'diat': c.save(); c.translate(e.x, e.y); c.rotate(e.a); drawDiat(c, e, pk, !e.wet); c.restore(); return;
  }
  c.save(); c.translate(e.x, e.y); c.rotate(e.a); DRAW[e.kind](c, e, pk); c.restore();
}

let nextGap = 0.05;
const EDGE = { kind: 'edge', big: true }, GROUND = { kind: 'ground', big: true };
let focusShown = 0.6;
function place(e, z, fr, blurK) {
  if (!e.big) { const m = fr + (e.kind === 'fila' ? 900 : e.kind === 'vort' ? 360 : e.s); if (Math.abs(e.x - S.vx) > m || Math.abs(e.y - S.vy) > m) return; }
  const br = Math.abs(z - focusShown) * blurK;
  const b = br < 0.7 ? 0 : br < 1.8 ? 1 : br < 3.6 ? 2 : br < 7 ? 3 : br < 14 ? 4 : br < 28 ? 5 : 6;
  if (b === 6 && !e.big && e.s < 30) return;
  bins[b].list.push(e);
}

function render() {
  const k = 2 * FR / FIELD[S.obj], fr = FIELD[S.obj] * 0.5, th = S.thick, blurK = DOF[S.obj] * FR / 34;
  const wob = S.rip < 1 && !reduce ? Math.sin(S.rip * 14) * 0.12 * (1 - S.rip) : 0;
  focusShown = S.focus + wob;
  for (const b of bins) b.list.length = 0;
  place(GROUND, 0, fr, blurK); place(EDGE, th * 0.4, fr, blurK);
  for (const l of [detr, diat, fila, amo, bub, vort, roti, eug, para, didi, algae]) for (const e of l) place(e, e.z * th, fr, blurK);
  if (k * 4 >= 0.9) for (const e of bact) place(e, e.z * th, fr, blurK);
  if (tard) place(tard, tard.z * th, fr, blurK);
  if (daph && !daph.dead) place(daph, daph.z * th, fr, blurK);

  cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1;
  cx.fillStyle = '#0a0a0b'; cx.fillRect(0, 0, W, H);
  // the tube
  cx.strokeStyle = '#1f1f21'; cx.lineWidth = 5 * dpr; circle(cx, FX, FY, FR + 4 * dpr); cx.stroke();
  cx.save(); circle(cx, FX, FY, FR); cx.clip();
  const b = clamp(S.L * BRIGHT[S.obj], 0, 1);
  const cr = 237 * Math.pow(Math.min(1, b * 1.9), 0.6), cg = 240 * Math.pow(Math.min(1, b * 1.55), 0.75), cb = 226 * Math.pow(Math.min(1, b * 1.25), 1.15);
  cx.fillStyle = `rgb(${cr | 0},${cg | 0},${cb | 0})`; cx.fillRect(FX - FR, FY - FR, 2 * FR, 2 * FR);

  cx.globalCompositeOperation = 'multiply';
  for (let i = bins.length - 1; i >= 1; i--) {
    const bn = bins[i]; if (!bn.list.length) continue;
    const c = bn.ctx, n = bn.can.width, ks = k * bn.s;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, n, n); c.globalCompositeOperation = 'multiply';
    c.setTransform(ks, 0, 0, ks, n / 2 - S.vx * ks, n / 2 - S.vy * ks);
    for (const e of bn.list) drawEnt(c, e, ks);
    cx.globalAlpha = BA[i]; const d = n / bn.s;
    if (i >= 4) { mctx.clearRect(0, 0, n * 3, n * 3); mctx.drawImage(bn.can, 0, 0, n * 3, n * 3); cx.drawImage(mid, 0, 0, n * 3, n * 3, FX - d / 2, FY - d / 2, d, d); }
    else cx.drawImage(bn.can, FX - d / 2, FY - d / 2, d, d);
  }
  cx.globalAlpha = 1;
  cx.setTransform(k, 0, 0, k, FX - S.vx * k, FY - S.vy * k);
  for (const e of bins[0].list) drawEnt(cx, e, k);
  cx.setTransform(1, 0, 0, 1, 0, 0);

  // ripples from a tap or a drop
  cx.globalCompositeOperation = 'source-over';
  for (let i = S.taps.length - 1; i >= 0; i--) { const tp = S.taps[i], u = (S.t - tp[2]) / 0.7; if (u > 1) { S.taps.splice(i, 1); continue; } cx.strokeStyle = `rgba(20,30,30,${0.28 * (1 - u)})`; cx.lineWidth = 2 * dpr; circle(cx, tp[0], tp[1], (10 + 70 * u) * dpr); cx.stroke(); }
  if (S.rip < 1) { cx.strokeStyle = `rgba(20,30,30,${0.3 * (1 - S.rip)})`; cx.lineWidth = FR * 0.14; const px = FX - S.vx * k, py = FY - S.vy * k; circle(cx, px, py, S.rip * S.R * 1.1 * k); cx.stroke(); }
  // scale bar
  const bl = BAR[S.obj] * k, by = FY + FR * 0.8;
  cx.strokeStyle = cx.fillStyle = 'rgba(22,28,26,.7)'; cx.lineWidth = 1.2 * dpr; cx.beginPath(); cx.moveTo(FX - bl / 2, by); cx.lineTo(FX + bl / 2, by);
  for (let i = 0; i <= 10; i++) { const x = FX - bl / 2 + bl * i / 10, hgt = (i % 5 ? 4 : 8) * dpr; cx.moveTo(x, by); cx.lineTo(x, by - hgt); } cx.stroke();
  cx.font = `${10 * dpr}px Futura, "Century Gothic", "Avenir Next", "Trebuchet MS", sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'top';
  cx.fillText(BAR[S.obj] >= 1000 ? '1 mm' : BAR[S.obj] / 1000 + ' mm', FX, by + 5 * dpr);
  // vignette, and the swing of the turret
  const g = cx.createRadialGradient(FX, FY, FR * 0.55, FX, FY, FR);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.9, 'rgba(0,0,0,.16)'); g.addColorStop(1, 'rgba(0,0,0,.6)');
  cx.fillStyle = g; cx.fillRect(FX - FR, FY - FR, 2 * FR, 2 * FR);
  if (S.swap > 0) { cx.fillStyle = `rgba(6,6,7,${Math.sin(S.swap * Math.PI)})`; cx.fillRect(FX - FR, FY - FR, 2 * FR, 2 * FR); }
  cx.restore();
}

// ---------- controls ----------
let lastCount = -1, sayT = 0;
function say(s) { live.textContent = s; }
function living() {
  let n = bact.length + algae.length + eug.length + para.length + amo.length + vort.length + roti.length;
  for (const d of didi) if (d.st !== 'cyst') n++;
  for (const d of diat) if (d.wet) n++;
  for (const f of fila) for (const c of f.cells) if (c.wet) n++;
  if (tard && tard.u < 0.5) n++;
  if (daph && !daph.dead) n++;
  return n;
}
function syncUI() {
  objBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === S.obj)));
  [...pipEl.children].forEach((d, i) => d.classList.toggle('used', i >= S.drops));
  pipEl.disabled = S.drops <= 0;
  pipEl.setAttribute('aria-label', S.drops ? `Add a drop of water, ${S.drops} left` : 'The pipette is empty');
  wheel.setAttribute('aria-valuenow', String(Math.round((S.focus + 0.25) / 1.5 * 100)));
  wheel.style.backgroundPositionX = Math.round(S.focus * 620) + 'px';
  lampEl.value = String(Math.round(S.L * 100));
}
function setFocus(v) { S.focus = clamp(v, -0.25, 1.25); syncUI(); }
function setObj(i) { if (i === S.obj) return; S.swapTo = i; S.swap = 1; say(['4 times', '10 times', '40 times'][i] + ' objective'); objBtns.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i))); }
function pan(dx, dy) { S.vx += dx; S.vy += dy; const d = hyp(S.vx, S.vy), m = R0 * 1.25; if (d > m) { S.vx *= m / d; S.vy *= m / d; } }

objBtns.forEach((b, i) => b.addEventListener('click', () => setObj(i)));
lampEl.addEventListener('input', () => { S.L = lampEl.value / 100; });
pipEl.addEventListener('click', addDrop);
nextEl.addEventListener('click', () => { store.slide++; save(); newSlide(); say('A new slide, number ' + store.slide + '.'); });

{ let last = null;
  wheel.addEventListener('pointerdown', (e) => { last = e.clientX; wheel.setPointerCapture(e.pointerId); });
  wheel.addEventListener('pointermove', (e) => { if (last === null) return; setFocus(S.focus + (e.clientX - last) * 0.0016); last = e.clientX; });
  const end = () => { last = null; }; wheel.addEventListener('pointerup', end); wheel.addEventListener('pointercancel', end);
  wheel.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0; if (d) { setFocus(S.focus + d * (e.shiftKey ? 0.04 : 0.01)); e.preventDefault(); e.stopPropagation(); } });
}
cv.addEventListener('wheel', (e) => { e.preventDefault(); setFocus(S.focus - Math.sign(e.deltaY) * Math.min(0.03, Math.abs(e.deltaY) * 0.0004)); }, { passive: false });

{ let pid = null, lx = 0, ly = 0, sx = 0, sy = 0, st = 0, moved = 0, lt = 0;
  cv.addEventListener('pointerdown', (e) => {
    if (pid !== null) return; if (hyp(e.clientX * dpr - FX, e.clientY * dpr - FY) > FR) return;
    pid = e.pointerId; cv.setPointerCapture(pid); lx = sx = e.clientX; ly = sy = e.clientY; st = lt = performance.now(); moved = 0; cv.classList.add('drag');
  });
  cv.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pid) return;
    const k = 2 * FR / FIELD[S.obj] / dpr, dx = e.clientX - lx, dy = e.clientY - ly, now = performance.now();
    pan(-dx / k, -dy / k); moved += Math.abs(dx) + Math.abs(dy);
    const sp = hyp(dx, dy) / Math.max(1, now - lt);
    if (sp > 2.2 && S.joltCool <= 0) { S.joltCool = 0.6; jolt(S.vx, S.vy, FIELD[S.obj]); }
    lx = e.clientX; ly = e.clientY; lt = now;
  });
  const end = (e) => {
    if (e.pointerId !== pid) return; pid = null; cv.classList.remove('drag');
    if (e.type === 'pointerup' && moved < 8 && performance.now() - st < 400) tap(e.clientX * dpr, e.clientY * dpr);
  };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
}
function tap(px, py) {
  const k = 2 * FR / FIELD[S.obj];
  S.taps.push([px, py, S.t]);
  jolt(S.vx + (px - FX) / k, S.vy + (py - FY) / k, Math.max(500, FIELD[S.obj] * 0.5));
}
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const inRange = e.target === lampEl, stepW = FIELD[S.obj] * 0.07;
  const k = e.key;
  if (k === 'ArrowLeft' && !inRange) pan(-stepW, 0); else if (k === 'ArrowRight' && !inRange) pan(stepW, 0);
  else if (k === 'ArrowUp' && !inRange) pan(0, -stepW); else if (k === 'ArrowDown' && !inRange) pan(0, stepW);
  else if (k === 'w' || k === 'PageUp') setFocus(S.focus + 0.01); else if (k === 's' || k === 'PageDown') setFocus(S.focus - 0.01);
  else if (k === 'W') setFocus(S.focus + 0.05); else if (k === 'S') setFocus(S.focus - 0.05);
  else if (k === '=' || k === '+' || k === 'd') { S.L = clamp(S.L + 0.05, 0, 1); syncUI(); } else if (k === '-' || k === 'a') { S.L = clamp(S.L - 0.05, 0, 1); syncUI(); }
  else if (k === '1' || k === '2' || k === '3') setObj(+k - 1);
  else if (k === 'p') addDrop(); else if (k === 't') tap(FX, FY);
  else return;
  e.preventDefault();
});
addEventListener('resize', layout);

// ---------- run ----------
let prev = 0, cT = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - prev) / 1000 || 0.016); prev = now;
  if (S.swap > 0) { const was = S.swap; S.swap -= dt / (reduce ? 0.5 : 0.36); if (was > 0.5 && S.swap <= 0.5) S.obj = S.swapTo; if (S.swap < 0) S.swap = 0; }
  if (S.rip < 1) S.rip = Math.min(1, S.rip + dt / 1.3);
  step(dt);
  render();
  cT -= dt;
  if (cT <= 0) {
    cT = 0.3; const n = Math.min(9999, living());
    if (n !== lastCount) { lastCount = n; const s = String(n).padStart(4, '0'); digits.forEach((d, i) => { d.textContent = s[i]; }); }
    const showNext = S.dry && (S.drops <= 0 || S.dryT > 25);
    if (nextEl.hidden === showNext) nextEl.hidden = !showNext;
    sayT -= 0.3; if (sayT <= 0 && !S.dry) { sayT = 30; say(`${n} living. The drop is ${Math.round(S.a * 100)} percent of what it was.`); }
  }
}
layout(); newSlide(); S.L = lampEl.value / 100; syncUI();
requestAnimationFrame(frame);
})();
