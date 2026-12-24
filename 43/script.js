// Must be nice — iteration 43
// The block opposite, from your own window. Every flat, every person and every
// note is invented; nothing is data.
(() => {
'use strict';
const TAU = Math.PI * 2, PI = Math.PI, sin = Math.sin, cos = Math.cos;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const sm = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const mix = (a, b, k) => a + (b - a) * k;
const hash = n => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const lerpC = (a, b, k) => { a = rgb(a); b = rgb(b); return `rgb(${a.map((v, i) => Math.round(mix(v, b[i], k))).join(',')})`; };

const cv = document.getElementById('c'), c = cv.getContext('2d');
const book = document.getElementById('book'), notesEl = document.getElementById('notes');
const tallyEl = document.getElementById('tally'), whenEl = document.getElementById('when');
const headEl = document.getElementById('head');
const lampBtn = document.getElementById('lamp'), backBtn = document.getElementById('back');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- drawing helpers (room units: 200 x 150) ----------
function R(x, y, w, h, f) { c.fillStyle = f; c.fillRect(x, y, w, h); }
function C(x, y, r, f) { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function E(x, y, rx, ry, f, rot = 0) { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, Math.max(.01, rx), Math.max(.01, ry), rot, 0, TAU); c.fill(); }
function Ln(x1, y1, x2, y2, s, w) { c.strokeStyle = s; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
function RR(x, y, w, h, r, f) {
  c.fillStyle = f; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); c.fill();
}
function Poly(p, f) { c.fillStyle = f; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); }
function room(wall, floor) { R(0, 0, 200, 150, wall); R(0, 138, 200, 12, floor); R(0, 135, 200, 3, 'rgba(255,255,255,.18)'); }
function glowAt(x, y, r, col, a = .5) {
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.globalAlpha = a; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalAlpha = 1;
}
function lampStd(x, col = '#ffe2a0') { Ln(x, 146, x, 70, '#2b2622', 2.5); Poly([x - 12, 72, x + 12, 72, x + 7, 52, x - 7, 52], col); glowAt(x, 66, 60, col, .45); }
function sofa(x, w, col) { RR(x, 100, w, 30, 8, col); RR(x - 6, 112, w + 12, 30, 7, col); R(x - 2, 140, 5, 6, '#221'); R(x + w - 3, 140, 5, 6, '#221'); }
function tvSide(x, dir, col, a) { // a television seen edge-on, throwing its picture into the room
  R(x - 2, 86, 4, 40, '#111'); R(x - 5, 126, 10, 20, '#222');
  c.globalAlpha = a; const g = c.createLinearGradient(x, 0, x + dir * 150, 0);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g;
  Poly([x, 88, x + dir * 170, 20, x + dir * 170, 150, x, 124], g); c.globalAlpha = 1;
}
// a flat paper person. angles: 0 hangs down, PI/2 straight out to that side, PI straight up
function P(x, y, o, fn) {
  const k = (o.h || 92) / 92, sk = o.sk || '#e9b48f', sh = o.c || '#334', tr = o.tr || '#2b2b3a', fc = o.f || 0;
  c.save(); c.translate(x, y); c.scale(k, k); c.lineCap = 'round'; c.lineJoin = 'round';
  let hip = -42;
  if (o.sit) {
    hip = -24; const d = fc || 1;
    c.strokeStyle = tr; c.lineWidth = 9; c.beginPath(); c.moveTo(0, hip); c.lineTo(20 * d, hip); c.lineTo(21 * d, -3); c.stroke();
  } else if (!o.nolegs) {
    const st = o.step || 0;
    c.strokeStyle = tr; c.lineWidth = 9; c.beginPath(); c.moveTo(-4, hip); c.lineTo(-5 - st * 8, -3); c.moveTo(4, hip); c.lineTo(5 + st * 8, -3); c.stroke();
  }
  c.translate(0, hip); c.rotate(o.lean || 0);
  RR(-10, -36, 20, 40, 7, sh);
  c.save(); c.translate(0, -37); c.rotate(o.tilt || 0);
  C(fc * 2, -9, 9, sk);
  c.fillStyle = o.hair || '#2a1f1a'; c.beginPath();
  if (o.back) c.arc(0, -9, 9.5, 0, TAU); else c.arc(fc * 2 - fc * 1.5, -10.5, 9.3, PI * 1.02, PI * 1.98);
  c.fill();
  if (o.long) R(-fc * 6 - 4 + fc * 2, -12, 8, 16, o.hair || '#2a1f1a');
  if (o.mouth) E(fc * 5 + 2 * fc, -4.5, 2, 1 + o.mouth * 2.5, '#5a1f24');
  c.restore();
  const hands = [];
  for (const s of [-1, 1]) {
    const a = s < 0 ? (o.aL === undefined ? .15 : o.aL) : (o.aR === undefined ? .15 : o.aR), e = (s < 0 ? o.eL : o.eR) || 0;
    const sx = s * 9, sy = -31, ex = sx + s * sin(a) * 15, ey = sy + cos(a) * 15, hx = ex + s * sin(a + e) * 14, hy = ey + cos(a + e) * 14;
    c.strokeStyle = sh; c.lineWidth = 6; c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.lineTo(hx, hy); c.stroke();
    C(hx, hy, 3.4, sk); hands.push([hx, hy]);
  }
  if (fn) fn(hands[0], hands[1]);
  c.restore();
}

// ---------- the evening's shared events ----------
let T = 0;            // seconds since the page began
let clk = 0;          // minutes since half past six
let eve = 0;
const LOOP = 6.4, SEQ = [64, 67, 72, 71, 69, 67, 64, 62, 60, 64, 67, 70, null, 69, 67, 64];
let pianoHush = 0, thumpT = -99, lastNote = -1, lastLoop = -1;
let goalT = -99, nextGoal = 40;
const flats = {};     // state by id, survives a change of layout
let grid = [];        // the flats as currently laid out
const by = k => flats[k];

// ---------- the flats ----------
// first: what a glance says. truth: what staying says. rv: seconds of looking before it shows.
const D = {
  party: { glow: '#ffb469', rv: 7, first: 'People round. Glasses, a paper chain. I wasn\u2019t asked, obviously.', truth: 'One man has been talking since I started. The rest are on their phones.',
    draw(f, v) {
      room('#c4553c', '#5b2a22');
      for (let i = 0; i < 9; i++) { c.strokeStyle = ['#ffd23f', '#3fb8af', '#f7f0e0', '#f78fb3'][i % 4]; c.lineWidth = 3; c.beginPath(); c.arc(11 + i * 22, 2, 12, .25, PI - .25); c.stroke(); }
      lampStd(186);
      R(60, 122, 80, 5, '#3a1d18'); R(66, 127, 4, 19, '#3a1d18'); R(130, 127, 4, 19, '#3a1d18');
      for (let i = 0; i < 4; i++) R(72 + i * 16, 110, 5, 12, ['#2f6b3a', '#7a2b2b', '#2f6b3a', '#d8d2c0'][i]);
      const cols = ['#2d4a7a', '#e8d9b0', '#1f1f28', '#7c9c5c', '#d67ba0'], xs = [22, 52, 84, 136, 172];
      for (let i = 0; i < 5; i++) {
        const talker = i === 2, bob = sin(T * 2.2 + i * 1.7) * 1.5 * (1 - v);
        if (talker) {
          const g = sin(T * 3.1) * v;
          P(xs[i], 146 + bob, { c: cols[i], f: 0, aL: mix(.3, 1.5 + g * .5, v), eL: mix(0, 1.2, v), aR: mix(2.3, 1.5 - g * .5, v), eR: mix(.3, 1.2, v), mouth: v ? .5 + .5 * sin(T * 9) : .4, tilt: g * .08, hair: '#6b4a2a' },
            (l, r) => { if (v < .5) { R(r[0] - 2, r[1] - 9, 5, 8, 'rgba(255,240,200,.85)'); } });
        } else {
          const d = xs[i] < 84 ? 1 : -1;
          P(xs[i], 146 + bob, { c: cols[i], f: d, sk: i % 2 ? '#a9714b' : '#f0c4a0', hair: ['#1a1a1a', '#b5651d', '', '#3a2a1a', '#e0c070'][i], long: i === 4 || i === 1,
            aL: d > 0 ? .1 : mix(-2.3, -.9, v), eL: d > 0 ? 0 : mix(-.3, -1.2, v), aR: d > 0 ? mix(2.3, .9, v) : .1, eR: d > 0 ? mix(.3, 1.2, v) : 0, tilt: v * .35 * d, mouth: (1 - v) * .6 },
            (l, r) => { const hnd = d > 0 ? r : l; if (v < .5) R(hnd[0] - 2, hnd[1] - 9, 5, 8, 'rgba(255,240,200,.85)'); else { R(hnd[0] - 3, hnd[1] - 7, 6, 9, '#111'); R(hnd[0] - 2, hnd[1] - 6, 4, 7, '#bfe3ff'); glowAt(hnd[0], hnd[1] - 8, 16, '#bfe3ff', .5 * v); } });
        }
      }
    } },
  piano: { glow: '#ffcf7a', rv: 13, on: 6, first: 'Plays the piano. Of course she does.', truth: 'Four bars. The same four bars, with the same wrong note in the third.',
    draw(f, v) {
      room('#3d6a68', '#24403f');
      R(18, 30, 34, 44, '#e9dfc8'); R(22, 34, 26, 36, '#7fa39a'); C(35, 50, 7, '#e8c170');
      RR(118, 62, 70, 84, 3, '#3a2218'); R(104, 100, 86, 7, '#2a170f'); R(106, 98, 82, 3, '#f4efe2');
      for (let i = 0; i < 13; i++) R(108 + i * 6, 98, 1, 3, '#222');
      R(132, 70, 34, 22, '#f4efe2'); for (let i = 0; i < 4; i++) R(135, 74 + i * 4, 28, 1, '#444');
      Poly([172, 62, 184, 62, 178, 42], '#6b4a2a'); Ln(178, 60, 178 + sin(T * PI / .8) * 7, 44, '#ddd', 1.2);
      R(84, 118, 22, 5, '#2a170f'); R(87, 123, 3, 23, '#2a170f'); R(100, 123, 3, 23, '#2a170f');
      const p = pianoPhase(), i = Math.floor(p / .4), wrong = p > 4.4 && p < 5.3, hush = T < pianoHush;
      const slump = v * sm(5.0, 5.6, p) * (1 - sm(6.0, 6.4, p));
      const hit = hush ? 0 : (1 - (p / .4 - i)) * .25;
      P(94, 142, { sit: 1, f: 1, c: '#b9a3d0', hair: '#4a2c1a', long: 1, lean: sin(p * TAU / LOOP * 2) * .06 + slump * .75 + (wrong ? -.12 : 0), tilt: wrong ? -.25 : slump * .3,
        aR: 1.05 + (i % 2 ? hit : 0) + (wrong ? .5 : 0), eR: .5 - slump * .4, aL: -1.0 - (i % 2 ? 0 : hit), eL: -.5 + slump * .4 });
      lampStd(64, '#ffd9a0');
    } },
  broom: { glow: '#ffc37a', rv: 6, first: 'A quiet night in with the paper. Peace.', truth: 'He lives under the piano. He keeps a broom by the chair for it.',
    draw(f, v) {
      room('#6a5778', '#3a2d44'); lampStd(22);
      for (let i = 0; i < 7; i++) C(118 + hash(i) * 30, 3 + hash(i + 9) * 4, 2.2, 'rgba(30,20,40,.45)');
      RR(40, 96, 46, 48, 10, '#8c3b32'); RR(34, 114, 14, 30, 6, '#8c3b32'); RR(78, 114, 14, 30, 6, '#8c3b32');
      R(150, 118, 30, 4, '#3a2218'); R(163, 122, 4, 24, '#3a2218'); R(158, 108, 8, 10, '#e9dfc8');
      const up = broomUp(), p = pianoPhase(), wrong = p > 4.4 && p < 5.4, th = clamp(1 - (T - thumpT) * 3);
      if (up < .5) {
        if (v > 0 || broomOn()) Ln(98, 146, 104, 52, '#c9a050', 2.5), R(98, 44, 14, 9, '#b98a2e');
        P(60, 144, { sit: 1, f: 1, c: '#4d6a4a', sk: '#d9a27c', hair: '#9a9a9a', aR: 1.0, eR: 1.0, aL: -.7, eL: -1.2, tilt: wrong ? -.5 : 0 },
          (l, r) => { Poly([l[0] - 3, l[1] - 22, r[0] + 6, r[1] - 22, r[0] + 6, r[1] + 6, l[0] - 3, l[1] + 6], '#efe9da'); for (let i = 0; i < 5; i++) R(l[0], l[1] - 18 + i * 4, r[0] - l[0] + 3, 1, '#9a958a'); });
      } else {
        const j = th * 9;
        P(132, 146, { f: 0, c: '#4d6a4a', sk: '#d9a27c', hair: '#9a9a9a', aL: 2.6, eL: .3, aR: 2.2, eR: .7, tilt: -.5 }, () => { });
        Ln(131, 86, 131, 9 - j + 9, '#c9a050', 2.5); R(123, 4 - j + 9, 16, 8, '#b98a2e');
        if (th > 0) for (let i = 0; i < 5; i++) C(120 + i * 6, 12 + (1 - th) * 40 + hash(i) * 8, 1.2, 'rgba(240,230,220,.7)');
      }
    } },
  dance: { glow: '#ffe08a', rv: 7, on: 30, first: 'Dancing in the kitchen. Dancing!', truth: 'It is an exercise video. The partner is an ironing board with a shirt on it.',
    draw(f, v) {
      room('#e6c35f', '#c9c2b0');
      for (let i = 0; i < 10; i++) R(i * 20 + (i % 2 ? 0 : 0), 138, 20, 12, i % 2 ? '#2d2d2d' : '#eee');
      R(0, 108, 60, 38, '#f1ede2'); R(0, 104, 62, 5, '#8a6a48');
      R(14, 80, 30, 22, '#1a1a1a'); R(16, 82, 26, 18, '#9fd8e6');
      const beat = T * 3.2, jj = v * (.5 + .5 * sin(beat));
      c.save(); c.translate(29, 97); c.scale(.2, .2); c.strokeStyle = '#123'; c.lineWidth = 10; c.lineCap = 'round';
      c.beginPath(); c.arc(0, -64, 10, 0, TAU); c.moveTo(0, -52); c.lineTo(0, -20); c.lineTo(-10 - jj * 14, 0); c.moveTo(0, -20); c.lineTo(10 + jj * 14, 0);
      c.moveTo(0, -45); c.lineTo(-22, -45 - jj * 30 + 12); c.moveTo(0, -45); c.lineTo(22, -45 - jj * 30 + 12); c.stroke(); c.restore();
      // the partner
      Ln(146, 146, 164, 74, '#8a8a8a', 2.5); Ln(164, 146, 150, 74, '#8a8a8a', 2.5);
      RR(147, 40, 20, 62, 8, '#9db7c9'); Ln(150, 46, 138 - (1 - v) * 4, 66 + sin(T * 2) * 2 * (1 - v), '#e8e4da', 6); RR(146, 42, 22, 34, 6, '#e8e4da');
      const sway = sin(T * 2) * (1 - v);
      P(mix(118 + sway * 6, 96, v), 146 - jj * 5, { f: v > .5 ? -1 : 1, c: '#e0563f', hair: '#1c1c1c', sk: '#b57a52', tr: '#283044', step: mix(.3, jj * 1.6, v), lean: sway * .1,
        aR: mix(1.2, .5 + jj * 2.3, v), eR: mix(.4, 0, v), aL: mix(.5 + sway * .3, .5 + jj * 2.3, v), mouth: v * .7 });
    } },
  reader: { glow: '#ffc98a', rv: 8, first: 'All those books, and a chair to read them in.', truth: 'Asleep. Has not turned the page once since I started.',
    draw(f, v) {
      room('#4a3426', '#2a1c14');
      for (let r = 0; r < 4; r++) { let x = 4; R(0, 28 + r * 28, 200, 2, '#2a1c14'); let i = 0; while (x < 196) { const w = 4 + hash(r * 40 + i) * 5, h = 17 + hash(r * 40 + i + .5) * 8; R(x, 28 + r * 28 - h, w, h, ['#8c2f2f', '#2f5d7c', '#d9b44a', '#3f6b4a', '#e8e0cc', '#6a3d6a', '#c0622f'][Math.floor(hash(r * 40 + i + .2) * 7)]); x += w + 1; i++; } }
      lampStd(150, '#ffe0a8');
      RR(78, 92, 48, 52, 11, '#386058'); RR(72, 112, 14, 32, 6, '#386058'); RR(118, 112, 14, 32, 6, '#386058');
      const br = sin(T * 1.1) * v;
      P(100, 143, { sit: 1, f: -1, c: '#d8c9a8', sk: '#f0c8a8', hair: '#d8d8d8', tilt: v * (.55 + br * .03), lean: v * .12, mouth: v * (.8 + br * .3),
        aL: mix(1.0, .2, v), eL: mix(1.1, .1, v), aR: mix(-.5, -.3, v), eR: mix(-1.4, -.9, v) },
        (l, r) => { if (v < .9) { c.save(); c.translate(mix((l[0] + r[0]) / 2, l[0] + 2, v), mix(l[1] - 6, l[1], v)); c.rotate(-v * 1.2); R(-9, -7, 18, 13, '#7a2630'); R(-8, -6, 16, 11, '#f4efe2'); R(-.5, -6, 1, 11, '#999'); c.restore(); } });
      if (v >= .9) { c.save(); c.translate(66, 144); c.rotate(.2); R(-9, -4, 18, 5, '#7a2630'); c.restore(); }
    } },
  chef: { glow: '#e8f4ee', rv: 6, tn: 17, on: 14, first: 'Cooks. From scratch, in a proper pan, with a flame.', truth: 'Smoke alarm. Tea towel. Cereal, standing up.',
    draw(f) {
      const s = f.w - 6, smoke = sm(0, 4, s), towel = s > 3.5 && s < 10.5, cereal = s >= 10.5;
      room('#dde6e0', '#8a9a94'); R(0, 106, 200, 40, '#f3f1ea'); R(0, 102, 200, 5, '#44505a');
      for (let i = 0; i < 4; i++) { R(14 + i * 20, 36, 12, 16, ['#b5651d', '#3f6b4a', '#d9b44a', '#8c2f2f'][i]); } R(8, 52, 84, 3, '#44505a');
      for (let i = 0; i < 3; i++) { Ln(150 + i * 15, 20, 150 + i * 15, 34, '#555', 1.2); C(150 + i * 15, 40 + i * 2, 6 + i, '#70757a'); } R(140, 18, 50, 3, '#44505a');
      C(100, 5, 5, '#f8f8f8'); if (s > 1.5 && !cereal) C(100, 5, 1.6, (T % 1.4) < .7 ? '#e02020' : '#701010');
      R(120, 99, 34, 4, '#222');
      if (!cereal) {
        const fl = s < 0 ? 5 + 9 * Math.max(0, sin(T * 1.7)) ** 6 : 3;
        if (s < 3) Poly([132, 99, 137 - fl * .3, 99 - fl, 142, 99], '#ffb02e');
        const sh = s < 0 ? sin(T * 7) * 2 : 0;
        Ln(122 + sh, 94, 104 + sh, 90, '#222', 3); RR(122 + sh, 90, 26, 8, 3, '#2b2b2b');
      } else { RR(60, 98, 22, 8, 3, '#2b2b2b'); }
      if (smoke > 0) for (let i = 0; i < 12; i++) { const a = T * .4 + i * 1.3; C(136 - i * 9 + sin(a) * 10 + (cereal ? 0 : 0), 84 - smoke * (20 + i * 5) + cos(a * 1.3) * 6, 10 + i * 1.5, `rgba(120,120,125,${.3 * smoke * (cereal ? clamp(1 - (s - 10.5) / 8) : 1)})`); }
      if (s < 3.5) P(104, 146, { f: 1, c: '#f4f4f4', hair: '#b5651d', tr: '#3a4a6a', aR: 1.2, eR: .5, aL: .2, tilt: s > 0 ? -.3 : 0 });
      else if (towel) { const wv = sin(T * 6); P(92, 146, { f: 0, c: '#f4f4f4', hair: '#b5651d', tr: '#3a4a6a', aL: 2.7 + wv * .3, aR: 2.7 - wv * .3, eL: .2, eR: .2, tilt: -.5, step: .3 }, (l, r) => { Poly([l[0], l[1], r[0], r[1], r[0] + 4 + wv * 5, r[1] - 16, l[0] - 4 + wv * 5, l[1] - 16], '#d94f4f'); }); }
      else { const sp = .5 + .5 * sin(T * 2.4); P(70, 146, { f: 1, c: '#f4f4f4', hair: '#b5651d', tr: '#3a4a6a', aL: -.6, eL: -1.5, aR: .9 + sp * .5, eR: 1.3 + sp * .9, lean: .05 }, (l, r) => { E(l[0] + 3, l[1] - 2, 8, 5, '#3f78b5'); Ln(r[0], r[1], r[0] - 3, r[1] + 6, '#ccc', 1.3); }); R(22, 84, 14, 20, '#e8a020'); }
    } },
  footyA: { glow: '#9fe0a0', first: 'Has the match on, and a friend to watch it with.', truth: 'They support different sides. One of them is always having a terrible evening.',
    draw(f) {
      const g = T - goalT, up = g > 0 && g < 4 ? sm(0, .3, g) * (1 - sm(3.3, 4, g)) : 0;
      room('#2c4254', '#1a2732'); tvSide(8, 1, up ? '#eaffea' : '#7fd68a', .35 + up * .3 + .05 * sin(T * 1.3));
      sofa(92, 86, '#7a5c3a'); R(52, 126, 30, 4, '#222'); R(58, 116, 5, 10, '#c33'); R(68, 116, 5, 10, '#c33');
      const hop = up * Math.abs(sin(g * 7)) * 8;
      P(116, 142 - hop, up > .2 ? { f: -1, c: '#c8102e', hair: '#2a1a10', aL: 2.9, aR: 2.9, mouth: 1, step: .4 } : { sit: 1, f: -1, c: '#c8102e', hair: '#2a1a10', lean: -.25, aL: .7, eL: .8, aR: -.7, eR: -.8 });
      P(158, 142, { sit: 1, f: -1, c: '#6cabdd', sk: '#a9714b', hair: '#111', lean: -.25 - up * .5, tilt: -up * .4, aL: mix(.7, 2.2, up), eL: mix(.8, 1.9, up), aR: mix(-.7, -2.2, up), eR: mix(-.8, -1.9, up) });
    } },
  footyB: { glow: '#9fe0a0', first: 'The match, on a television the size of a door.', truth: 'His picture is behind. He hears next door cheer, and then waits to find out why.',
    draw(f) {
      const g = T - goalT, hear = g > 0 && g < 4 ? sm(0, .25, g) : 0, see = g > 4 && g < 7.5 ? sm(4, 4.4, g) * (1 - sm(6.5, 7.5, g)) : 0;
      room('#4b3a30', '#2a201a'); tvSide(192, -1, see ? '#eaffea' : '#7fd68a', .35 + see * .25 + .05 * sin(T * 1.3 - 4));
      sofa(40, 62, '#3b5d6b'); R(112, 126, 26, 4, '#222'); R(120, 116, 5, 10, '#c33');
      P(74, 142, { sit: 1, f: 1, c: '#c8102e', hair: '#8a5a2a', sk: '#f0c4a0', lean: .2 - hear * .2, tilt: hear * (1 - see) * -.2, aR: mix(.7, 2.4, see * .8), eR: mix(.8, .3, see), aL: mix(-.7, 2.0, see * .5), eL: -.8 * (1 - see), f2: 0, back: hear > .5 && !see ? 0 : 0 });
      if (hear > .5 && !see) { c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.5; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 70, 10 + i * 8 + (g * 20 % 8), -.5, .5); c.stroke(); } }
    } },
  onhold: { glow: '#fff2d6', rv: 7, on: 22, first: 'A glass of wine and the view. So calm.', truth: 'On hold. Has said \u201crepresentative\u201d eleven times.',
    draw(f, v) {
      room('#efe8db', '#cbbfa8');
      Ln(60, 0, 60, 26, '#333', 1.5); Poly([48, 26, 72, 26, 66, 38, 54, 38], '#1f1f1f'); glowAt(60, 44, 70, '#fff0c0', .5);
      R(164, 120, 22, 26, '#b5651d'); for (let i = 0; i < 6; i++) { const a = -2.5 + i * .4; Ln(175, 120, 175 + cos(a) * 34, 120 + sin(a) * 42, '#2f6b3a', 2); E(175 + cos(a) * 34, 120 + sin(a) * 42, 12, 7, '#3f8f4f', a); }
      R(20, 70, 40, 30, '#fff'); R(24, 74, 32, 22, '#c9d6d2');
      const pace = v * sin(T * 1.3), stab = v * (sin(T * .7) > .82 ? 1 : 0);
      if (v > .5) { R(131, 128, 2, 10, '#ddd'); E(132, 126, 5, 4, 'rgba(140,20,40,.8)'); R(128, 138, 8, 1.5, '#ddd'); }
      P(100 + pace * 38, 146, { f: v ? (cos(T * 1.3) > 0 ? 1 : -1) : 0, c: '#20303a', hair: '#c9a26a', long: 1, sk: '#f4d0b5', step: Math.abs(sin(T * 5)) * v * .5,
        aR: stab ? 1.4 : 1.2, eR: stab ? .9 : 2.4, aL: mix(.9, 1.5 + sin(T * 4) * .5, v), eL: mix(1.2, .8, v), mouth: v * (.4 + .4 * sin(T * 7)), tilt: stab * .3 },
        (l, r) => { R(r[0] - 2, r[1] - 5, 4, 8, '#111'); if (stab) R(r[0] - 1.5, r[1] - 4, 3, 6, '#bfe3ff'); if (v < .5) { R(l[0] - .7, l[1] - 9, 1.4, 9, '#ddd'); E(l[0], l[1] - 11, 5, 4, 'rgba(140,20,40,.8)'); } });
    } },
  family: { glow: '#ffbf70', rv: 7, off: 235, first: 'They all sit down to eat together. Candles, even.', truth: 'Nobody has eaten a single pea. One of them is under the table.',
    draw(f, v) {
      room('#33524a', '#1e322d');
      Ln(100, 0, 100, 30, '#222', 1.5); Poly([84, 30, 116, 30, 108, 44, 92, 44], '#d9b44a'); glowAt(100, 60, 80, '#ffd9a0', .45);
      P(78, 132, { h: 64, f: 0, c: '#e8a020', sk: '#c08a60', hair: '#1a1a1a', aL: mix(.3, 1.3, v), eL: mix(.8, -2.6, v), aR: mix(.3, -1.3, v), eR: mix(-.8, 2.6, v), tilt: v * .3 });
      if (v < .6) P(118, 132 + v * 60, { h: 58, f: 0, c: '#7ec4cf', hair: '#b5651d', aL: .4, aR: .4 });
      Poly([36, 104, 164, 104, 170, 112, 30, 112], '#f4efe2'); R(36, 112, 128, 10, '#e4dccb'); R(44, 122, 5, 24, '#3a2218'); R(151, 122, 5, 24, '#3a2218');
      for (const x of [86, 114]) { R(x, 90, 3, 14, '#f8f4e8'); E(x + 1.5, 87 + sin(T * 5 + x) * .6, 2, 4, '#ffb02e'); }
      for (const x of [56, 78, 118, 142]) { E(x, 104, 9, 2.5, '#fff'); for (let i = 0; i < 4; i++) C(x - 4 + i * 2.6, 103, 1.2, '#4caf50'); }
      if (v > .5) { E(112, 140, 13, 8, '#7ec4cf'); C(126, 137, 6, '#e9b48f'); Ln(100, 143, 92, 146, '#2b2b3a', 5); }
      P(34, 146, { sit: 1, f: 1, c: '#7a2e3a', hair: '#3a2a1a', long: 1, lean: v * .35, tilt: v * .4, aR: mix(.9, 2.3, v), eR: mix(.9, 2.2, v), aL: mix(-.6, -2.3, v), eL: mix(-.9, -2.2, v) });
      const pk = v * (.5 + .5 * sin(T * 1.6));
      P(168, 146, { sit: 1, f: -1, c: '#2d4a7a', sk: '#c08a60', hair: '#111', aL: 1.0 + pk * .4, eL: .8 - pk * .6, aR: -.5, eR: -.9, mouth: v * .5 }, (l) => { Ln(l[0], l[1], l[0] - 8, l[1] - 3, '#ccc', 1.3); C(l[0] - 9, l[1] - 4, 1.4, '#4caf50'); });
      if (v > .9) { const q = (T * .35) % 1; if (q < .5) C(mix(80, 150, q * 2), 80 - sin(q * 2 * PI) * 28, 1.5, '#4caf50'); }
    } },
  painter: { glow: '#f4ead8', rv: 9, first: 'Paints. An actual easel, an actual smock.', truth: 'Paints it out white and starts again. That is the third time.',
    draw(f, v) {
      room('#d9d1c0', '#9a8f7c'); Poly([120, 0, 200, 0, 200, 40], '#b9c7d6');
      for (let i = 0; i < 4; i++) { c.save(); c.translate(160 + i * 7, 146); c.rotate(-.12); R(0, -52, 34, 52, '#fbfaf5'); c.strokeStyle = '#b3a98f'; c.lineWidth = 1; c.strokeRect(0, -52, 34, 52); c.restore(); }
      Ln(74, 146, 96, 34, '#7a5a3a', 3); Ln(126, 146, 104, 34, '#7a5a3a', 3); Ln(100, 146, 100, 60, '#7a5a3a', 2.5); R(70, 108, 60, 4, '#7a5a3a');
      R(72, 44, 56, 64, '#fbfaf5');
      const cyc = v ? ((f.w - 9) % 10) : -1, pr = v ? clamp(cyc / 5) : clamp(f.w / 9), wipe = v ? sm(6.2, 9.5, cyc) : 0;
      c.save(); c.beginPath(); c.rect(72, 44, 56, 64); c.clip();
      R(72, 44, 56, 30 * clamp(pr * 3), '#8db7d9'); if (pr > .33) Poly([72, 80, 92, 62, 108, 74, 128, 58, 128, 92, 72, 92], '#6f8f5a');
      if (pr > .5) R(72, 88, 56 * clamp((pr - .5) * 4), 20, '#c9a44a'); if (pr > .75) C(112, 54, 5, '#f4d35e');
      R(72, 44, 56, 64 * wipe, '#fbfaf5'); c.restore();
      const back = v ? sm(5, 5.6, cyc) * (1 - sm(6, 6.4, cyc)) : 0, br = sin(T * 5) * (1 - back);
      P(48 - back * 14, 146, { f: 1, c: '#e9e4d6', hair: '#c0392b', long: 1, tr: '#4a4a5a', tilt: back * .35, aR: wipe > 0 && wipe < 1 ? 2.0 - wipe * 1.2 : 1.5 + br * .25, eR: .3, aL: .3, eL: .9 },
        (l, r) => { if (wipe > 0 && wipe < 1) { Ln(r[0], r[1], r[0] + 14, r[1] - 2, '#555', 2); R(r[0] + 12, r[1] - 8, 6, 12, '#fff'); } else Ln(r[0], r[1], r[0] + 12, r[1] - 5, '#7a5a3a', 1.6); E(l[0] + 2, l[1], 8, 5, '#b58a5a'); C(l[0], l[1] - 1, 1.5, '#c33'); C(l[0] + 4, l[1], 1.5, '#36c'); });
    } },
  phoneA: { glow: '#ffb08a', rv: 6, first: 'Always somebody to ring. Look at her laughing.', truth: () => 'She does all the talking. See ' + lab('phoneB') + '.',
    draw(f) {
      room('#dd7a5c', '#8a4030'); lampStd(176); sofa(48, 96, '#3f6f6a');
      R(20, 40, 30, 38, '#f4efe2'); C(35, 58, 9, '#e8a020');
      const la = sin(T * 6) * .5 + .5, wave = sin(T * 2.3);
      P(96, 142, { sit: 1, f: 1, c: '#f4d35e', hair: '#1a1a1a', long: 1, sk: '#c08a60', lean: -.3 + wave * .06, tilt: -.15 + la * .12, mouth: .5 + la * .5, aL: 1.2, eL: 2.4, aR: 1.6 + wave * .7, eR: .6 + sin(T * 4.1) * .4 }, (l) => { R(l[0] - 2, l[1] - 5, 4, 8, '#111'); });
    } },
  phoneB: { glow: '#b9c9e8', rv: 6, first: 'On the phone as well. Popular, the pair of them.', truth: () => 'Has put the phone down on the arm of the sofa and is watching television. Says \u201cmm\u201d every so often. It is ' + lab('phoneA') + '.',
    draw(f, v) {
      room('#8a97ab', '#4c5565'); tvSide(8, 1, '#a9c8ff', .3 + .06 * sin(T * 1.1)); sofa(96, 80, '#7a4a5a');
      const mm = v * sm(.8, 1, sin(T * 1.2));
      if (v > .5) { R(98, 104, 9, 5, '#111'); R(99, 105, 7, 3, '#bfe3ff'); }
      P(134, 142, { sit: 1, f: -1, c: '#e8e2d0', hair: '#6b4a2a', lean: -.1 - mm * .35, tilt: mix(.1, 0, v) - mm * .2, mouth: mm * .5, aL: mix(1.2, .9, v), eL: mix(2.4, 1.0, v), aR: -.4, eR: mix(-.3, -1.6 + sin(T * 2.2) * .5, v) },
        (l, r) => { if (v <= .5) R(l[0] - 2, l[1] - 5, 4, 8, '#111'); else { RR(r[0] - 12, r[1] - 2, 13, 14, 3, '#d94f2a'); } });
    } },
  cat: { glow: '#f0c070', rv: 7, nocatch: 1, first: 'A cat in the window. Somebody to come home to.', truth: 'The cat has been watching me the whole time.',
    draw(f) {
      room('#27454f', '#162a31'); lampStd(170, '#f0c070'); RR(110, 96, 44, 48, 10, '#5a3a4a');
      R(0, 132, 200, 18, '#e4dccb');
      const bl = (T % 5.5) > 5.2 ? .15 : 1, tl = sin(T * 1.4);
      c.strokeStyle = '#d98a3a'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(82, 128); c.quadraticCurveTo(108 + tl * 4, 128, 110 + tl * 8, 112); c.stroke();
      E(64, 114, 22, 20, '#d98a3a'); E(64, 122, 12, 10, '#f4e4cc'); C(64, 86, 15, '#d98a3a');
      Poly([51, 80, 53, 64, 62, 74], '#d98a3a'); Poly([77, 80, 75, 64, 66, 74], '#d98a3a');
      for (const x of [58, 70]) { E(x, 85, 3.6, 3.6 * bl, '#e8e24a'); E(x, 85, 1.1, 3.2 * bl, '#111'); }
      Poly([62, 91, 66, 91, 64, 93.5], '#e39'); for (const s of [-1, 1]) { Ln(64 + s * 5, 92, 64 + s * 20, 90, 'rgba(255,255,255,.6)', .6); Ln(64 + s * 5, 93, 64 + s * 20, 95, 'rgba(255,255,255,.6)', .6); }
    } },
  flat: { glow: '#f4a0c8', rv: 7, on: 40, first: 'Young ones. Fairy lights, a guitar. Up all hours, I expect.', truth: 'It is about the washing-up. There is a rota on the fridge and he is pointing at it.',
    draw(f, v) {
      room('#584e86', '#2e2848');
      for (let i = 0; i < 14; i++) { const x = 6 + i * 14.5, y = 10 + sin(i * .9) * 5; C(x, y, 2.4, ['#ff8fc0', '#ffe07a', '#8fe0ff'][i % 3]); glowAt(x, y, 9, '#ff8fc0', .35); }
      R(16, 44, 30, 40, '#f7d9a0'); C(31, 60, 9, '#e05a3a');
      RR(150, 52, 38, 94, 4, '#f1f1ee'); R(150, 88, 38, 1.5, '#aaa'); R(160, 58, 18, 22, '#fff8c0'); for (let i = 0; i < 5; i++) R(162, 61 + i * 4, 14, .8, '#555');
      R(100, 116, 44, 30, '#3a3458'); for (let i = 0; i < 7; i++) E(122 + sin(i * 2) * 3, 114 - i * 2.4, 11, 1.6, '#f4f4f4');
      const pt = v * (.5 + .5 * sin(T * 4.5)), shr = v * (.5 + .5 * sin(T * 1.9 + 1));
      if (v < .5) {
        E(50, 138, 28, 12, '#d94f6a');
        P(52, 136, { sit: 1, f: 1, c: '#e8e2d0', hair: '#111', sk: '#b57a52', aR: .9 + sin(T * 8) * .15, eR: .9, aL: -1.2, eL: -.3, tilt: sin(T * 2) * .1 }, () => { c.save(); c.translate(8, -22); c.rotate(-.5); E(0, 6, 9, 11, '#c98a3a'); R(-1.5, -26, 3, 26, '#5a3a1a'); C(0, 5, 3, '#2a1a10'); c.restore(); });
        P(118, 146, { f: -1, c: '#3fb8af', hair: '#e0c070', long: 1, tilt: sin(T * 2) * .12, aL: .2, aR: .2 });
      } else {
        E(50, 138, 28, 12, '#d94f6a'); c.save(); c.translate(26, 140); c.rotate(-1.2); E(0, 6, 9, 11, '#c98a3a'); R(-1.5, -26, 3, 26, '#5a3a1a'); c.restore();
        P(136, 146, { f: 1, c: '#e8e2d0', hair: '#111', sk: '#b57a52', aR: 1.75 - pt * .25, eR: -.1, aL: .6, eL: 1.2, mouth: .4 + pt * .4, lean: .08 });
        P(96, 146, { f: 1, c: '#3fb8af', hair: '#e0c070', long: 1, aL: .9 + shr * .7, eL: .9, aR: .9 + shr * .7, eR: .9, tilt: -shr * .25, mouth: shr * .7 });
      }
    } },
  office: { glow: '#a9c4ff', rv: 6, off: 9999, first: 'Works late. Two screens. Somebody important.', truth: 'Patience. She is playing patience, on both.',
    draw(f, v) {
      room('#1e2e46', '#111b2a'); R(30, 108, 140, 5, '#5a4632'); R(36, 113, 4, 33, '#5a4632'); R(160, 113, 4, 33, '#5a4632');
      const peek = sm(5, 5.6, f.w) * (1 - sm(6.2, 6.8, f.w));
      for (const [x, k] of [[40, 0], [104, 1]]) {
        R(x, 56, 58, 40, '#0c0c10'); R(x + 26, 96, 6, 12, '#0c0c10');
        if (v < .5) { R(x + 2, 58, 54, 36, '#eef3f8'); for (let i = 0; i < 6; i++) R(x + 4, 61 + i * 5.5, 50, .7, '#9ab'); for (let i = 0; i < 5; i++) R(x + 6 + i * 10, 58, .7, 36, '#9ab'); if (k) { c.strokeStyle = '#d33'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 5, 88); for (let i = 1; i < 9; i++) c.lineTo(x + 5 + i * 6, 88 - hash(i) * 22 - i); c.stroke(); } }
        else { R(x + 2, 58, 54, 36, '#1f7a3f'); const mv = Math.floor(T / 1.7 + k * 3) % 7; for (let i = 0; i < 7; i++) for (let j = 0; j <= (i + mv + k) % 4; j++) { R(x + 5 + i * 7, 64 + j * 4, 5.4, 7, '#fff'); R(x + 5.8 + i * 7, 65 + j * 4, 1.6, 1.6, (i + j) % 2 ? '#c22' : '#111'); } R(x + 5, 59, 5.4, 4, '#fff'); }
        glowAt(x + 29, 76, 60, v < .5 ? '#dfe9ff' : '#7fe0a0', .3);
      }
      RR(82, 92, 36, 50, 8, '#2a2a34'); R(98, 140, 4, 6, '#2a2a34');
      P(100, 138, { nolegs: 1, back: peek < .3, f: peek > .3 ? 1 : 0, c: '#b84a5a', hair: '#2a1a10', tilt: peek * .15, aL: .55, eL: -.9, aR: .55 + (v ? sin(T * 2.4) * .12 : sin(T * 13) * .05), eR: -.9 });
    } },
  baby: { glow: '#ffd9c0', rv: 9, off: 9999, first: 'A baby. A mobile with stars on it.', truth: 'Eleven steps there, eleven back. She has not sat down since I started.',
    draw(f, v) {
      room('#f1d3c8', '#c9a79a'); glowAt(180, 120, 50, '#ffe9a0', .5); C(180, 126, 5, '#ffe9a0');
      RR(20, 138, 150, 9, 4, '#8fb0c0'); R(34, 140.5, 122, 4, `rgba(60,80,90,${.15 + .5 * clamp(f.w / 40)})`);
      R(132, 96, 52, 4, '#fff'); R(132, 126, 52, 4, '#fff'); for (let i = 0; i < 8; i++) R(133 + i * 7, 96, 2, 50, '#fff');
      Ln(158, 0, 158, 30, '#888', 1); for (let i = 0; i < 4; i++) { const a = T * .7 + i * TAU / 4, x = 158 + cos(a) * 22, y = 44 + sin(a) * 3; Ln(158, 30, x, y, '#888', .6); c.save(); c.translate(x, y + 5); c.rotate(a); c.fillStyle = ['#f4d35e', '#7ec4cf', '#f78fb3', '#f4d35e'][i]; c.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 2.4 : 6; c.lineTo(sin(k * PI / 5) * r, -cos(k * PI / 5) * r); } c.fill(); c.restore(); }
      const ph = T * .55, x = 78 + sin(ph) * 42, d = cos(ph) > 0 ? 1 : -1, yawn = v * sm(.9, 1, sin(T * .37));
      P(x, 146 - Math.abs(sin(T * 3.3)) * 2.5, { f: d, c: '#8a9ab0', hair: '#5a3a2a', long: 1, sk: '#f0c4a0', step: sin(T * 3.3) * .6, tilt: -yawn * .4, mouth: yawn, lean: -.06 * d, aL: d > 0 ? -.5 : .8, eL: d > 0 ? -2.0 : 1.6, aR: d > 0 ? .8 : -.5, eR: d > 0 ? 1.6 : -2.0 },
        () => { E(d * 7, -30, 8, 11, '#fff8e8', d * .3); C(d * 9, -40, 5, '#f0c4a0'); });
    } },
  watcher: { glow: '#e8c890', nocatch: 1, off: 9999, first: 'Dark. Thought I saw something catch the light.', truth: 'Has a notebook too. I am in it. \u201cMust be nice.\u201d',
    draw(f) {
      if (S.seen) {
        room('#3a3340', '#221d28'); lampStd(160, '#e8c890'); RR(40, 100, 44, 46, 10, '#5a6a4a'); R(96, 128, 26, 4, '#e4dccb'); R(0, 132, 200, 18, '#cfc6b4');
        RR(112, 124, 16, 8, 3, '#111'); R(60, 126, 22, 7, '#f1dfe0');
        const wv = sm(.6, 1, sin(T * .5)) * (zoomF === f ? 1 : .3);
        P(100, 150, { nolegs: 1, f: 0, c: '#70543a', hair: '#bbb', sk: '#e0b090', aR: mix(.2, 2.6, wv), eR: wv * (.3 + sin(T * 7) * .3), aL: .2, mouth: wv * .3 });
        return;
      }
      R(0, 0, 200, 150, '#12141a'); R(0, 132, 200, 18, '#1b1e26');
      const lower = sm(3, 4.2, f.w), hand = sm(5.2, 6.4, f.w), a = zoomF === f ? .9 : 0;
      if (a) {
        c.globalAlpha = a;
        P(100, 150, { nolegs: 1, f: 0, c: '#23262f', hair: '#1b1d24', sk: '#3a3a44', aL: mix(1.3, .5, lower), eL: mix(2.3, 1.3, lower), aR: mix(1.3, mix(.5, 2.7, hand), lower), eR: mix(2.3, mix(1.3, .2, hand), lower) },
          (l, r) => { if (lower < .5) { RR(-12, -51, 11, 9, 3, '#0a0a0e'); RR(1, -51, 11, 9, 3, '#0a0a0e'); C(-6.5, -47, 2, '#cfe0ff'); C(6.5, -47, 2, '#cfe0ff'); } else { RR(l[0] - 4, l[1] - 4, 20, 8, 3, '#0a0a0e'); C(-3 + 2, -47, 1, '#ddd'); C(3 + 2, -47, 1, '#ddd'); } });
        c.globalAlpha = 1; R(58, 127, 20, 6, '#3a3336');
      } else if (S.hint) { const gl = Math.max(0, sin(T * .9)) ** 8; C(93.5, 69, 1.6, `rgba(207,224,255,${gl})`); C(106.5, 69, 1.6, `rgba(207,224,255,${gl})`); }
    } },
};
const FILL = {
  curtain: [['Curtains, a lamp behind. Probably lovely in there.', 'A shadow went across. Hoovering.'], ['Good curtains. Lined. They would have lined curtains.', 'The lamp is on a timer. Nobody has crossed the room at all.'], ['Drawn. Something worth drawing them for.', 'Nothing. A long time of nothing.'], ['Warm light, thick curtains.', 'There is a gap at the top. It shows a ceiling.'], ['Shut, and cosy with it.', 'Still shut.']],
  dark: [['Dark. Out somewhere. Out is always better than in.', 'Still out. Or asleep, like somebody with a job to get up for.'], ['Nobody home. A restaurant, I expect.', 'A fridge light came on and went off. Home, then. Eating in the dark.'], ['Dark. Away. People go away.', 'Left the heating on for nobody. The dial is glowing.'], ['Dark.', 'Dark.'], ['Not in.', 'Still not in.'], ['Dark.', 'Yes. Dark.']],
  tv: [['Television, blue through the blind. Company of a kind.', 'The colours have stopped moving. It is asking if they are still watching.'], ['Telly on. Something good that I haven\u2019t got.', 'Adverts. I timed it. Mostly adverts.'], ['Blue light. A film.', 'The same blue as the others. Everybody watching the same thing, separately.'], ['Telly.', 'Telly.']],
};
function drawFill(kind, n, f) {
  if (kind === 'curtain') {
    const wall = ['#d9903a', '#c9744a', '#b98a5a', '#d6a04a', '#c08050'][n % 5];
    R(0, 0, 200, 150, wall); for (let i = 0; i < 14; i++) R(i * 15, 0, 6, 150, 'rgba(60,20,0,.13)'); glowAt(60 + n * 25 % 90, 80, 90, '#ffe9b0', .5);
    if (n === 0 && f.w > 4) { const x = ((f.w - 4) * 22) % 300 - 40; c.globalAlpha = .35; P(x, 150, { c: '#3a1a00', sk: '#3a1a00', hair: '#3a1a00', tr: '#3a1a00', f: 1, aR: .9, eR: .3, step: sin(T * 5) * .5 }); Ln(x + 22, 120, x + 34, 146, '#3a1a00', 3); R(x + 28, 143, 16, 6, '#3a1a00'); c.globalAlpha = 1; }
    if (n === 3) R(0, 0, 200, 6, '#f4efe2');
  } else if (kind === 'dark') {
    R(0, 0, 200, 150, '#11141b');
    if (n === 1 && f.w > 5 && f.w < 7.5) { R(150, 40, 10, 100, 'rgba(240,250,255,.75)'); glowAt(155, 90, 70, '#eaf6ff', .35); }
    if (n === 2) C(30, 120, 2, '#f08a3a');
  } else {
    const frozen = n === 0 && f.w > 5, tt = frozen ? 3 : T * .5 + n * 9;
    const h = 205 + sin(tt) * 30 + sin(tt * 2.3) * 14, l = 42 + sin(tt * 1.7) * 10;
    R(0, 0, 200, 150, `hsl(${h},55%,${l}%)`); for (let i = 0; i < 19; i++) R(0, i * 8, 200, 3.4, 'rgba(10,12,20,.5)');
    if (frozen) { RR(70, 60, 60, 26, 4, 'rgba(255,255,255,.5)'); }
  }
}

