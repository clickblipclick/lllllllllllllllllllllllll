'use strict';
// And get the root.
// A garden bed in section. Everything is invented: the bed, next door, the
// slug. The plants are real species but nothing here is data; the notes are
// common gardening knowledge with no figures in them.
(() => {
const cv = document.getElementById('bed'), ctx = cv.getContext('2d'), live = document.getElementById('say');
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TAU = Math.PI * 2;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const hash = n => { n = Math.sin(n * 127.1 + 3.7) * 43758.5453; return n - Math.floor(n); };
const FONT = 'Charter,"Bitstream Charter","Iowan Old Style",Cambria,Constantia,"DejaVu Serif",serif';
const YEAR = 400, STRETCH = 10, CELL = 2.5, KEY = 'l46.bed';
const pc = {};
const rgb = h => { if (h[0] !== '#') { const m = /(\d+),(\d+),(\d+)/.exec(h); return [+m[1], +m[2], +m[3]]; } return pc[h] || (pc[h] = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]); };
const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); t = clamp(t, 0, 1); return `rgb(${A[0] + (B[0] - A[0]) * t | 0},${A[1] + (B[1] - A[1]) * t | 0},${A[2] + (B[2] - A[2]) * t | 0})`; };

const SP = {
  dand: { name: 'Dandelion', latin: 'Taraxacum officinale' },
  cress: { name: 'Hairy bittercress', latin: 'Cardamine hirsuta' },
  couch: { name: 'Couch grass', latin: 'Elymus repens', gap: 4 },
  bind: { name: 'Hedge bindweed', latin: 'Calystegia sepium', gap: 5 },
  lett: { name: 'Lettuce', latin: 'Lactuca sativa', crop: 1 },
  carr: { name: 'Carrot', latin: 'Daucus carota', crop: 1 },
  pea: { name: 'Sweet pea', latin: 'Lathyrus odoratus', crop: 1 },
  slug: { name: 'Grey field slug', latin: 'Deroceras reticulatum' },
  bee: { name: 'Buff-tailed bumblebee', latin: 'Bombus terrestris' },
};

const bindLo = () => Math.max(24, DEPTH * 0.34), bindHi = () => Math.max(bindLo() + 4, Math.min(DEPTH * 0.58, DEPTH - 9));
let W = 0, H = 0, DPR = 1, S = 1, GY = 0, WW = 0, DEPTH = 0, FENCE = 7, HEAPW = 20, bedL = 0, bedR = 0;
let soilImg = null, LG = new Float32Array(1), lcols = 1, lrows = 1;
let year = 1, T = 20, phase = 'grow', wT = 0, clock = 0, winterText = null;
let plants = [], rhs = [], seeds = [], slots = [], heap = [], heapBase = 0, basket = [], caps = [], parts = [], fliers = [], tossed = [], slugs = [], worms = [];
let wind = 0, rain = 0, wet = 0, nextRain = 55, rainLeft = 0, thrown = 0, peaFlowered = false, germT = 0, srcT = 20, slugT = 0, heapBind = 0;
let hold = null, said = {}, bee = null, kx = -1, kbOn = false, kbShift = false;

// ---------------------------------------------------------------- layout
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  S = Math.min(H / 122, W / 92); GY = Math.round(H * 0.39); WW = W / S; DEPTH = (H - GY) / S;
  FENCE = 7; HEAPW = WW < 150 ? 15 : 20; bedL = FENCE + 1.5; bedR = WW - HEAPW - 1.5;
  lcols = Math.ceil(WW / CELL) + 1; lrows = Math.ceil(DEPTH / CELL) + 1; LG = new Float32Array(lcols * lrows);
  makeSoil();
  for (const c of caps) c.box = null;
}
function makeSoil() {
  const c = document.createElement('canvas'); c.width = cv.width; c.height = Math.max(1, cv.height - Math.round(GY * DPR));
  const g = c.getContext('2d'); g.scale(DPR, DPR);
  const h = H - GY, sub = Math.min(h * 0.74, 66 * S);
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#1c1410'); gr.addColorStop(clamp(sub / h - 0.03, 0.05, 0.9), '#2a1d16'); gr.addColorStop(clamp(sub / h + 0.05, 0.1, 0.95), '#4a3323'); gr.addColorStop(1, '#3d2a1d');
  g.fillStyle = gr; g.fillRect(0, 0, W, h);
  let s = 7; const r = () => hash(s++);
  for (let i = 0, n = W * h / 260; i < n; i++) {
    const x = r() * W, y = r() * h, d = r();
    g.fillStyle = d < 0.5 ? 'rgba(0,0,0,.28)' : d < 0.85 ? 'rgba(150,110,80,.22)' : 'rgba(230,210,180,.2)';
    g.fillRect(x, y, 1 + r() * 1.6, 1 + r() * 1.2);
  }
  for (let i = 0, n = W / 26; i < n; i++) {
    const x = r() * W, y = sub - 20 + r() * (h - sub + 30), a = 3 + r() * 9;
    g.fillStyle = ['#6b594b', '#57483d', '#7a6a5c', '#4c3d33'][i % 4];
    g.beginPath(); g.ellipse(x, y, a * 1.5, a, r() * 3, 0, TAU); g.fill();
  }
  // things other people left: a china shard, and a label for something that got away
  const jx = W * 0.62, jy = Math.min(h - 40, sub + 22);
  g.save(); g.translate(jx, jy); g.rotate(0.5); g.fillStyle = '#e9ecef'; g.beginPath(); g.moveTo(-7, -4); g.lineTo(6, -5); g.lineTo(8, 3); g.lineTo(-4, 5); g.closePath(); g.fill();
  g.strokeStyle = '#3b63b8'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-5, -1); g.quadraticCurveTo(0, -4, 6, 0); g.moveTo(-3, 2); g.quadraticCurveTo(1, 0, 5, 2.5); g.stroke(); g.restore();
  const lx = W * 0.27, ly = Math.min(h - 46, sub + 6);
  g.save(); g.translate(lx, ly); g.rotate(-1.15); g.fillStyle = 'rgba(226,220,200,.55)'; g.beginPath(); g.moveTo(0, -5); g.lineTo(38, -5); g.lineTo(46, 0); g.lineTo(38, 5); g.lineTo(0, 5); g.closePath(); g.fill();
  g.fillStyle = 'rgba(40,30,25,.7)'; g.font = `italic 9px ${FONT}`; g.textBaseline = 'middle'; g.fillText('mint', 6, 0.5); g.restore();
  soilImg = c;
}
const looseAt = (x, y) => { const c = x / CELL | 0, r = y / CELL | 0; return c < 0 || r < 0 || c >= lcols || r >= lrows ? 0 : LG[r * lcols + c]; };
function looseDepth(x) { let d = 0; while (d < DEPTH && looseAt(x, d + 0.1) > 0.45) d += CELL; return d; }

// ---------------------------------------------------------------- sound
let AC = null, master, creakG, creakF, rainG, nbuf;
function audio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  AC = new A(); master = AC.createGain(); master.gain.value = 0.5; master.connect(AC.destination);
  nbuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const loop = () => { const s = AC.createBufferSource(); s.buffer = nbuf; s.loop = true; s.start(); return s; };
  creakF = AC.createBiquadFilter(); creakF.type = 'bandpass'; creakF.Q.value = 9; creakG = AC.createGain(); creakG.gain.value = 0; loop().connect(creakF); creakF.connect(creakG); creakG.connect(master);
  const hp = AC.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2600; rainG = AC.createGain(); rainG.gain.value = 0; loop().connect(hp); hp.connect(rainG); rainG.connect(master);
}
function burst(type, freq, dur, vol, q) {
  if (!AC) return; const t = AC.currentTime, s = AC.createBufferSource(); s.buffer = nbuf; const f = AC.createBiquadFilter(); f.type = type; f.frequency.value = freq; if (q) f.Q.value = q;
  const g = AC.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur + 0.02);
}
function tone(f0, f1, dur, vol, type) {
  if (!AC) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'sine';
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
const snd = {
  snap() { burst('highpass', 2400, 0.05, 0.6); tone(1700, 500, 0.05, 0.25, 'triangle'); },
  pop() { tone(120, 42, 0.16, 0.7); burst('lowpass', 500, 0.12, 0.4); },
  fork() { burst('lowpass', 900, 0.2, 0.55); setTimeout(() => burst('bandpass', 1500, 0.12, 0.25, 1), 70); },
  tick() { burst('highpass', 5000, 0.02, 0.18); },
  zip() { burst('bandpass', 1900 + Math.random() * 900, 0.03, 0.2, 3); },
  flick() { tone(280, 950, 0.14, 0.16); },
  thup() { tone(170, 70, 0.09, 0.35); },
};

// ---------------------------------------------------------------- making things
function newTap(sp, x, o) {
  return Object.assign({ sp, x, age: 0, size: 0, len: 2.5, maxLen: sp === 'dand' ? rnd(28, clamp(DEPTH * 0.6, 34, 60)) : sp === 'carr' ? 16 : sp === 'pea' ? 11 : sp === 'lett' ? 6 : 3.2,
    top: 0, rise: 0, neck: 0, d0: 0, seed: rnd(100), slid: 0, loosen: 0, health: 1, flT: rnd(0, 26), vig: 1, bites: 0, bolt: 0, shake: 0, tw: 0, fired: false, mat: 0, dead: 0, gone: false }, o);
}
const newSh = () => ({ rise: 0, stem: 0, wait: 0, seed: rnd(100), sup: null, dir: Math.random() < 0.5 ? -1 : 1 });
const newRh = (sp, nodes) => ({ sp, nodes, tL: rnd(8), tR: rnd(8), seed: rnd(100), gone: false });
const nd = (x, y, o) => Object.assign({ x, y, shoot: 0, sh: null, out: false }, o);
const rootX = (p, d) => { const q = d + p.d0; return p.x + Math.sin(q * 0.21 + p.seed) * 1.1 + Math.sin(q * 0.07 + p.seed * 2) * 1.6 * q / 40; };
function ensureShoot(P) { if (P.sp === 'bind' && !P.nodes.some(n => n.sh)) { const n = P.nodes[P.nodes.length >> 1]; n.sh = newSh(); n.sh.wait = rnd(3, 7); } }

function sow() {
  plants = plants.filter(p => !SP[p.sp].crop);
  for (const s of slots) { const p = newTap(s.kind, s.x, { size: 0.03 }); s.plant = p; plants.push(p); }
}
function fresh() {
  const bw = bedR - bedL;
  for (let i = 0, n = Math.round(bw * 1.5); i < n; i++) seeds.push({ x: rnd(bedL, bedR), y: Math.random() < 0.24 ? rnd(2.8) : rnd(3, 46), sp: 'cress' });
  for (let i = 0, n = Math.round(bw * 0.3); i < n; i++) seeds.push({ x: rnd(bedL, bedR), y: Math.random() < 0.2 ? rnd(2.8) : rnd(3, 40), sp: 'dand' });
  const nD = Math.max(2, Math.round(bw / 55) + 1);
  for (let i = 0; i < nD; i++) {
    const s = slots[Math.min(slots.length - 1, Math.round((i + 0.6) * slots.length / nD))];
    const p = newTap('dand', (s ? s.x : bedL + bw / 2) + (i % 2 ? 6.5 : -6.5), { size: 0.9, vig: 2 }); p.len = p.maxLen * rnd(0.75, 1); p.flT = 26 + i * 9; plants.push(p);
  }
  for (let i = 0, n = Math.round((bedR - bedL) / 22); i < n; i++) plants.push(newTap('cress', rnd(bedL + 12, bedR - 4), { age: rnd(8, 34) }));
  const cx = bedR - rnd(10, 22), cn = [];
  for (let i = 0; i < 5; i++) cn.push(nd(cx + (i - 2) * 4, rnd(5, 8), { shoot: 1 }));
  rhs.push(newRh('couch', cn));
  const by = rnd(bindLo() + 3, bindHi() - 2);
  const b = newRh('bind', [nd(FENCE - 2, by), nd(FENCE + 3, by + 2), nd(FENCE + 8, by - 3), nd(FENCE + 13, by + 1)]); b.nodes[3].sh = newSh(); b.nodes[3].sh.rise = 0.6; rhs.push(b);
}
function layoutSlots() {
  slots = []; const kinds = ['lett', 'carr', 'pea', 'lett', 'carr', 'lett', 'pea', 'carr'];
  const a = bedL + 15, b = bedR - 7, n = Math.max(2, Math.floor((b - a) / 13) + 1), gap = (b - a) / (n - 1);
  for (let i = 0; i < n; i++) slots.push({ x: a + i * gap, kind: kinds[i % kinds.length], plant: null });
}
function save() {
  try {
    const taps = plants.filter(p => p.sp === 'dand' && !p.gone && (p.top > 0 || p.size > 0.3)).map(p => [+p.x.toFixed(1), +p.len.toFixed(1), +p.top.toFixed(1), +p.seed.toFixed(2), +p.d0.toFixed(1), +p.maxLen.toFixed(1), +p.rise.toFixed(1), +p.size.toFixed(2)]);
    const rh = rhs.filter(P => !P.gone && P !== (hold && hold.P)).map(P => [P.sp, P.nodes.map(n => [+n.x.toFixed(1), +n.y.toFixed(1), n.sh ? 1 : 0])]);
    localStorage.setItem(KEY, JSON.stringify({ v: 1, y: year, t: phase === 'winter' ? YEAR - 1 : Math.floor(T), th: thrown, sc: seeds.filter(s => s.sp === 'cress').length, sd: seeds.filter(s => s.sp === 'dand').length, taps, rh, hb: heapBase + heap.length * 0.25 }));
  } catch (e) { /* private mode: the bed starts again */ }
}
function load() {
  let d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) { d = null; }
  if (!d || d.v !== 1 || !Array.isArray(d.taps) || !Array.isArray(d.rh)) return false;
  year = Math.max(1, d.y | 0); T = clamp(+d.t || 0, 0, YEAR - 2); thrown = d.th | 0; heapBase = clamp(+d.hb || 0, 0, 14);
  for (const a of d.taps) { if (!(a[0] > bedL && a[0] < bedR)) continue; const p = newTap('dand', a[0], { len: a[1], top: Math.min(a[2], DEPTH - 8), seed: a[3], d0: a[4], maxLen: a[5], rise: a[6] || 0, size: a[7] || 0, vig: 2 }); plants.push(p); }
  for (const a of d.rh) { if (!SP[a[0]] || !SP[a[0]].gap) continue; const ns = a[1].filter(n => n[0] < bedR + 6).map(n => nd(n[0], Math.min(n[1], DEPTH - 6), { shoot: a[0] === 'couch' ? 1 : 0, sh: n[2] ? newSh() : null })); if (ns.length) rhs.push(newRh(a[0], ns)); }
  const bw = bedR - bedL;
  for (let i = 0, n = Math.min(d.sc | 0, bw * 5); i < n; i++) seeds.push({ x: rnd(bedL, bedR), y: Math.random() < 0.2 ? rnd(2.8) : rnd(3, 46), sp: 'cress' });
  for (let i = 0, n = Math.min(d.sd | 0, bw * 2); i < n; i++) seeds.push({ x: rnd(bedL, bedR), y: Math.random() < 0.2 ? rnd(2.8) : rnd(3, 40), sp: 'dand' });
  return true;
}
function init() {
  resize(); layoutSlots();
  if (!load()) fresh();
  sow();
  const f = T / YEAR; for (const s of slots) s.plant.size = clamp(0.03 + (T - 0) / 190, 0.03, 0.8) * (f > 0.5 ? 0.8 : 1);
  for (let i = 0; i < 3; i++) worms.push({ x: rnd(bedL, bedR), y: rnd(10, Math.min(50, DEPTH - 10)), dir: i % 2 ? 1 : -1, sp: 0.5, ph: rnd(9) });
}

