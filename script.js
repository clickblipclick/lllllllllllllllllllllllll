// The boundary shall follow the river
//
// A meandering river, simulated, and a boundary that was drawn down the
// middle of it. Where the river moves slowly the line moves with it; where it
// cuts through its own bend overnight, the line stays in the old channel.
// Drawn after the manner of Harold Fisk's 1944 meander maps of the lower
// Mississippi: every former course kept, as a ribbon of its own colour.
// Nothing here is data. The river, the states and the towns are invented.

(() => {
'use strict';

const cv = document.getElementById('map');
const ctx = cv.getContext('2d');
const $ = id => document.getElementById(id);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- random ----------
let seed = (Date.now() ^ (Math.random() * 0x7fffffff)) >>> 0;
function rnd() {
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = a => a[Math.floor(rnd() * a.length)];

// ---------- world ----------
// One unit is the width of the river: half a mile.
const L = 120;                 // length of valley shown
const X0 = -0.4 * L, X1 = 1.4 * L;
const MILE = 0.5, ACRE = 160;  // miles per unit, acres per square unit
const DS = 0.7;                // node spacing
const DT = 0.5;                // years per step
const E = 0.3, GAMMA = 2.5, ALPHA = 0.42;
const CUT = 1.12, KMIN = 14;
const START = 1803, PRE = 1100, EPOCH = 20;
const NOW = new Date().getFullYear();
const STATES = ['Tallis', 'Okena'];

const short = Math.min(innerWidth, innerHeight), long = Math.max(innerWidth, innerHeight);
const Wv = Math.max(0.42 * L, Math.min(0.85 * L, L * short / long));
const LIM = Wv / 2 - 3.5;

const fld = Array.from({ length: 7 }, () => [rnd() * 6.28, rnd() * 6.28, 0.05 + rnd() * 0.16, 0.05 + rnd() * 0.16]);
function erod(x, y) {
  let s = 0;
  for (const p of fld) s += Math.sin(x * p[2] + p[0]) * Math.sin(y * p[3] + p[1]);
  return Math.max(0.3, 1 + 0.32 * s);
}

let R = [];        // the river: nodes {x, y, b} (b: also on the boundary)
let B = [];        // the boundary: live river nodes and frozen ones
let lakes = [];    // cut-off bends
let towns = [];
let exclaves = [];
let year = START - PRE;
let live = false;  // false during the run-up before 1803

(function initRiver() {
  const a = [rnd() * 6, rnd() * 6, rnd() * 6];
  for (let x = X0; x <= X1 + 1e-6; x += DS) {
    const y = 1.6 * Math.sin(x * 0.21 + a[0]) + 1.2 * Math.sin(x * 0.083 + a[1]) + 0.5 * Math.sin(x * 0.47 + a[2]);
    R.push({ x, y, b: false });
  }
})();

let kap = new Float64Array(4096), mig = new Float64Array(4096);
let nxA = new Float64Array(4096), nyA = new Float64Array(4096);
const hash = new Map();
let pendingCut = null;

function step() {
  let n = R.length;
  if (n + 8 > kap.length) {
    const m = kap.length * 2;
    kap = new Float64Array(m); mig = new Float64Array(m); nxA = new Float64Array(m); nyA = new Float64Array(m);
  }
  // curvature, and its weighted sum from upstream
  let A = 0, Bw = 0;
  for (let i = 1; i < n - 1; i++) {
    const p = R[i - 1], q = R[i], r = R[i + 1];
    const ax = q.x - p.x, ay = q.y - p.y, bx = r.x - q.x, by = r.y - q.y;
    const d1 = Math.hypot(ax, ay), d2 = Math.hypot(bx, by);
    const k = Math.atan2(ax * by - ay * bx, ax * bx + ay * by) / (0.5 * (d1 + d2));
    kap[i] = k;
    let tx = r.x - p.x, ty = r.y - p.y;
    const tl = Math.hypot(tx, ty) || 1;
    nxA[i] = -ty / tl; nyA[i] = tx / tl;
    const e = Math.exp(-ALPHA * d1);
    A = A * e + k * d1; Bw = Bw * e + d1;
    mig[i] = -k + GAMMA * A / Bw;
  }
  for (let i = 1; i < n - 1; i++) {
    const q = R[i];
    const ramp = Math.min(1, i / 18, (n - 1 - i) / 18);
    let m = -mig[i] * E * erod(q.x, q.y) * DT * ramp + (rnd() - 0.5) * 0.004;
    if (m > 0.2) m = 0.2; else if (m < -0.2) m = -0.2;
    q.x += nxA[i] * m; q.y += nyA[i] * m;
    const ay = Math.abs(q.y);
    if (ay > LIM) q.y -= Math.sign(q.y) * (ay - LIM) * 0.12;
  }
  // a little smoothing, for stability
  let px = R[0].x, py = R[0].y;
  for (let i = 1; i < n - 1; i++) {
    const q = R[i], r = R[i + 1];
    const cx = q.x, cy = q.y;
    q.x += 0.06 * ((px + r.x) / 2 - cx);
    q.y += 0.06 * ((py + r.y) / 2 - cy);
    px = cx; py = cy;
  }
  // keep the nodes evenly spaced
  for (let i = R.length - 2; i >= 0; i--) {
    const p = R[i], q = R[i + 1];
    const d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d > 1.5 * DS) {
      const m = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, b: false };
      R.splice(i + 1, 0, m);
      if (p.b && q.b) {
        const bi = B.indexOf(p);
        if (bi >= 0 && B[bi + 1] === q) { B.splice(bi + 1, 0, m); m.b = true; }
      }
    } else if (d < 0.45 * DS && i + 1 < R.length - 1) {
      R.splice(i + 1, 1);
      if (q.b) { const bi = B.indexOf(q); if (bi >= 0) B.splice(bi, 1); q.b = false; }
    }
  }
  findCutoff();
}

function findCutoff() {
  hash.clear();
  const n = R.length;
  for (let i = 0; i < n; i++) {
    const q = R[i];
    const cx = Math.floor(q.x / CUT), cy = Math.floor(q.y / CUT);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const c = hash.get((cx + dx) * 4096 + cy + dy);
      if (!c) continue;
      for (let k = 0; k < c.length; k++) {
        const j = c[k];
        if (i - j > KMIN) {
          const p = R[j];
          if ((p.x - q.x) * (p.x - q.x) + (p.y - q.y) * (p.y - q.y) < CUT * CUT) { cutoff(j, i); return; }
        }
      }
    }
    const key = cx * 4096 + cy;
    const c = hash.get(key);
    if (c) c.push(i); else hash.set(key, [i]);
  }
}