// ---------- layout ----------
const LAND = ['curtain painter dark | office party tv', 'piano onhold cat | watcher baby curtain', 'broom dance curtain | footyA footyB reader', 'flat dark phoneA | chef tv family', 'curtain phoneB dark | dark curtain tv'];
const PORT = ['painter dark | office curtain', 'piano party | tv cat', 'broom onhold | watcher baby', 'dance curtain | footyA footyB', 'curtain reader | chef dark', 'flat phoneA | tv family', 'dark curtain | phoneB curtain', 'tv dark | curtain dark'];
const CW = 250, CH = 200, STW = 120, ROOF = 70, GROUND = 120;
let W = 0, H = 0, dpr = 1, vx = 0, vy = 0, vw = 0, vh = 0, portrait = false, FW = 0, FH = 0, stairX = 0, floors = 0;
function build() {
  const rows = portrait ? PORT : LAND, count = {};
  grid = []; floors = rows.length;
  rows.forEach((row, r) => {
    const [l, rr] = row.split('|').map(s => s.trim().split(' '));
    stairX = l.length * CW; FW = (l.length + rr.length) * CW + STW; FH = rows.length * CH;
    [...l, ...rr].forEach((key, i) => {
      let id = key, def = D[key], kind = null, n = 0;
      if (!def) { n = count[key] = (count[key] || 0) + 1; n--; id = key + n; kind = key; const v = FILL[key][n % FILL[key].length]; def = { first: v[0], truth: v[1], rv: 7, nocatch: 1, glow: key === 'curtain' ? '#ffb469' : key === 'tv' ? '#7fa8e8' : null, on: key === 'dark' ? 9999 : hash(n * 7 + key.length) < .5 ? 0 : 10 + hash(n * 3 + key.length) * 110 }; }
      const f = flats[id] || (flats[id] = { id, w: 0, ws: 0, g: 0, tr: 0, k: 0, curt: 0, curtUntil: 0, lit: 0, home: false });
      f.def = def; f.kind = kind; f.n = n; f.col = i; f.row = r;
      f.x = i * CW + (i >= l.length ? STW : 0) + 25; f.y = r * CH + 28;
      f.label = (rows.length - r) + 'ABCDEF'[i];
      f.off = def.off || 250 + hash(id.length * 13 + id.charCodeAt(0) + n) * 150;
      grid.push(f);
    });
  });
}
function lab(k) { return flats[k] ? flats[k].label : '?'; }
function isLit(f) { return f.def.glow && f.home && (clk < f.off || zoomF === f) && !(f.id === 'watcher' && !S.seen); }