// ---------------------------------------------------------------- notes
function say(key, x, y, sp, note) {
  if (said[key]) return; said[key] = 1; const s = SP[sp];
  caps.push({ x, y, t: 0, name: s.name, latin: s.latin, note, box: null });
  if (caps.length > 3) caps.shift();
  live.textContent = `${s.name}, ${s.latin}. ${note}`;
}

// ---------------------------------------------------------------- the fork
function fork(x, y) {
  x = clamp(x, bedL, bedR); const d0 = looseDepth(x), depth = Math.min(Math.max(y + 2, 12), d0 + 20, DEPTH - 2);
  const was = (nx, ny) => looseAt(nx, ny) < 0.4;
  let woke = 0, cut = null;
  for (const P of rhs) {
    if (P === (hold && hold.P)) continue;
    for (let k = 1; k < P.nodes.length; k++) { const n = P.nodes[k]; if (Math.abs(n.x - x) < 5 && n.y < depth && was(n.x, n.y) && Math.random() < (P.sp === 'bind' ? 0.3 : 0.22)) { const rest = P.nodes.splice(k); const Q = newRh(P.sp, rest); rhs.push(Q); ensureShoot(P); ensureShoot(Q); cut = { x: n.x, y: n.y, sp: P.sp }; break; } }
  }
  for (const p of plants) {
    if (p.gone || p.dead) continue;
    if (SP[p.sp].crop) { if (Math.abs(p.x - x) < 7) { p.health -= 0.16; p.shake = 1; } continue; }
    if (p.sp !== 'dand' || p === (hold && hold.p)) continue;
    const dc = depth - p.top - 1; if (dc > 4 && dc < p.len - 3 && Math.abs(rootX(p, dc) - x) < 2.2 && was(rootX(p, dc), depth - 1) && Math.random() < 0.3) {
      const q = newTap('dand', p.x, { seed: p.seed, d0: p.d0 + dc, top: p.top + dc, len: p.len - dc, maxLen: p.maxLen, vig: 3 }); p.len = dc; p.maxLen = dc; plants.push(q); cut = { x: rootX(p, dc), y: p.top + dc, sp: 'dand' };
    }
  }
  for (let r = 0; r * CELL < depth; r++) for (let c = Math.floor((x - 5) / CELL); c <= (x + 5) / CELL; c++) { if (c < 0 || c >= lcols || r >= lrows) continue; const e = 1 - Math.abs((c + 0.5) * CELL - x) / 7; LG[r * lcols + c] = Math.max(LG[r * lcols + c], clamp(e * 1.6, 0, 1)); }
  for (const s of seeds) if (Math.abs(s.x - x) < 5 && s.y < depth) { const o = s.y; s.y = rnd(depth); s.x += rnd(-1, 1); if (o >= 3 && s.y < 3) woke++; }
  for (const w of worms) if (Math.abs(w.x - x) < 9 && w.y < depth + 4) { w.sp = 7; w.dir = w.x < x ? -1 : 1; }
  for (let i = 0; i < (RM ? 4 : 12); i++) parts.push({ k: 'crumb', x: x + rnd(-4, 4), y: -0.3, vx: rnd(-9, 9), vy: rnd(-22, -8), t: 0, life: rnd(0.5, 1) });
  parts.push({ k: 'tines', x, y: depth, t: 0, life: 0.35 });
  snd.fork();
  if (cut) { parts.push({ k: 'cut', x: cut.x, y: cut.y, t: 0, life: 0.8 }); snd.snap(); if (cut.sp === 'bind') say('bindcut', cut.x, cut.y, 'bind', 'Each piece the fork cuts off is a new plant.'); else if (cut.sp === 'dand') say('dandcut', cut.x, cut.y, 'dand', 'Cut in two with the fork. Now there are two.'); else say('couchcut', cut.x, cut.y, 'couch', 'Chopped. Every length with a joint in it will grow.'); }
  else if (woke > 1) say('seedbank', x, 6, 'cress', 'Buried seed keeps for years. Digging brings it up to the light.');
}

// ---------------------------------------------------------------- seeds in the air
function fireCress(p) {
  if (p.fired) return; p.fired = true;
  for (let i = 0; i < 9; i++) fliers.push({ k: 'seed', x: p.x, y: -4, vx: rnd(-22, 22), vy: rnd(-26, -10) });
  snd.tick(); setTimeout(snd.tick, 60); setTimeout(snd.tick, 130);
}
const dandHead = p => ({ x: rootX(p, 0) + Math.sin(p.seed * 3) * 2.2, y: -(7 + 4 * p.size) - p.slid });
const flState = p => p.sp !== 'dand' || p.size < 0.72 || p.top > 0 || phase === 'winter' ? 0 : p.flT < 28 ? 0 : p.flT < 33 ? 1 : p.flT < 48 ? 2 : p.flT < 52 ? 3 : 4;
function blowClock(x, y) { for (let i = 0; i < 9; i++) fliers.push({ k: 'pap', x: x + rnd(-1, 1), y: y + rnd(-1, 1), vx: rnd(-3, 3) + wind * 0.3, vy: rnd(-5, -1), ph: rnd(9) }); }

// ---------------------------------------------------------------- picking and holding
function pick(pt) {
  let best = null, bs = 1e9; const pm = Math.max(3, 20 / S);
  for (const P of rhs) {
    if (P.gone) continue;
    for (let k = 0; k < P.nodes.length; k++) {
      const n = P.nodes[k];
      if (P.sp === 'couch') { if (n.shoot > 0.3 && Math.abs(pt.x - n.x) < Math.max(2.4, pm * 0.7) && pt.y > -11) { const sc = Math.abs(pt.x - n.x) / 3 + 0.1; if (sc < bs) { bs = sc; best = { k: 'rh', P, i: k }; } } }
      else if (n.sh && n.sh.stem > 1.5) {
        const sh = n.sh; let hit = Math.abs(pt.x - n.x) < 3 && pt.y > -5;
        if (sh.sup) hit = hit || (Math.abs(pt.x - sh.sup.x) < 3.4 && pt.y > -(sh.stem + 2)); else { const e = n.x + sh.dir * sh.stem * 0.9; hit = hit || (pt.x > Math.min(n.x, e) - 1 && pt.x < Math.max(n.x, e) + 1 && pt.y > -5); }
        if (hit && bs > -0.5) { bs = -0.5; best = { k: 'bind', P, i: k }; }
      }
    }
  }
  for (const p of plants) {
    if (p.gone || p.top > 0 || p.dead > 6) continue;
    const hw = p.sp === 'dand' ? 3 + 5 * p.size : p.sp === 'lett' ? 2 + 5 * p.size : 3, hh = p.sp === 'dand' ? 7 + 7 * p.size : p.sp === 'lett' ? 8 + p.bolt * 14 : p.sp === 'carr' ? 3 + 9 * p.size : p.sp === 'pea' ? 10 : 6;
    const dx = Math.abs(pt.x - rootX(p, 0)); if (dx < Math.max(hw, pm) && pt.y > -hh - 3 - p.slid) { const sc = dx / Math.max(hw, pm); if (sc < bs) { bs = sc; best = { k: 'tap', p }; } }
  }
  return best;
}
function slugAt(pt) { for (const s of slugs) if ((s.st === 'crawl' || s.st === 'eat') && Math.abs(pt.x - s.x) < Math.max(4, 22 / S) && pt.y > -7 && pt.y < 3) return s; return null; }
function flick(s) {
  s.st = 'fly'; s.vx = -(s.x + 8) / 0.9; s.vy = -75; s.y = -1; thrown++; snd.flick();
  say('slug', s.x, 5, 'slug', 'Over the fence. It knows the way back.');
}
function startHold(g, pt, id) {
  if (g.k === 'tap') {
    const p = g.p; p.shake = 0.6; hold = { k: 'tap', p, id, hx: pt.x, hy: pt.y, gy: pt.y + p.slid, Tn: 0, over: 0, piece: null };
    if (flState(p) === 4) { const h = dandHead(p); blowClock(h.x, h.y); p.flT = 0; say('clock', p.x, 8, 'dand', 'Each seed has its own parachute. You have just helped.'); }
    if (p.sp === 'cress' && p.age > 40 && !p.fired) { fireCress(p); say('pods', p.x, 6, 'cress', 'A ripe pod fires at a touch. It wanted pulling a week ago.'); }
  } else if (g.k === 'bind') {
    const n = g.P.nodes[g.i];
    if (looseAt(n.x, n.y) > 0.4 && looseAt(n.x, n.y * 0.5) > 0.4 && looseAt(n.x, 1.5) > 0.4) beginRh(g.P, g.i, pt, id);
    else hold = { k: 'stem', P: g.P, n, id, hx: pt.x, hy: pt.y, gy: pt.y, gx: pt.x, piece: null };
  } else beginRh(g.P, g.i, pt, id);
}
function beginRh(P, i, pt, id) {
  const n = P.nodes[i]; n.out = true;
  hold = { k: 'rh', P, i, L: i, R: i, cutL: false, cutR: false, id, hx: pt.x, hy: pt.y, gy: pt.y, gx: pt.x, cd: 0, snapped: false, pts: [{ x: n.x, y: n.y, px: n.x, py: n.y }], n0: P.nodes.length };
}
function makePiece(sp, len, o) {
  const n = Math.max(2, Math.ceil(len / 2.5) + 1), pts = [];
  for (let i = 0; i < n; i++) pts.push({ x: hold.hx, y: hold.hy + 3 + i * len / (n - 1), px: hold.hx, py: hold.hy + 3 + i * len / (n - 1) });
  return Object.assign({ sp, len, pts, gap: len / (n - 1) }, o);
}
function snapTap() {
  const h = hold, p = h.p; snd.snap();
  const isRoot = p.sp === 'dand' || p.sp === 'carr';
  const d = isRoot ? p.slid + (p.len - p.slid) * clamp(0.14 + p.loosen * 0.95 + rnd(0.1), 0.12, 0.88) : 0.8;
  h.piece = makePiece(p.sp, d, { size: p.size, seed: p.seed, d0: p.d0, fl: flState(p), bolt: p.bolt, ok: false, w0: rootW(p) });
  const wy = Math.max(1.5, d - p.slid);
  parts.push({ k: 'cut', x: rootX(p, d), y: wy, t: 0, life: 0.8 });
  if (p.sp === 'dand') {
    if (p.len - d < 1.5) p.gone = true;
    else { p.top = wy; p.d0 += d; p.len -= d; p.size = 0; p.slid = 0; p.loosen = 0; p.rise = 0; p.neck = 0; p.vig = 3; p.flT = 0; }
    say('dandsnap', p.x, wy + 2, 'dand', 'Any piece of root left in the ground makes a new plant.');
  } else {
    p.gone = true;
    if (p.sp === 'carr') { parts.push({ k: 'stub', x: rootX(p, d), y: wy, len: p.len - d, w: rootW(p) * (1 - d / p.len), t: 0, life: 40, seed: p.seed, d0: p.d0 + d, px: p.x }); say('carrsnap', p.x, wy + 4, 'carr', 'The other half is still down there.'); }
    else if (SP[p.sp].crop) say('yours', p.x, 7, p.sp, 'That one was yours.');
  }
  h.k = 'piece';
}
function freeTap() {
  const h = hold, p = h.p; snd.pop(); p.gone = true;
  const ripe = p.sp === 'lett' ? p.size > 0.92 && p.bolt < 0.3 : p.sp === 'carr' ? p.size > 0.88 : false;
  h.piece = makePiece(p.sp, p.len, { size: p.size, seed: p.seed, d0: p.d0, fl: flState(p), bolt: p.bolt, ok: ripe, w0: rootW(p), neck: p.neck });
  for (let i = 0; i < 6; i++) parts.push({ k: 'crumb', x: p.x + rnd(-2, 2), y: -0.5, vx: rnd(-8, 8), vy: rnd(-16, -5), t: 0, life: rnd(0.4, 0.8) });
  if (p.sp === 'dand' && p.len > 20) say('dandwhole', p.x, 9, 'dand', 'The whole root, to the tip. This is rare.');
  if (SP[p.sp].crop && !ripe) say('yours', p.x, 7, p.sp, 'That one was yours.');
  if (bee && bee.at === p && p.sp === 'dand') say('bee', p.x, 10, 'bee', 'It was on that.');
  h.k = 'piece';
}
function splitLeft() { const h = hold; if (h.cutL) return; h.cutL = true; if (h.L > 0) { const rest = h.P.nodes.splice(0, h.L); const Q = newRh(h.P.sp, rest); rhs.push(Q); ensureShoot(Q); h.i -= h.L; h.R -= h.L; h.L = 0; } }
function splitRight() { const h = hold; if (h.cutR) return; h.cutR = true; if (h.R < h.P.nodes.length - 1) { const rest = h.P.nodes.splice(h.R + 1); const Q = newRh(h.P.sp, rest); rhs.push(Q); ensureShoot(Q); } }
function release() {
  const h = hold; if (!h) return; hold = null; if (creakG) creakG.gain.value = 0;
  if (h.k === 'piece') { const pc = h.piece; toss(pc.sp, pc.pts[0].x, pc.pts[0].y, pc.ok, pc.fl, pc.len, pc.size); }
  else if (h.k === 'rh') {
    hold = h; const whole = !h.snapped && h.L === 0 && h.R === h.P.nodes.length - 1 && !h.cutL && !h.cutR; splitLeft(); splitRight(); hold = null;
    h.P.gone = true; const n = h.P.nodes.length;
    toss(h.P.sp, h.hx, h.hy, false, 0, n * SP[h.P.sp].gap, 1);
    if (h.P.sp === 'couch') { if (whole && n > 3) say('couchwhole', h.gx, 10, 'couch', 'All of it, for once.'); else if (n > 3) say('couchsnap', h.gx, 12, 'couch', 'It was all one plant. Some of it still is.'); }
  }
}
function toss(sp, x, y, ok, fl, len, size) {
  const toBasket = ok, tx = toBasket ? bedL + 6 + rnd(-2, 2) : bedR + 3 + rnd(0, HEAPW - 4), ty = -3;
  tossed.push({ sp, x0: x, y0: y, tx, ty, t: 0, ok, fl, len, size, seed: rnd(100) });
}