function cutoff(i, j) {
  const gone = R.splice(i + 1, j - i - 1);
  const pts = [R[i], ...gone, R[i + 1]].map(p => ({ x: p.x, y: p.y }));
  // thin the abandoned part of the boundary: it will never move again
  let t = 0;
  for (const g of gone) {
    if (g.b && (t++ & 1)) { const bi = B.indexOf(g); if (bi >= 0) B.splice(bi, 1); g.b = false; }
  }
  if (!live && year < START - 170) return;
  let ar = 0, cx = 0, cy = 0;
  for (let k = 0; k < pts.length; k++) {
    const p = pts[k], q = pts[(k + 1) % pts.length];
    const c = p.x * q.y - q.x * p.y;
    ar += c; cx += (p.x + q.x) * c; cy += (p.y + q.y) * c;
  }
  ar /= 2;
  if (Math.abs(ar) < 1) return;
  cx /= 6 * ar; cy /= 6 * ar;
  const lake = { pts, born: year, area: Math.abs(ar), cx, cy, name: null };
  lakes.push(lake);
  if (lakes.length > 40) lakes.shift();
  if (live) pendingCut = lake;
}

// which side of a line a point is on: 0 the Tallis side, 1 the Okena side
function side(poly, px, py) {
  let c = 0;
  for (let k = 0, n = poly.length - 1; k < n; k++) {
    const a = poly[k], b = poly[k + 1];
    if ((a.x > px) !== (b.x > px)) {
      if (a.y + (px - a.x) / (b.x - a.x) * (b.y - a.y) < py) c++;
    }
  }
  return c & 1;
}
function nearest(px, py) {
  let best = 1e9, bi = 0;
  for (let i = 0; i < R.length; i++) {
    const d = (R[i].x - px) * (R[i].x - px) + (R[i].y - py) * (R[i].y - py);
    if (d < best) { best = d; bi = i; }
  }
  return { i: bi, d: Math.sqrt(best) };
}
const inView = (x, y, m = 0) => x > m && x < L - m && Math.abs(y) < Wv / 2 - m;