// ---------- memory ----------
const KEY = 'l43-opposite';
let S = { n: {}, order: [], seen: false, hint: false, caught: false };
try { const j = JSON.parse(localStorage.getItem(KEY)); if (j && j.n) S = Object.assign(S, j); } catch (e) { }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }

// ---------- notebook ----------
let lamp = true, mode = 'look', flipT = 0;
function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
function txt(v) { return typeof v === 'function' ? v() : v; }
function renderNotes(newId) {
  if (mode === 'flip') return;
  let h = '';
  if (!S.order.length) h += '<li class="hint">Half past six and the lights are coming on over there. (Touch a window to look closer.)</li>';
  for (const id of S.order) {
    const f = flats[id], n = S.n[id]; if (!f || !n) continue;
    h += `<li data-id="${id}"${id === newId ? ' class="new"' : ''}><b>${f.label}</b><span class="${n.tr ? 'x' : ''}">${esc(txt(f.def.first))}</span>` +
      (n.tr ? `<span class="t">${esc(txt(f.def.truth))}</span>` : '') +
      (n.k ? `<span class="k">Saw me looking. Curtains.${n.k > 1 ? ' Again.' : ''}${n.hint ? ' (It\u2019s my lamp. They can see my lamp.)' : ''}</span>` : '') + '</li>';
  }
  if (S.seen) h += '<li class="me">By their book, the one doing better than everybody is me.</li>';
  notesEl.innerHTML = h;
  const el = newId && notesEl.querySelector(`[data-id="${newId}"]`);
  if (el) el.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' }); else if (S.seen) notesEl.scrollTop = notesEl.scrollHeight;
  const looked = S.order.length, better = S.order.filter(id => S.n[id] && !S.n[id].tr).length;
  tallyEl.innerHTML = looked ? `Doing better than me: <b>${better}</b> of the ${looked} I have looked at.` : 'Doing better than me: all of them, by the look of it.';
}
function note(f, what) {
  const n = S.n[f.id] || (S.n[f.id] = {});
  if (!S.order.includes(f.id)) S.order.push(f.id);
  if (what === 'g') n.g = 1; if (what === 'tr') n.tr = 1;
  if (what === 'k') { n.k = (n.k || 0) + 1; if (!S.caught) { S.caught = true; n.hint = 1; } }
  const truths = S.order.filter(id => S.n[id].tr).length;
  if (truths >= 5 && !S.hint) { S.hint = true; if (flats.watcher && !S.n.watcher) { S.n.watcher = { g: 1 }; S.order.push('watcher'); save(); renderNotes(f.id); setTimeout(() => renderNotes('watcher'), 2600); return; } }
  save(); renderNotes(f.id);
}
function setLamp(on) {
  lamp = on; lampBtn.setAttribute('aria-pressed', on); lampBtn.textContent = on ? 'my lamp is on' : 'my lamp is off';
  book.classList.toggle('dark', !on); click(on ? 900 : 600);
}
lampBtn.addEventListener('click', () => { audioOn(); setLamp(!lamp); });