// ---------------------------------------------------------------- pulling
function rootW(p) { return p.sp === 'dand' ? 0.4 + 0.55 * Math.min(1, p.len / 34) : p.sp === 'carr' ? 0.3 + 1.4 * p.size : 0.2; }
function grip(p) {
  const li = p.len - p.slid; const b = p.sp === 'dand' ? 0.25 + li / 26 : p.sp === 'carr' ? 0.22 + li / 30 : p.sp === 'pea' ? 0.3 : p.sp === 'lett' ? 0.2 : 0.1;
  let lo = 0; for (let k = 1; k <= 4; k++) { const d = li * k / 4; lo += looseAt(rootX(p, d + p.slid), d); } lo /= 4;
  return b * (1 - p.loosen) * (1 - 0.75 * lo) * (1 - 0.4 * wet);
}
function strand(pts, gap, pin, ax, bx, dt) {
  // verlet: pts[pin.i] is held at pin; ax / bx are optional anchors for the two ends
  const g = 60 * dt * dt;
  for (const q of pts) { const vx = (q.x - q.px) * 0.94, vy = (q.y - q.py) * 0.94; q.px = q.x; q.py = q.y; q.x += vx; q.y += vy + g; }
  for (let it = 0; it < 5; it++) {
    pts[pin.i].x = pin.x; pts[pin.i].y = pin.y;
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.001, f = (d - gap) / d * 0.5; a.x += dx * f; a.y += dy * f; b.x -= dx * f; b.y -= dy * f; }
    if (ax) { const a = pts[0], dx = ax.x - a.x, dy = ax.y - a.y, d = Math.hypot(dx, dy); if (d > gap) { a.x += dx * (d - gap) / d; a.y += dy * (d - gap) / d; } }
    if (bx) { const a = pts[pts.length - 1], dx = bx.x - a.x, dy = bx.y - a.y, d = Math.hypot(dx, dy); if (d > gap) { a.x += dx * (d - gap) / d; a.y += dy * (d - gap) / d; } }
  }
  pts[pin.i].x = pin.x; pts[pin.i].y = pin.y;
}
function updateHold(dt) {
  const h = hold; if (!h) return;
  if (kbOn && h.id === 'kb') h.hy -= (kbShift ? 60 : 4.5) * dt;
  let creak = 0;
  if (h.k === 'tap') {
    const p = h.p; if (p.gone) { hold = null; return; }
    const ext = Math.max(0, h.gy - h.hy), g = grip(p); let Tn = (ext - p.slid) / STRETCH;
    if (Tn > g) { p.slid += (Tn - g) * 150 * dt; if ((ext - p.slid) / STRETCH < g) p.slid = ext - g * STRETCH; Tn = (ext - p.slid) / STRETCH; if (Math.random() < 0.3) parts.push({ k: 'crumb', x: p.x + rnd(-1.5, 1.5), y: -0.3, vx: rnd(-5, 5), vy: rnd(-9, -3), t: 0, life: 0.4 }); }
    if (Tn > 0.3 && Tn > 0.5 * Math.min(g, 1)) p.loosen = Math.min(0.9, p.loosen + dt * 0.15 * Tn);
    h.Tn = Tn; creak = Tn;
    if (Tn >= 1) { h.over += dt * (Tn > 1.3 ? 12 : 1); if (h.over > 0.14) { snapTap(); return; } } else h.over = 0;
    if (p.slid >= p.len - 0.4) freeTap();
  } else if (h.k === 'stem') {
    const ext = Math.hypot(h.hx - h.gx, h.hy - h.gy); creak = ext / 7;
    if (ext > 6) {
      const sh = h.n.sh, len = Math.max(3, sh.stem); snd.snap();
      h.piece = makePiece('bind', len, { size: 1, seed: sh.seed, stemOnly: true, fl: 0, ok: false, w0: 0.2 });
      sh.stem = 0; sh.wait = 7; sh.sup = null;
      const cand = h.P.nodes.filter(n => !n.sh); if (cand.length && h.P.nodes.filter(n => n.sh).length < 4) cand[Math.random() * cand.length | 0].sh = newSh();
      say('bindstem', h.n.x, Math.min(h.n.y - 6, 20), 'bind', 'The stem is the part it can spare. The rest is down here.');
      h.k = 'piece';
    }
  } else if (h.k === 'rh') {
    const P = h.P, gap = SP[P.sp].gap, n0 = P.nodes[h.i];
    const k = clamp(Math.max(0, h.gy - h.hy) / 6, 0, 1);
    const pin = { i: h.i - h.L, x: lerp(n0.x, h.hx, k), y: Math.min(n0.y, h.hy + n0.y + (P.sp === 'couch' ? -n0.y + 2 : 0) + (h.gy < 0 ? -h.gy : 0)) };
    h.cd -= dt;
    const side = (dir) => {
      const j = dir < 0 ? h.L - 1 : h.R + 1; if (j < 0 || j >= P.nodes.length) return null;
      const a = P.nodes[j], need = Math.hypot(pin.x - a.x, pin.y - a.y), have = Math.abs(h.i - j) * gap;
      if (need > have) {
        let can = P.sp === 'couch' || looseAt(a.x, a.y) > 0.4, slow = false;
        if (P.sp === 'couch') for (const s of slots) if (s.plant && !s.plant.gone && !s.plant.dead && Math.abs(s.x - a.x) < 3.5) { slow = true; if (h.cd <= 0) { s.plant.health -= 0.07; s.plant.shake = 1; } }
        if (can && h.cd <= 0) {
          a.out = true; if (a.sh) { a.sh.stem = 0; a.sh.sup = null; }
          if (dir < 0) { h.pts.unshift({ x: a.x, y: a.y, px: a.x, py: a.y }); h.L = j; } else { h.pts.push({ x: a.x, y: a.y, px: a.x, py: a.y }); h.R = j; }
          h.cd = slow ? 0.32 : 0.05; snd.zip(); if (!RM) parts.push({ k: 'crumb', x: a.x, y: Math.min(a.y, 0) - 0.3, vx: rnd(-5, 5), vy: rnd(-10, -3), t: 0, life: 0.4 });
        } else if (need - have > (can ? 7 : 4.5)) {
          snd.snap(); h.snapped = true; parts.push({ k: 'cut', x: a.x, y: a.y, t: 0, life: 0.8 });
          if (dir < 0) splitLeft(); else splitRight();
          if (P.sp === 'bind') say('bindsnap', a.x, a.y + 3, 'bind', 'It breaks wherever the soil still holds it, and it goes down further than you will.');
          return null;
        }
        creak = Math.max(creak, (need - have) / 5);
      }
      return a;
    };
    const aL = h.cutL ? null : side(-1), aR = h.cutR ? null : side(1);
    const pinNow = { i: h.i - h.L, x: pin.x, y: pin.y };
    strand(h.pts, gap, pinNow, h.cutL || h.L === 0 ? null : aL || P.nodes[h.L - 1], h.cutR || h.R === P.nodes.length - 1 ? null : aR || P.nodes[h.R + 1], dt);
  }
  if (hold && hold.k === 'piece') { const pc = hold.piece; strand(pc.pts, pc.gap, { i: 0, x: hold.hx, y: hold.hy + (pc.stemOnly ? 0 : 2 + 3 * pc.size) }, null, null, dt); }
  if (creakG) { const v = clamp(creak - 0.4, 0, 1); creakG.gain.value = v * 0.35 * (0.6 + 0.4 * Math.random()); creakF.frequency.value = 170 + creak * 520; }
}