// ---------- names ----------
const SUR = ['Ellis', 'Harlan', 'Pruitt', 'Calloway', 'Tatum', 'Vance', 'Mabry', 'Odom', 'Greer', 'Sorrel', 'Lyle', 'Dupree', 'Hatch', 'Marr', 'Quill', 'Beale', 'Tolliver', 'Ames', 'Rudd', 'Pickens', 'Shaw', 'Fenn', 'Garrow', 'Noll', 'Thibault', 'Coyle'];
const FORM = [s => s + ' Landing', s => 'Port ' + s, s => s + '’s Ferry', s => s + ' Wharf', s => s + '’s Bend', s => s + ' Point', s => s + 'port', s => 'Riverside', s => 'Waterview', s => s + ' Levee', s => 'Wend City', s => s + ' Landing', s => 'Port ' + s, s => 'Bankhead', s => s + ' Crossing'];
const LAKE = [s => 'Old River', s => 'False River', s => 'Lake ' + s, s => 'Horseshoe Lake', s => 'Dead Wend', s => s + '’s Cutoff', s => 'Lost Bend', s => 'Lake ' + s, s => 'Old Wend', s => 'Blind River'];
const used = new Set();
function townName() {
  const lost = towns.filter(t => t.gone && !t.renewed && !t.name.startsWith('New '));
  if (lost.length && rnd() < 0.3) { const t = pick(lost); t.renewed = true; return 'New ' + t.name; }
  for (let k = 0; k < 40; k++) {
    const nm = pick(FORM)(pick(SUR));
    if (!used.has(nm)) { used.add(nm); return nm; }
  }
  return pick(SUR) + ' Landing';
}

// ---------- notes ----------
const noteEl = $('note');
let noteAt = -1e9;
function note(text, weight = 1) {
  // do not let small news wipe out bigger news before it can be read
  const now = performance.now();
  if (weight < note.w && now - noteAt < 1300 * note.w) return;
  note.w = weight; noteAt = now;
  noteEl.textContent = Math.floor(year) + '. ' + text;
}
note.w = 0;
const fmt = new Intl.NumberFormat('en-US');
const acres = a => fmt.format(Math.max(10, Math.round(a * ACRE / 10) * 10));
const miles = d => { const m = d * MILE; return m < 10 ? (Math.round(m * 2) / 2).toString().replace('.5', '½').replace(/^0½/, '½') : Math.round(m).toString(); };

// ---------- towns ----------
function found(wx, wy, auto) {
  const nr = nearest(wx, wy);
  const q = R[nr.i];
  let ux = wx - q.x, uy = wy - q.y;
  let d = Math.hypot(ux, uy);
  if (d < 0.05) { ux = nxA[nr.i] || 0; uy = nyA[nr.i] || 1; d = 1; }
  const x = q.x + ux / d * 1.75, y = q.y + uy / d * 1.75;
  if (!inView(x, y, 1.5)) return null;
  for (const t of towns) if (!t.gone && Math.hypot(t.x - x, t.y - y) < 2.2) return null;
  const st = side(B, x, y);
  const t = { name: townName(), x, y, est: Math.floor(year), st0: st, st, since: 0, bank: side(R, x, y), dist: 1.75, far: false, gone: 0, auto };
  towns.push(t);
  const alive = towns.filter(t => !t.gone);
  if (alive.length > 11) { const o = alive.find(t => t.auto) || alive[0]; towns.splice(towns.indexOf(o), 1); }
  if (!auto) note(t.name + ' is founded, in ' + STATES[st] + ', on the river.', 2);
  return t;
}
function autoFound() {
  for (let k = 0; k < 12; k++) {
    const q = R[Math.floor(rnd() * R.length)];
    if (!inView(q.x, q.y, 6)) continue;
    const a = rnd() * 6.28;
    if (found(q.x + Math.cos(a) * 3, q.y + Math.sin(a) * 3, true)) return;
  }
}
function updateTowns() {
  for (const t of towns) {
    if (t.gone) continue;
    const nr = nearest(t.x, t.y);
    t.dist = nr.d;
    const q = R[nr.i];
    t.rx = q.x; t.ry = q.y;
    if (nr.d < 0.7) {
      t.gone = Math.floor(year);
      note(t.name + ' went into the river.', 2);
      continue;
    }
    const bank = side(R, t.x, t.y);
    if (bank !== t.bank) {
      t.bank = bank;
      if (bank !== t.st) note(t.name + ', ' + STATES[t.st] + ', is now on the ' + STATES[bank] + ' bank.', 3);
    }
    if (!t.far && nr.d > 4.5) {
      t.far = true;
      note(t.name + ' is ' + miles(nr.d) + ' mi. from the water. It keeps the name.', 1);
    } else if (t.far && nr.d < 3) t.far = false;
  }
  towns = towns.filter(t => !t.gone || year - t.gone < 70);
}