// ---------- sound (silent until the first touch) ----------
let AC = null, master = null, noiseBuf = null;
function audioOn() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  AC = new A(); master = AC.createGain(); master.gain.value = .8; master.connect(AC.destination);
  noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const n = AC.createBufferSource(); n.buffer = noiseBuf; n.loop = true; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 180; const g = AC.createGain(); g.gain.value = .12;
  n.connect(lp); lp.connect(g); g.connect(master); n.start();
}
function near(id) { const f = flats[id]; if (!f || mode !== 'look') return 0; if (zoomF === f) return 1; if (zoomF) return Math.abs(zoomF.col - f.col) + Math.abs(zoomF.row - f.row) === 1 ? .35 : .05; return .12; }
function tone(midi, vol, dur = .9) {
  if (!AC || vol < .003) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(), lp = AC.createBiquadFilter();
  o.type = 'triangle'; o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12); lp.type = 'lowpass'; lp.frequency.value = 500 + vol * 9000;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0005, t + dur);
  o.connect(lp); lp.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .05);
}
function thud(vol) {
  if (!AC || vol < .003) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
  o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(45, t + .14); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + .22);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + .25);
}
function hiss(vol, dur, freq, q = 1) {
  if (!AC || vol < .003) return; const t = AC.currentTime, n = AC.createBufferSource(), bp = AC.createBiquadFilter(), g = AC.createGain();
  n.buffer = noiseBuf; n.loop = true; bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = q;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * .2); g.gain.linearRampToValueAtTime(0, t + dur);
  n.connect(bp); bp.connect(g); g.connect(master); n.start(t); n.stop(t + dur + .05);
}
function click(fr) { if (!AC) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.type = 'square'; o.frequency.value = fr; g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.0005, t + .04); o.connect(g); g.connect(master); o.start(t); o.stop(t + .05); }