// ---------------------------------------------------------------- growing
function update(dt) {
  clock += dt;
  const f = T / YEAR, grow = phase === 'winter' ? 0 : (f > 0.88 ? lerp(1, 0.25, (f - 0.88) / 0.12) : 1) * (1 + wet * 0.5), gdt = dt * grow;
  if (phase === 'grow') { T += dt; if (T >= YEAR) startWinter(); } else { wT += dt; if (wT > 17) newYear(); }
  wind = 6 * Math.sin(clock * 0.05) + 3.5 * Math.sin(clock * 0.13 + 1) + 1.5 * Math.sin(clock * 0.7);
  // weather
  if (phase === 'grow') { nextRain -= dt; if (nextRain <= 0) { rainLeft = rnd(12, 18); nextRain = rnd(70, 110); } }
  if (rainLeft > 0) { rainLeft -= dt; rain = Math.min(1, rain + dt * 0.5); wet = Math.min(1, wet + dt * 0.2); } else { rain = Math.max(0, rain - dt * 0.5); wet = Math.max(0, wet - dt / 45); }
  if (rainG) rainG.gain.value = rain * 0.05;
  for (let i = 0; i < LG.length; i++) if (LG[i] > 0) LG[i] = Math.max(0, LG[i] - dt / 150);

  // crops: light and trouble
  for (const s of slots) { const p = s.plant; if (p) p.tw = 0; }
  for (const P of rhs) if (P.sp === 'bind') for (const n of P.nodes) if (n.sh && n.sh.sup && n.sh.sup.plant && n.sh.stem > 4) n.sh.sup.plant.tw++;

  for (const p of plants) {
    if (p.gone) continue; p.age += gdt; p.shake = Math.max(0, p.shake - dt * 2);
    const held = hold && hold.p === p;
    if (!held && p.slid > 0) p.slid = Math.max(0, p.slid - dt * 0.25);
    if (!held) p.loosen = Math.max(0, p.loosen - dt * 0.01);
    if (p.dead) { p.dead += dt; if (p.dead > 26) p.gone = true; continue; }
    if (p.sp === 'dand') {
      if (p.top > 0) { p.rise += 1.3 * gdt; if (p.rise >= p.top) { p.neck = p.top; p.len += p.top; p.d0 -= p.top; p.top = 0; p.rise = 0; p.size = 0.06; } }
      else { p.size = Math.min(1, p.size + gdt / (p.vig > 1 ? 45 : 110)); p.len = Math.min(p.maxLen + p.neck, p.len + gdt * 0.16); p.flT += gdt * (f > 0.1 && f < 0.86 ? 1 : 0);
        if (flState(p) === 4 && !held && (p.flT > 68 || Math.abs(wind) > 8.5)) { const h = dandHead(p); blowClock(h.x, h.y); p.flT = 0; } }
    } else if (p.sp === 'cress') {
      p.size = Math.min(1, p.age / 38); p.len = 1 + 2.2 * p.size;
      if (p.age > 62 && !p.fired) fireCress(p);
      if (p.age > 78) p.dead = 0.01;
    } else {
      let shade = 0, under = 0;
      for (const q of plants) if (!q.gone && !q.dead && !SP[q.sp].crop && q.top === 0 && Math.abs(q.x - p.x) < 8) shade += q.size * (q.sp === 'dand' ? 0.3 : 0.07);
      for (const P of rhs) if (P.sp === 'couch') for (const n of P.nodes) if (Math.abs(n.x - p.x) < 5) under++;
      const light = Math.max(0.12, 1 - shade - under * 0.035 - p.tw * 0.22);
      const rate = p.sp === 'lett' ? 150 : p.sp === 'carr' ? 195 : 160;
      p.size = Math.min(1, p.size + gdt / rate * light * clamp(p.health, 0.2, 1));
      p.len = p.sp === 'carr' ? 3 + 13 * p.size : p.sp === 'pea' ? 4 + 7 * p.size : 2 + 4 * p.size;
      const stress = p.tw * 0.025 + under * 0.003 + (light < 0.4 ? 0.008 : 0);
      p.health = Math.min(1, p.health + (stress > 0 ? -stress : 0.012) * dt);
      if (p.sp === 'lett' && p.size >= 1) { p.mat += dt; if (p.mat > 85 || f > 0.8) p.bolt = Math.min(1, p.bolt + dt / 22); }
      if (p.sp === 'pea' && p.size > 0.7 && p.health > 0.5 && f > 0.3 && f < 0.85) { p.fl = Math.min(1, (p.fl || 0) + dt / 10); if (p.fl > 0.9) peaFlowered = true; } else if (p.sp === 'pea') p.fl = Math.max(0, (p.fl || 0) - dt / 10);
      if (p.health <= 0) { p.dead = 0.01; say('died' + p.sp, p.x, 8, p.sp, 'Cannot manage without you. Could not manage with you, either.'); }
    }
  }
  // runners
  let nCouch = 0, nBind = 0; for (const P of rhs) if (!P.gone) { if (P.sp === 'couch') nCouch += P.nodes.length; else nBind += P.nodes.length; }
  for (const P of rhs) {
    if (P.gone || (hold && hold.P === P)) continue;
    const couch = P.sp === 'couch', per = couch ? 18 : 13, gap = SP[P.sp].gap, cap = couch ? nCouch < (bedR - bedL) * 0.5 : nBind < (bedR - bedL) * 0.34;
    P.tL += gdt; P.tR += gdt;
    for (const end of [0, 1]) {
      if ((end ? P.tR : P.tL) < per) continue; if (end) P.tR = rnd(-3, 0); else P.tL = rnd(-3, 0);
      if (!cap || P.nodes.length > 30) continue;
      const a = end ? P.nodes[P.nodes.length - 1] : P.nodes[0], dir = P.nodes.length > 1 ? Math.sign((end ? a.x - P.nodes[P.nodes.length - 2].x : a.x - P.nodes[1].x)) || (end ? 1 : -1) : (end ? 1 : -1);
      const x = a.x + dir * gap * rnd(0.75, 1); if (x < bedL + 0.5 || x > bedR - 0.5) continue;
      const y = couch ? clamp(a.y + rnd(-1.2, 1.2), 4, 9.5) : clamp(a.y + rnd(-5, 5), bindLo(), bindHi());
      const n = nd(x, y); if (!couch && P.nodes.filter(q => q.sh).length < 3 && Math.random() < 0.45) n.sh = newSh();
      if (end) P.nodes.push(n); else P.nodes.unshift(n);
    }
    for (const n of P.nodes) {
      if (couch) n.shoot = Math.min(1, n.shoot + gdt / 9);
      else if (n.sh) {
        const sh = n.sh; if (sh.wait > 0) { sh.wait -= gdt; continue; }
        if (sh.rise < 1) sh.rise = Math.min(1, sh.rise + 2.2 * gdt / n.y);
        else {
          if (!sh.sup || (sh.sup.plant && (sh.sup.plant.gone || sh.sup.plant.dead) && !sh.sup.cane)) { sh.sup = null; let bd = 10; for (const s of slots) { const ok = s.kind === 'pea' || (s.plant && !s.plant.gone && !s.plant.dead && s.plant.size > 0.3); const d = Math.abs(s.x - n.x); if (ok && d < bd) { bd = d; sh.sup = { x: s.x, plant: s.plant && !s.plant.gone ? s.plant : null, cane: s.kind === 'pea', h: s.kind === 'pea' ? 34 : s.kind === 'carr' ? 9 : 7 }; } } }
          const max = sh.sup ? sh.sup.h + 5 : 13; sh.stem = Math.min(max, sh.stem + 1.5 * gdt);
        }
      }
    }
  }
  // next door, and the heap, send more
  srcT -= gdt; if (srcT <= 0) { srcT = 45; let near = false; for (const P of rhs) if (P.sp === 'bind' && !P.gone) for (const n of P.nodes) if (n.x < bedL + 12) near = true;
    if (!near && phase === 'grow') { const y = rnd(bindLo() + 2, bindHi()); const b = newRh('bind', [nd(FENCE - 2, y), nd(FENCE + 3, y + rnd(-2, 2))]); b.nodes[1].sh = newSh(); rhs.push(b); } }
  if (heapBind > 0) { heapBind -= gdt; if (heapBind <= 0) { const b = newRh('bind', [nd(bedR + 2, 9), nd(bedR - 3, 15), nd(bedR - 8, 24)]); b.nodes[1].sh = newSh(); rhs.push(b); say('heapbind', bedR - 4, 16, 'bind', 'Never put it on the heap. It has rooted there and come back.'); } }
  // seed bank
  germT += dt * grow; if (germT > 1) { germT = 0; let nAnn = 0; for (const p of plants) if (p.sp === 'cress' && !p.gone) nAnn++;
    if (f > 0.02 && f < 0.82) for (let i = seeds.length - 1; i >= 0; i--) { const s = seeds[i]; if (s.y >= 3 || Math.random() > (s.sp === 'cress' ? 0.022 : 0.012)) continue; if (s.sp === 'cress' && nAnn > (bedR - bedL) / 5.5) continue;
      let crowd = false; for (const p of plants) if (!p.gone && Math.abs(p.x - s.x) < 2.4) { crowd = true; break; } if (crowd) continue;
      seeds.splice(i, 1); plants.push(s.sp === 'cress' ? newTap('cress', s.x) : newTap('dand', s.x, { len: 2 })); if (s.sp === 'cress') nAnn++; }
    while (seeds.length > 600) seeds.splice(Math.random() * seeds.length | 0, 1); }
  // things in the air
  for (const q of fliers) {
    if (q.k === 'seed') { q.vy += 70 * dt; q.x += q.vx * dt; q.y += q.vy * dt; }
    else { q.vx = lerp(q.vx, wind * 0.9, dt * 1.5); q.vy = lerp(q.vy, 1.6 + Math.sin(q.ph + clock * 2.4) * 0.9, dt * 1.2); q.x += q.vx * dt; q.y += q.vy * dt; }
    if (q.y >= 0) { q.gone = true; if (q.x > bedL && q.x < bedR) seeds.push({ x: q.x, y: rnd(1.6), sp: q.k === 'seed' ? 'cress' : 'dand' }); }
    else if (q.x < -4 || q.x > WW + 4 || q.y < -GY / S - 6) q.gone = true;
  }
  fliers = fliers.filter(q => !q.gone);
  if (phase === 'grow' && f > 0.15 && f < 0.8 && wind > 5 && Math.random() < dt * 0.05) fliers.push({ k: 'pap', x: FENCE + 1, y: -Math.min(44, GY / S - 7) - rnd(0, 6), vx: wind, vy: 0, ph: rnd(9) });
  // thrown things
  for (const q of tossed) { q.t += dt / 0.65; if (q.t >= 1) { q.gone = true; if (q.ok) basket.push({ sp: q.sp, seed: q.seed }); else { heap.push({ sp: q.sp, t: 0, fl: q.fl, seed: q.seed, len: q.len, size: q.size }); snd.thup(); if (q.sp === 'bind' && q.len > 4 && heapBind <= 0 && !rhs.some(P => P.sp === 'bind' && P.nodes.some(n => n.x > bedR - 12))) heapBind = 50; if (heap.length > 46) { heap.shift(); heapBase = Math.min(14, heapBase + 0.3); } } } }
  tossed = tossed.filter(q => !q.gone);
  for (const q of heap) { q.t += dt; if (q.sp === 'dand' && q.fl >= 2 && q.fl < 5 && q.t > 14) { q.fl = 5; const pos = heapPos(heap.indexOf(q)); blowClock(pos.x, pos.y - 2); say('heapclock', bedR - 6, 8, 'dand', 'A flower pulled open will still finish making seed on the heap.'); } }
  // slugs
  slugT -= dt; if (wet > 0.5 && slugT <= 0 && slugs.length < (bedR - bedL > 120 ? 2 : 1) && phase === 'grow') { slugT = 14;
    if (thrown >= 3 && Math.random() < 0.65) { const tx = rnd(bedL + 14, (bedL + bedR) / 2); slugs.push({ st: 'in', x: -2, y: -Math.min(48, GY / S - 4), vx: (tx + 2) / 1.0, vy: -20, target: null }); }
    else { const left = Math.random() < 0.6; slugs.push({ st: 'crawl', x: left ? bedL : bedR, y: 0, target: null, home: left ? -1 : 1 }); } }
  for (const s of slugs) {
    if (s.st === 'fly' || s.st === 'in') { s.vy += 150 * dt; s.x += s.vx * dt; s.y += s.vy * dt; if (s.st === 'fly' && (s.x < -3 || s.y > 0)) s.gone = true; if (s.st === 'in' && s.y >= 0) { s.y = 0; s.st = 'crawl'; s.home = -1; snd.thup(); say('slugback', s.x, 6, 'slug', 'Next door has had the same idea.'); } continue; }
    if (wet < 0.12) { s.x += s.home * 1.6 * dt; if (s.x < bedL - 1 || s.x > bedR + 1) s.gone = true; continue; }
    if (!s.target || s.target.gone || s.target.dead) { s.target = null; let bd = 1e9; for (const sl of slots) { const p = sl.plant; if (!p || p.gone || p.dead) continue; const d = Math.abs(p.x - s.x) + (p.sp === 'lett' ? 0 : 40); if (d < bd) { bd = d; s.target = p; } } }
    if (s.target) { const d = s.target.x + 2 - s.x; if (Math.abs(d) > 1) { s.x += Math.sign(d) * 1.5 * dt; s.st = 'crawl'; s.face = Math.sign(d); } else { s.st = 'eat'; s.target.health -= 0.04 * dt; s.target.bites = Math.min(6, s.target.bites + dt * 0.35); } }
  }
  slugs = slugs.filter(s => !s.gone);
  // bee
  const blooms = []; for (const p of plants) { if (p.gone || p.dead) continue; if (flState(p) === 2) { const h = dandHead(p); blooms.push({ x: h.x, y: h.y, p }); } else if (p.sp === 'pea' && p.fl > 0.6) blooms.push({ x: p.x + 1, y: -22 * p.size, p }); else if (p.sp === 'lett' && p.bolt > 0.8) blooms.push({ x: p.x, y: -20, p }); }
  if (!bee && blooms.length && phase === 'grow' && rain < 0.1 && Math.random() < dt * 0.2) bee = { x: WW + 3, y: -30, at: null, sit: 0, to: null };
  if (bee) {
    if (rain > 0.3 || phase === 'winter' || (!blooms.length && !bee.to)) { bee.to = null; bee.at = null; bee.x += 22 * dt; bee.y -= 8 * dt; if (bee.x > WW + 4) bee = null; }
    else if (bee.sit > 0) { bee.sit -= dt; if (!bee.at || bee.at.gone || flState(bee.at) !== 2 && bee.at.sp === 'dand') bee.sit = 0; if (bee.sit <= 0) { bee.at = null; bee.to = null; } }
    else { if (!bee.to || !blooms.some(b => b.p === bee.to.p)) bee.to = blooms[Math.random() * blooms.length | 0] || null;
      if (bee.to) { const b = blooms.find(q => q.p === bee.to.p) || bee.to, dx = b.x - bee.x, dy = b.y - 1 - bee.y, d = Math.hypot(dx, dy); if (d < 1) { bee.sit = rnd(2.5, 5); bee.at = b.p; } else { const v = Math.min(18, d * 3 + 3); bee.x += dx / d * v * dt; bee.y += dy / d * v * dt + (RM ? 0 : Math.sin(clock * 9) * 4 * dt); } } }
  }
  for (const w of worms) { w.sp = Math.max(0.5, w.sp - dt * 3); w.x += w.dir * w.sp * dt; w.ph += w.sp * dt * 2.2; if (w.x < bedL + 4) w.dir = 1; if (w.x > bedR - 4) w.dir = -1; }
  for (const q of parts) { q.t += dt; if (q.k === 'crumb') { q.vy += 80 * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.y > 0 && q.vy > 0) q.t = q.life; } }
  parts = parts.filter(q => q.t < q.life);
  for (const c of caps) c.t += dt; caps = caps.filter(c => c.t < 10);
  updateHold(dt);
  plants = plants.filter(p => !p.gone); rhs = rhs.filter(P => !P.gone && P.nodes.length);
}
function startWinter() {
  phase = 'winter'; wT = 0; if (hold) release();
  const nL = basket.filter(b => b.sp === 'lett').length, nC = basket.filter(b => b.sp === 'carr').length, got = [];
  if (nL) got.push(nL + (nL > 1 ? ' lettuces' : ' lettuce')); if (nC) got.push(nC + (nC > 1 ? ' carrots' : ' carrot'));
  let roots = 0; for (const p of plants) if (p.sp === 'dand' && !p.gone) roots++; for (const P of rhs) if (!P.gone) roots++;
  winterText = { head: `The bed in winter, year ${year}`, a: `Brought in: ${got.length ? got.join(' and ') : 'nothing'}.${peaFlowered ? ' The sweet peas flowered.' : ''}`,
    b: `Left in the ground: ${roots} ${roots === 1 ? 'root' : 'roots'}, and seed for ${seeds.length} more.` };
  live.textContent = `${winterText.head}. ${winterText.a} ${winterText.b}`;
  save();
}
function newYear() {
  year++; T = 0; phase = 'grow'; peaFlowered = false; basket = []; heapBase = Math.min(14, heapBase + heap.length * 0.12); heap = []; slugs = []; bee = null; winterText = null; nextRain = rnd(40, 70);
  for (const p of plants) { if (p.sp === 'cress') p.gone = true; else if (p.sp === 'dand') { p.size = Math.min(p.size, 0.25); p.flT = rnd(0, 20); p.vig = 2; } }
  for (const P of rhs) for (const n of P.nodes) { if (n.sh) { n.sh.stem = 0; n.sh.sup = null; n.sh.wait = rnd(2, 10); } }
  sow(); save();
}