// ---------- after a cutoff ----------
function settleCut(lake) {
  lake.name = pick(LAKE)(pick(SUR));
  const inV = inView(lake.cx, lake.cy);
  const st = side(B, lake.cx, lake.cy), bank = side(R, lake.cx, lake.cy);
  if (st !== bank && lake.area > 2.5) {
    exclaves.push({ x: lake.cx, y: lake.cy, area: lake.area, st, born: year });
    if (exclaves.length > 12) exclaves.shift();
    if (inV) note('The river cut through its own bend. ' + acres(lake.area) + ' acres of ' + STATES[st] + ' are now on the ' + STATES[bank] + ' side. The boundary stays where the river was.', 3);
  } else if (inV) {
    note('The river cut off a bend and left ' + lake.name + ' behind.', 1);
  }
}
function checkExclaves() {
  exclaves = exclaves.filter(e => side(B, e.x, e.y) !== side(R, e.x, e.y) && nearest(e.x, e.y).d > 0.8);
}

// ---------- the commission ----------
const resBtn = $('resurvey');
let pending = 0;
const surveys = [];
function resurvey() {
  if (pending) return;
  pending = year + 7;
  resBtn.disabled = true;
  resBtn.textContent = 'Commission sitting';
  note('A joint commission is appointed to settle the boundary.', 4);
}
function ratify() {
  pending = 0;
  stampBoundary();
  for (const p of B) p.b = false;
  B = R.slice();
  for (const p of B) p.b = true;
  let moved = 0;
  for (const t of towns) {
    if (t.gone) continue;
    const st = side(B, t.x, t.y);
    if (st !== t.st) { t.st = st; t.since = Math.floor(year); moved++; }
  }
  exclaves = [];
  surveys.push(Math.floor(year));
  $('surv').textContent = 'Surveyed 1803; again ' + surveys.slice(-2).join(', ') + '.';
  resBtn.disabled = false;
  resBtn.textContent = 'Resurvey';
  note('The boundary is redrawn down the middle of the river. ' +
    (moved === 0 ? 'No town' : moved === 1 ? 'One town' : moved + ' towns') +
    ' changed state without moving. It is correct as of today.', 5);
  updateStats();
}

// ---------- the record of former courses ----------
const HK = 9;
const hc = document.createElement('canvas');
hc.width = Math.round(L * HK); hc.height = Math.round(Wv * HK);
const hx = hc.getContext('2d');
hx.setTransform(HK, 0, 0, HK, 0, Wv / 2 * HK);
hx.lineJoin = 'round'; hx.lineCap = 'round';
const RIB = ['#e48d78', '#e8c35c', '#8ec7a6', '#c75f4b', '#86b3d4', '#b29dcb', '#a4ae5e', '#f0c2a4'];
const RIBD = ['#b4604d', '#b38f2d', '#5b9777', '#93392a', '#557fa0', '#7f699b', '#737c33', '#c08f6f'];
const stamps = [];
function trace(c, poly, pad = 4) {
  c.beginPath();
  let pen = false;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    if (p.x < -pad || p.x > L + pad) { pen = false; continue; }
    if (pen) c.lineTo(p.x, p.y); else { c.moveTo(p.x, p.y); pen = true; }
  }
}
function stamp() {
  const y = Math.round(year);
  const ci = ((Math.round((y - START) / EPOCH) % 8) + 8) % 8;
  if (live) {
    // each new course lets the older ones sink a little into the paper
    hx.fillStyle = 'rgba(207,208,180,.07)';
    hx.fillRect(0, -Wv / 2, L, Wv);
  }
  trace(hx, R);
  hx.strokeStyle = RIBD[ci]; hx.lineWidth = 1.34; hx.stroke();
  hx.strokeStyle = RIB[ci]; hx.lineWidth = 1.12; hx.stroke();
  stamps.push({ y, ci });
  if (live) drawLegend();
}
function stampBoundary() {
  trace(hx, B);
  hx.save();
  hx.strokeStyle = 'rgba(120,20,60,.6)'; hx.lineWidth = 0.16; hx.setLineDash([0.02, 0.5]);
  hx.stroke();
  hx.restore();
}
function drawLegend() {
  const el = $('legend');
  el.textContent = '';
  for (const s of stamps.slice(-8)) {
    const li = document.createElement('li');
    li.style.setProperty('--c', RIB[s.ci]);
    li.textContent = s.y;
    el.append(li);
  }
}