function pianoPhase() { return ((T % LOOP) + LOOP) % LOOP; }
function broomOn() { const b = by('broom'), p = by('piano'); return b && p && (b.w > b.def.rv || (S.n.piano && S.n.piano.tr) || (S.n.broom && S.n.broom.tr)) && isLit(b); }
let broomK = 0;
function broomUp() { return broomK; }

// ---------- camera ----------
let zoomF = null, sel = -1, keyNav = false;
const cam = { x: 0, y: 0, s: .1 }, tgt = { x: 0, y: 0, s: .1 };
let zf = 0; // 0 wide, 1 glasses up
function wideS() { return Math.min(vw / (FW + 90), vh / (FH + ROOF + GROUND + 10)); }
function setTarget() {
  if (zoomF) { tgt.x = zoomF.x + 100; tgt.y = zoomF.y + 75; tgt.s = Math.min(vw * (portrait ? .9 : .62) / 200, vh * .74 / 150); }
  else { tgt.x = FW / 2; tgt.y = (FH - ROOF + GROUND) / 2; tgt.s = wideS(); }
}
function look(f) {
  if (mode !== 'look') return;
  if (zoomF && zoomF !== f) zoomF.ws = 0;
  zoomF = f; if (f) { f.ws = 0; sel = grid.indexOf(f); }
  backBtn.hidden = !f; backBtn.textContent = 'put the glasses down'; setTarget();
  if (still) { cam.x = tgt.x; cam.y = tgt.y; cam.s = tgt.s; }
}
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const was = portrait; portrait = W < 760 || H > W;
  const b = book.getBoundingClientRect();
  if (portrait) { vx = 0; vy = b.height; vw = W; vh = H - b.height; } else { vx = 0; vy = 0; vw = W - b.width; vh = H; }
  if (was !== portrait || !grid.length) { build(); if (zoomF) sel = grid.indexOf(zoomF); renderNotes(); }
  setTarget(); if (cam.s === .1) { cam.x = tgt.x; cam.y = tgt.y; cam.s = tgt.s; }
}
addEventListener('resize', resize);