// ---------------------------------------------------------------- drawing
const world = () => ctx.setTransform(DPR * S, 0, 0, DPR * S, 0, GY * DPR);
const screen = () => ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
function leaf(x0, y0, x1, y1, w, bow, teeth) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, cx = (x0 + x1) / 2 + nx * bow, cy = (y0 + y1) / 2 + ny * bow, n = teeth ? 10 : 6, pts = [];
  for (let i = 1; i < n; i++) { const t = i / n, u = 1 - t; let hw = w * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 0.8); if (teeth && i % 2 === 0) hw *= 0.42; pts.push(u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1, hw); }
  ctx.beginPath(); ctx.moveTo(x0, y0);
  for (let i = 0; i < pts.length; i += 3) ctx.lineTo(pts[i] + nx * pts[i + 2], pts[i + 1] + ny * pts[i + 2]);
  ctx.lineTo(x1, y1);
  for (let i = pts.length - 3; i >= 0; i -= 3) ctx.lineTo(pts[i] - nx * pts[i + 2], pts[i + 1] - ny * pts[i + 2]);
  ctx.closePath(); ctx.fill();
}
const line = (x0, y0, x1, y1) => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
const dot = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
let TK = 1, CK = 1, DB = 0, SKY = '#dfe8d6';
const green = (c) => DB > 0 ? mix(c, '#b39a45', DB * 0.85) : c;
const swayOf = (seed) => RM ? 0 : Math.sin(clock * 1.3 + seed) * 0.03 + wind * 0.008;