// ---------- figures ----------
function lengthIn(poly) {
  let s = 0;
  for (let k = 0; k < poly.length - 1; k++) {
    const a = poly[k], b = poly[k + 1];
    if (inView((a.x + b.x) / 2, (a.y + b.y) / 2)) s += Math.hypot(b.x - a.x, b.y - a.y);
  }
  return s;
}
const cols = Array.from({ length: L }, () => []);
function crossings(poly, tag) {
  for (let k = 0; k < poly.length - 1; k++) {
    const a = poly[k], b = poly[k + 1];
    const lo = Math.min(a.x, b.x), hi = Math.max(a.x, b.x);
    for (let c = Math.max(0, Math.ceil(lo - 0.5)); c < L && c + 0.5 < hi; c++) {
      const x = c + 0.5;
      if ((a.x > x) !== (b.x > x)) cols[c].push(a.y + (x - a.x) / (b.x - a.x) * (b.y - a.y), tag);
    }
  }
}
let wrong = [0, 0];
function updateStats() {
  for (const c of cols) c.length = 0;
  crossings(R, 0); crossings(B, 1);
  wrong = [0, 0];
  const ev = [];
  for (const c of cols) {
    ev.length = 0;
    for (let k = 0; k < c.length; k += 2) ev.push([c[k], c[k + 1]]);
    ev.sort((a, b) => a[0] - b[0]);
    let r = 0, b = 0, y = -Wv / 2;
    for (const e of ev) {
      const y2 = Math.max(-Wv / 2, Math.min(Wv / 2, e[0]));
      if (r !== b) wrong[b] += y2 - y;
      y = y2;
      if (e[1]) b ^= 1; else r ^= 1;
    }
  }
  $('s-riv').textContent = Math.round(lengthIn(R) * MILE) + ' mi.';
  $('s-bnd').textContent = Math.round(lengthIn(B) * MILE) + ' mi.';
  $('s-t').textContent = wrong[0] < 0.3 ? 'none' : acres(wrong[0]) + ' ac.';
  $('s-o').textContent = wrong[1] < 0.3 ? 'none' : acres(wrong[1]) + ' ac.';
}

// ---------- the years ----------
let lastY = Math.floor(year);
function tick() {
  step();
  year += DT;
  const y = Math.floor(year);
  if (pendingCut) { settleCut(pendingCut); pendingCut = null; if (live) updateStats(); }
  if (y === lastY) return;
  lastY = y;
  if (y >= START - 320 && (y - START) % EPOCH === 0) stamp();
  if (!live) return;
  $('yr').textContent = y;
  if (y === NOW + 1) $('conj').textContent = ' (conjectural)';
  if (pending && year >= pending) ratify();
  if (y % 2 === 0) updateTowns();
  if (y % 4 === 0) { updateStats(); checkExclaves(); }
  if (y % 13 === 0 && towns.filter(t => !t.gone && t.dist < 3).length < 4) autoFound();
}

// run-up: let the river find its habits before anyone surveys it
while (year < START) tick();
live = true;
B = R.slice();
for (const p of B) p.b = true;
for (let k = 0; k < 5; k++) autoFound();
for (const t of towns) t.est = START - 3 - Math.floor(rnd() * 30);
for (const l of lakes) l.name = pick(LAKE)(pick(SUR));
drawLegend();
updateTowns();
updateStats();