// ---------- input ----------
function flatAt(px, py) {
  const wx = (px - vx - vw / 2) / cam.s + cam.x, wy = (py - vy - vh / 2) / cam.s + cam.y;
  return grid.find(f => wx > f.x - 14 && wx < f.x + 214 && wy > f.y - 14 && wy < f.y + 164);
}
function neighbour(dx, dy) {
  const f = zoomF || grid[sel] || grid[0]; let best = null, bd = 1e9;
  for (const g of grid) { const ex = g.x - f.x, ey = g.y - f.y; if (g === f || ex * dx + ey * dy <= 0) continue; const d = Math.abs(ex) * (dx ? 1 : 3) + Math.abs(ey) * (dy ? 1 : 3); if (d < bd) { bd = d; best = g; } }
  return best;
}
let down = null, hover = null;
cv.addEventListener('pointerdown', e => { audioOn(); keyNav = false; down = { x: e.clientX, y: e.clientY }; });
cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') hover = mode === 'look' ? flatAt(e.clientX, e.clientY) : null; });
cv.addEventListener('pointerleave', () => { hover = null; });
cv.addEventListener('pointerup', e => {
  if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; down = null;
  if (mode === 'flip') { if (T - flipT > 3) endFlip(); return; }
  if (Math.hypot(dx, dy) > 36 && zoomF) { const n = Math.abs(dx) > Math.abs(dy) ? neighbour(-Math.sign(dx), 0) : neighbour(0, -Math.sign(dy)); if (n) look(n); return; }
  const f = flatAt(e.clientX, e.clientY);
  if (f && f !== zoomF) look(f); else if (!f) look(null);
});
backBtn.addEventListener('click', () => { if (mode === 'flip') endFlip(); else look(null); });
addEventListener('keydown', e => {
  if (e.target !== cv && e.target !== document.body && e.key !== 'Escape') return;
  const k = e.key;
  if (k === 'Escape') { if (mode === 'flip') endFlip(); else look(null); return; }
  if (k === 'l' || k === 'L') { audioOn(); setLamp(!lamp); return; }
  if (mode !== 'look') { if (k === 'Enter' || k === ' ') endFlip(); return; }
  const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
  if (dir) { e.preventDefault(); keyNav = true; if (sel < 0) sel = 0; else { const n = neighbour(dir[0], dir[1]); if (n) sel = grid.indexOf(n); } if (zoomF) look(grid[sel]); }
  else if (k === 'Enter' || k === ' ') { e.preventDefault(); audioOn(); keyNav = true; if (sel < 0) sel = 0; look(zoomF ? null : grid[sel]); }
});

// ---------- the stairs ----------
const trips = [];
function tripFor(f) { trips.push({ t0: T, to: floors - f.row, f }); }