function seedling(x, y, s) { if (phase === 'winter') { s *= TK; if (s < 0.05) return; } ctx.strokeStyle = '#6aa544'; ctx.lineWidth = 0.25; line(x, y, x, y - 1.6 * s); ctx.fillStyle = '#6aa544'; ctx.beginPath(); ctx.ellipse(x - 0.9 * s, y - 1.9 * s, 1 * s, 0.45 * s, -0.4, 0, TAU); ctx.ellipse(x + 0.9 * s, y - 1.9 * s, 1 * s, 0.45 * s, 0.4, 0, TAU); ctx.fill(); }
function dandTop(o, x, y, k, hand, fl, hang) {
  const sz = o.size * k; if (sz < 0.02) return;
  if (!hand && !hang && o.vig === 1 && o.size < 0.12) { seedling(x, y, 0.6 + o.size * 5); return; }
  const n = 4 + Math.floor(o.size * 6), sw = swayOf(o.seed);
  for (let j = 0; j < n; j++) {
    const h1 = hash(o.seed + j), h2 = hash(o.seed + j * 7.3), side = j % 2 ? 1 : -1, L = (3.5 + 6.5 * sz) * (0.65 + 0.5 * h2);
    ctx.fillStyle = green(j % 3 ? '#3f8a2e' : '#57a23a');
    if (hand) leaf(x, y, hand.x + side * h1 * 1.6, hand.y - h2 * 2.2, 0.7 + sz * 0.5, side * (0.6 + h1 * 1.6), true);
    else { const a = side * (0.25 + 1.15 * h1) + sw * (1 + h2); leaf(x, y, x + Math.sin(a) * L, y - Math.cos(a) * L * 0.85 + Math.abs(Math.sin(a)) * 1.4, 0.7 + sz * 0.7, side * L * 0.16, true); }
  }
  if (fl && !hand) {
    const hx = x + Math.sin(o.seed * 3) * 2.2 + sw * 20, hy = y - (7 + 4 * o.size);
    ctx.strokeStyle = green('#8fae5a'); ctx.lineWidth = 0.35; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x, hy + 3, hx, hy); ctx.stroke();
    if (fl === 1 || fl === 3) { ctx.fillStyle = '#5c9a3a'; ctx.beginPath(); ctx.ellipse(hx, hy, 0.7, 1.1, 0, 0, TAU); ctx.fill(); if (fl === 3) { ctx.fillStyle = '#eee'; dot(hx, hy - 1, 0.35); } }
    else if (fl === 2) { ctx.fillStyle = '#f6c915'; dot(hx, hy, 1.7); ctx.fillStyle = '#e39a0c'; dot(hx, hy, 0.8); }
    else if (fl === 4) { ctx.fillStyle = 'rgba(255,255,255,.55)'; dot(hx, hy, 2.3); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 0.12; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; line(hx, hy, hx + Math.cos(a) * 2.2, hy + Math.sin(a) * 2.2); } ctx.fillStyle = '#b9a98a'; dot(hx, hy, 0.45); }
  }
}
function cressTop(o, x, y, k) {
  if (o.age < 9) { seedling(x, y, 0.5 + o.age * 0.05); return; }
  const sz = o.size * k; if (k < 0.03) return; ctx.fillStyle = o.dead ? '#a89a5a' : green('#5fa53f');
  for (let j = 0; j < 7; j++) { const a = (j - 3) * 0.42, L = (1.2 + 1.8 * sz) * (0.7 + 0.4 * hash(o.seed + j)); ctx.beginPath(); ctx.ellipse(x + Math.sin(a) * L, y - 0.4 * k - Math.cos(a) * L * 0.35, 0.75 * k, 0.5 * k, a, 0, TAU); ctx.fill(); }
  if (o.age > 20) { const m = Math.min(1, (o.age - 20) / 20); ctx.lineWidth = 0.18;
    for (let j = 0; j < 3; j++) { const lx = x + (j - 1) * 1.1, top = y - (2 + 4.5 * m) * (0.8 + 0.3 * hash(o.seed + j * 3)) * k; ctx.strokeStyle = o.dead ? '#a89a5a' : '#7aa052'; line(x + (j - 1) * 0.3, y, lx, top);
      if (o.age > 40 && !o.fired) { ctx.strokeStyle = '#8a5a7a'; for (let q = 0; q < 3; q++) line(lx, top + q * 0.9 + 0.6, lx + (q % 2 ? 0.9 : -0.9), top + q * 0.9 - 0.9); }
      if (!o.dead && o.age < 62) { ctx.fillStyle = '#fff'; dot(lx, top, 0.4); } } }
}
function lettTop(o, x, y, k, hang) {
  if (o.size < 0.14 && !hang) { seedling(x, y, 0.6 + o.size * 4); return; }
  const r = 6.2 * o.size * k, n = 4 + Math.floor(o.size * 5), hl = o.dead ? 0 : clamp(o.health, 0, 1), sq = o.dead ? 0.35 : 0.6 + 0.4 * hl;
  const tint = c => o.dead ? mix(c, '#8a6a3a', 0.85) : mix(c, '#c9b65a', (1 - hl) * 0.7 + DB * 0.4);
  for (let j = 0; j < n; j++) { const a = (j - (n - 1) / 2) / n * 2.3, d = Math.abs(a); ctx.fillStyle = tint(j % 2 ? '#a9d27c' : '#8fc468'); ctx.save(); ctx.translate(x + Math.sin(a) * r * 0.62, y - Math.cos(a) * r * 0.5 * sq); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(0, 0, r * 0.5, r * (0.72 - d * 0.12) * sq, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  ctx.fillStyle = tint('#d3e89b'); ctx.beginPath(); ctx.ellipse(x, y - r * 0.5 * sq, r * 0.42, r * 0.5 * sq, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = tint('#f0f6d0'); ctx.lineWidth = 0.2; line(x, y - 0.3, x, y - r * 0.8 * sq);
  if (o.bites > 0.3 && !hang) { ctx.fillStyle = SKY; for (let j = 0; j < o.bites; j++) dot(x + (hash(o.seed + j) - 0.5) * r * 1.5, y - r * (0.25 + 0.6 * hash(o.seed + j * 5)) * sq, 0.55 + 0.4 * hash(j)); }
  if (o.bolt > 0.02) { const h = 15 * o.bolt * k; ctx.strokeStyle = tint('#9bc071'); ctx.lineWidth = 0.6; line(x, y - r * 0.6, x, y - r * 0.6 - h); ctx.fillStyle = tint('#9bc071'); for (let j = 1; j < 5; j++) leaf(x, y - r * 0.6 - h * j / 5, x + (j % 2 ? 2.2 : -2.2), y - r * 0.6 - h * j / 5 - 1.4, 0.5, 0, false); if (o.bolt > 0.8) { ctx.fillStyle = '#f2df5a'; for (let j = 0; j < 4; j++) dot(x + (j - 1.5) * 0.9, y - r * 0.6 - h - 0.6 - (j % 2), 0.45); } }
}
function carrTop(o, x, y, k, hang) {
  if (o.size < 0.12 && !hang) { seedling(x, y, 0.6 + o.size * 4); return; }
  const h = (3 + 8 * o.size) * k, sw = swayOf(o.seed), c = o.dead ? '#8a6a3a' : mix(green('#3f8440'), '#b9a550', 1 - clamp(o.health, 0, 1));
  ctx.strokeStyle = c; ctx.lineWidth = 0.22;
  for (let j = 0; j < 6; j++) { const a = (j - 2.5) * 0.24 + sw * 2, ex = x + Math.sin(a) * h, ey = y - Math.cos(a) * h * (o.dead ? 0.3 : 1); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.sin(a) * h * 0.3, y - h * 0.6, ex, ey); ctx.stroke();
    for (let q = 2; q < 6; q++) { const t = q / 6, mx = lerp(x, ex, t), my = lerp(y, ey, t) - h * 0.1 * Math.sin(t * 3); line(mx, my, mx + 1.1 * t, my - 0.6); line(mx, my, mx - 1.1 * t, my - 0.6); } }
}
function peaTop(o, x, y, k) {
  if (o.size < 0.12) { seedling(x, y, 0.6 + o.size * 4); return; }
  const h = 31 * o.size * k, c = o.dead ? '#8a6a3a' : mix(green('#6fa57e'), '#b9a550', 1 - clamp(o.health, 0, 1));
  ctx.strokeStyle = c; ctx.lineWidth = 0.3; ctx.beginPath(); ctx.moveTo(x, y); for (let q = 1; q <= 16; q++) { const t = q / 16; ctx.lineTo(x + Math.sin(t * 9 + o.seed) * 1.3 + (t - 0.5) * 1.2, y - h * t * (o.dead ? 0.4 : 1)); } ctx.stroke();
  ctx.fillStyle = c;
  for (let q = 1; q < 10; q++) { const t = q / 10, lx = x + Math.sin(t * 9 + o.seed) * 1.3 + (t - 0.5) * 1.2, ly = y - h * t * (o.dead ? 0.4 : 1), s = q % 2 ? 1 : -1; if (h * t < 2) continue; ctx.beginPath(); ctx.ellipse(lx + s * 1.5, ly - 0.3, 1.25, 0.6, s * 0.5, 0, TAU); ctx.ellipse(lx + s * 1.3, ly + 0.8, 1.1, 0.5, -s * 0.4, 0, TAU); ctx.fill();
    if (o.fl > 0.2 && q > 3 && q % 2 === 0) { const f = o.fl; ctx.fillStyle = q % 4 ? '#d2408f' : '#7c50c4'; ctx.beginPath(); ctx.ellipse(lx - s * 1.6, ly - 0.8, 1.3 * f, 1 * f, 0.3 * s, 0, TAU); ctx.fill(); ctx.fillStyle = q % 4 ? '#f3a6cf' : '#c2a6ee'; dot(lx - s * 1.6, ly - 0.5, 0.5 * f); ctx.fillStyle = c; } }
}
function bindStem(n, sh, k) {
  const L = sh.stem * k; if (L < 0.3) return; const pts = [];
  for (let h = 0; h <= L; h += 0.8) { if (sh.sup) { const m = Math.min(1, h / 5), up = Math.min(h, sh.sup.h), over = h - up; pts.push(lerp(n.x, sh.sup.x, m) + Math.sin(h * 0.9 + sh.seed) * 1.5 * m + over * 0.7 * sh.dir, -up * 0.97 + over * 0.5 - 0.2); } else pts.push(n.x + sh.dir * h * 0.9, -0.9 - Math.sin(h * 0.55) * 0.9 * Math.min(1, h / 3)); }
  ctx.strokeStyle = green('#2e7d4f'); ctx.lineWidth = 0.3; ctx.beginPath(); ctx.moveTo(n.x, 0); for (let i = 0; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.stroke();
  const fl = T / YEAR > 0.32 && T / YEAR < 0.84 && phase === 'grow';
  for (let i = 4, j = 0; i < pts.length; i += 6, j++) { const s = j % 2 ? 1 : -1, x = pts[i], y = pts[i + 1]; ctx.fillStyle = green('#2e7d4f'); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s * 0.5, y - 1.1); ctx.lineTo(x + s * 2.7, y - 0.2); ctx.lineTo(x + s * 0.7, y + 1.1); ctx.closePath(); ctx.fill();
    if (fl && j % 3 === 2 && L > 9) { ctx.fillStyle = '#fffdf6'; ctx.beginPath(); ctx.moveTo(x - s * 0.4, y); ctx.lineTo(x - s * 2.6, y - 1.5); ctx.quadraticCurveTo(x - s * 3.3, y, x - s * 2.6, y + 1.5); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#f3b8cf'; ctx.lineWidth = 0.15; line(x - s * 0.6, y, x - s * 2.8, y); ctx.strokeStyle = green('#2e7d4f'); } }
}
function couchBlades(x, y, s, seed, down) {
  ctx.strokeStyle = green('#86a644'); ctx.lineWidth = 0.32; const sw = swayOf(seed) * 12;
  for (let j = 0; j < 3; j++) { const a = (j - 1) * 0.5 + (hash(seed + j) - 0.5) * 0.3, L = (4 + 4.5 * hash(seed + j * 3)) * s; ctx.beginPath(); ctx.moveTo(x, y); if (down) ctx.quadraticCurveTo(x + a * 2, y + L * 0.3, x + a * L * 0.8, y + L * 0.8); else ctx.quadraticCurveTo(x + a * 1.2, y - L * 0.6, x + a * L * 0.7 + sw, y - L); ctx.stroke(); }
}
function taperPath(P, w0, wEnd, neckN) {
  // P = flat [x,y,...] down the root; filled polygon tapering from w0
  const n = P.length / 2; if (n < 2) return; const L = [], R = [];
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); let dx = P[b * 2] - P[a * 2], dy = P[b * 2 + 1] - P[a * 2 + 1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d; const t = i / (n - 1); let w = wEnd + (w0 - wEnd) * Math.pow(1 - t, 0.75); if (i < neckN) w = 0.16; L.push(P[i * 2] - dy * w, P[i * 2 + 1] + dx * w); R.push(P[i * 2] + dy * w, P[i * 2 + 1] - dx * w); }
  ctx.beginPath(); ctx.moveTo(L[0], L[1]); for (let i = 2; i < L.length; i += 2) ctx.lineTo(L[i], L[i + 1]); for (let i = R.length - 2; i >= 0; i -= 2) ctx.lineTo(R[i], R[i + 1]); ctx.closePath(); ctx.fill();
}
function drawTapRoot(p) {
  const taut = hold && hold.p === p ? clamp(hold.Tn, 0, 1) : 0, oy = p.top - p.slid - taut * 0.8;
  if (p.sp === 'dand' || p.sp === 'carr') {
    const P = []; for (let d = 0; d <= p.len; d += 1.5) P.push(rootX(p, d), oy + d); P.push(rootX(p, p.len), oy + p.len);
    ctx.fillStyle = p.sp === 'carr' ? (p.dead ? '#8a5a2a' : '#ee8422') : mix('#cfae80', '#fff0d0', taut * 0.7); taperPath(P, rootW(p), 0.08, Math.round(p.neck / 1.5));
    if (p.sp === 'dand') { ctx.strokeStyle = 'rgba(207,174,128,.7)'; ctx.lineWidth = 0.14; for (let d = 5 + p.neck; d < p.len - 2; d += 5.5) { const s = hash(p.seed + d) < 0.5 ? -1 : 1, x = rootX(p, d); line(x, oy + d, x + s * (1.5 + 2 * hash(d + p.seed)), oy + d + 1.2); } }
    else { ctx.strokeStyle = 'rgba(255,200,140,.5)'; ctx.lineWidth = 0.12; for (let d = 2; d < p.len - 2; d += 2.5) { const x = rootX(p, d); line(x - 0.5, oy + d, x + 0.4, oy + d); } }
    if (p.top > 0) { ctx.strokeStyle = '#eef0c8'; ctx.lineWidth = 0.35; const x = rootX(p, 0); ctx.beginPath(); ctx.moveTo(x, p.top); ctx.quadraticCurveTo(x + Math.sin(p.seed) * 1.5, p.top - p.rise / 2, x, p.top - p.rise); ctx.stroke(); if (p.rise > 0.5) { ctx.fillStyle = '#cfe08a'; dot(x, p.top - p.rise, 0.4); } }
  } else {
    ctx.strokeStyle = p.dead ? 'rgba(150,120,90,.6)' : 'rgba(236,226,200,.75)'; ctx.lineWidth = 0.13; const n = p.sp === 'lett' ? 7 : p.sp === 'pea' ? 5 : 3, x = rootX(p, 0);
    for (let j = 0; j < n; j++) { const a = (j - (n - 1) / 2) / n * (p.sp === 'pea' ? 0.9 : 1.6), L = p.len * (0.7 + 0.4 * hash(p.seed + j)); ctx.beginPath(); ctx.moveTo(x, oy); ctx.quadraticCurveTo(x + Math.sin(a) * L * 0.8, oy + L * 0.4, x + Math.sin(a) * L * 0.7 + (hash(j + p.seed) - 0.5), oy + Math.cos(a) * L); ctx.stroke(); }
  }
  if (p.loosen > 0.05 && p.top === 0) { const hx = rootX(p, 0), hv = p.loosen; ctx.fillStyle = '#2a1d16'; ctx.beginPath(); ctx.moveTo(hx - 2.5 - hv * 3, 0.1); ctx.quadraticCurveTo(hx, -hv * 2.6, hx + 2.5 + hv * 3, 0.1); ctx.closePath(); ctx.fill(); ctx.strokeStyle = `rgba(0,0,0,${p.loosen * 0.9})`; ctx.lineWidth = 0.2; const x = rootX(p, 0); for (let j = 0; j < 5; j++) { const a = (j - 2) * 0.5; line(x + Math.sin(a) * 1, 0.2, x + Math.sin(a) * (2 + p.loosen * 3), 0.6 + Math.cos(a) * (1 + p.loosen * 2.5)); } }
}
function drawRh(P) {
  const couch = P.sp === 'couch', h = hold && hold.k === 'rh' && hold.P === P ? hold : null, n = P.nodes.length, pos = k => h && k >= h.L && k <= h.R ? h.pts[k - h.L] : P.nodes[k];
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = couch ? '#e3d79c' : '#f8f2e2'; ctx.lineWidth = couch ? 0.42 : 0.8;
  ctx.beginPath(); for (let k = 0; k < n; k++) { const q = pos(k); if (k) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); } if (n === 1) ctx.lineTo(pos(0).x + 0.6, pos(0).y); ctx.stroke();
  // growing tips
  for (const e of [0, n - 1]) { if (n < 2) break; const a = pos(e), b = pos(e ? n - 2 : 1), d = Math.hypot(a.x - b.x, a.y - b.y) || 1; ctx.lineWidth = couch ? 0.25 : 0.4; line(a.x, a.y, a.x + (a.x - b.x) / d * 1.6, a.y + (a.y - b.y) / d * 1.6); }
  for (let k = 0; k < n; k++) { const q = pos(k), nn = P.nodes[k], out = h && k >= h.L && k <= h.R;
    if (couch) { ctx.fillStyle = '#b9a460'; dot(q.x, q.y, 0.32); ctx.strokeStyle = 'rgba(227,215,156,.55)'; ctx.lineWidth = 0.1; line(q.x, q.y, q.x - 0.6, q.y + 1.1); line(q.x, q.y, q.x + 0.5, q.y + 1.2);
      if (out) couchBlades(q.x, q.y, nn.shoot, P.seed + nn.x, true); else if (nn.shoot > 0) { ctx.strokeStyle = '#d9d2a0'; ctx.lineWidth = 0.22; line(q.x, q.y, q.x, 0); } }
    else { ctx.fillStyle = '#d8ccb0'; dot(q.x, q.y, 0.5);
      if (nn.sh && !out && nn.sh.rise > 0 && nn.sh.wait <= 0) { ctx.strokeStyle = '#f1ecd4'; ctx.lineWidth = 0.35; const top = q.y * (1 - nn.sh.rise); ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.bezierCurveTo(q.x + Math.sin(nn.sh.seed) * 2, lerp(q.y, top, 0.33), q.x - Math.sin(nn.sh.seed) * 2, lerp(q.y, top, 0.66), q.x, top); ctx.stroke(); if (nn.sh.rise < 1) { ctx.fillStyle = '#d9e89a'; dot(q.x, top, 0.45); } } }
  }
  if (h) { const q = h.pts[h.i - h.L]; ctx.strokeStyle = couch ? '#d9d2a0' : '#f1ecd4'; ctx.lineWidth = 0.3; line(q.x, q.y, h.hx, h.hy); }
}
function drawPiece(pc, hx, hy) {
  const P = []; for (const q of pc.pts) P.push(q.x, q.y); const c = pc.pts[0];
  if (pc.sp === 'bind') { ctx.strokeStyle = '#2e7d4f'; ctx.lineWidth = 0.3; ctx.beginPath(); ctx.moveTo(P[0], P[1]); for (let i = 2; i < P.length; i += 2) ctx.lineTo(P[i], P[i + 1]); ctx.stroke(); ctx.fillStyle = '#2e7d4f'; for (let i = 2; i < P.length; i += 2) { const s = (i / 2) % 2 ? 1 : -1; ctx.beginPath(); ctx.moveTo(P[i], P[i + 1]); ctx.lineTo(P[i] + s * 2.4, P[i + 1] + 0.8); ctx.lineTo(P[i] + s * 0.6, P[i + 1] + 1.6); ctx.closePath(); ctx.fill(); } return; }
  if (pc.sp === 'dand' || pc.sp === 'carr') { ctx.fillStyle = pc.sp === 'carr' ? '#ee8422' : '#cfae80'; taperPath(P, pc.w0, pc.len > 6 ? 0.1 : pc.w0 * 0.6, Math.round((pc.neck || 0) / pc.gap)); }
  else { ctx.strokeStyle = 'rgba(236,226,200,.8)'; ctx.lineWidth = 0.13; for (let j = -1; j <= 1; j++) line(c.x, c.y, c.x + j * 0.9, c.y + 2.5); }
  const hand = { x: hx, y: hy };
  if (pc.sp === 'dand') dandTop(pc, c.x, c.y, 1, hand, 0, true);
  else if (pc.sp === 'cress') cressTop({ age: 30, size: pc.size, seed: pc.seed, fired: true }, c.x, c.y, 1);
  else if (pc.sp === 'lett') lettTop({ size: pc.size, seed: pc.seed, health: 1, bites: 0, bolt: pc.bolt }, c.x, c.y, 1, true);
  else if (pc.sp === 'carr') carrTop({ size: pc.size, seed: pc.seed, health: 1 }, c.x, c.y, 1, true);
  else if (pc.sp === 'pea') { ctx.strokeStyle = '#6fa57e'; ctx.lineWidth = 0.3; line(c.x, c.y, hx, hy - 4); }
}
function heapPos(i) { const w = HEAPW - 5, per = Math.max(3, Math.floor(w / 2.2)), lv = Math.floor(i / per); return { x: bedR + 3.5 + ((i % per) + hash(i) * 0.8) * (w / per), y: -1.2 - heapBase - lv * 1.5 - hash(i * 3) }; }
function scribble(sp, x, y, seed, age, fl, big) {
  const br = clamp(age / 50, 0, 1), s = big ? 1 : 0.8; ctx.lineWidth = 0.3;
  if (sp === 'dand') { ctx.fillStyle = mix('#3f8a2e', '#7a6238', br); for (let j = 0; j < 4; j++) leaf(x, y, x + (hash(seed + j) - 0.5) * 7 * s, y - 0.4 - hash(seed + j * 2) * 1.6, 0.6, 0.3, true); ctx.strokeStyle = '#cfae80'; ctx.lineWidth = 0.45; line(x, y, x + (hash(seed) - 0.5) * 5, y + 0.9); if (fl >= 2 && fl < 5) { ctx.fillStyle = age > 9 ? 'rgba(255,255,255,.75)' : '#f6c915'; dot(x + 1, y - 1.5, age > 9 ? 1.5 : 1.1); } }
  else if (sp === 'couch') { ctx.strokeStyle = mix('#e3d79c', '#8a7448', br); ctx.beginPath(); ctx.moveTo(x - 3 * s, y); ctx.bezierCurveTo(x - 1, y - 2, x + 1, y + 1, x + 3.4 * s, y - 0.6); ctx.stroke(); ctx.strokeStyle = mix('#86a644', '#7a6238', br); line(x - 1, y - 0.5, x - 2, y - 2.2); line(x + 1.4, y - 0.2, x + 2.6, y - 1.8); }
  else if (sp === 'bind') { ctx.strokeStyle = mix('#f8f2e2', '#9a8660', br * 0.6); ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(x - 3 * s, y - 0.5); ctx.bezierCurveTo(x - 1, y + 1, x + 1, y - 2, x + 3 * s, y); ctx.stroke(); ctx.fillStyle = mix('#2e7d4f', '#7a6238', br); leaf(x, y - 0.6, x + 2, y - 1.8, 0.6, 0, false); }
  else if (sp === 'lett') { ctx.fillStyle = mix('#a9d27c', '#7a6238', br); ctx.beginPath(); ctx.ellipse(x, y - 1, 2.2 * s, 1.5 * s, 0, 0, TAU); ctx.fill(); ctx.fillStyle = mix('#d3e89b', '#7a6238', br); ctx.beginPath(); ctx.ellipse(x, y - 1.1, 1.1 * s, 0.9 * s, 0, 0, TAU); ctx.fill(); }
  else if (sp === 'carr') { ctx.fillStyle = mix('#ee8422', '#7a6238', br); ctx.beginPath(); ctx.moveTo(x - 2.6, y - 0.9); ctx.lineTo(x - 2.4, y + 0.3); ctx.lineTo(x + 3, y - 0.1); ctx.closePath(); ctx.fill(); ctx.strokeStyle = mix('#3f8440', '#7a6238', br); ctx.lineWidth = 0.25; line(x - 2.5, y - 0.3, x - 4.6, y - 1.2); line(x - 2.5, y - 0.3, x - 4.4, y + 0.1); }
  else { ctx.fillStyle = mix(sp === 'pea' ? '#6fa57e' : '#5fa53f', '#7a6238', br); for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.ellipse(x + (j - 1.5) * 0.9, y - 0.5 - (j % 2) * 0.5, 0.8, 0.45, j, 0, TAU); ctx.fill(); } }
}

function draw() {
  const f = T / YEAR;
  TK = phase === 'winter' ? 1 - clamp(wT / 3, 0, 1) : clamp(T / 12, 0, 1); DB = phase === 'winter' ? 1 : clamp((f - 0.84) / 0.16, 0, 1); CK = phase === 'winter' ? TK : 1;
  const stops = [[0, '#dce7d3'], [0.3, '#cfe8e2'], [0.55, '#b9e2ee'], [0.82, '#efcba6'], [1, '#d6d9dc']]; let sky = stops[4][1];
  if (phase !== 'winter') for (let i = 0; i < 4; i++) if (f >= stops[i][0] && f <= stops[i + 1][0]) { sky = mix(stops[i][1], stops[i + 1][1], (f - stops[i][0]) / (stops[i + 1][0] - stops[i][0])); break; }
  if (phase !== 'winter' && f < 0.03) sky = mix('#d6d9dc', '#dce7d3', f / 0.03);
  const m = /(\d+),(\d+),(\d+)/.exec(sky), rr = rain * 0.55; SKY = m ? `rgb(${lerp(+m[1], 150, rr) | 0},${lerp(+m[2], 162, rr) | 0},${lerp(+m[3], 168, rr) | 0})` : mix(sky, '#96a2a8', rr);
  screen(); ctx.fillStyle = SKY; ctx.fillRect(0, 0, W, GY + 2);
  world();
  // the fence, and what next door lets over it
  const top = -Math.min(44, GY / S - 7); ctx.fillStyle = '#5a3423'; ctx.fillRect(-1, top, FENCE + 1, -top); ctx.strokeStyle = '#472718'; ctx.lineWidth = 0.25; for (let x = 2.3; x < FENCE; x += 2.3) line(x, top, x, 0); ctx.fillStyle = '#6b4230'; ctx.fillRect(-1, top - 1.2, FENCE + 1.6, 1.4);
  if (TK > 0.05) { ctx.fillStyle = green('#2e7d4f'); for (let j = 0; j < 7; j++) { const x = 0.5 + j * 1.1, y = top - 1 + hash(j) * 4 + (j > 4 ? 2 + j : 0) * 0.6; leaf(x, y, x + 2.6 * TK, y - 1 + j * 0.25, 0.9 * TK, 0.3, false); } if (f > 0.32 && f < 0.84 && phase === 'grow') { ctx.fillStyle = '#fffdf6'; dot(3, top - 2.4, 1.3); dot(6.6, top + 2, 1.1); ctx.fillStyle = '#f3b8cf'; dot(3, top - 2.4, 0.35); dot(6.6, top + 2, 0.3); } }
  // heap bay
  ctx.fillStyle = '#6e5235'; ctx.fillRect(bedR + 3, -1 - heapBase, HEAPW - 3, heapBase + 1);
  heap.forEach((q, i) => { const p = heapPos(i); scribble(q.sp, p.x, p.y, q.seed, q.t, q.fl, false); });
  ctx.fillStyle = '#9a7648'; ctx.fillRect(bedR + 1.6, -22, 1.5, 22); ctx.fillStyle = 'rgba(154,118,72,.9)'; for (let j = 0; j < 4; j++) ctx.fillRect(bedR + 1.6, -4 - j * 5.2, HEAPW + 2, 2.2);
  // trug
  ctx.fillStyle = '#a5743f'; ctx.beginPath(); ctx.moveTo(bedL + 0.6, -3.4); ctx.quadraticCurveTo(bedL + 6, 2.2, bedL + 11.4, -3.4); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#7d532a'; ctx.lineWidth = 0.4; ctx.beginPath(); ctx.moveTo(bedL + 1.6, -3.4); ctx.quadraticCurveTo(bedL + 6, -11, bedL + 10.4, -3.4); ctx.stroke();
  basket.forEach((q, i) => scribble(q.sp, bedL + 3.4 + (i % 3) * 2.6, -3.6 - Math.floor(i / 3) * 1.6, q.seed, 0, 0, true));
  // canes and labels
  for (const s of slots) { if (s.kind === 'pea') { ctx.strokeStyle = '#c7a35a'; ctx.lineWidth = 0.45; line(s.x - 3.4, 0, s.x + 0.6, -36); line(s.x + 3.4, 0, s.x - 0.6, -36); ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 0.3; line(s.x - 1, -33.5, s.x + 1, -33.5); }
    ctx.save(); ctx.translate(s.x - 5.2, 0); ctx.rotate(-0.07); ctx.fillStyle = '#f3f0e2'; ctx.fillRect(-1, -4.6, 2, 5); ctx.restore(); }
  // tops
  for (const P of rhs) { if (P.gone) continue; const h = hold && hold.k === 'rh' && hold.P === P ? hold : null; for (let k = 0; k < P.nodes.length; k++) { const n = P.nodes[k]; if (h && k >= h.L && k <= h.R) continue; if (P.sp === 'couch') { if (n.shoot > 0.02) couchBlades(n.x, 0, n.shoot * TK, P.seed + n.x, false); } else if (n.sh) bindStem(n, n.sh, TK); } }
  for (const p of plants) {
    if (p.gone || p.top > 0) continue;
    const held = hold && hold.k === 'tap' && hold.p === p, taut = held ? clamp(hold.Tn, 0, 1.2) : 0;
    const tr = held && !RM && taut > 0.7 ? (Math.random() - 0.5) * (taut - 0.7) * 1.2 : 0, sh = p.shake && !RM ? Math.sin(clock * 40) * p.shake * 0.4 : 0;
    const x = rootX(p, 0) + tr + sh, y = -p.slid - taut * 0.8;
    if (p.sp === 'dand') dandTop(p, x, y, TK, held ? { x: hold.hx, y: Math.min(hold.hy, y - 3) } : null, flState(p), false);
    else if (p.sp === 'cress') cressTop(p, x, y, TK);
    else if (p.sp === 'lett') { if (held) { ctx.save(); ctx.translate(x, y); ctx.scale(1 - taut * 0.25, 1 + taut * 0.25); lettTop(p, 0, 0, 1, false); ctx.restore(); } else lettTop(p, x, y, CK, false); }
    else if (p.sp === 'carr') carrTop(p, x, y, CK, false);
    else peaTop(p, x, y, CK);
  }
  for (const s of slugs) { ctx.save(); ctx.translate(s.x, s.y); const fc = s.face || 1; if (s.st === 'fly' || s.st === 'in') ctx.rotate(clock * 9); ctx.fillStyle = '#75613f'; ctx.beginPath(); ctx.ellipse(0, -0.9, 2.5, 0.95, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#93805a'; ctx.beginPath(); ctx.ellipse(fc * 0.7, -1.3, 1.1, 0.6, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#75613f'; ctx.lineWidth = 0.2; line(fc * 2.2, -1.2, fc * 3, -2.3); line(fc * 2, -1.3, fc * 2.4, -2.5); ctx.restore(); }
  if (bee) { ctx.save(); ctx.translate(bee.x, bee.y); ctx.fillStyle = 'rgba(255,255,255,.7)'; const wf = bee.sit > 0 || RM ? 0.5 : Math.abs(Math.sin(clock * 50)); ctx.beginPath(); ctx.ellipse(-0.2, -0.8, 0.9, 0.5 * wf + 0.15, -0.5, 0, TAU); ctx.fill(); ctx.fillStyle = '#231b12'; ctx.beginPath(); ctx.ellipse(0, 0, 1.15, 0.75, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#f2b61c'; ctx.fillRect(-0.45, -0.72, 0.5, 1.44); ctx.fillStyle = '#efe6cf'; ctx.beginPath(); ctx.ellipse(-0.95, 0, 0.35, 0.5, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  // soil
  screen(); ctx.drawImage(soilImg, 0, GY, W, H - GY);
  if (wet > 0.01) { ctx.fillStyle = `rgba(6,8,14,${wet * 0.28})`; ctx.fillRect(0, GY, W, H - GY); }
  world();
  ctx.fillStyle = '#3a2a22'; ctx.fillRect(-1, 0, FENCE + 0.6, 7);
  for (let r = 0; r < lrows; r++) for (let c = 0; c < lcols; c++) { const v = LG[r * lcols + c]; if (v < 0.03) continue; const x = c * CELL, y = r * CELL; ctx.fillStyle = `rgba(122,86,58,${v * 0.42})`; ctx.fillRect(x, y, CELL + 0.05, CELL + 0.05); ctx.fillStyle = `rgba(20,12,8,${v * 0.6})`; const h1 = hash(c * 31 + r * 17), h2 = hash(c * 13 + r * 71); ctx.fillRect(x + h1 * 1.8, y + h2 * 1.8, 0.7, 0.5); ctx.fillStyle = `rgba(190,150,110,${v * 0.5})`; ctx.fillRect(x + h2 * 1.8, y + h1 * 1.8, 0.5, 0.4); }
  ctx.fillStyle = 'rgba(96,70,48,.9)'; ctx.fillRect(FENCE, -0.25, WW, 0.5);
  for (const s of seeds) { ctx.fillStyle = s.sp === 'cress' ? 'rgba(214,170,110,.8)' : 'rgba(235,225,200,.75)'; ctx.fillRect(s.x, s.y, s.sp === 'cress' ? 0.32 : 0.22, s.sp === 'cress' ? 0.32 : 0.6); }
  ctx.strokeStyle = '#cf8f86'; ctx.lineWidth = 0.55; ctx.lineCap = 'round'; for (const w of worms) { ctx.beginPath(); for (let i = 0; i <= 8; i++) { const x = w.x - w.dir * i * 0.8, y = w.y + Math.sin(w.ph - i * 0.8) * 0.7; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke(); }
  for (const q of parts) if (q.k === 'stub') { ctx.globalAlpha = 1 - q.t / q.life; const P = []; for (let d = 0; d <= q.len; d += 1.5) P.push(q.px + Math.sin((d + q.d0) * 0.21 + q.seed) * 1.1, q.y + d); if (P.length >= 4) { ctx.fillStyle = mix('#ee8422', '#6a4a2a', q.t / q.life); taperPath(P, q.w, 0.08, 0); } ctx.globalAlpha = 1; }
  for (const p of plants) if (!p.gone) drawTapRoot(p);
  for (const P of rhs) if (!P.gone) drawRh(P);
  // what is on the labels, written down the part that is in the ground
  screen(); const fs = clamp(S * 2.9, 10.5, 14); ctx.font = `small-caps ${fs}px ${FONT}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  for (const s of slots) { ctx.save(); ctx.translate((s.x - 5.2) * S, GY + 5); ctx.rotate(Math.PI / 2 - 0.07); const dead = !s.plant || s.plant.gone || s.plant.dead; ctx.fillStyle = `rgba(243,240,226,${dead ? 0.38 : 0.78})`; const nm = SP[s.kind].name.toLowerCase(); ctx.fillText(nm, 0, 0); if (dead && phase === 'grow') { ctx.strokeStyle = 'rgba(243,240,226,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-2, 0.5); ctx.lineTo(ctx.measureText(nm).width + 2, 0.5); ctx.stroke(); } ctx.restore(); }
  world();
  // in the hand
  if (hold && hold.k === 'piece') drawPiece(hold.piece, hold.hx, hold.hy);
  if (hold && hold.k === 'stem') { const n = hold.n; ctx.strokeStyle = '#2e7d4f'; ctx.lineWidth = 0.35; line(n.x, 0, hold.hx, hold.hy); }
  for (const q of tossed) { const t = q.t, x = lerp(q.x0, q.tx, t), y = lerp(q.y0, q.ty, t) - Math.sin(t * Math.PI) * 22; scribble(q.sp, x, y, q.seed, 0, q.fl, true); }
  for (const q of fliers) { if (q.k === 'seed') { ctx.fillStyle = '#b98a50'; ctx.fillRect(q.x, q.y, 0.4, 0.4); } else { ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 0.12; line(q.x, q.y, q.x, q.y - 1.3); line(q.x - 0.7, q.y - 1.6, q.x + 0.7, q.y - 1.6); line(q.x - 0.5, q.y - 1.9, q.x, q.y - 1.3); line(q.x + 0.5, q.y - 1.9, q.x, q.y - 1.3); ctx.fillStyle = '#7a6a50'; ctx.fillRect(q.x - 0.12, q.y, 0.24, 0.5); } }
  for (const q of parts) {
    const a = 1 - q.t / q.life;
    if (q.k === 'crumb') { ctx.fillStyle = `rgba(58,40,28,${a})`; ctx.fillRect(q.x, q.y, 0.7, 0.6); }
    else if (q.k === 'cut') { ctx.strokeStyle = `rgba(255,250,235,${a})`; ctx.lineWidth = 0.25; const r = 1 + q.t * 3; for (let j = 0; j < 6; j++) { const an = j / 6 * TAU + 0.3; line(q.x + Math.cos(an) * r, q.y + Math.sin(an) * r, q.x + Math.cos(an) * (r + 1.2), q.y + Math.sin(an) * (r + 1.2)); } }
    else if (q.k === 'tines') { ctx.strokeStyle = `rgba(190,196,204,${a})`; ctx.lineWidth = 0.4; const dn = q.y * Math.min(1, q.t / 0.12); for (let j = -1.5; j <= 1.5; j++) line(q.x + j * 2.2, -3, q.x + j * 2.2, dn); ctx.lineWidth = 0.7; line(q.x - 3.3, -3, q.x + 3.3, -3); line(q.x, -3, q.x, -12); }
  }
  if (rain > 0.02) { ctx.strokeStyle = `rgba(245,250,255,${0.55 * rain})`; ctx.lineWidth = 0.14; const n = (RM ? 30 : 110) * rain * WW / 150, top2 = -GY / S; ctx.beginPath(); for (let i = 0; i < n; i++) { const hx = hash(i * 1.7), sp = 70 + 50 * hash(i * 3.1), t = RM ? hash(i * 9.1) : (clock * sp / (-top2) + hash(i * 5.3)) % 1, x = hx * (WW + 20) - 10 + wind * 0.4 * t, y = top2 + t * (-top2); ctx.moveTo(x, y); ctx.lineTo(x + wind * 0.06, y + 3.2); } ctx.stroke(); }
  if (kbOn && kx >= 0) { ctx.fillStyle = '#f1e8d2'; ctx.beginPath(); ctx.moveTo(kx, 1); ctx.lineTo(kx - 1.6, 4); ctx.lineTo(kx + 1.6, 4); ctx.closePath(); ctx.fill(); }
  screen(); drawText();
}
function wrap(text, maxW) { const out = []; let cur = ''; for (const w of text.split(' ')) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }
function drawText() {
  const fs = clamp(S * 3.3, 13.5, 17), lh = fs * 1.36; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  for (const c of caps) {
    if (!c.box) {
      const maxW = Math.min(280, W - 40); ctx.font = `${fs}px ${FONT}`; const lines = wrap(c.note, maxW); let w = 0; for (const l of lines) w = Math.max(w, ctx.measureText(l).width);
      ctx.font = `small-caps ${fs * 1.06}px ${FONT}`; const wn = ctx.measureText(c.name).width; ctx.font = `italic ${fs * 0.92}px ${FONT}`; const wl = ctx.measureText(c.latin).width;
      const two = wn + 10 + wl > maxW; w = Math.max(w, two ? Math.max(wn, wl) : wn + 10 + wl);
      const h = lh * (lines.length + (two ? 2 : 1)) + 4, ex = c.x * S, ey = GY + clamp(c.y, 2, DEPTH - 4) * S;
      let bx = clamp(ex + 16, 12, W - w - 12), by = clamp(ey + 6, GY + 14, H - h - 66);
      for (let pass = 0; pass < 3; pass++) for (const o of caps) if (o !== c && o.box && bx < o.box.x + o.box.w + 12 && bx + w + 12 > o.box.x && by < o.box.y + o.box.h + 10 && by + h + 10 > o.box.y) by = o.box.y + o.box.h + 12 + h > H - 66 ? Math.max(GY + 14, o.box.y - h - 12) : o.box.y + o.box.h + 12;
      c.box = { x: bx, y: by, w, h, lines, two, wn, ex, ey };
    }
    const b = c.box, a = clamp(c.t / 0.4, 0, 1) * clamp((10 - c.t) / 1.4, 0, 1);
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(24,16,12,.74)'; ctx.fillRect(b.x - 9, b.y - 6, b.w + 18, b.h + 10);
    ctx.strokeStyle = 'rgba(241,232,210,.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(b.ex, b.ey); ctx.lineTo(b.x - 9, b.y + 6); ctx.stroke(); ctx.beginPath(); ctx.moveTo(b.x - 9, b.y - 6); ctx.lineTo(b.x - 9, b.y + b.h + 4); ctx.stroke();
    ctx.fillStyle = '#f1e8d2'; ctx.beginPath(); ctx.arc(b.ex, b.ey, 2.2, 0, TAU); ctx.fill();
    let y = b.y + lh * 0.82; ctx.font = `small-caps ${fs * 1.06}px ${FONT}`; ctx.fillText(c.name, b.x, y);
    ctx.font = `italic ${fs * 0.92}px ${FONT}`; ctx.fillStyle = 'rgba(241,232,210,.72)'; if (b.two) { y += lh; ctx.fillText(c.latin, b.x, y); } else ctx.fillText(c.latin, b.x + b.wn + 10, y);
    ctx.font = `${fs}px ${FONT}`; ctx.fillStyle = '#f1e8d2'; for (const l of b.lines) { y += lh; ctx.fillText(l, b.x, y); }
    ctx.globalAlpha = 1;
  }
  if (winterText && phase === 'winter') {
    const a = clamp((wT - 2.5) / 1.2, 0, 1) * clamp((16.4 - wT) / 1.2, 0, 1); if (a <= 0) return;
    const big = clamp(Math.min(W / 22, S * 5.2), 17, 28), maxW = Math.min(W - 48, 640); ctx.globalAlpha = a; ctx.textAlign = 'center';
    ctx.font = `${big}px ${FONT}`; const la = wrap(winterText.a, maxW), lb = wrap(winterText.b, maxW), n = la.length + lb.length, bh = big * 1.3 * n + big * 2.3;
    let y = GY + Math.max(26, (H - GY - 70 - bh) * 0.82);
    ctx.fillStyle = 'rgba(24,16,12,.66)'; ctx.fillRect(W / 2 - maxW / 2 - 16, y - 8, maxW + 32, bh + 4);
    ctx.fillStyle = 'rgba(241,232,210,.75)'; ctx.font = `small-caps ${big * 0.72}px ${FONT}`; y += big; ctx.fillText(winterText.head, W / 2, y); y += big * 0.5;
    ctx.fillStyle = '#f1e8d2'; ctx.font = `${big}px ${FONT}`; for (const l of la) { y += big * 1.3; ctx.fillText(l, W / 2, y); }
    ctx.font = `italic ${big}px ${FONT}`; for (const l of lb) { y += big * 1.3; ctx.fillText(l, W / 2, y); }
    ctx.globalAlpha = 1; ctx.textAlign = 'left';
  }
}

// ---------------------------------------------------------------- input
const toWorld = e => ({ x: e.clientX / S, y: (e.clientY - GY) / S });
cv.addEventListener('pointerdown', e => {
  if (e.button > 0) return; audio(); kbOn = false; const pt = toWorld(e); e.preventDefault();
  if (phase === 'winter') return;
  const sl = slugAt(pt); if (sl) { flick(sl); return; }
  if (pt.y > 2.5) { if (pt.x > FENCE && pt.x < bedR + 1) fork(pt.x, pt.y); return; }
  if (hold) return;
  const g = pick(pt); if (g) { startHold(g, pt, e.pointerId); try { cv.setPointerCapture(e.pointerId); } catch (er) { /* fine */ } cv.style.cursor = 'grabbing'; }
});
cv.addEventListener('pointermove', e => {
  const pt = toWorld(e);
  if (hold && hold.id === e.pointerId) { hold.hx = pt.x; hold.hy = pt.y; }
  else if (!hold && e.pointerType === 'mouse') cv.style.cursor = pt.y > 2.5 ? (pt.x > FENCE && pt.x < bedR + 1 ? 'crosshair' : 'default') : slugAt(pt) || pick(pt) ? 'grab' : 'default';
});
const up = e => { if (hold && hold.id === e.pointerId) { release(); cv.style.cursor = 'default'; } };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key;
  if (k === 'Shift') { kbShift = true; return; }
  if (!['ArrowLeft', 'ArrowRight', 'ArrowDown', ' ', 'Enter'].includes(k)) return;
  e.preventDefault(); audio(); kbOn = true; if (kx < 0) kx = (bedL + bedR) / 2;
  if (k === 'ArrowLeft') kx = Math.max(bedL, kx - 2); else if (k === 'ArrowRight') kx = Math.min(bedR, kx + 2);
  else if (phase === 'winter') return;
  else if (k === 'ArrowDown') fork(kx, looseDepth(kx) + 10);
  else if (!e.repeat && !hold) { const pt = { x: kx, y: -2 }, sl = slugAt(pt); if (sl) { flick(sl); return; } const g = pick(pt); if (g) startHold(g, pt, 'kb'); }
});
addEventListener('keyup', e => { if (e.key === 'Shift') kbShift = false; if ((e.key === ' ' || e.key === 'Enter') && hold && hold.id === 'kb') release(); });
addEventListener('resize', () => { resize(); layoutSlotsKeep(); });
function layoutSlotsKeep() { const old = slots; layoutSlots(); for (let i = 0; i < slots.length; i++) { if (old[i] && old[i].kind === slots[i].kind && old[i].plant) { slots[i].plant = old[i].plant; old[i].plant.x = slots[i].x; old[i].plant = null; } else { const p = newTap(slots[i].kind, slots[i].x, { size: clamp(T / 190, 0.03, 0.7) }); slots[i].plant = p; plants.push(p); } } for (const o of old) if (o.plant) o.plant.gone = true;
  for (const p of plants) if (p.x > bedR || p.x < bedL) p.gone = true; seeds = seeds.filter(s => s.x < bedR); }
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); last = 0; });

let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden) return;
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now;
  update(dt); draw();
}
init(); requestAnimationFrame(frame);
// for the curious, and for checking
window.__bed = { get state() { return { year, T, phase, plants, rhs, seeds, slots, hold, heap, basket, wet }; }, skip(t) { T = t; }, rain() { rainLeft = 14; }, step(n, dt) { for (let i = 0; i < n; i++) update(dt || 0.05); } };
})();