// ---------- view ----------
let W = 0, H = 0, dpr = 1, k = 1, ox = 0, oy = 0, portrait = false;
function resize() {
  dpr = Math.min(2, devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  portrait = H > W;
  const lg = portrait ? H : W, sh = portrait ? W : H;
  k = Math.max(lg / L, sh / Wv);
  const ol = (lg - L * k) / 2, os = (sh - Wv * k) / 2;
  if (portrait) { ox = os; oy = ol; } else { ox = ol; oy = os; }
}
const sx = (x, y) => portrait ? ox + (y + Wv / 2) * k : ox + x * k;
const sy = (x, y) => portrait ? oy + x * k : oy + (y + Wv / 2) * k;
function toWorld(px, py) {
  return portrait ? [(py - oy) / k, (px - ox) / k - Wv / 2] : [(px - ox) / k, (py - oy) / k - Wv / 2];
}
function worldT() {
  if (portrait) ctx.setTransform(0, k * dpr, k * dpr, 0, (ox + Wv / 2 * k) * dpr, oy * dpr);
  else ctx.setTransform(k * dpr, 0, 0, k * dpr, ox * dpr, (oy + Wv / 2 * k) * dpr);
}
const screenT = () => ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
addEventListener('resize', resize);
resize();

const cart = $('cartouche');
const FACE = 'Didot, "Bodoni 72", "Bodoni MT", "Hoefler Text", Baskerville, "Libre Baskerville", "Times New Roman", serif';
const INK = '#2a2320', GROUND = '#cfd0b4', WATER = '#f7f5ec';

let boxes = [];
function free(text, x, y, h, force) {
  // is there room for this label? if so, claim it
  const w = ctx.measureText(text).width;
  const x0 = ctx.textAlign === 'left' ? x : ctx.textAlign === 'right' ? x - w : x - w / 2;
  const b = [x0 - 2, y - h / 2 - 1, x0 + w + 2, y + h / 2 + 1];
  if (!force) for (const o of boxes) if (b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]) return false;
  boxes.push(b);
  return true;
}
function halo(text, x, y) {
  ctx.lineWidth = 3.2; ctx.strokeStyle = 'rgba(207,208,180,.86)'; ctx.lineJoin = 'round';
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
}
function spaced(text, x, y, gap) {
  // letterspaced capitals, centred on x
  let w = 0;
  const ws = [];
  for (const ch of text) { const m = ctx.measureText(ch).width; ws.push(m); w += m + gap; }
  w -= gap;
  let cx = x - w / 2, i = 0;
  const al = ctx.textAlign; ctx.textAlign = 'left';
  for (const ch of text) { halo(ch, cx, y); cx += ws[i++] + gap; }
  ctx.textAlign = al;
}
function along(poly, i0, text, gap, size) {
  // lettering that follows a line, one character at a time
  let i = i0, acc = 0;
  ctx.font = 'italic ' + size + 'px ' + FACE;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const ch of text) {
    while (i < poly.length - 2) {
      const d = Math.hypot(poly[i + 1].x - poly[i].x, poly[i + 1].y - poly[i].y);
      if (acc <= d) break;
      acc -= d; i++;
    }
    const a = poly[i], b = poly[Math.min(poly.length - 1, i + 1)];
    const x = sx(a.x, a.y), y = sy(a.x, a.y);
    const ang = Math.atan2(sy(b.x, b.y) - y, sx(b.x, b.y) - x);
    ctx.save();
    ctx.translate(x, y); ctx.rotate(ang);
    if (ch !== ' ') ctx.fillText(ch, 0, 0.5);
    ctx.restore();
    acc += gap;
  }
}