// ---------- per-frame logic ----------
function update(dt) {
  T += dt; clk += dt * 1.15;
  if (clk > 425 && !zoomF && mode === 'look') { clk = 0; eve++; for (const f of grid) { f.w = 0; f.home = false; f.started = false; } }
  // who is in
  for (const f of grid) {
    const on = f.def.on || 0;
    if (!f.home && clk >= on && !f.started) { f.started = true; if (on > 1 && f.def.glow) tripFor(f); else f.home = true; }
    f.lit += ((isLit(f) ? 1 : 0) - f.lit) * Math.min(1, dt * 4);
    const shut = T < f.curtUntil || (f.curt > 0 && zoomF === f && f.curtUntil > 0 && T < f.curtUntil + 5);
    f.curt += ((shut ? 1 : 0) - f.curt) * Math.min(1, dt * 5);
  }
  for (let i = trips.length - 1; i >= 0; i--) { const tr = trips[i], fl = (T - tr.t0) / 1.5; if (fl >= tr.to + .3) { tr.f.home = true; trips.splice(i, 1); } }
  // the one being looked at
  const f = zoomF;
  if (f && mode === 'look' && zf > .8) {
    const lit = f.lit > .5 || !f.def.glow;
    if (f.curt < .5 && (lit || f.kind === 'dark' || f.id === 'watcher')) { f.w += dt; f.ws += dt; }
    const n = S.n[f.id] || {};
    if (f.id === 'watcher') {
      if (S.seen) { if (!n.tr && f.ws > 2) { note(f, 'g'); note(f, 'tr'); } }
      else if (S.hint) { if (!n.g && f.ws > 1) note(f, 'g'); if (f.w > 8.2) startFlip(); }
      
    } else {
      if (!n.g && f.ws > .9) note(f, 'g');
      const need = f.def.tn || (f.def.rv || 7) + 2.5;
      if (!n.tr && n.g && (f.id === 'footyA' || f.id === 'footyB' ? f.sawGoal && T - goalT > (f.id === 'footyB' ? 6 : 2.5) : f.w > need) && f.curt < .5) { note(f, 'tr'); f.trAt = f.ws; }
      if (lamp && n.tr && !f.def.nocatch && lit && f.curt < .1 && f.ws > (f.trAt === undefined ? 0 : f.trAt) + 8 && f.ws > 8) { f.curtUntil = T + 40; f.trAt = undefined; note(f, 'k'); hiss(.12, .5, 2500, .7); }
    }
    if ((f.id === 'footyA' || f.id === 'footyB') && f.ws > 4 && nextGoal - T > 2.5 && T - goalT > 9) nextGoal = T + 2;
  }
  // the match
  if (T > nextGoal) { goalT = T; nextGoal = T + 45 + Math.random() * 40; const a = by('footyA'), b = by('footyB'); if (a && isLit(a)) hiss(.5 * near('footyA'), 3, 1100, .6); if (zoomF === a || zoomF === b) { a.sawGoal = b.sawGoal = true; } }
  if (T - goalT > 4 && T - goalT - dt <= 4) { const b = by('footyB'); if (b && isLit(b)) hiss(.2 * near('footyB'), 1.2, 900, 1); }
  // the piano and what it does to downstairs
  const pn = by('piano'), bm = by('broom');
  broomK += ((broomOn() ? 1 : 0) - broomK) * Math.min(1, dt * 3);
  if (pn && isLit(pn)) {
    const p = pianoPhase(), i = Math.floor(p / .4), loop = Math.floor(T / LOOP);
    if (i !== lastNote) { lastNote = i; const m = SEQ[i]; if (m && T > pianoHush) tone(m, .22 * Math.max(near('piano'), near('broom') * .5)); }
    if (p > 4.95 && loop !== lastLoop) { lastLoop = loop; if (broomK > .6) { thumpT = T; pianoHush = T + 2.3; thud(.6 * Math.max(near('broom'), near('piano') * .6)); } }
  }
  // the camera
  const k = still ? 1 : Math.min(1, dt * 3.2);
  cam.x += (tgt.x - cam.x) * k; cam.y += (tgt.y - cam.y) * k; cam.s *= Math.pow(tgt.s / cam.s, k);
  const ws = wideS(); zf = clamp(Math.log(cam.s / ws) / Math.log(Math.max(1.01, (zoomF ? tgt.s : cam.s * 4) / ws)));
  if (!zoomF) zf = clamp(Math.log(cam.s / ws) / 1.2);
  whenEl.textContent = clockText();
}
function clockText() { const m = Math.floor(18 * 60 + 30 + clk) % 1440, h = Math.floor(m / 60), mm = Math.floor(m % 60 / 5) * 5; return ((h + 11) % 12 + 1) + '.' + String(mm).padStart(2, '0') + (h < 12 ? ' am' : ' pm'); }

// ---------- drawing the block ----------
function drawWindow(f, simple) {
  c.save(); c.translate(f.x, f.y);
  if (f.lit > .05 && f.def.glow) { c.globalAlpha = .1 * f.lit; R(-16, -16, 232, 182, f.def.glow); c.globalAlpha = .12 * f.lit; R(-7, -7, 214, 164, f.def.glow); c.globalAlpha = 1; }
  c.save(); c.beginPath(); c.rect(0, 0, 200, 150); c.clip();
  if (f.lit > .02 || f.kind === 'dark' || f.id === 'watcher') {
    if (f.kind) drawFill(f.kind, f.n, f); else f.def.draw(f, f.def.rv ? sm(f.def.rv, f.def.rv + 1.2, f.w) : 0);
    if (f.lit < .98 && f.kind !== 'dark' && !(f.id === 'watcher' && !S.seen)) { c.globalAlpha = 1 - f.lit; R(0, 0, 200, 150, '#11141b'); c.globalAlpha = 1; }
  } else R(0, 0, 200, 150, '#11141b');
  if (f.curt > .01) { const cw = 100 * f.curt, col = f.def.glow || '#888'; for (const s of [0, 1]) { c.save(); c.translate(s ? 200 : 0, 0); c.scale(s ? -1 : 1, 1); R(0, 0, cw + 1, 150, col); R(0, 0, cw + 1, 150, 'rgba(90,40,20,.45)'); for (let i = 0; i < 6; i++) R(cw * i / 6, 0, cw / 14, 150, 'rgba(40,10,0,.18)'); c.restore(); } }
  // the glass
  const sh = c.createLinearGradient(0, 0, 200, 150); sh.addColorStop(0, 'rgba(200,220,255,.10)'); sh.addColorStop(.35, 'rgba(200,220,255,0)'); sh.addColorStop(.6, 'rgba(200,220,255,.05)'); sh.addColorStop(1, 'rgba(200,220,255,0)');
  c.fillStyle = sh; c.fillRect(0, 0, 200, 150);
  c.restore();
  c.strokeStyle = '#1c1f25'; c.lineWidth = 5; c.strokeRect(0, 0, 200, 150); R(98.75, 0, 2.5, 150, "#1c1f25");
  R(-8, 152, 216, 7, 'rgba(255,255,255,.16)');
  if (f.id === 'chef' && f.w > 9.5 && f.w < 40 && f.lit > .5) { // the window is open and it shows
    const a = clamp((f.w - 9.5) / 2) * clamp((40 - f.w) / 10);
    for (let i = 0; i < 9; i++) { const q = ((T * .25 + i / 9) % 1); C(40 + i * 14 + sin(T + i) * 6, -q * 120, 12 + q * 26, `rgba(150,150,155,${.22 * a * (1 - q)})`); }
  }
  c.restore();
}
function drawBlock(night) {
  const conc = lerpC('#8f9390', '#30353d', night), conc2 = lerpC('#7d827f', '#282c33', night), line = lerpC('#6b706e', '#1e2127', night);
  R(0, -ROOF * .35, FW, FH + ROOF * .35, conc);
  R(-10, -ROOF * .35 - 10, FW + 20, 12, conc2);
  // roof clutter
  R(FW * .2, -ROOF * .35 - 44, 70, 34, conc2); Ln(FW * .7, -ROOF * .35 - 10, FW * .7, -ROOF - 30, line, 3); for (let i = 0; i < 4; i++) Ln(FW * .7 - 16 + i * 2, -ROOF - 6 - i * 7, FW * .7 + 16 - i * 2, -ROOF - 6 - i * 7, line, 2);
  const bl = .5 + .5 * sin(T * 1.6); C(FW * .7, -ROOF - 32, 4, `rgba(255,60,50,${.25 + .75 * bl * night})`);
  for (let r = 0; r <= floors; r++) R(0, r * CH - 3, FW, 6, conc2);
  for (let x = 0; x <= FW; x += CW) { if (x > stairX && x < stairX + STW) continue; R(x + (x > stairX ? STW : 0) - 1.5, 0, 3, FH, line); }
  for (const f of grid) { c.globalAlpha = .18; R(f.x + 20, f.y + 158, 8, 26 + hash(f.x + f.y) * 14, '#000'); R(f.x + 150 * hash(f.y + f.x * 2), f.y + 158, 6, 12 + hash(f.x) * 22, '#000'); c.globalAlpha = 1; }
  // stairwell
  R(stairX, 0, STW, FH, conc2);
  for (let r = 0; r < floors; r++) {
    const fl = floors - r; let on = 0, who = null;
    for (const tr of trips) { const p = (T - tr.t0) / 1.5; if (Math.abs(p - fl) < 1.1 && p < tr.to + .4) { on = 1; if (Math.abs(p - fl) < .5) who = p - fl; } }
    const x = stairX + 30, y = r * CH + 40;
    R(x, y, 60, 130, on ? '#c9d6b0' : lerpC('#4a5258', '#191c22', night));
    if (on) { c.globalAlpha = .12; R(x - 10, y - 10, 80, 150, '#c9d6b0'); c.globalAlpha = 1; }
    if (who !== null) { c.save(); c.beginPath(); c.rect(x, y, 60, 130); c.clip(); P(x + 30 + who * 60, y + 126 - who * 20, { h: 78, c: '#30363f', sk: '#30363f', hair: '#30363f', tr: '#30363f', f: 1, step: sin(T * 9) * .6 }); c.restore(); }
    c.strokeStyle = '#1c1f25'; c.lineWidth = 4; c.strokeRect(x, y, 60, 130); for (let i = 1; i < 4; i++) R(x, y + i * 32, 60, 2, '#1c1f25');
  }
  // ground
  R(-400, FH, FW + 800, GROUND + 400, lerpC('#5a5750', '#1a1b20', night)); R(-400, FH + 78, FW + 800, 6, lerpC('#8a877d', '#2c2d33', night));
  R(stairX + 26, FH - 0, 68, -84, '#1c1f25'); R(stairX + 32, FH - 78, 56, 78, '#d8c890'); R(stairX + 59, FH - 78, 2, 78, '#1c1f25'); c.globalAlpha = .25; Poly([stairX + 26, FH, stairX + 94, FH, stairX + 130, FH + 78, stairX - 10, FH + 78], '#d8c890'); c.globalAlpha = 1;
  for (let i = 0; i < 3; i++) { RR(stairX - 190 + i * 44, FH + 20, 36, 54, 4, ['#2f5d3a', '#3a3a3a', '#2f4a7a'][i]); R(stairX - 192 + i * 44, FH + 16, 40, 7, '#111'); }
  const lx = stairX + 330; Ln(lx, FH + 78, lx, FH - 110, '#15171b', 6); Ln(lx, FH - 110, lx - 34, FH - 118, '#15171b', 5);
  c.globalAlpha = .1 + .22 * night; Poly([lx - 34, FH - 114, lx - 150, FH + 80, lx + 70, FH + 80], '#ffb347'); c.globalAlpha = 1; C(lx - 34, FH - 114, 7, '#ffc870');
}
function drawSky(night) {
  const g = c.createLinearGradient(0, vy, 0, vy + vh);
  g.addColorStop(0, lerpC('#7f7fa6', '#14162a', night)); g.addColorStop(.55, lerpC('#d9a3a0', '#2a2438', night)); g.addColorStop(1, lerpC('#f3bf95', '#4c3a40', night));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}
