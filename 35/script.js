// The moon is coming too
// The side window of a car on one long drive, seen from the back seat.
// Nothing here is data: the road, the town and the house are invented. The
// only real thing is the moon's phase, worked out from today's date.
(() => {
'use strict';

const cv = document.getElementById('w');
const ctx = cv.getContext('2d');
const RM = matchMedia('(prefers-reduced-motion: reduce)');

// ---------- small tools
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c, a) => a === undefined
  ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`
  : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

let SEED = 1, dir = 1;
try {
  const n = parseInt(localStorage.getItem('l35-trips') || '0', 10) || 0;
  SEED = n + 1;
  dir = n % 2 ? -1 : 1;            // odd trips are the way back: the other window
} catch (e) { /* no storage: always the way there */ }

function hh(i, k) {
  let x = Math.imul(i | 0, 374761393) ^ Math.imul((k | 0) + SEED * 7919, 668265263);
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}
function n1(x, k) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return hh(i, k) * (1 - u) + hh(i + 1, k) * u;
}
const fbm = (x, k) => n1(x, k) * 0.6 + n1(x * 2.3, k + 1) * 0.28 + n1(x * 5.1, k + 2) * 0.12;

// ---------- the journey, in metres of road
const STOP = 3900, END = 5400, GW = { x: 5352, w: 80, h: 0.045, type: 'gwall', i: 1e6 };
let s = 0, v = 16, t = 0, light = 'red', waitT = 0, arrived = false, arrivedT = 0;
const m = /s=(\d+)/.exec(location.hash);
if (m) { s = Math.min(END - 30, +m[1]); if (s > STOP) light = 'green'; }

function zoneAt(x) {
  if (x < 1060) return 'c';
  if (x < 3540) return 'm';
  if (x < 4200) return 't';
  if (x < 5290) return 'n';
  return 'a';
}
const rainAt = x => sstep(2850, 3250, x) * (1 - sstep(4250, 4560, x));

// the look of the evening, keyed to how far along we are
const KEYS = [
  [0.00, [143, 184, 207], [241, 230, 189], [79, 106, 52], 1.00, 0],
  [0.25, [126, 163, 200], [248, 217, 153], [79, 98, 48], 0.90, 0],
  [0.40, [90, 92, 156], [255, 138, 92], [71, 40, 74], 0.45, 0.2],
  [0.50, [58, 61, 104], [176, 112, 138], [42, 28, 58], 0.20, 0.7],
  [0.60, [28, 33, 69], [77, 58, 92], [18, 15, 36], 0.05, 1],
  [0.78, [10, 15, 38], [27, 34, 68], [7, 8, 18], 0, 1],
  [1.00, [6, 10, 28], [18, 26, 56], [5, 6, 14], 0, 1],
];
function envAt(p) {
  p = clamp(p, 0, 1);
  let i = 0;
  while (i < KEYS.length - 2 && p > KEYS[i + 1][0]) i++;
  const a = KEYS[i], b = KEYS[i + 1], u = clamp((p - a[0]) / (b[0] - a[0]), 0, 1);
  return { top: mix(a[1], b[1], u), bot: mix(a[2], b[2], u), land: mix(a[3], b[3], u), d: a[4] + (b[4] - a[4]) * u, li: a[5] + (b[5] - a[5]) * u };
}

// ---------- layout
let W = 0, H = 0, DPR = 1, U = 1, ppm = 1, win = { x: 0, y: 0, w: 1, h: 1, r: 1 }, ledge = 60, yG = 0, yHz = 0, rxL = 0, hs = 0;
const fogC = document.createElement('canvas'), fctx = fogC.getContext('2d', { willReadFrequently: true });
const tintC = document.createElement('canvas'), tctx = tintC.getContext('2d');
const FS = 3;

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  const mn = Math.min(W, H), b = Math.max(12, mn * 0.035);
  ledge = Math.max(62, H * 0.12);
  win = { x: b, y: b, w: W - 2 * b, h: H - b - ledge, r: mn * 0.07 };
  U = Math.min(win.h, win.w * 1.6);
  ppm = U * 0.02;
  yG = win.y + win.h - U * 0.11;
  yHz = yG - U * 0.2;
  rxL = win.w * 0.3;
  fogC.width = tintC.width = Math.max(2, Math.ceil(win.w / FS));
  fogC.height = tintC.height = Math.max(2, Math.ceil(win.h / FS));
  drops.length = 0;
}

const X = (Xm, f, sh) => win.x + rxL + (Xm - s) * f * ppm + (sh || 0);
function range(f, sh, pad) {
  const k = f * ppm;
  return [s + (-rxL - sh - pad) / k, s + (win.w - rxL - sh + pad) / k];
}

// ---------- lights seen this frame (for the drops, the mist and the door trim)
let lights = [], pulse = 0, pulseCol = [255, 154, 60];
const SODIUM = [255, 150, 56], WARM = [255, 214, 120];
function addLight(x, col, I, spread) {
  lights.push({ x: dir < 0 ? W - x : x, col, I, sp: spread || U * 0.2 });
}
function glow(x, y, r, col, a) {
  if (a <= 0.01) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0));
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

// ---------- the moon, at its real phase tonight
const moonF = (() => {
  const days = Date.now() / 86400000 - 10962.76;       // since the new moon of 6 January 2000
  return ((days % 29.530588853) + 29.530588853) % 29.530588853 / 29.530588853;
})();

function drawSky(e, rain) {
  const grey = [96, 100, 118];
  const dim = 0.35 + 0.65 * e.d;
  const top = mix(e.top, [grey[0] * dim, grey[1] * dim, grey[2] * dim], rain * 0.6);
  const bot = mix(e.bot, [grey[0] * dim * 1.25, grey[1] * dim * 1.25, grey[2] * dim * 1.3], rain * 0.6);
  const g = ctx.createLinearGradient(0, win.y, 0, yHz);
  g.addColorStop(0, css(top)); g.addColorStop(1, css(bot));
  ctx.fillStyle = g; ctx.fillRect(win.x, win.y, win.w, win.h);
  e.bot = bot;
  // stars
  const sa = (1 - e.d) * (1 - rain) * sstep(0.62, 0.85, s / END);
  if (sa > 0.02) {
    ctx.fillStyle = css([230, 235, 255], sa * 0.8);
    const span = win.w * 1.7, skyH = yHz - win.y - U * 0.04;
    for (let i = 0; i < 80; i++) {
      const x = win.x + ((hh(i, 301) * span + hs) % span + span) % span - win.w * 0.35;
      const y = win.y + hh(i, 302) * skyH, r = 0.5 + hh(i, 303) * 1.1;
      ctx.fillRect(x, y, r, r);
    }
  }
  // moon
  const mx = win.x + win.w * 0.72 + hs, my = yHz - U * (0.30 + 0.20 * s / END), mr = U * 0.036;
  const ma = (1 - rain * 0.93) * (0.5 + 0.5 * (1 - e.d));
  if (ma > 0.03) {
    glow(mx, my, mr * 5, [255, 244, 214], 0.16 * ma * (1 - e.d));
    ctx.save(); ctx.translate(mx, my); ctx.scale(dir, 1); ctx.rotate(-0.35);
    ctx.fillStyle = css(mix(top, [255, 246, 220], 0.1), ma);
    ctx.beginPath(); ctx.arc(0, 0, mr, 0, 7); ctx.fill();
    const k = Math.max(0.07, (1 - Math.cos(moonF * 2 * Math.PI)) / 2), c = Math.abs(1 - 2 * k);
    if (moonF > 0.5) ctx.scale(-1, 1);
    ctx.fillStyle = css([255, 246, 220], ma);
    ctx.beginPath(); ctx.arc(0, 0, mr, -Math.PI / 2, Math.PI / 2, false);
    ctx.ellipse(0, 0, mr * c, mr, 0, Math.PI / 2, -Math.PI / 2, k < 0.5);
    ctx.fill(); ctx.restore();
    addLight(mx, [255, 246, 220], 0.35 * ma * (1 - e.d), U * 0.3);
  }
  // clouds: flat bars, far away
  const ca = 0.16 + 0.4 * e.d + 0.25 * rain;
  ctx.fillStyle = css(mix(bot, e.d > 0.3 ? [255, 250, 240] : [120, 130, 170], 0.4), ca);
  const span = win.w * 2.2;
  for (let i = 0; i < 7; i++) {
    const x = win.x + ((hh(i, 311) * span + hs - s * 0.012 * ppm) % span + span) % span - win.w * 0.6;
    const y = win.y + (yHz - win.y) * (0.2 + 0.62 * hh(i, 312)), w = U * (0.25 + 0.4 * hh(i, 313)), h = U * 0.022;
    for (let j = 0; j < 3; j++) {
      const ww = w * (1 - j * 0.28), xx = x + j * w * 0.17, yy = y - j * h * 0.8;
      ctx.beginPath(); ctx.arc(xx, yy, h / 2, Math.PI / 2, Math.PI * 1.5); ctx.arc(xx + ww, yy, h / 2, -Math.PI / 2, Math.PI / 2); ctx.fill();
    }
  }
}

// ---------- distant land
function ridgeY(Xm, f, seed, base, amp, sc, bump) {
  const q = Xm * f * 0.02;
  let y = yHz - U * (base + amp * fbm(q * sc, seed));
  if (bump) y -= U * bump * n1(q * 60, seed + 5);
  return y;
}
function ridge(f, seed, base, amp, sc, bump, col) {
  const k = f * ppm;
  ctx.beginPath(); ctx.moveTo(win.x - 4, yG + 4);
  for (let x = win.x - 4; x <= win.x + win.w + 10; x += 6) {
    ctx.lineTo(x, ridgeY(s + (x - win.x - rxL - hs) / k, f, seed, base, amp, sc, bump));
  }
  ctx.lineTo(win.x + win.w + 10, yG + 4); ctx.closePath();
  ctx.fillStyle = col; ctx.fill();
}

function midLayer(e) {
  const f = 0.06, col = mix(e.land, e.bot, 0.52), cc = css(col);
  ridge(f, 21, 0.012, 0.075, 1.7, 0.006, cc);
  // pylons along the motorway, a skyline over the town
  const cm = 0.55 * U / (f * ppm), [a, b] = range(f, hs, U * 0.6);
  ctx.strokeStyle = css(mix(e.land, e.bot, 0.4)); ctx.lineWidth = Math.max(1, U * 0.002);
  for (let i = Math.floor(a / cm); i <= Math.ceil(b / cm); i++) {
    const Xm = i * cm;
    if (zoneAt(Xm) !== 'm' || zoneAt(Xm + cm) !== 'm') continue;
    const x = X(Xm, f, hs), y = ridgeY(Xm, f, 21, 0.012, 0.075, 1.7, 0) + U * 0.01, h = U * 0.15, w = U * 0.02;
    const x2 = X(Xm + cm, f, hs), y2 = ridgeY(Xm + cm, f, 21, 0.012, 0.075, 1.7, 0) + U * 0.01;
    ctx.beginPath();
    ctx.moveTo(x - w, y); ctx.lineTo(x - w * 0.2, y - h); ctx.lineTo(x + w * 0.2, y - h); ctx.lineTo(x + w, y);
    ctx.moveTo(x - w * 0.8, y - h * 0.25); ctx.lineTo(x + w * 0.55, y - h * 0.55); ctx.moveTo(x + w * 0.8, y - h * 0.25); ctx.lineTo(x - w * 0.55, y - h * 0.55);
    for (let j = 0; j < 3; j++) {
      const yy = y - h * (0.62 + j * 0.16), ww = w * (1.5 - j * 0.3);
      ctx.moveTo(x - ww, yy); ctx.lineTo(x + ww, yy);
      ctx.moveTo(x + ww, yy); ctx.quadraticCurveTo((x + x2) / 2, (yy + y2 - h * (0.62 + j * 0.16)) / 2 + U * 0.03, x2 - ww, y2 - h * (0.62 + j * 0.16));
    }
    ctx.stroke();
  }
  const cm2 = 0.05 * U / (f * ppm), [a2, b2] = range(f, hs, U * 0.1);
  for (let i = Math.floor(a2 / cm2); i <= Math.ceil(b2 / cm2); i++) {
    const Xm = i * cm2;
    if (zoneAt(Xm) !== 't') continue;
    const x = X(Xm, f, hs), r = hh(i, 41), h = U * (0.03 + 0.07 * r * r), w = U * 0.047;
    ctx.fillStyle = cc; ctx.fillRect(x, yHz - h, w, h + U * 0.02);
    if (r > 0.93) { ctx.beginPath(); ctx.moveTo(x + w * 0.2, yHz - h); ctx.lineTo(x + w * 0.5, yHz - h - U * 0.07); ctx.lineTo(x + w * 0.8, yHz - h); ctx.fill(); }
    if (e.li > 0.3) {
      ctx.fillStyle = css(WARM, e.li * 0.75);
      for (let j = 0; j < 3; j++) if (hh(i * 7 + j, 42) < 0.4) ctx.fillRect(x + w * (0.15 + 0.28 * j), yHz - h * (0.25 + 0.6 * hh(i * 7 + j, 43)), w * 0.14, U * 0.005);
    }
  }
}

function tree(x, y, h, col) {
  ctx.fillStyle = col;
  ctx.fillRect(x - h * 0.035, y - h * 0.5, h * 0.07, h * 0.5);
  for (const c of [[0, 0.68, 0.3], [-0.2, 0.5, 0.21], [0.21, 0.52, 0.22], [0.06, 0.84, 0.19]]) {
    ctx.beginPath(); ctx.arc(x + h * c[0], y - h * c[1], h * c[2], 0, 7); ctx.fill();
  }
}
function house(x, y, w, h, col, roof, e, i, big) {
  ctx.fillStyle = col; ctx.fillRect(x, y - h, w, h);
  ctx.fillStyle = roof;
  ctx.beginPath(); ctx.moveTo(x - w * 0.04, y - h); ctx.lineTo(x + w * 0.5, y - h * 1.45); ctx.lineTo(x + w * 1.04, y - h); ctx.fill();
  ctx.fillRect(x + w * 0.72, y - h * 1.5, w * 0.1, h * 0.3);
  const n = big ? 3 : 2;
  for (let j = 0; j < n; j++) {
    const lit = e.li > 0.35 && hh(i * 5 + j, 52) < 0.62;
    ctx.fillStyle = lit ? css(hh(i * 5 + j, 53) < 0.2 ? [170, 205, 255] : WARM, 0.55 + e.li * 0.4) : css(mix(e.land, e.top, 0.35));
    ctx.fillRect(x + w * (0.16 + j * (0.68 / n)), y - h * 0.72, w * 0.16, h * 0.3);
  }
}

const FIELD = [[196, 180, 92], [122, 150, 66], [150, 160, 80], [134, 104, 70], [108, 140, 72]];
function hedgeLine(e, f, yf, sc, seed, next) {
  const y = yHz + (yG - yHz) * yf, yN = yHz + (yG - yHz) * next + 2, k = f * ppm;
  const haze = 0.5 - yf * 0.4, base = mix(e.land, e.bot, haze);
  // fields
  const cm = 1.3 * U / k, [a, b] = range(f, hs, 0);
  for (let i = Math.floor(a / cm) - 1; i <= Math.ceil(b / cm); i++) {
    const x = X(i * cm, f, hs), z = zoneAt(i * cm);
    const day = z === 't' ? [112, 108, 112] : FIELD[(hh(i, seed) * FIELD.length) | 0];
    ctx.fillStyle = css(mix(mix(base, [base[0] * 1.5 + 6, base[1] * 1.5 + 6, base[2] * 1.5 + 8], 0.5), mix(day, e.bot, haze * 0.7), e.d * e.d * 0.9));
    ctx.fillRect(x, y - 1, cm * k + 1, yN - y + 1);
  }
  // the hedge itself
  const hc = css(mix(base, [0, 0, 0], 0.12));
  ctx.fillStyle = hc; ctx.beginPath(); ctx.moveTo(win.x - 4, y + U * 0.006);
  for (let x = win.x - 4; x <= win.x + win.w + 12; x += 8) {
    const q = (s + (x - win.x - rxL - hs) / k) * f * 0.02;
    ctx.lineTo(x, y - sc * U * (0.006 + 0.016 * n1(q * 42 / sc, seed + 1)));
  }
  ctx.lineTo(win.x + win.w + 12, y + U * 0.006); ctx.fill();
  // what stands on it
  const cm2 = 0.42 * sc * U / k, [a2, b2] = range(f, hs, U * 0.3);
  for (let i = Math.floor(a2 / cm2); i <= Math.ceil(b2 / cm2); i++) {
    const Xm = i * cm2, z = zoneAt(Xm), x = X(Xm, f, hs), r = hh(i, seed + 2);
    if (z === 't') {
      const w = cm2 * k * 1.02, h = sc * U * (0.05 + 0.03 * hh(i, seed + 3));
      house(x, y + U * 0.004, w, h, css(mix(base, [150, 110, 96], e.d * 0.5 + 0.08)), hc, e, i + seed * 100, false);
    } else if (r < (z === 'm' ? 0.14 : 0.27)) {
      tree(x, y, sc * U * (0.06 + 0.05 * hh(i, seed + 3)), hc);
    } else if (r < (z === 'm' ? 0.18 : 0.34)) {
      const w = sc * U * 0.08;
      house(x, y, w, sc * U * 0.04, css(mix(base, [214, 200, 176], e.d * 0.6 + 0.06)), hc, e, i + seed * 100, false);
    } else if (r < 0.42 && e.d > 0.4 && z !== 'm') {
      ctx.fillStyle = css(mix(base, hh(i, seed + 4) < 0.5 ? [245, 240, 230] : [60, 44, 36], e.d * 0.8));
      for (let j = 0; j < 3; j++) {
        const xx = x + sc * U * (0.03 * j + 0.02 * hh(i * 3 + j, seed + 5)), yy = y + sc * U * (0.02 + 0.03 * hh(i * 3 + j, seed + 6));
        ctx.fillRect(xx, yy, sc * U * 0.016, sc * U * 0.009); ctx.fillRect(xx + sc * U * 0.014, yy - sc * U * 0.003, sc * U * 0.006, sc * U * 0.006);
      }
    }
  }
}

// ---------- the roadside: poles and wires, lamps, shops, the house
function roadside(e) {
  const f = 0.45, k = f * ppm, sh = hs * 0.5, cm = 40, base = yG - U * 0.01;
  const [a, b] = range(f, sh, U * 1.0);
  const sil = mix(e.land, e.bot, 0.1), col = css(sil);
  const amb = clamp(0.1 + 0.9 * e.d + e.li * 0.2, 0, 1), tone = c => css(mix(sil, c, amb));
  const i0 = Math.floor(a / cm), i1 = Math.ceil(b / cm);
  const lw = Math.max(1, U * 0.0022);
  for (let pass = 0; pass < 2; pass++) for (let i = i0; i <= i1; i++) {
    const Xm = i * cm, z = zoneAt(Xm), x = X(Xm, f, sh);
    if (z === 't' && pass === 0) {
      if (Xm > 4170 || Xm < 3560) continue;
      const w = cm * k * 0.94, h = U * (0.3 + 0.17 * hh(i, 61)), r = hh(i, 62);
      ctx.fillStyle = tone([[120, 72, 60], [150, 120, 96], [96, 90, 104], [132, 98, 70]][(r * 4) | 0]);
      ctx.fillRect(x, base - h, w, h + 2);
      ctx.fillStyle = col; ctx.fillRect(x - 2, base - h - U * 0.012, w + 4, U * 0.014);
      for (let j = 0; j < 3; j++) {
        const lit = e.li > 0.3 && hh(i * 3 + j, 63) < 0.45;
        ctx.fillStyle = lit ? css(WARM, 0.5 + 0.4 * e.li) : css(mix(sil, e.top, 0.3));
        ctx.fillRect(x + w * (0.12 + j * 0.29), base - h * 0.84, w * 0.17, h * 0.2);
      }
      // the shopfront
      const kind = (hh(i, 64) * 3) | 0, sc = [[255, 217, 138], [191, 230, 255], [255, 184, 170]][kind];
      const on = e.li > 0.25 && hh(i, 65) < 0.8;
      const sy = base - h * 0.42, shh = h * 0.42 - U * 0.012;
      ctx.fillStyle = on ? css(sc, 0.45 + 0.5 * e.li) : css(mix(sil, e.top, 0.25));
      ctx.fillRect(x + w * 0.08, sy, w * 0.6, shh);
      ctx.fillStyle = col; ctx.fillRect(x + w * 0.76, sy, w * 0.15, shh + U * 0.012);
      if (on) {
        glow(x + w * 0.38, sy + shh * 0.5, w * 0.7, sc, 0.16 * e.li);
        if (hh(i, 66) < 0.6) {                               // somebody inside
          const px = x + w * (0.2 + 0.36 * hh(i, 67));
          ctx.fillStyle = css([30, 24, 30], 0.85);
          ctx.beginPath(); ctx.arc(px, sy + shh * 0.3, shh * 0.11, 0, 7); ctx.fill();
          ctx.fillRect(px - shh * 0.14, sy + shh * 0.42, shh * 0.28, shh * 0.6);
        }
      }
      const st = [[200, 60, 50], [40, 110, 120], [230, 190, 60]][kind];
      for (let j = 0; j < 8; j++) { ctx.fillStyle = tone(j % 2 ? st : [236, 230, 214]); ctx.fillRect(x + w * (0.05 + j * 0.0825), sy - U * 0.02, w * 0.0825 + 0.5, U * 0.022); }
    }
    if (pass === 0) continue;
    if (z === 'c' || z === 'n' || (z === 'a' && Xm < 5330)) {
      const run = hh(Math.floor(i / 8), 32) > 0.3, top = base - U * 0.4;
      if (run) {
        ctx.fillStyle = col; ctx.fillRect(x - U * 0.006, top, U * 0.012, U * 0.4);
        ctx.fillRect(x - U * 0.035, top + U * 0.012, U * 0.07, U * 0.008);
        const zn = zoneAt(Xm + cm);
        if (hh(Math.floor((i + 1) / 8), 32) > 0.3 && zn !== 'm' && zn !== 't' && Xm + cm < 5330) {
          const x2 = x + cm * k;
          ctx.strokeStyle = css(sil, 0.85); ctx.lineWidth = lw; ctx.beginPath();
          for (let j = 0; j < 3; j++) {
            const ox = (j - 1) * U * 0.03, yy = top + U * 0.012;
            ctx.moveTo(x + ox, yy); ctx.quadraticCurveTo((x + x2) / 2 + ox, yy + U * 0.1, x2 + ox, yy);
          }
          ctx.stroke();
          if (e.d > 0.5 && hh(i, 36) < 0.4) {                 // birds on the near wire
            ctx.fillStyle = col;
            const nb = 2 + ((hh(i, 37) * 5) | 0);
            for (let j = 0; j < nb; j++) {
              const u = 0.25 + 0.5 * hh(i * 9 + j, 38), xx = x + (x2 - x) * u - U * 0.03, yy = top + U * 0.012 + 2 * u * (1 - u) * U * 0.1;
              ctx.beginPath(); ctx.ellipse(xx, yy - U * 0.006, U * 0.006, U * 0.008, 0, 0, 7); ctx.fill();
            }
          }
        }
      }
      if (hh(i, 33) < (z === 'c' ? 0.2 : 0.42)) tree(X(Xm + cm * 0.5, f, sh), base, U * (0.5 + 0.45 * hh(i, 34)), col);
      if (z === 'n' && hh(i, 35) < 0.1) {
        const xx = X(Xm + cm * 0.2, f, sh);
        house(xx, base, U * 0.2, U * 0.11, col, col, { li: 1, land: e.land, top: e.top }, i, true);
        glow(xx + U * 0.1, base - U * 0.06, U * 0.2, WARM, 0.12);
        addLight(xx + U * 0.1, WARM, 0.5);
      }
    } else if (z === 'm') {
      const j = ((i % 14) + 14) % 14, xl = X(Xm + cm * 0.5, f, sh);
      if (j === 7) {
        ctx.fillStyle = tone([96, 122, 64]); ctx.beginPath();
        ctx.moveTo(x - 34 * k, base + 2); ctx.lineTo(x - 2 * k, win.y - 2); ctx.lineTo(x + 18 * k, win.y - 2); ctx.lineTo(x + 50 * k, base + 2); ctx.fill();
        ctx.fillStyle = tone([92, 92, 100]); ctx.fillRect(x - 2 * k, win.y - 2, 20 * k, base - win.y + 4);
        ctx.fillStyle = css(mix(sil, [0, 0, 0], 0.35)); ctx.fillRect(x + 1.5 * k, win.y - 2, 13 * k, base - win.y + 4);
      } else if (j === 0 || j === 3) {
        const top = base - U * 0.52, w = 11 * k;
        ctx.fillStyle = tone([110, 112, 118]); ctx.fillRect(x, top, U * 0.012, U * 0.52); ctx.fillRect(x + w, top, U * 0.012, U * 0.52);
        ctx.fillStyle = tone(j === 0 ? [38, 92, 176] : [34, 122, 84]); ctx.fillRect(x - U * 0.01, top, w + U * 0.03, U * 0.15);
        ctx.fillStyle = tone([240, 240, 240]);
        for (let q = 0; q < 3; q++) ctx.fillRect(x + U * 0.015, top + U * (0.025 + q * 0.04), w * (0.45 + 0.4 * hh(i, 70 + q)), U * 0.014);
      }
      const top = base - U * 0.62;
      ctx.fillStyle = col; ctx.fillRect(xl - U * 0.005, top, U * 0.01, U * 0.62); ctx.fillRect(xl - U * 0.05, top, U * 0.1, U * 0.008);
      if (e.li > 0.15) { glow(xl, top + U * 0.006, U * 0.1, SODIUM, 0.55 * e.li); ctx.fillStyle = css([255, 226, 170], e.li); ctx.fillRect(xl - U * 0.05, top + U * 0.006, U * 0.03, U * 0.006); ctx.fillRect(xl + U * 0.02, top + U * 0.006, U * 0.03, U * 0.006); addLight(xl, SODIUM, 0.35 * e.li); }
    } else if (z === 't') {
      const xl = X(Xm + cm * 0.5, f, sh), top = base - U * 0.5;
      ctx.fillStyle = col; ctx.fillRect(xl - U * 0.006, top, U * 0.012, U * 0.5); ctx.fillRect(xl - U * 0.006, top, U * 0.07, U * 0.009);
      const lx = xl + U * 0.06, ly = top + U * 0.012;
      if (e.li > 0.15) {
        ctx.fillStyle = css(SODIUM, 0.07 * e.li); ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx - U * 0.2, base); ctx.lineTo(lx + U * 0.2, base); ctx.fill();
        glow(lx, ly, U * 0.17, SODIUM, 0.6 * e.li);
        ctx.fillStyle = css([255, 230, 180], e.li); ctx.fillRect(lx - U * 0.018, ly - U * 0.004, U * 0.036, U * 0.008);
        addLight(lx, SODIUM, e.li, U * 0.17);
      }
      if (hh(i, 68) < 0.3 && Math.abs(Xm - STOP) > 60) {      // a bus shelter and whoever is waiting
        const bx = x + U * 0.03, bw = U * 0.12, bh = U * 0.1;
        ctx.fillStyle = css(sil, 0.9); ctx.fillRect(bx, base - bh, bw, U * 0.008); ctx.fillRect(bx, base - bh, U * 0.006, bh); ctx.fillRect(bx + bw - U * 0.006, base - bh, U * 0.006, bh);
        ctx.fillStyle = css([190, 220, 235], 0.1 + 0.1 * e.li); ctx.fillRect(bx, base - bh, bw, bh);
        ctx.fillStyle = col;
        for (let q = 0; q < 2; q++) { const px = bx + bw * (0.3 + 0.35 * q); ctx.beginPath(); ctx.arc(px, base - U * 0.066, U * 0.009, 0, 7); ctx.fill(); ctx.fillRect(px - U * 0.008, base - U * 0.056, U * 0.016, U * 0.056); }
      }
    }
  }
  // the traffic light we stop at
  const tx = win.x + win.w * 0.76 + (STOP - s) * k + sh;
  if (tx > win.x - U * 0.2 && tx < win.x + win.w + U * 0.2) {
    const top = base - U * 0.3, bw = U * 0.034, bh = U * 0.1;
    ctx.fillStyle = col; ctx.fillRect(tx - U * 0.005, top, U * 0.01, U * 0.3);
    ctx.fillStyle = css([14, 14, 18]); ctx.fillRect(tx - bw / 2, top - bh, bw, bh);
    const L = [['red', [255, 50, 40]], ['amber', [255, 176, 40]], ['green', [60, 235, 150]]];
    for (let j = 0; j < 3; j++) {
      const on = (light === 'red' && j === 0) || (light === 'redamber' && j < 2) || (light === 'green' && j === 2);
      const cy = top - bh + bh * (0.2 + j * 0.3);
      if (on) { glow(tx, cy, U * 0.12, L[j][1], 0.5); addLight(tx, L[j][1], 1.3, U * 0.6); }
      ctx.fillStyle = on ? css(mix(L[j][1], [255, 255, 255], 0.25)) : css([40, 40, 46]);
      ctx.beginPath(); ctx.arc(tx, cy, bw * 0.3, 0, 7); ctx.fill();
    }
  }
  // the house at the end of the road
  const hx = win.x + win.w * 0.6 + (END - s) * k + sh;
  if (hx < win.x + win.w + U * 0.8) {
    const w = U * 0.6, h = U * 0.3, x = hx - w / 2;
    tree(x - U * 0.22, base, U * 0.62, col);
    ctx.fillStyle = css(mix(sil, [92, 86, 96], 0.5)); ctx.fillRect(x, base - h, w, h);
    ctx.fillStyle = css(mix(sil, [0, 0, 0], 0.2));
    ctx.beginPath(); ctx.moveTo(x - w * 0.05, base - h); ctx.lineTo(x + w * 0.5, base - h * 1.55); ctx.lineTo(x + w * 1.05, base - h); ctx.fill();
    ctx.fillRect(x + w * 0.74, base - h * 1.62, w * 0.09, h * 0.4);
    const wins = [[0.1, 0.8, 1], [0.72, 0.8, 1], [0.72, 0.36, 1], [0.1, 0.36, 0]];
    for (const q of wins) {
      const wx = x + w * q[0], wy = base - h * q[1], ww = w * 0.18, wh = h * 0.28;
      ctx.fillStyle = q[2] ? css(WARM) : css(mix(sil, e.top, 0.4)); ctx.fillRect(wx, wy, ww, wh);
      if (q[2]) { glow(wx + ww / 2, wy + wh / 2, U * 0.12, WARM, 0.2); ctx.fillStyle = css([170, 96, 70], 0.8); ctx.fillRect(wx, wy, ww * 0.26, wh); ctx.fillRect(wx + ww * 0.74, wy, ww * 0.26, wh); }
      ctx.fillStyle = css(sil); ctx.fillRect(wx + ww / 2 - 1, wy, 2, wh);
    }
    // the door, open, and somebody in it
    const dx = x + w * 0.42, dw = w * 0.15, dh = h * 0.52, open = arrived ? sstep(0.8, 2.2, arrivedT) : 0;
    ctx.fillStyle = css(mix([52, 40, 50], [255, 226, 160], open)); ctx.fillRect(dx, base - dh, dw, dh);
    glow(dx + dw / 2, base - dh * 1.25, U * 0.16, WARM, 0.45);
    ctx.fillStyle = css([255, 236, 190]); ctx.fillRect(dx + dw / 2 - U * 0.008, base - dh * 1.3, U * 0.016, U * 0.016);
    addLight(dx + dw / 2, WARM, 0.8, U * 0.5);
    if (open > 0.3) {
      glow(dx + dw / 2, base - dh * 0.4, U * 0.22, WARM, 0.25 * open);
      const px = dx + dw * 0.5, py = base, ph = dh * 0.8, wave = arrivedT > 2.6 ? Math.sin(arrivedT * 5.5) * 0.35 : 0;
      ctx.fillStyle = css([44, 30, 40], open); ctx.strokeStyle = ctx.fillStyle;
      ctx.beginPath(); ctx.arc(px, py - ph * 0.88, ph * 0.12, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(px - ph * 0.15, py); ctx.lineTo(px - ph * 0.12, py - ph * 0.72); ctx.lineTo(px + ph * 0.12, py - ph * 0.72); ctx.lineTo(px + ph * 0.15, py); ctx.fill();
      ctx.lineWidth = ph * 0.08; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(px - ph * 0.1, py - ph * 0.68); ctx.lineTo(px - ph * 0.28, py - ph * 0.88); ctx.lineTo(px - ph * (0.3 + wave * 0.4), py - ph * 1.12); ctx.stroke();
      ctx.lineCap = 'butt';
    }
  }
}

// ---------- the verge, and what is in the runner's way
function obs(i) {
  const cx = i * 14, z = zoneAt(cx);
  if (cx < 40 || z === 'a' || Math.abs(cx + 7 - STOP) < 24) return null;
  const r = hh(i, 81), q = hh(i, 82), x = cx + 1.5 + q * 3;
  let ty = null, w = 0.3, h = 0.032;
  if (z === 'c' || z === 'n') {
    if (r < 0.2) ty = 'post';
    else if (r < 0.33) { ty = 'hedge'; w = 4 + q * 5; h = 0.05; }
    else if (r < 0.41) { ty = 'gate'; w = 3.6; h = 0.046; }
    else if (r < 0.47) { ty = 'sign'; w = 0.5; h = 0.092; }
    else if (r < 0.52) { ty = 'wall'; w = 5 + q * 3; h = 0.04; }
  } else if (z === 'm') {
    if (r < 0.12) ty = 'post';
    else if (r < 0.17) { ty = 'sos'; w = 0.8; h = 0.06; }
    else if (r < 0.25) { ty = 'rail'; w = 11; h = 0.034; }
  } else {
    if (r < 0.2) { ty = 'car'; w = 4.3; h = 0.058; }
    else if (r < 0.3) { ty = 'bin'; w = 0.8; h = 0.046; }
    else if (r < 0.4) { ty = 'bollard'; w = 0.35; h = 0.034; }
    else if (r < 0.45) { ty = 'box'; w = 0.7; h = 0.062; }
  }
  return ty ? { x: ty === 'rail' ? cx + 1 : x, w, h, type: ty, i, q } : null;
}

function drawObs(o, e, tone, sil) {
  const x = X(o.x, 1, 0), w = o.w * ppm, h = o.h * U, y = yG, q = o.q;
  switch (o.type) {
    case 'post':
      ctx.fillStyle = tone([230, 228, 220]); ctx.fillRect(x, y - h, Math.max(3, w), h);
      ctx.fillStyle = e.d < 0.4 ? css([255, 70, 50]) : tone([200, 50, 40]); ctx.fillRect(x, y - h * 0.86, Math.max(3, w), h * 0.2);
      break;
    case 'bollard':
      ctx.fillStyle = tone([40, 40, 46]); ctx.fillRect(x, y - h, Math.max(4, w), h);
      ctx.fillStyle = tone([240, 240, 240]); ctx.fillRect(x, y - h * 0.8, Math.max(4, w), h * 0.16);
      break;
    case 'hedge':
      ctx.fillStyle = tone([52, 88, 44]); ctx.beginPath(); ctx.moveTo(x, y);
      for (let j = 0; j <= 8; j++) ctx.lineTo(x + w * j / 8, y - h * (0.86 + 0.14 * hh(o.i * 9 + j, 83)) * (j === 0 || j === 8 ? 0.8 : 1));
      ctx.lineTo(x + w, y); ctx.fill();
      break;
    case 'wall':
    case 'gwall':
      ctx.fillStyle = tone([150, 142, 128]); ctx.fillRect(x, y - h, w, h);
      ctx.fillStyle = tone([176, 168, 150]); ctx.fillRect(x - 1, y - h, w + 2, h * 0.2);
      ctx.strokeStyle = css(sil, 0.35); ctx.lineWidth = 1; ctx.beginPath();
      for (let xx = x + U * 0.03; xx < x + w; xx += U * 0.045) { ctx.moveTo(xx, y - h * 0.8); ctx.lineTo(xx, y - h * 0.4); ctx.moveTo(xx - U * 0.02, y - h * 0.4); ctx.lineTo(xx - U * 0.02, y); }
      ctx.moveTo(x, y - h * 0.4); ctx.lineTo(x + w, y - h * 0.4); ctx.stroke();
      break;
    case 'gate': {
      ctx.strokeStyle = tone([176, 150, 110]); ctx.lineWidth = Math.max(1.5, U * 0.005); ctx.beginPath();
      for (let j = 0; j < 4; j++) { ctx.moveTo(x, y - h * (0.2 + j * 0.24)); ctx.lineTo(x + w, y - h * (0.2 + j * 0.24)); }
      ctx.moveTo(x, y - h * 0.2); ctx.lineTo(x + w, y - h * 0.92); ctx.stroke();
      ctx.fillStyle = tone([150, 124, 90]); ctx.fillRect(x - U * 0.006, y - h, U * 0.012, h); ctx.fillRect(x + w - U * 0.006, y - h, U * 0.012, h);
      break;
    }
    case 'sign': {
      const cx = x + w / 2, r = U * 0.026;
      ctx.fillStyle = tone([120, 122, 128]); ctx.fillRect(cx - U * 0.003, y - h, U * 0.006, h);
      if (q < 0.5) {
        ctx.fillStyle = tone([220, 44, 40]); ctx.beginPath(); ctx.moveTo(cx, y - h - r * 0.4); ctx.lineTo(cx - r, y - h + r * 1.3); ctx.lineTo(cx + r, y - h + r * 1.3); ctx.fill();
        ctx.fillStyle = tone([245, 245, 240]); ctx.beginPath(); ctx.moveTo(cx, y - h + r * 0.1); ctx.lineTo(cx - r * 0.6, y - h + r * 1.08); ctx.lineTo(cx + r * 0.6, y - h + r * 1.08); ctx.fill();
      } else {
        ctx.fillStyle = tone([220, 44, 40]); ctx.beginPath(); ctx.arc(cx, y - h + r * 0.6, r * 0.9, 0, 7); ctx.fill();
        ctx.fillStyle = tone([245, 245, 240]); ctx.beginPath(); ctx.arc(cx, y - h + r * 0.6, r * 0.62, 0, 7); ctx.fill();
      }
      break;
    }
    case 'sos':
      ctx.fillStyle = tone([120, 122, 128]); ctx.fillRect(x + w * 0.4, y - h * 0.5, w * 0.2, h * 0.5);
      ctx.fillStyle = tone([245, 130, 30]); ctx.fillRect(x, y - h, w, h * 0.62);
      ctx.fillStyle = tone([30, 30, 34]); ctx.fillRect(x + w * 0.25, y - h * 0.86, w * 0.5, h * 0.3);
      break;
    case 'rail':
      ctx.fillStyle = tone([168, 172, 180]); ctx.fillRect(x, y - h, w, h * 0.42);
      ctx.fillStyle = tone([110, 114, 122]); ctx.fillRect(x, y - h * 0.72, w, h * 0.1);
      for (let xx = x + ppm; xx < x + w; xx += ppm * 3) ctx.fillRect(xx, y - h * 0.6, U * 0.007, h * 0.6);
      break;
    case 'car': {
      const c = [[196, 52, 44], [232, 226, 210], [44, 84, 128], [226, 176, 50], [70, 110, 80], [40, 40, 48]][(q * 6) | 0];
      ctx.fillStyle = tone(c);
      ctx.beginPath(); ctx.moveTo(x, y - h * 0.16); ctx.lineTo(x, y - h * 0.56); ctx.lineTo(x + w * 0.2, y - h * 0.62); ctx.lineTo(x + w * 0.3, y - h); ctx.lineTo(x + w * 0.68, y - h); ctx.lineTo(x + w * 0.82, y - h * 0.6); ctx.lineTo(x + w, y - h * 0.5); ctx.lineTo(x + w, y - h * 0.16); ctx.fill();
      ctx.fillStyle = css(mix(sil, e.top, 0.35)); ctx.beginPath(); ctx.moveTo(x + w * 0.25, y - h * 0.62); ctx.lineTo(x + w * 0.33, y - h * 0.92); ctx.lineTo(x + w * 0.65, y - h * 0.92); ctx.lineTo(x + w * 0.76, y - h * 0.62); ctx.fill();
      ctx.fillStyle = css([16, 16, 20]); ctx.beginPath(); ctx.arc(x + w * 0.2, y - h * 0.16, h * 0.18, 0, 7); ctx.arc(x + w * 0.8, y - h * 0.16, h * 0.18, 0, 7); ctx.fill();
      break;
    }
    case 'bin':
      ctx.fillStyle = tone(q < 0.5 ? [50, 96, 60] : [48, 48, 56]); ctx.fillRect(x, y - h * 0.9, w, h * 0.9);
      ctx.fillStyle = tone([30, 30, 34]); ctx.fillRect(x - 2, y - h, w + 4, h * 0.14);
      break;
    case 'box':
      ctx.fillStyle = tone([206, 40, 36]); ctx.fillRect(x, y - h * 0.92, w, h * 0.92);
      ctx.beginPath(); ctx.ellipse(x + w / 2, y - h * 0.92, w * 0.56, h * 0.1, 0, 0, 7); ctx.fill();
      ctx.fillStyle = tone([24, 20, 22]); ctx.fillRect(x + w * 0.2, y - h * 0.72, w * 0.6, h * 0.06);
      break;
  }
}

function verge(e, tw) {
  const sil = e.land;
  const amb = clamp(0.3 + 0.7 * e.d + e.li * tw * 0.2 + pulse * 0.1, 0, 1), tone = c => css(mix(sil, c, amb));
  const gcol = mix([92, 124, 58], [128, 128, 136], tw);
  ctx.fillStyle = css(mix(sil, gcol, clamp(0.12 + 0.88 * e.d + e.li * tw * 0.3, 0, 1))); ctx.fillRect(win.x, yG, win.w, win.y + win.h - yG);
  const [a, b] = range(1, 0, 20);
  if (tw < 0.5) {
    ctx.beginPath();
    for (let i = Math.floor(a / 1.9); i <= Math.ceil(b / 1.9); i++) {
      const x = X(i * 1.9, 1, 0), h = U * (0.004 + 0.012 * hh(i, 91));
      ctx.moveTo(x, yG + 1); ctx.lineTo(x + U * 0.004, yG - h); ctx.lineTo(x + U * 0.01, yG + 1);
    }
    ctx.fill();
  } else {
    ctx.fillStyle = tone([170, 170, 176]); ctx.fillRect(win.x, yG, win.w, U * 0.012);
    ctx.fillStyle = css(sil, 0.25);
    for (let i = Math.floor(a / 2.4); i <= Math.ceil(b / 2.4); i++) ctx.fillRect(X(i * 2.4, 1, 0), yG, 1, U * 0.05);
  }
  for (let i = Math.floor(a / 14) - 1; i <= Math.ceil(b / 14); i++) { const o = obs(i); if (o) drawObs(o, e, tone, sil); }
  if (X(GW.x, 1, 0) < win.x + win.w + 10) {
    drawObs(GW, e, tone, sil);
    const gx = X(GW.x, 1, 0);
    ctx.fillStyle = tone([176, 168, 150]); ctx.fillRect(gx - U * 0.012, yG - U * 0.07, U * 0.03, U * 0.07);
  }
  // tarmac and the white line at its edge
  const ry = win.y + win.h - U * 0.05;
  ctx.fillStyle = tone([58, 58, 68]); ctx.fillRect(win.x, ry, win.w, U * 0.06);
  ctx.fillStyle = tone([226, 226, 220]); ctx.fillRect(win.x, ry + U * 0.012, win.w, U * 0.008);
  if (!RM.matches) {
    const f = 2.6, [a2, b2] = range(f, 0, 20);
    ctx.fillStyle = css(mix(sil, [130, 130, 140], amb), 0.6);
    for (let i = Math.floor(a2 / 3); i <= Math.ceil(b2 / 3); i++) {
      const sp = clamp(v / 31, 0.05, 1);
      ctx.fillRect(X(i * 3, f, 0), ry + U * (0.026 + 0.02 * hh(i, 95)), U * (0.01 + 0.07 * sp), Math.max(1, U * 0.003));
    }
  }
}

// ---------- lorries on the motorway
const lorries = [];
let lorryT = 6;
function lorryStep(dt) {
  if (zoneAt(s) === 'm' && s > 1250 && s < 3300 && v > 27 && !lorries.length) {
    lorryT -= dt;
    if (lorryT < 0) {
      lorryT = 11 + Math.random() * 10;
      lorries.push({ x: win.x + win.w + 20, len: 17 * ppm * 1.7, h: U * 0.47, c: (Math.random() * 4) | 0 });
    }
  }
  for (let i = lorries.length - 1; i >= 0; i--) {
    const L = lorries[i];
    L.x -= (v - 23.5) * ppm * 1.7 * dt;
    if (L.x + L.len < win.x - 30 || L.x > win.x + win.w + 60) lorries.splice(i, 1);
  }
}
function drawLorry(L, e) {
  const amb = clamp(0.12 + 0.88 * e.d, 0, 1), tone = c => css(mix(e.land, c, amb));
  const c = [[204, 62, 50], [40, 122, 132], [232, 226, 210], [240, 182, 44]][L.c];
  const top = yG - L.h, bot = win.y + win.h + 4, tl = L.len * 0.78;
  ctx.fillStyle = tone(c); ctx.fillRect(L.x, top, tl, bot - top);
  ctx.fillStyle = tone(mix(c, [255, 255, 255], 0.3)); ctx.fillRect(L.x, top + L.h * 0.3, tl, L.h * 0.16);
  ctx.fillStyle = css(e.land, 0.25);
  for (let x = L.x + tl * 0.125; x < L.x + tl - 2; x += tl * 0.125) ctx.fillRect(x, top, 2, bot - top);
  ctx.fillRect(L.x, top, tl, U * 0.012);
  const cx = L.x + tl + L.len * 0.02, cw = L.len * 0.2, ct = top + L.h * 0.22;
  ctx.fillStyle = tone(mix(c, [30, 30, 40], 0.45));
  ctx.beginPath(); ctx.moveTo(cx, bot); ctx.lineTo(cx, ct); ctx.lineTo(cx + cw * 0.8, ct); ctx.lineTo(cx + cw, ct + L.h * 0.3); ctx.lineTo(cx + cw, bot); ctx.fill();
  ctx.fillStyle = css(mix(e.land, e.top, 0.5)); ctx.fillRect(cx + cw * 0.3, ct + L.h * 0.07, cw * 0.48, L.h * 0.22);
  ctx.fillStyle = css(e.land); ctx.fillRect(L.x + tl, top + L.h * 0.7, L.len * 0.03, bot);
  ctx.fillStyle = css(mix(e.land, [12, 12, 16], 0.7)); ctx.fillRect(L.x, bot - 4 - U * 0.035, L.len, U * 0.04);
  ctx.fillStyle = css([10, 10, 14]);
  for (const u of [0.08, 0.16, 0.62, 0.7, 0.9]) { ctx.beginPath(); ctx.arc(L.x + L.len * u, bot - 4, U * 0.05, 0, 7); ctx.fill(); }
}

// ---------- the runner: nobody is there
const G = 1.9, J0 = 0.52;
const R = { y: 0, vy: 0, air: false, held: false, holdT: 9, coy: 0, state: 'run', st: 0, dx: 0, ph: 0, streak: 0, last: -1, idle: 0, onL: false };
let userT = -99, autoHold = 0;

function groundAt() {
  const rxm = s + R.dx, step = 0.014 * U;
  let g = 0, block = null;
  const i0 = Math.floor((rxm - 12) / 14);
  for (let i = i0; i <= i0 + 2; i++) {
    const o = i === i0 + 2 ? GW : obs(i);
    if (!o || rxm < o.x - 0.3 || rxm > o.x + o.w + 0.3) continue;
    const top = o.h * U;
    if (R.y >= top - step) g = Math.max(g, top); else block = o;
  }
  const rs = win.x + rxL + R.dx * ppm;
  R.onL = false;
  for (const L of lorries) if (rs > L.x && rs < L.x + L.len * 0.78 && R.y >= L.h - step) { g = Math.max(g, L.h); R.onL = true; }
  return { g, block };
}
function lorryNear() {
  const rs = win.x + rxL;
  for (const L of lorries) if (rs > L.x - win.w * 0.3 && rs < L.x + L.len * 0.7 && R.y < L.h - 4) return L;
  return null;
}
function jumpPress() {
  R.held = true; R.holdT = 0;
  if (R.state === 'tumble' || R.state === 'catch') return;
  if (R.state === 'sit') { R.state = 'run'; R.idle = 0; }
  const L = lorryNear();
  if (L) { R.vy = Math.sqrt(2 * G * U * (L.h - R.y + 0.05 * U)); R.air = true; R.held = false; return; }
  if (!R.air || R.coy > 0) { R.vy = J0 * U; R.air = true; R.coy = 0; }
}
function jumpRelease() { R.held = false; }

function autopilot(dt) {
  if (autoHold > 0) { autoHold -= dt; if (autoHold <= 0) jumpRelease(); }
  if (R.state !== 'run' || v < 1 || R.air) return;
  const L = lorryNear();
  if (L && L.x - (win.x + rxL) < win.w * 0.12) { jumpPress(); return; }
  const rxm = s + R.dx, i0 = Math.floor(rxm / 14);
  for (let i = i0; i <= i0 + 3; i++) {
    const o = i === i0 + 3 ? GW : obs(i);
    if (!o) continue;
    const dist = o.x - 0.3 - rxm, need = o.h * U - R.y;
    if (dist < 0 || need < 0.014 * U) continue;
    if (o !== GW && hh(o.i, 99) < 0.06) return;               // he is allowed to get it wrong
    const nh = need / U, lead = nh < 0.04 ? 0.1 : nh < 0.055 ? 0.14 : nh < 0.07 ? 0.17 : 0.25;
    if (dist <= v * lead + 0.25) { jumpPress(); autoHold = nh < 0.05 ? 0.04 : 0.3; }
    return;
  }
}

function runnerStep(dt) {
  const auto = t - userT > 9;
  if (auto) autopilot(dt);
  R.st += dt;
  if (R.state === 'tumble') {
    R.dx -= v * dt * 0.92; R.y = Math.max(0, R.y - U * dt * 0.5);
    if (R.st > 0.75 || v < 0.5) { R.state = 'catch'; R.st = 0; }
    return;
  }
  if (R.state === 'catch') {
    R.dx += Math.max(5, -R.dx * 2.6) * dt;
    R.y = 0; R.y = groundAt().g;
    R.ph += dt * 17;
    if (R.dx >= 0) { R.dx = 0; R.state = 'run'; R.air = false; R.vy = 0; }
    return;
  }
  const { g, block } = groundAt();
  if (block && v > 0.5) {
    R.state = 'tumble'; R.st = 0; R.streak = 0; R.last = block.i; R.air = false; R.vy = 0;
    return;
  }
  if (R.air) {
    R.holdT += dt;
    const ge = (R.held && R.holdT < 0.22 && R.vy > 0) ? G * 0.35 : G;
    R.vy -= ge * U * dt; R.y += R.vy * dt;
    if (R.y <= g && R.vy <= 0) { R.y = g; R.air = false; R.vy = 0; }
  } else if (R.y > g + 0.5) {
    R.air = true; R.vy = 0; R.coy = 0.08;
  } else R.y = g;
  if (R.coy > 0) R.coy -= dt;
  if (!R.air) R.ph += dt * (v < 0.5 ? 0 : 7 + v * 0.42);
  // count what he has cleared: the scarf grows with it
  const rxm = s, i = Math.floor((rxm - 12) / 14), o = obs(i);
  if (o && o.i > R.last && rxm > o.x + o.w + 0.3) { R.last = o.i; R.streak++; }
  // sitting down at the end
  if (arrived && !R.air) { R.idle += dt; if (R.idle > 1.6 && R.state === 'run') { R.state = 'sit'; R.st = 0; } }
}

function seg(x, y, len, a) { const x2 = x + Math.sin(a) * len, y2 = y + Math.cos(a) * len; ctx.lineTo(x2, y2); return [x2, y2]; }
function limb(x, y, l1, a1, l2, a2) { ctx.moveTo(x, y); const p = seg(x, y, l1, a1); seg(p[0], p[1], l2, a2); }
function drawRunner() {
  const h = U * 0.078, x = win.x + rxL + R.dx * ppm, y = yG - R.y;
  ctx.save(); ctx.translate(x, y);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const cream = 'rgba(255,246,222,0.96)', red = '#e8402f', lw = Math.max(2, h * 0.11);
  const still = v < 0.5 && !R.air;
  let lean = 0.1 + Math.min(0.22, v * 0.008), hipY = -h * 0.46, ph = R.ph;
  let A, B, C, D;                                             // legs and arms: [a1, a2] each
  if (R.state === 'tumble') {
    ctx.translate(0, -h * 0.3); ctx.rotate(-R.st * 11);
    ctx.strokeStyle = cream; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(0, 0, h * 0.24, 0.4, 5.4); ctx.stroke();
    ctx.fillStyle = cream; ctx.beginPath(); ctx.arc(h * 0.2, -h * 0.16, h * 0.12, 0, 7); ctx.fill();
    ctx.strokeStyle = red; ctx.lineWidth = lw * 0.8; ctx.beginPath(); ctx.moveTo(h * 0.1, -h * 0.06); ctx.lineTo(-h * 0.2, -h * 0.34); ctx.stroke();
    ctx.restore(); return;
  }
  if (R.state === 'sit') {
    const sw = Math.sin(t * 2.2) * 0.25;
    lean = -0.12; hipY = -h * 0.02;
    A = [1.45, sw]; B = [1.3, -sw * 0.8]; C = [-0.5, -0.2]; D = [-0.35, -0.1];
  } else if (R.air) {
    const up = R.vy > 0 ? 1 : 0;
    A = [1.25, -0.5]; B = [-0.5 - up * 0.2, -1.5]; C = [2.2 + up * 0.5, 2.9]; D = [-1.4, -2.2];
    lean += 0.1;
  } else if (still) {
    const b = Math.sin(t * 2.4) * 0.03;
    lean = 0.02; hipY = -h * (0.47 + b * 0.2);
    A = [0.14, 0.06]; B = [-0.14, -0.06]; C = [0.5, -0.9 + b]; D = [-0.5, 0.9 - b];
  } else {
    const a = Math.sin(ph), c = Math.cos(ph);
    A = [a * 0.95, a * 0.95 - (0.7 + 0.7 * c)]; B = [-a * 0.95, -a * 0.95 - (0.7 - 0.7 * c)];
    C = [-a * 1.1, -a * 1.1 + 1.3]; D = [a * 1.1, a * 1.1 + 1.3];
    hipY -= Math.abs(c) * h * 0.04;
  }
  const neck = [lean * h * 1.7, hipY - h * 0.34], head = [neck[0] + lean * h * 0.5, neck[1] - h * 0.14];
  // the scarf, as long as his luck
  const sl = h * (0.35 + Math.min(R.streak, 26) * 0.075), fl = still || R.state === 'sit' ? 0 : 1;
  ctx.strokeStyle = red; ctx.lineWidth = lw * 0.85; ctx.beginPath(); ctx.moveTo(neck[0], neck[1] + h * 0.03);
  for (let j = 1; j <= 5; j++) {
    const u = j / 5;
    ctx.lineTo(neck[0] - sl * u * (0.25 + 0.75 * fl), neck[1] + h * 0.03 + sl * u * (1 - fl) * 0.9 + Math.sin(t * 9 - u * 5) * h * 0.06 * u * (0.3 + fl) - (R.air ? R.vy / U * h * 0.5 * u : 0));
  }
  ctx.stroke();
  ctx.strokeStyle = cream; ctx.lineWidth = lw; ctx.beginPath();
  limb(0, hipY, h * 0.24, B[0], h * 0.25, B[1]);
  limb(neck[0], neck[1] + h * 0.04, h * 0.16, D[0], h * 0.16, D[1]);
  ctx.moveTo(0, hipY); ctx.lineTo(neck[0], neck[1]);
  limb(0, hipY, h * 0.24, A[0], h * 0.25, A[1]);
  limb(neck[0], neck[1] + h * 0.04, h * 0.16, C[0], h * 0.16, C[1]);
  ctx.stroke();
  ctx.fillStyle = cream; ctx.beginPath(); ctx.arc(head[0], head[1], h * 0.125, 0, 7); ctx.fill();
  ctx.restore();
}

// ---------- the glass: rain, mist, a finger
const drops = [];
let fogT = 0, fadeT = 0, sweep = null, sweepT = 12;
function addDrop(x, y, r) {
  for (const d of drops) {
    if (d.trail) continue;
    const dx = d.x - x, dy = d.y - y;
    if (dx * dx + dy * dy < d.r * d.r) { d.r = Math.sqrt(d.r * d.r + r * r); return; }
  }
  if (drops.length < 340) drops.push({ x, y, r, run: false, go: false, slip: 0, tr: 0 });
}
function dropsStep(dt, rain) {
  const sc = Math.max(1, U / 520), rRun = 4.4 * sc;
  if (rain > 0.02) {
    let n = rain * win.w * win.h / 8000 * dt;
    while (n > 0) {
      if (Math.random() < n) { const q = Math.random(); addDrop(win.x + Math.random() * win.w, win.y + Math.random() * win.h, sc * (1.2 + 3.4 * q * q * q)); }
      n--;
    }
  }
  const wind = clamp(v / 31, 0, 1);
  let nx = -dir * wind * 2.6, ny = 1; const nl = Math.hypot(nx, ny); nx /= nl; ny /= nl;
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i];
    if (d.trail) { d.life -= dt; if (d.life < 0) drops.splice(i, 1); continue; }
    if (!d.run && d.r > rRun) d.run = true;
    if (d.run) {
      d.slip -= dt;
      if (d.slip < 0) { d.go = Math.random() < 0.72; d.slip = 0.08 + Math.random() * 0.5; }
      if (d.go) {
        const sp = (26 + (d.r - rRun) * 26) * sc * (1 + wind * 2.2), mv = sp * dt;
        d.x += nx * mv + (Math.random() - 0.5) * 0.6; d.y += ny * mv; d.tr += mv;
        if (d.tr > 11 * sc) { d.tr = 0; drops.push({ x: d.x - nx * d.r, y: d.y - ny * d.r, r: d.r * 0.3, trail: true, life: 5 }); d.r *= 0.985; }
        for (let j = drops.length - 1; j >= 0; j--) {
          const o = drops[j];
          if (o === d || o.trail && o.life > 4.2) continue;
          const dx = o.x - d.x, dy = o.y - d.y, rr = d.r + o.r * 0.5;
          if (dx * dx + dy * dy < rr * rr) { d.r = Math.min(9 * sc, Math.sqrt(d.r * d.r + o.r * o.r)); drops.splice(j, 1); if (j < i) i--; }
        }
        if (d.r < rRun * 0.8) d.run = false;
      }
      if (d.x < win.x - 10 || d.x > win.x + win.w + 10 || d.y > win.y + win.h + 10) { drops.splice(i, 1); continue; }
    } else if (rain < 0.05) { d.r -= dt * 0.22 * sc; if (d.r < 0.7) drops.splice(i, 1); }
  }
}
function glint(x, base) {
  let c = base;
  for (const l of lights) {
    const u = (x - l.x) / l.sp, w = l.I * Math.exp(-u * u);
    if (w > 0.02) c = mix(c, l.col, Math.min(1, w));
  }
  return c;
}
function drawDrops(e) {
  const sc = Math.max(1, U / 520), base = mix(e.bot, [255, 255, 255], 0.25 + 0.2 * e.d);
  for (const d of drops) {
    const g = glint(d.x, base);
    if (d.r < 2.3 * sc) {
      ctx.fillStyle = css(g, d.trail ? 0.3 * Math.min(1, d.life) : 0.42);
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 7); ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(8,10,22,0.3)'; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 7); ctx.fill();
      ctx.fillStyle = css(g, 0.62); ctx.beginPath(); ctx.arc(d.x, d.y + d.r * 0.26, d.r * 0.68, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.arc(d.x - d.r * 0.3, d.y - d.r * 0.36, d.r * 0.17, 0, 7); ctx.fill();
    }
  }
}
function fogBlob(x, y, r, a) {
  const fx = (x - win.x) / FS, fy = (y - win.y) / FS, fr = r / FS;
  const g = fctx.createRadialGradient(fx, fy, 0, fx, fy, fr);
  g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.6, `rgba(255,255,255,${a * 0.6})`); g.addColorStop(1, 'rgba(255,255,255,0)');
  fctx.globalCompositeOperation = 'source-over'; fctx.fillStyle = g; fctx.fillRect(fx - fr, fy - fr, fr * 2, fr * 2);
}
function fogWipe(x0, y0, x1, y1) {
  fctx.globalCompositeOperation = 'destination-out'; fctx.strokeStyle = 'rgba(0,0,0,0.93)';
  fctx.lineWidth = Math.max(3, U * 0.03 / FS); fctx.lineCap = 'round';
  fctx.beginPath(); fctx.moveTo((x0 - win.x) / FS, (y0 - win.y) / FS); fctx.lineTo((x1 - win.x) / FS + 0.01, (y1 - win.y) / FS); fctx.stroke();
}
function fogHere(x, y) {
  const fx = Math.floor((x - win.x) / FS), fy = Math.floor((y - win.y) / FS);
  if (fx < 0 || fy < 0 || fx >= fogC.width || fy >= fogC.height) return 0;
  return fctx.getImageData(fx, fy, 1, 1).data[3] / 255;
}
function fogStep(dt, amb) {
  fadeT += dt; fogT += dt;
  if (fadeT > 1.5) {
    fadeT = 0; fctx.globalCompositeOperation = 'destination-out'; fctx.fillStyle = 'rgba(0,0,0,0.045)'; fctx.fillRect(0, 0, fogC.width, fogC.height);
  }
  if (fogT > 0.3 && amb > 0.02) {
    fogT = 0;
    for (let j = 0; j < 3; j++) {                             // it creeps in from the edges and the bottom
      const q = Math.random(), u = Math.random();
      let x, y;
      if (q < 0.5) { x = win.x + u * win.w; y = win.y + win.h * (1 - Math.random() * Math.random() * 0.3); }
      else if (q < 0.7) { x = win.x + u * win.w; y = win.y + Math.random() * win.h * 0.06; }
      else { x = win.x + (q < 0.85 ? Math.random() * 0.09 : 1 - Math.random() * 0.09) * win.w; y = win.y + u * win.h; }
      fogBlob(x, y, U * (0.08 + 0.12 * Math.random()), 0.075 * amb);
    }
  }
}
function drawFog(e) {
  tctx.globalCompositeOperation = 'copy'; tctx.drawImage(fogC, 0, 0);
  tctx.globalCompositeOperation = 'source-in';
  tctx.fillStyle = css(mix(mix([84, 92, 124], [238, 242, 246], e.d), pulseCol, pulse * 0.45));
  tctx.fillRect(0, 0, tintC.width, tintC.height);
  ctx.globalAlpha = 0.78; ctx.imageSmoothingEnabled = true;
  ctx.drawImage(tintC, win.x, win.y, win.w, win.h);
  ctx.globalAlpha = 1;
}

// ---------- the door: trim, ledge, lock
let lockUp = true, lockA = 1;
function roundRect(x, y, w, h, r) {
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function lockPos() { return { x: W - Math.max(46, W * 0.09), y: win.y + win.h + 2 }; }
function drawFrame(e) {
  const amb = clamp(0.1 + 0.55 * e.d, 0, 1);
  let c = mix([13, 10, 12], [104, 76, 60], amb);
  c = mix(c, pulseCol, pulse * 0.16);
  ctx.fillStyle = css(c);
  ctx.beginPath(); ctx.rect(0, 0, W, H); roundRect(win.x, win.y, win.w, win.h, win.r); ctx.fill('evenodd');
  // the door top, a little lighter, with its stitching
  const ly = win.y + win.h, c2 = mix(c, [176, 140, 104], 0.16 + 0.1 * amb);
  const g = ctx.createLinearGradient(0, ly, 0, H);
  g.addColorStop(0, css(mix(c2, [255, 240, 220], 0.12))); g.addColorStop(0.16, css(c2)); g.addColorStop(1, css(mix(c2, [0, 0, 0], 0.45)));
  ctx.fillStyle = g; ctx.fillRect(0, ly + win.r * 0.0 + 6, W, H - ly);
  ctx.strokeStyle = css(mix(c2, [255, 236, 200], 0.3), 0.6); ctx.lineWidth = 1.5; ctx.setLineDash([7, 5]);
  ctx.beginPath(); ctx.moveTo(0, ly + ledge * 0.42); ctx.lineTo(W, ly + ledge * 0.42); ctx.stroke(); ctx.setLineDash([]);
  // rubber seal
  ctx.strokeStyle = css(mix([4, 4, 6], c, 0.25)); ctx.lineWidth = Math.max(4, U * 0.012);
  ctx.beginPath(); roundRect(win.x, win.y, win.w, win.h, win.r); ctx.stroke();
  ctx.strokeStyle = css(mix(c, [255, 255, 255], 0.1), 0.5); ctx.lineWidth = 1;
  ctx.beginPath(); roundRect(win.x - 3, win.y - 3, win.w + 6, win.h + 6, win.r + 3); ctx.stroke();
  // the lock pin
  const p = lockPos(), ph = 8 + 16 * lockA;
  ctx.fillStyle = css(mix(c, [0, 0, 0], 0.5)); ctx.beginPath(); ctx.ellipse(p.x, p.y + 7, 11, 4, 0, 0, 7); ctx.fill();
  const pg = ctx.createLinearGradient(p.x - 6, 0, p.x + 6, 0), pc = mix(c, [236, 232, 222], 0.3 + 0.5 * amb + pulse * 0.2);
  pg.addColorStop(0, css(mix(pc, [0, 0, 0], 0.4))); pg.addColorStop(0.4, css(pc)); pg.addColorStop(1, css(mix(pc, [0, 0, 0], 0.55)));
  ctx.fillStyle = pg; ctx.beginPath(); roundRect(p.x - 5, p.y + 7 - ph, 10, ph, 4); ctx.fill();
  ctx.beginPath(); roundRect(p.x - 7, p.y + 3 - ph, 14, 8, 4); ctx.fill();
}

// ---------- sound: nothing until the glass is touched
let AC = null, au = null;
function audioStart() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  const A = window.AudioContext || window.webkitAudioContext;
  if (!A) return;
  try { AC = new A(); } catch (err) { AC = null; return; }
  const now = AC.currentTime, master = AC.createGain(), comp = AC.createDynamicsCompressor();
  master.gain.value = 0; master.gain.linearRampToValueAtTime(0.85, now + 1.2);
  master.connect(comp); comp.connect(AC.destination);
  const len = AC.sampleRate * 2, wb = AC.createBuffer(1, len, AC.sampleRate), bb = AC.createBuffer(1, len, AC.sampleRate);
  const wd = wb.getChannelData(0), bd = bb.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; wd[i] = w; last = (last + 0.02 * w) / 1.02; bd[i] = last * 3.4; }
  const loop = (buf, type, freq, q) => {
    const n = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
    n.buffer = buf; n.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0;
    n.connect(f); f.connect(g); g.connect(master); n.start();
    return { f, g };
  };
  au = { master, wb };
  au.road = loop(bb, 'lowpass', 300, 0.3);
  au.rain = loop(wb, 'bandpass', 5200, 0.4);
  au.roof = loop(bb, 'bandpass', 700, 0.6);
  au.lorry = loop(bb, 'bandpass', 240, 0.8);
  au.breath = loop(wb, 'bandpass', 1300, 0.9);
  const ef = AC.createBiquadFilter(), eg = AC.createGain(), o1 = AC.createOscillator(), o2 = AC.createOscillator();
  ef.type = 'lowpass'; ef.frequency.value = 170; eg.gain.value = 0; o1.type = o2.type = 'sawtooth';
  o1.connect(ef); o2.connect(ef); ef.connect(eg); eg.connect(master); o1.start(); o2.start();
  au.eng = { o1, o2, g: eg };
  const so = AC.createOscillator(), sg = AC.createGain(), lfo = AC.createOscillator(), lg = AC.createGain();
  so.type = 'sine'; so.frequency.value = 1900; sg.gain.value = 0; lfo.frequency.value = 31; lg.gain.value = 130;
  lfo.connect(lg); lg.connect(so.frequency); so.connect(sg); sg.connect(master); so.start(); lfo.start();
  au.sq = { o: so, g: sg };
}
function burst(freq, q, dur, gain, when, type) {
  if (!AC) return;
  const n = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(), t0 = AC.currentTime + (when || 0);
  n.buffer = au.wb; f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(gain, t0); g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);
  n.connect(f); f.connect(g); g.connect(au.master); n.start(t0, Math.random() * 1.5, dur + 0.02);
  return f;
}
function thump(f0, f1, dur, gain, when) {
  if (!AC) return;
  const o = AC.createOscillator(), g = AC.createGain(), t0 = AC.currentTime + (when || 0);
  o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  g.gain.setValueAtTime(gain, t0); g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);
  o.connect(g); g.connect(au.master); o.start(t0); o.stop(t0 + dur + 0.02);
}
let jointI = 0, wipeT = 0, indT = 0, indN = 0, tickT = 3, squeak = 0, breathing = false, gravT = 0;
function audioStep(dt, rain) {
  if (!AC || !au) return;
  const now = AC.currentTime, sp = v / 31, set = (p, x, tc) => p.setTargetAtTime(x, now, tc || 0.15);
  set(au.road.g.gain, (0.05 + 0.5 * sp) * (v > 0.2 ? 1 : 0.0), 0.3); set(au.road.f.frequency, 160 + 700 * sp, 0.3);
  set(au.eng.g.gain, arrived ? 0 : 0.05 + 0.03 * sp, arrived ? 0.25 : 0.2);
  const ef = arrived ? 24 : 40 + v * 1.5;
  set(au.eng.o1.frequency, ef, 0.3); set(au.eng.o2.frequency, ef * 1.503, 0.3);
  set(au.rain.g.gain, rain * 0.075, 0.4); set(au.roof.g.gain, rain * 0.22, 0.4);
  let lg = 0; for (const L of lorries) { const c = L.x + L.len / 2 - (win.x + win.w / 2); lg = Math.max(lg, Math.exp(-Math.pow(c / (win.w * 0.7), 2))); }
  set(au.lorry.g.gain, lg * 0.5, 0.25);
  set(au.breath.g.gain, breathing ? 0.05 : 0, 0.08);
  set(au.sq.g.gain, Math.min(0.03, squeak * 0.03), 0.03); set(au.sq.o.frequency, 1700 + squeak * 500, 0.05);
  squeak *= Math.pow(0.001, dt);
  // expansion joints on the motorway: ba-dum
  const ji = Math.floor(s / 23);
  if (ji !== jointI) { jointI = ji; if (zoneAt(s) === 'm' && v > 18) { thump(74, 44, 0.07, 0.3, 0); thump(70, 42, 0.07, 0.24, 2.7 / v); } }
  if (rain > 0.15) {
    wipeT -= dt;
    if (wipeT < 0) { wipeT = 1.25; const f = burst(380, 1.2, 0.34, 0.06 * rain, 0); if (f) f.frequency.linearRampToValueAtTime(900, now + 0.3); thump(110, 70, 0.05, 0.1 * rain, 0.34); }
    if (Math.random() < rain * 9 * dt) burst(2600 + Math.random() * 2500, 2, 0.025, 0.03, 0, 'highpass');
  }
  const ind = (s > 3440 && s < 3560) || (s > 5290 && s < END - 4);
  if (ind) { indT -= dt; if (indT < 0) { indT = 0.37; indN++; burst(indN % 2 ? 2300 : 1750, 6, 0.018, 0.09, 0); } }
  if (s > 5352 && v > 0.3) { gravT -= dt; if (gravT < 0) { gravT = 0.02 + 0.5 / (4 + v * 6) * Math.random() * 2; burst(1500 + Math.random() * 2600, 1.5, 0.05, 0.05, 0); } }
  if (arrived && arrivedT > 3 && arrivedT < 70) { tickT -= dt; if (tickT < 0) { tickT = 1.5 + Math.random() * 5; burst(3400, 9, 0.012, 0.035, 0); } }
}
function onArrive() {
  try { localStorage.setItem('l35-trips', String(SEED)); } catch (e) { /* no storage */ }
  if (AC) for (let i = 0; i < 6; i++) burst(1500 + i * 90, 4, 0.02, 0.08, 0.5 + i * 0.05);
}

// ---------- hands
const ptrs = new Map();
function pt(ev) { return { x: ev.clientX, y: ev.clientY }; }
cv.addEventListener('pointerdown', ev => {
  ev.preventDefault();
  audioStart();
  const p = pt(ev), lp = lockPos();
  if (Math.abs(p.x - lp.x) < 26 && Math.abs(p.y - (lp.y - 6)) < 30) {
    lockUp = !lockUp;
    if (AC) { thump(150, 80, 0.06, 0.3, 0); burst(2200, 3, 0.02, 0.07, 0); }
    return;
  }
  try { cv.setPointerCapture(ev.pointerId); } catch (e) { /* fine */ }
  ptrs.set(ev.pointerId, { x: p.x, y: p.y, x0: p.x, y0: p.y, t0: t, moved: false });
  userT = t; autoHold = 0;
  jumpPress();
});
cv.addEventListener('pointermove', ev => {
  const q = ptrs.get(ev.pointerId);
  if (!q) return;
  const p = pt(ev);
  if (!q.moved && Math.hypot(p.x - q.x0, p.y - q.y0) > 8) { q.moved = true; jumpRelease(); }
  if (q.moved) {
    const d = Math.hypot(p.x - q.x, p.y - q.y);
    if (d > 0.5) {
      if (fogHere(p.x, p.y) > 0.16) squeak = Math.min(1, squeak + d / 40);
      fogWipe(q.x, q.y, p.x, p.y);
      for (const o of drops) {                                // a finger gathers the drops and sets them running
        if (o.trail) continue;
        if (Math.hypot(o.x - p.x, o.y - p.y) < U * 0.025 + o.r) { o.r = Math.max(o.r, 4.6 * Math.max(1, U / 520)); o.run = true; o.go = true; o.slip = 0.4; }
      }
    }
    userT = t;
  }
  q.x = p.x; q.y = p.y;
});
function up(ev) { if (ptrs.delete(ev.pointerId) && !ptrs.size) jumpRelease(); }
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', up);
cv.addEventListener('contextmenu', ev => ev.preventDefault());
let keyBreath = false;
addEventListener('keydown', ev => {
  if (ev.repeat) { if (ev.key === ' ') ev.preventDefault(); return; }
  if (ev.key === ' ' || ev.key === 'ArrowUp' || ev.key === 'Enter') { ev.preventDefault(); audioStart(); userT = t; autoHold = 0; jumpPress(); }
  else if (ev.key === 'b' || ev.key === 'B') { audioStart(); keyBreath = true; }
  else if (ev.key === 'l' || ev.key === 'L') { lockUp = !lockUp; }
});
addEventListener('keyup', ev => {
  if (ev.key === ' ' || ev.key === 'ArrowUp' || ev.key === 'Enter') jumpRelease();
  else if (ev.key === 'b' || ev.key === 'B') keyBreath = false;
});
document.addEventListener('visibilitychange', () => { if (AC) { if (document.hidden) AC.suspend(); else AC.resume(); } });
addEventListener('resize', resize);

// ---------- the drive
function drive(dt) {
  let tgt;
  if (s < 1000) tgt = 16 + 2 * Math.sin(s / 90);
  else if (s < 3470) tgt = 31;
  else if (s < 4200) tgt = 9;
  else tgt = 15 + 1.5 * Math.sin(s / 70);
  if (light !== 'green' && s < STOP) tgt = Math.min(tgt, Math.sqrt(3.6 * Math.max(0, STOP - s)) + 0.35);
  tgt = Math.min(tgt, Math.sqrt(2.2 * Math.max(0, END - s)) + 0.35);
  if (RM.matches) tgt *= 0.55;
  const a = tgt > v ? 2.4 : 3.8;
  v += clamp(tgt - v, -a * dt, a * dt);
  if (light !== 'green' && STOP - s < 0.4) { v = 0; waitT += dt; if (waitT > 8) light = 'redamber'; if (waitT > 9.2) light = 'green'; }
  if (END - s < 0.4) { v = 0; if (!arrived) { arrived = true; onArrive(); } arrivedT += dt; }
  s += v * dt;
}

let prevT = 0;
function frame(ms) {
  requestAnimationFrame(frame);
  const dt = clamp((ms - prevT) / 1000, 0, 0.05); prevT = ms; t += dt;
  drive(dt);
  const p = s / END, e = envAt(p), rain = rainAt(s);
  const tw = sstep(3530, 3620, s) * (1 - sstep(4170, 4240, s));
  const bend = (fbm(s / 260, 77) - 0.5) * 2 * (0.07 + 0.17 * sstep(4200, 4500, s)) - 0.36 * sstep(5290, END, s);
  hs = bend * win.w * (RM.matches ? 0.3 : 1);
  lorryStep(dt); runnerStep(dt);
  lockA += clamp((lockUp ? 1 : 0) - lockA, -dt * 9, dt * 9);

  // breath
  breathing = false;
  for (const q of ptrs.values()) if (!q.moved && t - q.t0 > 0.5) { breathing = true; fogBlob(q.x, q.y - U * 0.02, U * (0.07 + 0.1 * Math.min(1, (t - q.t0 - 0.5) / 2.5)), 0.07); userT = t; }
  if (keyBreath) { breathing = true; fogBlob(win.x + win.w * 0.6, win.y + win.h * 0.4, U * 0.16, 0.06); }
  fogStep(dt, Math.max(rain * 0.9, sstep(4400, 5000, s) * 0.4));
  dropsStep(dt, rain);

  // oncoming headlights on the dark road
  if (!RM.matches && (zoneAt(s) === 'n' || zoneAt(s) === 't') && v > 4) {
    sweepT -= dt;
    if (sweepT < 0 && !sweep) { sweepT = 9 + Math.random() * 12; sweep = 0; if (AC) { const f = burst(1300, 0.7, 0.7, 0.09, 0); if (f) f.frequency.exponentialRampToValueAtTime(380, AC.currentTime + 0.6); } }
  }
  if (sweep !== null) { sweep += dt / 0.8; if (sweep > 1) sweep = null; }

  lights = [];
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.save(); ctx.beginPath(); ctx.rect(win.x, win.y, win.w, win.h); ctx.clip();
  if (dir < 0) { ctx.translate(W, 0); ctx.scale(-1, 1); }
  drawSky(e, rain);
  ridge(0.02, 11, 0.05, 0.13, 1.1, 0, css(mix(e.land, e.bot, 0.74)));
  midLayer(e);
  hedgeLine(e, 0.10, 0.0, 0.5, 110, 0.3);
  hedgeLine(e, 0.16, 0.3, 0.75, 120, 0.62);
  hedgeLine(e, 0.26, 0.62, 1.1, 130, 1.1);
  roadside(e);
  const above = R.onL || R.y > U * 0.4;
  if (above) for (const L of lorries) drawLorry(L, e);
  verge(e, tw);
  drawRunner();
  if (!above) for (const L of lorries) drawLorry(L, e);
  if (sweep !== null) addLight(win.x + win.w * (1.2 - 1.5 * sweep), [255, 244, 214], 0.9 * Math.sin(sweep * Math.PI), win.w * 0.3);
  ctx.restore();

  // how much lamplight is in the car just now
  let pu = 0, pc = [0, 0, 0];
  for (const l of lights) { const u = (l.x - W / 2) / (W * 0.45), w = l.I * Math.exp(-u * u); pu += w; pc = [pc[0] + l.col[0] * w, pc[1] + l.col[1] * w, pc[2] + l.col[2] * w]; }
  if (pu > 0.001) pulseCol = [pc[0] / pu, pc[1] / pu, pc[2] / pu];
  pulse += (Math.min(1, pu) - pulse) * Math.min(1, dt * 6);

  ctx.save(); ctx.beginPath(); ctx.rect(win.x, win.y, win.w, win.h); ctx.clip();
  if (sweep !== null) {
    const x = win.x + win.w * (dir < 0 ? -0.2 + 1.5 * sweep : 1.2 - 1.5 * sweep), a = 0.16 * Math.sin(sweep * Math.PI);
    const g = ctx.createLinearGradient(x - win.w * 0.35, 0, x + win.w * 0.35, 0);
    g.addColorStop(0, 'rgba(255,244,214,0)'); g.addColorStop(0.5, `rgba(255,244,214,${a})`); g.addColorStop(1, 'rgba(255,244,214,0)');
    ctx.fillStyle = g; ctx.fillRect(win.x, win.y, win.w, win.h);
  }
  drawFog(e);
  drawDrops(e);
  const sh = ctx.createLinearGradient(win.x, win.y, win.x + win.w * 0.6, win.y + win.h);
  sh.addColorStop(0.1, 'rgba(255,255,255,0)'); sh.addColorStop(0.2, 'rgba(255,255,255,0.045)'); sh.addColorStop(0.27, 'rgba(255,255,255,0)');
  sh.addColorStop(0.33, 'rgba(255,255,255,0.03)'); sh.addColorStop(0.36, 'rgba(255,255,255,0)');
  ctx.fillStyle = sh; ctx.fillRect(win.x, win.y, win.w, win.h);
  ctx.restore();
  drawFrame(e);
  audioStep(dt, rain);
}

resize();
requestAnimationFrame(ms => { prevT = ms; requestAnimationFrame(frame); });
})();