function draw() {
  screenT();
  ctx.fillStyle = GROUND;
  ctx.fillRect(0, 0, W, H);

  worldT();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.drawImage(hc, 0, -Wv / 2, L, Wv);

  // section lines: the surveyors' grid, six miles to a township
  ctx.strokeStyle = 'rgba(42,35,32,.2)'; ctx.lineWidth = 0.09;
  ctx.beginPath();
  for (let x = 6; x < L; x += 12) { ctx.moveTo(x, -Wv / 2); ctx.lineTo(x, Wv / 2); }
  for (let y = -Math.floor(Wv / 24) * 12; y < Wv / 2; y += 12) { ctx.moveTo(0, y); ctx.lineTo(L, y); }
  ctx.stroke();

  // cut-off bends, silting up
  for (const l of lakes) {
    const age = year - l.born;
    if (age > 170) continue;
    const f = 1 - age / 170, n = l.pts.length;
    const a = Math.max(1, Math.round(n * (0.05 + 0.1 * (1 - f)))), b = n - 1 - a;
    if (b - a < 2) continue;
    ctx.beginPath();
    ctx.moveTo(l.pts[a].x, l.pts[a].y);
    for (let i = a + 1; i <= b; i++) ctx.lineTo(l.pts[i].x, l.pts[i].y);
    const w = 0.25 + 0.72 * f;
    ctx.strokeStyle = INK; ctx.lineWidth = w + 0.26; ctx.stroke();
    ctx.strokeStyle = WATER; ctx.lineWidth = w; ctx.stroke();
  }

  // the boundary's tint, which only shows where the river has left it
  trace(ctx, B);
  ctx.strokeStyle = 'rgba(207,208,180,.55)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.strokeStyle = 'rgba(200,30,95,.42)'; ctx.lineWidth = 1.05; ctx.stroke();

  // the river
  trace(ctx, R);
  ctx.strokeStyle = INK; ctx.lineWidth = 1.3; ctx.stroke();
  ctx.strokeStyle = WATER; ctx.lineWidth = 1.0; ctx.stroke();

  // the boundary
  trace(ctx, B);
  ctx.setLineDash([1.5, 0.55, 0.01, 0.55]);
  ctx.strokeStyle = '#8f1440'; ctx.lineWidth = 0.24; ctx.stroke();
  ctx.setLineDash([]);

  // ---- lettering, in screen space ----
  screenT();
  const u = Math.max(0.8, Math.min(1.25, Math.min(W, H) / 620));
  ctx.fillStyle = INK;

  // the two states
  ctx.font = Math.round(30 * u) + 'px ' + FACE;
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  ctx.globalAlpha = 0.42;
  for (let s = 0; s < 2; s++) {
    const wx = L * 0.36, wy = (s ? 1 : -1) * Wv * 0.385;
    ctx.save();
    ctx.translate(sx(wx, wy), sy(wx, wy));
    if (portrait) ctx.rotate(Math.PI / 2);
    spaced(STATES[s].toUpperCase(), 0, 0, 20 * u);
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  // the river's name, twice along its length
  for (const f of [0.1, 0.56]) {
    let i0 = R.findIndex(p => p.x > L * f);
    if (i0 > 0) along(R, i0, 'River Wend', 2.3, Math.round(12.5 * u));
  }

  boxes = [];
  {
    const c = cart.getBoundingClientRect();
    boxes.push([c.left - 6, c.top - 6, c.right, c.bottom]);
    const ph = L * 0.36, pw = Wv * 0.385;
    for (const s of [-1, 1]) {
      const x = sx(ph, s * pw), y = sy(ph, s * pw), a = 150 * u, b = 18 * u;
      boxes.push(portrait ? [x - b, y - a, x + b, y + a] : [x - a, y - b, x + a, y + b]);
    }
  }

  // towns first: they were here before the lettering
  const order = towns.slice().sort((a, b) => (a.gone ? 2 : a.auto ? 1 : 0) - (b.gone ? 2 : b.auto ? 1 : 0));
  for (const t of order) drawTown(t, u);

  // land on the wrong side
  for (const e of exclaves) {
    if (!inView(e.x, e.y, 1)) continue;
    const x = sx(e.x, e.y), y = sy(e.x, e.y);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = Math.round(10.5 * u) + 'px ' + FACE;
    if (!free('M' + STATES[e.st].toUpperCase() + 'MMM', x, y, 24 * u)) continue;
    ctx.fillStyle = '#7d1038';
    spaced(STATES[e.st].toUpperCase(), x, y - 5 * u, 2.5 * u);
    ctx.font = 'italic ' + Math.round(10 * u) + 'px ' + FACE;
    halo(acres(e.area) + ' acres', x, y + 6 * u);
    ctx.fillStyle = INK;
  }

  // lakes' names
  ctx.font = 'italic ' + Math.round(10.5 * u) + 'px ' + FACE;
  let shown = 0;
  for (let q = lakes.length - 1; q >= 0 && shown < 6; q--) {
    const l = lakes[q], age = year - l.born;
    if (!l.name || age > 150 || l.area < 6 || !inView(l.cx, l.cy, 2)) continue;
    const m = l.pts[l.pts.length >> 1];
    let dx = m.x - l.cx, dy = m.y - l.cy;
    const d = Math.hypot(dx, dy) || 1;
    const wx = m.x + dx / d * 1.6, wy = m.y + dy / d * 1.6;
    ctx.globalAlpha = Math.min(1, (150 - age) / 30);
    ctx.textAlign = 'center';
    if (!free(l.name, sx(wx, wy), sy(wx, wy), 12 * u)) continue;
    shown++;
    halo(l.name, sx(wx, wy), sy(wx, wy));
  }
  ctx.globalAlpha = 1;
  drawFurniture(u);
}

function drawTown(t, u) {
  {
    const x = sx(t.x, t.y), y = sy(t.x, t.y);
    let right = true;
    if (t.rx !== undefined) right = sx(t.rx, t.ry) <= x;
    if (x < 210) right = true; else if (x > W - 210) right = false;
    ctx.textAlign = right ? 'left' : 'right';
    const lx = x + (right ? 8 : -8);
    if (t.gone) {
      ctx.globalAlpha = Math.max(0, Math.min(0.75, (70 - (year - t.gone)) / 25));
      ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x - 3, y - 3); ctx.lineTo(x + 3, y + 3); ctx.moveTo(x + 3, y - 3); ctx.lineTo(x - 3, y + 3); ctx.stroke();
      ctx.font = 'italic ' + Math.round(10 * u) + 'px ' + FACE;
      const s = 'site of ' + t.name + ', ' + t.gone;
      ctx.fillStyle = INK; ctx.textBaseline = 'middle';
      if (free(s, lx, y, 11 * u)) halo(s, lx, y);
      ctx.globalAlpha = 1;
      return;
    }
    ctx.beginPath(); ctx.arc(x, y, 3.4 * u, 0, 6.3);
    ctx.fillStyle = WATER; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 1.2 * u, 0, 6.3); ctx.fillStyle = INK; ctx.fill();
    ctx.font = Math.round(12.5 * u) + 'px ' + FACE;
    ctx.textBaseline = 'middle';
    if (!free(t.name, lx, y - 5 * u, 9 * u, !t.auto)) return;
    halo(t.name, lx, y - 5 * u);
    const bits = [];
    if (t.since) bits.push(STATES[t.st] + ' since ' + t.since);
    else if (t.st !== t.bank) bits.push('still ' + STATES[t.st]);
    if (t.dist > 3) bits.push(miles(t.dist) + ' mi. from water');
    if (!bits.length) bits.push('est. ' + t.est);
    ctx.font = 'italic ' + Math.round(10 * u) + 'px ' + FACE;
    const s = bits.join(' · ');
    if (free(s, lx, y + 7 * u, 8 * u)) halo(s, lx, y + 7 * u);
  }
}