function vignette(a, tight) {
  if (a < .01) return;
  const cx = vx + vw / 2, cy = vy + vh / 2, r = Math.min(vw * (portrait ? .47 : .3), vh * .46) * mix(1.9, 1, a), d = portrait ? 0 : r * .62, ph = Math.acos(d / r);
  c.fillStyle = `rgba(7,7,11,${a * .97})`; c.beginPath(); c.rect(0, 0, W, H);
  c.arc(cx - d, cy, r, ph, TAU - ph); c.arc(cx + d, cy, r, PI + ph, 3 * PI - ph); c.closePath(); c.fill('evenodd');
  c.strokeStyle = `rgba(7,7,11,${a * .5})`; c.lineWidth = r * .07; c.beginPath(); c.arc(cx - d, cy, r, ph, TAU - ph); c.arc(cx + d, cy, r, PI + ph, 3 * PI - ph); c.closePath(); c.stroke();
}
function frame(dt) {
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (mode === 'flip') { drawFlip(); return; }
  const night = sm(0, 75, clk) * (1 - sm(405, 425, clk));
  drawSky(night);
  const shake = zf > .5 && !still ? zf : 0, sx = sin(T * 1.3) * 1.2 + sin(T * 3.1) * .5, sy = cos(T * 1.1) * 1 + sin(T * 2.7) * .5;
  c.save(); c.translate(vx + vw / 2, vy + vh / 2); c.scale(cam.s, cam.s); c.translate(-cam.x + sx * shake, -cam.y + sy * shake);
  drawBlock(night);
  const hw = vw / 2 / cam.s + 130, hh = vh / 2 / cam.s + 110;
  for (const f of grid) { if (Math.abs(f.x + 100 - cam.x) > hw || Math.abs(f.y + 75 - cam.y) > hh) continue; drawWindow(f); }
  const hl = keyNav && sel >= 0 ? grid[sel] : (!zoomF ? hover : null);
  if (hl && hl !== zoomF) { c.strokeStyle = 'rgba(255,240,190,.85)'; c.lineWidth = 3 / Math.max(cam.s, .2); c.strokeRect(hl.x - 8, hl.y - 8, 216, 166); }
  c.restore();
  // my own room in the glass, when my lamp is on
  if (lamp && zf < .95) {
    const a = (1 - zf); const gx = vx + vw * .16, gy = vy + vh * .2, gr = Math.min(vw, vh) * .5;
    glowAt(gx, gy, gr, '#ffcf80', .13 * a);
    c.globalAlpha = .06 * a; Poly([gx - gr * .12, gy + gr * .06, gx + gr * .12, gy + gr * .06, gx + gr * .07, gy - gr * .1, gx - gr * .07, gy - gr * .1], '#ffe0a0'); c.globalAlpha = 1;
  }
  vignette(zf);
  if (portrait && vy > 0) { /* the notebook covers the top */ }
}

// ---------- the other side ----------
function startFlip() {
  mode = 'flip'; flipT = T; S.seen = true; S.hint = true; save();
  book.classList.add('theirs'); book.classList.remove('dark'); headEl.textContent = 'Opp. (from ' + lab('watcher') + ')';
  tallyEl.textContent = 'People who have got it right:';
  const mine = lamp
    ? 'The lamp on, a plant, the chair by the window. Sits there the whole evening with nowhere to be, writing in a little book. Never once looks lonely. Must be nice.'
    : 'Dark again. Out. Out every single night, that one, and never in a hurry to get back. Must be nice.';
  notesEl.innerHTML = '<li><b>11B</b>A piano, I think. Imagine having the room.</li><li><b>8A</b>Window open in December. Money to heat the street.</li><li class="new me"><b>9C</b>' + mine + '</li>';
  backBtn.hidden = false; backBtn.textContent = 'look away'; hiss(.1, 1.2, 500, .5);
}
function endFlip() {
  if (mode !== 'flip') return; mode = 'look'; book.classList.remove('theirs'); book.classList.toggle('dark', !lamp); headEl.textContent = 'The flats opposite';
  const f = by('watcher'); zoomF = null; look(null); note(f, 'g'); note(f, 'tr');
}
function drawFlip() {
  const a = T - flipT, k = still ? 1 : sm(0, 9, a);
  R(0, 0, W, H, '#07070b');
  const s = Math.min(vw / 760, vh / 640) * mix(1, portrait ? 2.7 : 1.55, k), sway = still ? 0 : 1;
  c.save(); c.translate(vx + vw / 2 + sin(T * 1.3) * 1.5 * sway, vy + vh / 2 + cos(T * 1.1) * 1.2 * sway); c.scale(s, s); c.translate(-375, -300);
  R(-400, -400, 1550, 1400, '#5d3833'); c.fillStyle = 'rgba(0,0,0,.16)'; for (let y = -400; y < 1000; y += 14) c.fillRect(-400, y, 1550, 2);
  for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) {
    const me = r === 1 && q === 1, kind = ['curtain', 'dark', 'tv', 'dark', '', 'curtain', 'tv', 'curtain', 'dark'][r * 3 + q];
    c.save(); c.translate(q * 250 + 25, r * 200 + 28);
    if (!me || lamp) { c.globalAlpha = me ? .22 : .08; R(-14, -14, 228, 178, me ? '#ffc060' : '#ffb469'); c.globalAlpha = 1; }
    c.save(); c.beginPath(); c.rect(0, 0, 200, 150); c.clip();
    if (!me) drawFill(kind, r + q + 2, { w: 0 });
    else if (!lamp) { R(0, 0, 200, 150, '#11141b'); C(93.5, 69, 1.6, 'rgba(207,224,255,.8)'); C(106.5, 69, 1.6, 'rgba(207,224,255,.8)'); }
    else {
      room('#e3a548', '#8a5a2a'); R(118, 28, 44, 34, '#f4efe2'); R(122, 32, 36, 26, '#5a8a9a'); Poly([122, 58, 136, 42, 146, 52, 158, 40, 158, 58], '#3f6b4a');
      for (let i = 0; i < 9; i++) R(120 + i * 5, 78 - 8 - hash(i) * 8, 4, 8 + hash(i) * 8, ['#8c2f2f', '#2f5d7c', '#e8e0cc', '#3f6b4a'][i % 4]); R(116, 78, 50, 3, '#5a3a1a');
      lampStd(40, '#fff0c0'); glowAt(40, 66, 110, '#fff0c0', .5);
      RR(120, 96, 48, 50, 11, '#9a4a3a'); R(0, 132, 200, 18, '#f1e4c8');
      R(172, 108, 18, 24, '#b5651d'); for (let i = 0; i < 6; i++) { const an = -2.6 + i * .42; Ln(181, 108, 181 + cos(an) * 26, 108 + sin(an) * 34, '#2f6b3a', 2); E(181 + cos(an) * 26, 108 + sin(an) * 34, 10, 6, '#3f8f4f', an); }
      RR(22, 120, 12, 12, 2, '#f8f8f8'); for (let i = 0; i < 2; i++) C(28 + sin(T * 1.5 + i * 2) * 2, 112 - ((T * 6 + i * 9) % 18), 3, 'rgba(255,255,255,.25)');
      R(58, 126, 22, 7, '#eceee4'); Ln(62, 126, 82, 122, '#262c66', 1.3);
      P(100, 150, { nolegs: 1, f: 0, c: '#2f5d7c', hair: '#4a3020', aL: 1.3, eL: 2.3, aR: 1.3, eR: 2.3 }, () => { RR(-12, -51, 11, 9, 3, '#15151a'); RR(1, -51, 11, 9, 3, '#15151a'); C(-6.5, -47, 2, '#ffe9c0'); C(6.5, -47, 2, '#ffe9c0'); });
    }
    c.restore(); c.strokeStyle = '#efe6d6'; c.lineWidth = 6; c.strokeRect(0, 0, 200, 150); R(98, 0, 4, 150, '#efe6d6'); R(-10, 152, 220, 9, '#efe6d6');
    c.restore();
  }
  c.restore();
  vignette(1);
}

// ---------- go ----------
resize(); renderNotes();
for (const f of grid) { const n = S.n[f.id]; if (n && n.tr && f.def.rv && f.id !== 'chef') f.w = 0; }
let last = performance.now();
function tick(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (!document.hidden) { update(dt); frame(dt); }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
if (window.ResizeObserver) new ResizeObserver(resize).observe(book);
})();