function drawFurniture(u) {
  {
    const len = 20 * k, x0 = W - 26 - len, y0 = 26;
    ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.fillStyle = INK;
    ctx.fillStyle = 'rgba(207,208,180,.8)'; ctx.fillRect(x0 - 8, y0 - 8, len + 16, 30);
    ctx.fillStyle = INK;
    ctx.strokeRect(x0 + 0.5, y0 + 0.5, len, 4);
    ctx.fillRect(x0, y0, len / 4, 4); ctx.fillRect(x0 + len / 2, y0, len / 4, 4);
    ctx.font = 'italic ' + Math.round(10 * u) + 'px ' + FACE;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('ten miles', x0 + len / 2, y0 + 8);
  }

  // neatline
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3; ctx.strokeRect(7.5, 7.5, W - 15, H - 15);
  ctx.lineWidth = 1; ctx.strokeRect(12.5, 12.5, W - 25, H - 25);
}

// ---------- input ----------
let holding = false, keyHold = false, down = null, holdTimer = 0;
cv.addEventListener('pointerdown', e => {
  if (e.button) return;
  down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
  try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  clearTimeout(holdTimer);
  holdTimer = setTimeout(() => { holding = true; }, 320);
});
cv.addEventListener('pointermove', e => {
  if (down && e.pointerId === down.id && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 14) down.moved = true;
});
function up(e) {
  if (!down || e.pointerId !== down.id) return;
  clearTimeout(holdTimer);
  if (!holding && !down.moved && e.type === 'pointerup') {
    const [wx, wy] = toWorld(down.x, down.y);
    if (!found(wx, wy, false)) note('Nobody would build there.', 0);
  }
  holding = false; down = null;
}
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', up);
cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (e.target instanceof HTMLButtonElement && (e.key === ' ' || e.key === 'Enter')) return;
  if (e.key === ' ') { keyHold = true; e.preventDefault(); }
  else if (e.key === 't' || e.key === 'T') autoByHand();
  else if (e.key === 'r' || e.key === 'R') resurvey();
});
addEventListener('keyup', e => { if (e.key === ' ') keyHold = false; });
addEventListener('blur', () => { keyHold = false; holding = false; });
function autoByHand() {
  for (let n = 0; n < 12; n++) {
    const q = R[Math.floor(rnd() * R.length)];
    if (!inView(q.x, q.y, 6)) continue;
    const a = rnd() * 6.28;
    if (found(q.x + Math.cos(a) * 3, q.y + Math.sin(a) * 3, false)) return;
  }
}
resBtn.addEventListener('click', resurvey);
$('found').addEventListener('click', autoByHand);

// ---------- run ----------
const RATE = reduce ? 1.5 : 3, FAST = reduce ? 3 : 8;
let speed = 1, acc = 0, last = 0;
function frame(t) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (t - last) / 1000 || 0);
  last = t;
  if (document.hidden) return;
  const target = holding || keyHold ? FAST : 1;
  speed += (target - speed) * Math.min(1, dt * 3);
  acc = Math.min(acc + dt * RATE * speed, DT * 3);
  let n = 0;
  while (acc >= DT && n++ < 3) { tick(); acc -= DT; }
  draw();
}
requestAnimationFrame(frame);

})();
