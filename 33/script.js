// Somebody is up.
// A house in section and, under it, everything that keeps it working, drawn
// as one long descent in which depth stands for distance from the kitchen.
// Nothing is data: the house, the works and every person are invented.
(() => {
'use strict';

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
const world = document.getElementById('world');
const live = document.getElementById('live');
const RM = matchMedia('(prefers-reduced-motion: reduce)');

const W = 360, GROUND = 420, CX = 106, CW = 244, CH = 100, PITCH = 350, FIRST = 560;
const FACE = '"Century Schoolbook", "New Century Schoolbook", "Century Schoolbook L", "Bookman Old Style", Bookman, "URW Bookman", Cambria, Georgia, serif';

const U = {
  w: { x: 42, hx: 120, jy: 440, off: 20, col: '#4a9bea', v: 240, flow: -1 },
  s: { x: 53, hx: 150, jy: 450, off: 34, col: '#93a044', v: 45, flow: 1 },
  e: { x: 64, hx: 180, jy: 460, off: 48, col: '#ee4a35', v: 2600, flow: -1 },
  g: { x: 75, hx: 210, jy: 470, off: 62, col: '#f4c83a', v: 170, flow: -1 },
  d: { x: 86, hx: 240, jy: 480, off: 76, col: '#c48cf0', v: 1100, flow: 1 },
};

const CAUSE = {
  tap: 'you ran the tap', kettle: 'you put the kettle on', on: 'you switched the light on',
  off: 'you switched the light off', flush: 'you flushed', heat: 'you turned the heating up',
  router: 'you asked for another page', load: 'you opened this page', fridge: 'your fridge cut in, unasked',
};

const ST = [
  { id: 'cab', lanes: 'd', on: 'd', place: 'Green cabinet, end of your street', far: '300 m',
    who: 'Kwame', staff: 'nobody; Kwame, one wet Tuesday',
    idle: 'Nobody is in here. Kwame was, kneeling on a bin bag in the rain, and closed it properly afterwards.',
    re: '{ago}, when {cause}, it went through here faster than you can think the word cabinet. Kwame’s joint held.' },
  { id: 'sub', lanes: 'e', on: 'e', place: 'Substation behind the garages', far: '600 m',
    who: 'Farah', staff: 'nobody; Farah, monthly',
    idle: 'It hums. Once a month Farah unlocks it, looks, writes down that it is humming, and locks it again.',
    re: '{ago}, when {cause}, it hummed a very little differently. That was you. Farah will not be told.' },
  { id: 'pump', lanes: 'se', on: 's', place: 'Sewage pumping station, under a lid in the park', far: '1.1 km',
    who: 'Tomasz', staff: 'nobody; Tomasz, on call',
    idle: () => night() ? 'Nobody is here either. Tomasz is on call, asleep across town with the phone face up beside the bed.'
      : 'Nobody is here either. Tomasz is on call, in a van somewhere, with a flask and the phone on the dashboard.',
    re: '{ago} what you sent got here, at walking pace, and a pump lifted it over the hill without anybody being disturbed.',
    alarm: 'That is four in a minute. A float switch has tripped and Tomasz’s phone is going. Boots are being found. Please stop.' },
  { id: 'treat', lanes: 'wed', on: 'w', place: 'Water treatment works', far: '9 km',
    names: ['Ines', 'Callum', 'Rosa'],
    idle: '{n} is watching the chlorine. It is fine. It has been fine all shift, which is what the watching is for.',
    re: '{ago}, when {cause}, a pump here turned a fraction faster. On {n}’s screen a line moved by its own width.' },
  { id: 'sew', lanes: 'se', on: 's', place: 'Sewage works, downwind of everything', far: '14 km',
    names: ['Bao', 'Shirley', 'Dev'],
    idle: '{n} keeps some billions of bacteria fed and breathing. They do the work. {n} does the worrying.',
    re: '{ago} yours arrived, mixed in with everyone’s, and nobody could have said which was which. By tomorrow night it will be river.' },
  { id: 'gas', lanes: 'gd', on: 'g', place: 'Gas pressure station, in a fenced compound', far: '22 km',
    names: ['Mercy', 'Stuart', 'Anjali'],
    idle: '{n} has a screen of pressures and a kettle. Most shifts the kettle is the busier of the two.',
    re: '{ago}, when {cause}, the pressure here fell by less than a breath and a valve the size of a door eased open. {n} watched it do so.' },
  { id: 'res', lanes: 'w', on: 'w', place: 'The reservoir', far: '60 km',
    who: 'Aled', staff: 'Aled, and the dog',
    idle: 'Aled walks the dam on Monday mornings with the dog, looking for wet where it should be dry. There has been none for years, because of the Mondays.',
    re: '{ago}, when {cause}, the level dropped by nothing a ruler could find. What reached you fell on these hills as rain some time around {month}.' },
  { id: 'ctrl', lanes: 'ed', on: 'e', place: 'Grid control room', far: '140 km',
    names: ['Seun', 'Hannah', 'Piotr'],
    idle: '{n} keeps one needle still. Every second, what is made has to equal what is used, exactly. There is nowhere to put any spare.',
    re: '{ago}, when {cause}, the needle moved by less than its own shadow. {n} had bought the power for it yesterday, guessing that you would.' },
  { id: 'power', lanes: 'eg', on: 'e', place: 'Power station, turbine hall', far: '210 km',
    names: ['Gwen', 'Arjun', 'Leila'],
    idle: 'A steel shaft as long as a bus, turning in step with every other one in the country. {n} can tell through the floor whether it is happy.',
    re: '{ago}, when {cause}: none of it was waiting for you in a store. It was made here after you asked, and reached you before you could have noticed a wait.' },
  { id: 'data', lanes: 'd', on: 'd', place: 'Data centre', far: '400 km',
    names: ['Yusuf', 'Mina', 'Carl'],
    idle: 'A hall of forty thousand small green lights. {n} walks the rows looking for the one that has gone amber.',
    re: '{ago}, when {cause}, the request came in, was answered and left inside one blink. {n} did not see it. Nobody ever sees one. That is what going well looks like.' },
  { id: 'plat', lanes: 'g', on: 'g', place: 'Gas platform, out of sight of land', far: '600 km',
    who: 'Ruth', staff: 'Ruth, week two of three',
    idle: 'Out of every window, in every direction, the same sea. The gas goes ashore without saying who it is for.',
    re: '{ago}, when {cause}, a little more was wanted ashore. What answered you left here about a day ago. Ruth sent it on trust.' },
];
ST.forEach((s, i) => { s.y = FIRST + i * PITCH; s.kick = 0; s.last = null; s.reached = false; s.i = i; });
const byId = Object.fromEntries(ST.map((s) => [s.id, s]));
const END = { w: byId.res, s: byId.sew, e: byId.power, g: byId.plat, d: byId.data };
const LINE = ST[ST.length - 1].y + PITCH + 10;
const H = LINE + 260;
const TOTAL = ST.length + 1; // and the bins

// ---------- time ----------
const hour = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
const night = () => { const h = hour(); return h >= 22 || h < 7; };
const shift = () => { const h = hour(); return h >= 6 && h < 14 ? 0 : h >= 14 && h < 22 ? 1 : 2; };
const SHIFT = [['early shift', '14:00'], ['late shift', '22:00'], ['night shift', '06:00']];
const clock = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const rainMonth = () => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 3); return d.toLocaleDateString('en', { month: 'long' }); };
const NUM = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
const ago = (t) => {
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 3) return 'Just now';
  if (s < 60) return s + ' seconds ago';
  const m = Math.floor(s / 60);
  return m === 1 ? 'A minute ago' : m + ' minutes ago';
};
const nameOf = (s) => s.who || s.names[shift()];

// ---------- state ----------
let S = 1, ox = 0, vw = 0, vh = 0, dpr = 1, now = 0, count = 0, touched = false;
const pulses = [];
const fx = { tap: 0, kettle: 0, heat: 0, flush: 0, router: 0, fridge: 0, bin: 0, light: false, binSeen: false };
const flushes = [];
let alarmUntil = 0, latest = null;

const hash = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const say = (t) => { live.textContent = t; };

// ---------- lines ----------
const laneDist = (u, y) => (U[u].jy - GROUND) + (U[u].hx - U[u].x) + (y - U[u].jy);
const posAt = (u, d) => {
  const L = U[u], a = L.jy - GROUND, b = L.hx - L.x;
  if (d <= a) return [L.hx, GROUND + Math.max(0, d)];
  if (d <= a + b) return [L.hx - (d - a), L.jy];
  return [L.x, L.jy + (d - a - b)];
};
for (const u in U) {
  U[u].end = END[u].y + U[u].off;
  U[u].len = laneDist(u, U[u].end);
  U[u].stops = ST.filter((s) => s.on.includes(u)).map((s) => ({ d: laneDist(u, s.y + U[u].off), st: s }));
}

function launch(u, cause, opt = {}) {
  if (pulses.length > 70) return;
  pulses.push({ u, cause, d: opt.from ? laneDist(u, opt.from.y + U[u].off) + 1 : 0, dir: opt.up ? -1 : 1, quiet: !!opt.quiet });
}

function hit(st, u, p) {
  st.last = { cause: p.cause, t: Date.now() };
  st.kick = 1;
  if (!st.reached) {
    st.reached = true; count++; latest = { st, t: now };
    say(nameOf(st) + ', ' + st.place.toLowerCase() + '. ' + count + ' so far.');
  }
  if (st.id === 'pump') {
    launch('e', p.cause, { from: st });
    if (p.cause === 'flush') {
      const t = Date.now(); flushes.push(t);
      while (flushes.length && t - flushes[0] > 60000) flushes.shift();
      if (flushes.length >= 4) { alarmUntil = now + 45; flushes.length = 0; say(st.alarm); }
    }
  }
  if (st.id === 'treat') { launch('e', p.cause, { from: st }); launch('d', p.cause, { from: st, quiet: true }); }
  if (st.id === 'sew') launch('e', p.cause, { from: st });
  if (st.id === 'gas') launch('d', p.cause, { from: st, quiet: true });
  if (st.id === 'data') launch('e', p.cause, { from: byId.sub });
  if (st.id === 'power') { launch('g', p.cause, { from: st }); launch('e', p.cause, { from: st, up: true, quiet: true }); }
}

function step(dt) {
  for (let i = pulses.length - 1; i >= 0; i--) {
    const p = pulses[i], L = U[p.u], d0 = p.d;
    p.d += p.dir * L.v * dt;
    if (!p.quiet && p.dir > 0) for (const s of L.stops) if (s.d > d0 && s.d <= p.d) hit(s.st, p.u, p);
    if (p.d > L.len + (p.u === 'e' ? 260 : 20) || p.d < -20) pulses.splice(i, 1);
  }
  for (const s of ST) s.kick *= Math.exp(-dt / 2.6);
}

// ---------- the house ----------
const ACT = {
  tap() { if (now < fx.tap) return; fx.tap = now + 3.5; launch('w', 'tap'); launch('s', 'tap'); },
  kettle() { if (now < fx.kettle) return; fx.kettle = now + 14; launch('e', 'kettle'); },
  heat() { if (now < fx.heat) return; fx.heat = now + 12; launch('g', 'heat'); },
  flush() { if (now < fx.flush) return; fx.flush = now + 2.2; launch('s', 'flush'); launch('w', 'flush'); },
  light() { fx.light = !fx.light; launch('e', fx.light ? 'on' : 'off'); },
  router() { if (now < fx.router) return; fx.router = now + 0.7; launch('d', 'router'); },
  bin() { fx.bin = now + 14; if (!fx.binSeen) { fx.binSeen = true; count++; } say(binText()); },
};
const BTN = [
  ['tap', 'Kitchen tap', 74, 352, 42, 62], ['kettle', 'Kettle', 118, 352, 40, 62],
  ['heat', 'Heating', 204, 326, 46, 86], ['router', 'Router', 252, 356, 40, 58],
  ['flush', 'Toilet', 70, 252, 46, 58], ['light', 'Bedroom light switch', 154, 226, 92, 62],
  ['bin', 'Bin', 302, 376, 40, 46],
];
const buttons = BTN.map(([k, label, x, y, w, h]) => {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = label; b.setAttribute('aria-label', label);
  b.addEventListener('click', () => { touched = true; ACT[k](); });
  world.appendChild(b);
  return { b, x, y, w, h };
});

function binText() {
  const day = new Date().getDay(), h = hour();
  const when = day === 4 ? (h < 6.7 ? 'Bins: this morning' : 'Bins: went this morning') : day === 3 ? 'Bins: tomorrow' : 'Bins: Thursday';
  return when + ', twenty to seven. Kofi and two others, the whole street in nine minutes. ' + (day === 4 && h >= 6.7 ? 'You were asleep.' : 'You will be asleep.');
}

// ---------- drawing helpers ----------
const R = (x, y, w, h, f) => { ctx.fillStyle = f; ctx.fillRect(x, y, w, h); };
const C = (x, y, r, f) => { ctx.fillStyle = f; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); };
const Ln = (pts, col, w) => {
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.stroke();
};
const P = (pts, f) => {
  ctx.fillStyle = f; ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); ctx.fill();
};
const RR = (x, y, w, h, r, f) => {
  ctx.fillStyle = f; ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); ctx.fill();
};
const wob = (f, ph = 0) => RM.matches ? 0 : Math.sin(now * f + ph);

function skyCols() {
  const h = hour();
  if (h >= 21 || h < 5) return ['#16142f', '#3b2f63', true];
  if (h < 8) return ['#4d4a86', '#f3b08a', true];
  if (h >= 17) return ['#3f3d7a', '#ee9a78', true];
  return ['#86bfe6', '#dcecf0', false];
}
function sky(x, y, w, h) {
  const [a, b] = skyCols(), g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, a); g.addColorStop(1, b); R(x, y, w, h, g);
}

const SKIN = ['#8a5a3c', '#c99672', '#5f3d2a', '#e0b08c', '#a87250'];
function person(x, y, o = {}) {
  const s = o.s || 1, a = o.act || 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (o.flip ? -1 : 1), s); ctx.lineCap = 'round';
  const skin = SKIN[o.k || 0], col = o.col || '#35506b';
  if (o.seat) {
    Ln([0, -9, 8, -9, 8, 0], '#262630', 3.6);
    RR(-4.5, -24, 9, 16, 3, col); C(1, -29, 4.4, skin);
    Ln([0, -19, 8 + 2 * a, -14 - 5 * a], skin, 2.4);
    if (o.hat) { ctx.fillStyle = o.hat; ctx.beginPath(); ctx.arc(1, -30, 4.8, Math.PI, 0); ctx.fill(); }
  } else {
    const st = o.walk ? wob(6) * 2.5 : 0;
    Ln([-1.5, -11, -2.5 - st, 0], '#262630', 3.4); Ln([1.5, -11, 2.5 + st, 0], '#262630', 3.4);
    RR(-4.5, -26, 9, 16, 3, col); C(0, -31, 4.4, skin);
    Ln([1, -21, 7, -14 - 9 * a], skin, 2.4);
    if (o.hat) { ctx.fillStyle = o.hat; ctx.beginPath(); ctx.arc(0, -32, 4.8, Math.PI, 0); ctx.fill(); R(-5.5, -32.4, 12, 1.4, o.hat); }
  }
  ctx.restore();
}
function dial(x, y, r, v, face = '#f4efe2') {
  C(x, y, r + 1.5, '#1c1a1e'); C(x, y, r, face);
  ctx.strokeStyle = '#8b8377'; ctx.lineWidth = 0.7;
  for (let i = -3; i <= 3; i++) { const a = -1.5708 + i * 0.33; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78); ctx.lineTo(x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95); ctx.stroke(); }
  const a = -1.5708 + v; ctx.lineCap = 'round';
  Ln([x, y, x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82], '#c5281c', 1.3); C(x, y, 1.4, '#1c1a1e');
}

// ---------- text ----------
const wrapCache = new Map();
function wrap(text, font, maxW) {
  const key = font + '|' + maxW + '|' + text;
  let out = wrapCache.get(key);
  if (out) return out;
  if (wrapCache.size > 500) wrapCache.clear();
  ctx.font = font; out = []; let line = '';
  for (const word of text.split(' ')) {
    const t = line ? line + ' ' + word : word;
    if (line && ctx.measureText(t).width > maxW) { out.push(line); line = word; } else line = t;
  }
  if (line) out.push(line);
  wrapCache.set(key, out);
  return out;
}
const F = (px, style = '') => `${style} ${px}px ${FACE}`.trim();

// ---------- scenes ----------
const SCENE = {
  cab(s, x, y, k) {
    sky(x, y, CW, CH); R(x, y + 46, CW, 34, '#8c5644');
    ctx.strokeStyle = 'rgba(40,20,14,.35)'; ctx.lineWidth = 0.6;
    for (let j = 0; j < 5; j++) Ln([x, y + 52 + j * 6, x + CW, y + 52 + j * 6], 'rgba(40,20,14,.35)', 0.6);
    R(x, y + 80, CW, 20, '#8f8c88'); R(x, y + 80, CW, 2, '#b8b5ae');
    Ln([x + 40, y + 80, x + 40, y + 14, x + 54, y + 10], '#2b2b30', 2.2); C(x + 55, y + 11, 3, skyCols()[2] ? '#ffe9a6' : '#d9d9d0');
    RR(x + 118, y + 44, 52, 38, 2, '#2f6d4c'); R(x + 143.5, y + 46, 1, 34, '#1f4a33');
    for (let j = 0; j < 4; j++) { R(x + 123, y + 50 + j * 4, 16, 1.2, '#1f4a33'); R(x + 149, y + 50 + j * 4, 16, 1.2, '#1f4a33'); }
    for (let j = 0; j < 6; j++) C(x + 124 + j * 2.6, y + 70, 0.9, `rgba(170,255,190,${0.15 + 0.85 * k * (0.5 + 0.5 * hash(j + Math.floor(now * 6)))})`);
    ctx.fillStyle = 'rgba(190,210,230,.35)'; ctx.beginPath(); ctx.ellipse(x + 206, y + 91, 16, 2.6, 0, 0, 6.3); ctx.fill();
  },
  sub(s, x, y, k) {
    R(x, y, CW, CH, '#4f423f');
    for (let j = 0; j < 9; j++) Ln([x, y + 6 + j * 9, x + CW, y + 6 + j * 9], 'rgba(0,0,0,.18)', 0.6);
    R(x, y + 84, CW, 16, '#77736c');
    const tx = x + 92, ty = y + 40;
    R(tx, ty, 74, 44, '#9aa5a8'); R(tx, ty, 74, 5, '#b9c3c5');
    for (let j = 0; j < 11; j++) R(tx + 5 + j * 6, ty + 9, 2.4, 31, '#77858a');
    for (let j = 0; j < 3; j++) {
      const ix = tx + 16 + j * 21;
      for (let m = 0; m < 4; m++) RR(ix - 4 + m * 0.5, ty - 5 - m * 4.4, 8 - m, 3.4, 1.5, '#8a4a36');
      Ln([ix, ty - 20, ix, y], '#201c1c', 1);
    }
    P([x + 196, y + 46, x + 208, y + 68, x + 184, y + 68], '#f1c232'); P([x + 197, y + 54, x + 193, y + 61, x + 197, y + 61, x + 195, y + 66, x + 200, y + 59, x + 196.5, y + 59], '#1d1a16');
    ctx.lineWidth = 1;
    for (let j = 1; j <= 3; j++) {
      ctx.strokeStyle = `rgba(255,220,160,${(0.08 + 0.5 * k) * (1 - j / 4)})`;
      ctx.beginPath(); ctx.arc(tx + 37, ty + 22, 46 + j * 9 + wob(9, j) * 1.2, -0.5, 0.5); ctx.stroke();
      ctx.beginPath(); ctx.arc(tx + 37, ty + 22, 46 + j * 9 + wob(9, j) * 1.2, Math.PI - 0.5, Math.PI + 0.5); ctx.stroke();
    }
  },
  pump(s, x, y, k) {
    const al = now < alarmUntil;
    R(x, y, 112, CH, '#353c40'); R(x, y, 112, 12, '#4c7a3c'); R(x + 40, y + 9, 30, 3.5, '#2a2a2c');
    const lv = 22 + 12 * k + (al ? 14 : 0);
    R(x + 8, y + CH - lv, 96, lv, '#6d6a3a'); R(x + 8, y + CH - lv, 96, 1.5, '#9a9560');
    R(x + 46, y + 62, 18, 30, '#c2562c'); R(x + 53, y + 12, 4, 50, '#8d9396'); R(x + 53, y + 24, 59, 4, '#8d9396');
    C(x + 96, y + 30, 2.2, al ? `rgba(255,170,40,${0.6 + 0.4 * wob(3)})` : '#3f5a3f');
    const bx = x + 116;
    if (night()) {
      R(bx, y, CW - 116, CH, '#272541'); R(bx, y + 84, CW - 116, 16, '#3c3552');
      R(bx + 14, y + 16, 26, 30, '#3b3f6e'); Ln([bx + 27, y + 16, bx + 27, y + 46], '#272541', 1);
      R(bx + 30, y + 66, 86, 6, '#584a3c'); R(bx + 30, y + 72, 4, 12, '#584a3c'); R(bx + 112, y + 72, 4, 12, '#584a3c');
      R(bx + 108, y + 50, 8, 22, '#584a3c');
      if (al) { person(bx + 70, y + 66, { seat: true, col: '#7f8bb5', k: 3, act: 1 }); RR(bx + 30, y + 60, 34, 8, 3, '#7667a6'); }
      else { RR(bx + 34, y + 56, 62, 11, 5, '#7667a6'); RR(bx + 92, y + 58, 14, 7, 3, '#e6e2ee'); C(bx + 98, y + 57, 4, SKIN[3]); }
      R(bx + 8, y + 62, 16, 22, '#4b3f36');
      const ph = al ? 0.65 + 0.35 * wob(3.2) : 0.25;
      R(bx + 11, y + 59.5, 9, 2.5, `rgba(${al ? '255,190,90' : '170,200,255'},${ph})`);
      if (al) { ctx.fillStyle = `rgba(255,190,90,${0.12 * ph})`; ctx.beginPath(); ctx.arc(bx + 15, y + 58, 26, 0, 6.3); ctx.fill(); }
    } else {
      sky(bx, y, CW - 116, CH); R(bx, y + 82, CW - 116, 18, '#6f6c69');
      RR(bx + 34, y + 44, 74, 34, 4, '#eeeae0'); R(bx + 84, y + 49, 19, 13, '#7fa7bd'); R(bx + 34, y + 64, 74, 4, '#e08a2c');
      C(bx + 50, y + 80, 6.5, '#222'); C(bx + 94, y + 80, 6.5, '#222'); C(bx + 50, y + 80, 2.5, '#999'); C(bx + 94, y + 80, 2.5, '#999');
      person(bx + 18, y + 86, { col: '#e08a2c', k: 3, act: al ? 1 : 0.35, walk: al });
      if (!al) R(bx + 24, y + 68, 3, 5, '#c33');
    }
    R(x + 112, y, 4, CH, '#1d1714');
  },
  treat(s, x, y, k) {
    R(x, y, CW, CH, '#dde6df'); R(x, y + 82, CW, 18, '#9fb0a8');
    R(x + 12, y + 14, 92, 46, '#9cc7e0');
    for (let j = 0; j < 2; j++) { R(x + 18 + j * 44, y + 38, 36, 22, '#8b9296'); R(x + 20 + j * 44, y + 41, 32, 19, '#3f86b8'); R(x + 20 + j * 44, y + 41, 32, 1.4, '#a6d5ef'); }
    ctx.strokeStyle = '#f5f8f6'; ctx.lineWidth = 2; ctx.strokeRect(x + 12, y + 14, 92, 46); Ln([x + 58, y + 14, x + 58, y + 60], '#f5f8f6', 2);
    R(x + 128, y + 64, 104, 4, '#6d5a48'); R(x + 132, y + 68, 3, 14, '#6d5a48'); R(x + 225, y + 68, 3, 14, '#6d5a48');
    for (let j = 0; j < 3; j++) {
      const sx = x + 150 + j * 27; R(sx, y + 40, 24, 18, '#20262b'); R(sx + 10.5, y + 58, 3, 6, '#20262b');
      ctx.strokeStyle = ['#7fe0a0', '#7fc4e0', '#e0d27f'][j]; ctx.lineWidth = 1; ctx.beginPath();
      for (let i = 0; i <= 20; i++) {
        const yy = y + 50 + Math.sin(i * 0.7 + j * 2 + (RM.matches ? 0 : now * 0.6)) * 1.3 - (j === 0 ? k * 6 * Math.exp(-((i - 13) ** 2) / 8) : 0);
        i ? ctx.lineTo(sx + 2 + i, yy) : ctx.moveTo(sx + 2 + i, yy);
      }
      ctx.stroke();
    }
    R(x + 126, y + 74, 12, 2.5, '#3a3a44'); R(x + 131, y + 76, 2, 7, '#3a3a44');
    person(x + 132, y + 83, { seat: true, col: '#2f6f8f', k: s.sh, act: k });
    R(x + 144, y + 59, 4, 5, '#f4efe2');
  },
  sew(s, x, y, k) {
    sky(x, y, CW, CH); R(x, y + 52, CW, 48, '#6f7a4a');
    for (let j = 0; j < 2; j++) {
      const tx = x + 14 + j * 118;
      R(tx, y + 48, 104, 46, '#a9a69c'); R(tx + 5, y + 54, 94, 35, '#6b5a3c'); R(tx + 5, y + 54, 94, 2, '#9a8660');
      for (let b = 0; b < 12; b++) {
        const ph = hash(b + j * 20), yy = RM.matches ? ph : (now * (0.12 + 0.1 * k + ph * 0.1) + ph) % 1;
        C(tx + 10 + b * 7.5, y + 88 - yy * 32, 1.1 + ph, 'rgba(235,225,190,.55)');
      }
    }
    R(x + 8, y + 44, 232, 3, '#3d4046');
    for (let j = 0; j < 20; j++) R(x + 10 + j * 12, y + 33, 1, 11, '#3d4046');
    R(x + 8, y + 32, 232, 1.4, '#3d4046');
    person(x + 126, y + 44, { col: '#f08a24', k: s.sh, hat: '#f4f1e6', act: 0.3 + 0.6 * k });
    R(x + 131, y + 26, 5, 6.5, '#f6f2e4');
  },
  gas(s, x, y, k) {
    sky(x, y, CW, CH); R(x, y + 80, CW, 20, '#a39c8f');
    for (let j = 0; j < 40; j++) C(x + hash(j) * CW, y + 83 + hash(j + 50) * 15, 0.9, 'rgba(60,50,40,.3)');
    ctx.strokeStyle = 'rgba(40,44,50,.38)'; ctx.lineWidth = 0.5; ctx.beginPath();
    for (let j = -6; j < 34; j++) { ctx.moveTo(x + j * 8, y + 80); ctx.lineTo(x + j * 8 + 38, y + 42); ctx.moveTo(x + j * 8 + 38, y + 80); ctx.lineTo(x + j * 8, y + 42); }
    ctx.stroke(); R(x, y + 41, CW, 1.6, '#3a3e44');
    for (let j = 0; j < 5; j++) R(x + 4 + j * 60, y + 36, 2.4, 46, '#3a3e44');
    ctx.lineCap = 'butt'; Ln([x + 40, y + 100, x + 40, y + 62, x + 118, y + 62, x + 118, y + 100], '#b58d12', 11); Ln([x + 40, y + 100, x + 40, y + 62, x + 118, y + 62, x + 118, y + 100], '#f1c232', 8);
    R(x + 62, y + 55, 4, 14, '#8a6a0c'); R(x + 92, y + 55, 4, 14, '#8a6a0c');
    ctx.save(); ctx.translate(x + 79, y + 50); ctx.rotate(RM.matches ? 0 : k * 3 + s.spin);
    ctx.strokeStyle = '#c5281c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 9, 0, 6.3); ctx.stroke();
    for (let j = 0; j < 4; j++) Ln([0, 0, Math.cos(j * 1.57) * 9, Math.sin(j * 1.57) * 9], '#c5281c', 1.6);
    ctx.restore(); R(x + 77.5, y + 50, 3, 9, '#7c1a12');
    R(x + 160, y + 38, 70, 44, '#d8d2c2'); P([x + 156, y + 38, x + 234, y + 38, x + 228, y + 30, x + 162, y + 30], '#5a5f66');
    R(x + 170, y + 46, 34, 22, '#ffe7a8'); R(x + 212, y + 50, 13, 32, '#77808a');
    person(x + 182, y + 78, { seat: true, col: '#4a5a8a', k: s.sh, act: k });
    R(x + 196, y + 62, 6, 6, '#c8ccd0'); R(x + 170, y + 68, 34, 2, '#8d8777');
  },
  res(s, x, y) {
    sky(x, y, CW, CH);
    P([x, y + 58, x + 40, y + 28, x + 86, y + 50, x + 130, y + 22, x + 190, y + 56, x + CW, y + 36, x + CW, y + 70, x, y + 70], '#3f5f48');
    P([x, y + 62, x + 60, y + 44, x + 120, y + 62], '#34503d');
    R(x, y + 60, 172, 40, '#4b88ad');
    for (let j = 0; j < 7; j++) R(x + 8 + hash(j + 3) * 140 + wob(0.5, j) * 3, y + 66 + j * 4.6, 14 + hash(j) * 16, 0.9, 'rgba(230,245,255,.4)');
    P([x + 150, y + 100, x + 172, y + 54, x + CW, y + 54, x + CW, y + 100], '#9a9c98'); R(x + 172, y + 52, CW - 172, 3, '#c9cac4');
    for (let j = 0; j < 7; j++) R(x + 176 + j * 11, y + 45, 1, 8, '#4a4d52'); R(x + 172, y + 44.5, CW - 172, 1.1, '#4a4d52');
    const u = RM.matches ? 0.4 : (now * 0.045) % 2, t = u < 1 ? u : 2 - u, px = x + 184 + t * 48;
    person(px, y + 52, { col: '#6a7a3a', k: 3, hat: '#3b3f48', walk: true, flip: u >= 1, s: 0.8 });
    const dx = px + (u < 1 ? 11 : -11), f = u < 1 ? 1 : -1;
    RR(dx - 5, y + 45, 10, 4.4, 2, '#f1ede2'); C(dx + 5.5 * f, y + 44, 2.4, '#f1ede2'); C(dx + 6 * f, y + 42.6, 1.2, '#2a2520');
    Ln([dx - 5 * f, y + 46, dx - 8 * f, y + 42 + wob(11)], '#f1ede2', 1.2);
    Ln([dx - 3, y + 49, dx - 3, y + 52], '#f1ede2', 1.2); Ln([dx + 3, y + 49, dx + 3, y + 52], '#f1ede2', 1.2);
  },
  ctrl(s, x, y, k) {
    R(x, y, CW, CH, '#18222b'); R(x, y + 84, CW, 16, '#243340');
    R(x + 10, y + 8, 228, 50, '#0e161d');
    ctx.strokeStyle = 'rgba(90,220,200,.55)'; ctx.lineWidth = 0.7; ctx.beginPath();
    const N = []; for (let j = 0; j < 14; j++) N.push([x + 18 + hash(j * 3) * 70 + (j % 2) * 138, y + 14 + hash(j * 7 + 1) * 38]);
    for (let j = 0; j < 14; j++) { const a = N[j], b = N[(j + 2) % 14]; ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], a[1]); ctx.lineTo(b[0], b[1]); }
    ctx.stroke();
    for (let j = 0; j < 14; j++) C(N[j][0], N[j][1], 1.3, j === 5 && k > 0.2 ? '#ffd27a' : '#8ff0dc');
    dial(x + 124, y + 34, 20, wob(1.3) * 0.03 + wob(0.37, 2) * 0.04 - k * 0.42 * Math.exp(-(1 - k) * 3));
    R(x + 70, y + 70, 110, 4, '#3b4d5c'); R(x + 76, y + 74, 3, 10, '#3b4d5c'); R(x + 171, y + 74, 3, 10, '#3b4d5c');
    for (let j = 0; j < 3; j++) { R(x + 98 + j * 24, y + 56, 20, 13, '#2b3a47'); R(x + 100 + j * 24, y + 58, 16, 9, ['#3f7f8f', '#5a8f6a', '#8f7f3f'][j]); }
    person(x + 84, y + 85, { seat: true, col: '#b65a3c', k: s.sh, act: k });
    ctx.fillStyle = 'rgba(255,220,150,.07)'; ctx.beginPath(); ctx.arc(x + 96, y + 66, 40, 0, 6.3); ctx.fill();
  },
  power(s, x, y, k) {
    R(x, y, CW, CH, '#cdd2c6'); R(x, y + 86, CW, 14, '#8e9488');
    for (let j = 0; j < 6; j++) { Ln([x + j * 50 - 2, y + 16, x + j * 50 + 23, y, x + j * 50 + 48, y + 16], '#8b9187', 1.4); }
    R(x, y + 15, CW, 2, '#8b9187');
    R(x + 10, y + 24, 18, 62, '#dfe3d8'); for (let j = 0; j < 5; j++) R(x + 10, y + 30 + j * 12, 18, 1, '#aeb4a8');
    R(x + 62, y + 74, 12, 12, '#6d7268'); R(x + 176, y + 74, 12, 12, '#6d7268');
    RR(x + 44, y + 36, 168, 40, 18, '#3f7c8e'); RR(x + 44, y + 36, 168, 12, 8, '#5b9aab');
    for (let j = 0; j < 5; j++) R(x + 72 + j * 28, y + 36, 2.2, 40, '#2c5c6a');
    R(x + 212, y + 52, 22, 8, '#b7bdc0');
    const cx = x + 234, cy = y + 56; C(cx, cy, 12, '#2a2e33'); C(cx, cy, 10, '#c9ced1');
    s.spin += (RM.matches ? 0 : 0.12 + k * 0.05);
    for (let j = 0; j < 3; j++) Ln([cx, cy, cx + Math.cos(s.spin + j * 2.094) * 9.5, cy + Math.sin(s.spin + j * 2.094) * 9.5], '#2a2e33', 2);
    C(cx, cy, 2.4, '#2a2e33');
    person(x + 30, y + 86, { col: '#2b3f5c', k: s.sh, s: 0.6, hat: '#f1c232', act: k });
  },
  data(s, x, y, k) {
    R(x, y, CW, CH, '#1c2029'); R(x, y + 84, CW, 16, '#2a2f3b');
    for (let j = 0; j < 12; j++) R(x + j * 22, y + 84, 0.6, 16, '#1c2029');
    const tick = RM.matches ? 0 : Math.floor(now * 3);
    for (let r = 0; r < 6; r++) {
      const rx = x + 10 + r * 40 + (r > 2 ? 14 : 0); R(rx, y + 12, 28, 72, '#0d0f14'); R(rx, y + 12, 28, 2, '#3a4050');
      for (let a = 0; a < 5; a++) for (let b = 0; b < 13; b++) {
        const id = r * 100 + a * 13 + b, on = hash(id + tick * (hash(id) > 0.6 ? 1 : 0)) > 0.25;
        const amber = id === 247;
        R(rx + 4 + a * 4.4, y + 17 + b * 5, 2, 1.6, amber ? '#ffb02e' : on ? `rgba(110,240,150,${0.55 + 0.45 * k})` : 'rgba(110,240,150,.12)');
      }
    }
    const px = x + 136; person(px, y + 85, { col: '#6f5aa0', k: s.sh, act: 0.4 + 0.4 * k });
    R(px + 8, y + 66, 12, 2, '#aeb6c4'); R(px + 13, y + 68, 2, 16, '#6a7180'); R(px + 8, y + 59, 11, 7, '#cfe6ff');
  },
  plat(s, x, y, k) {
    sky(x, y, CW, CH); R(x, y + 72, CW, 28, '#27566e');
    for (let j = 0; j < 12; j++) R(x + hash(j + 9) * CW - 10 + wob(0.6, j) * 4, y + 76 + (j % 6) * 4, 18 + hash(j) * 14, 0.9, 'rgba(220,240,250,.3)');
    const px = x + 82;
    for (let j = 0; j < 4; j++) R(px + j * 26, y + 54, 4, 46, '#c9a21e');
    Ln([px + 2, y + 56, px + 28, y + 72, px + 54, y + 56, px + 80, y + 72], '#a8861a', 1.4); Ln([px + 2, y + 72, px + 28, y + 56, px + 54, y + 72, px + 80, y + 56], '#a8861a', 1.4);
    R(px - 8, y + 48, 100, 7, '#4c5560'); R(px - 4, y + 28, 36, 20, '#e7e3d8');
    for (let j = 0; j < 4; j++) for (let m = 0; m < 2; m++) R(px + j * 8, y + 32 + m * 8, 4, 4, hash(j + m * 4 + 2) > 0.4 ? '#ffe08a' : '#7b8794');
    Ln([px + 44, y + 48, px + 54, y + 8, px + 64, y + 48], '#c5281c', 1.6);
    for (let j = 0; j < 4; j++) Ln([px + 46 + j * 2.4, y + 40 - j * 9, px + 62 - j * 2.4, y + 40 - j * 9], '#c5281c', 1);
    Ln([px + 90, y + 48, px + 128, y + 24], '#4c5560', 2);
    const fl = 6 + 6 * k + wob(13) * 1.4;
    ctx.fillStyle = 'rgba(255,150,40,.9)'; ctx.beginPath(); ctx.ellipse(px + 131, y + 21 - fl / 2, 3.2, fl, 0.3, 0, 6.3); ctx.fill();
    ctx.fillStyle = 'rgba(255,235,150,.9)'; ctx.beginPath(); ctx.ellipse(px + 130.5, y + 22 - fl / 4, 1.5, fl / 2, 0.3, 0, 6.3); ctx.fill();
    for (let j = 0; j < 9; j++) R(px - 8 + j * 12.4, y + 42, 0.8, 6, '#4c5560'); R(px - 8, y + 42, 100, 0.8, '#4c5560');
    person(px + 76, y + 48, { col: '#e0602c', k: 1, s: 0.55, hat: '#f4f1e6', act: k });
  },
};
ST.forEach((s) => { s.spin = 0; });

function drawHouse(vx0, vx1) {
  const [, , dark] = skyCols(), nt = night();
  // neighbours
  const wall = dark ? '#3d3140' : '#b98a72', roof = dark ? '#2a2230' : '#7a4a3c';
  const slot = Math.floor(Date.now() / 20000);
  for (let side = -1; side <= 1; side += 2) for (let i = 0; i < 6; i++) {
    const x0 = side < 0 ? 38 - (i + 1) * 152 : 348 + i * 152;
    if (x0 > vx1 || x0 + 150 < vx0) continue;
    R(x0, 250, 146, 170, wall); P([x0 - 6, 252, x0 + 73, 200, x0 + 152, 252], roof); R(x0 + 104, 204, 12, 26, roof);
    for (let j = 0; j < 4; j++) {
      const lit = hash(side * 31 + i * 7 + j + slot * (j + 1) * 0.37) < (nt ? 0.22 : dark ? 0.7 : 0.1);
      R(x0 + 22 + (j % 2) * 70, 274 + (j >> 1) * 74, 32, 36, lit ? '#ffd98a' : dark ? '#241d2a' : '#5d7890');
    }
    R(x0 + 62, 372, 22, 48, dark ? '#241d2a' : '#5a3a30');
  }
  // shell
  P([44, 226, 180, 146, 316, 226], '#a2452e');
  for (let j = 1; j < 9; j++) Ln([180 - j * 15, 146 + j * 8.8, 180 + j * 15, 146 + j * 8.8], 'rgba(60,20,10,.25)', 0.6);
  R(250, 160, 16, 40, '#7a3524'); R(248, 157, 20, 5, '#5a271b');
  R(60, 222, 240, 198, '#2b2320');
  // upstairs
  R(66, 228, 82, 78, '#a8cfc5');
  for (let j = 0; j < 7; j++) R(66, 262 + j * 7, 82, 0.6, 'rgba(255,255,255,.4)');
  for (let j = 0; j < 12; j++) R(66 + j * 7, 262, 0.6, 44, 'rgba(255,255,255,.4)');
  R(118, 236, 22, 20, dark ? '#2c2a55' : '#bfe0f0');
  RR(74, 258, 22, 20, 2, '#f7f5ef'); R(92, 262, 5, 2.4, '#b9bcc0'); RR(80, 280, 28, 9, 4, '#f7f5ef'); P([84, 289, 104, 289, 100, 306, 88, 306], '#eceae2');
  if (now < fx.flush) { ctx.fillStyle = 'rgba(120,180,230,.8)'; ctx.beginPath(); ctx.ellipse(94, 284.5, 9 * ((fx.flush - now) / 2.2), 2, 0, 0, 6.3); ctx.fill(); }
  R(152, 228, 142, 78, fx.light ? '#ecc79d' : '#3b3247');
  R(246, 240, 36, 30, dark ? '#2c2a55' : '#bfe0f0'); Ln([264, 240, 264, 270], fx.light ? '#fff6e0' : '#5a5068', 1.4);
  R(240, 236, 8, 38, fx.light ? '#c2574a' : '#4a2f3c'); R(280, 236, 8, 38, fx.light ? '#c2574a' : '#4a2f3c');
  R(226, 290, 64, 16, fx.light ? '#6b8cc0' : '#35405c'); RR(272, 284, 16, 8, 3, fx.light ? '#fbf7ee' : '#676277'); R(288, 276, 4, 30, '#5a4030');
  Ln([200, 228, 200, 240], '#1d1714', 0.8); P([193, 248, 207, 248, 203, 240, 197, 240], fx.light ? '#fff1c0' : '#6a6072');
  if (fx.light) { const g = ctx.createRadialGradient(200, 250, 2, 200, 250, 70); g.addColorStop(0, 'rgba(255,240,190,.55)'); g.addColorStop(1, 'rgba(255,240,190,0)'); ctx.fillStyle = g; ctx.fillRect(152, 228, 142, 78); }
  RR(159, 262, 8, 11, 1.5, '#f6f2e6'); R(162, fx.light ? 264 : 268, 2, 3.5, '#8d877a');
  // downstairs
  R(66, 318, 228, 96, '#efdca4');
  for (let j = 0; j < 12; j++) R(66 + j * 20, 318, 9, 96, 'rgba(255,255,255,.16)');
  R(78, 332, 36, 28, dark ? '#2c2a55' : '#bfe0f0'); ctx.strokeStyle = '#fbf6e6'; ctx.lineWidth = 2; ctx.strokeRect(78, 332, 36, 28); Ln([96, 332, 96, 360], '#fbf6e6', 1.4);
  R(70, 384, 92, 30, '#3f7f78'); R(68, 381, 96, 4, '#e8e2d2');
  for (let j = 0; j < 3; j++) { R(74 + j * 30, 390, 26, 20, '#35706a'); C(87 + j * 30, 393, 1, '#e8e2d2'); }
  R(82, 381, 26, 4, '#b9c2c6');
  ctx.lineCap = 'round'; Ln([90, 381, 90, 370, 99, 370, 99, 373], '#c9cdd0', 2.4);
  if (now < fx.tap) Ln([99, 374, 99, 383], '#8cc8ff', 1.6);
  RR(128, 365, 20, 16, 4, '#d94f3a'); R(131, 362, 14, 3.4, '#2b2320'); Ln([148, 369, 153, 367], '#d94f3a', 2.4);
  ctx.strokeStyle = '#2b2320'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(128, 373, 5, 1.57, 4.71); ctx.stroke();
  if (now < fx.kettle) {
    const a = Math.min(1, (14 - (fx.kettle - now)) / 6);
    for (let j = 0; j < 4; j++) { const ph = RM.matches ? j / 4 : (now * 0.5 + j / 4) % 1; C(154 + Math.sin(ph * 6 + j) * 3, 365 - ph * 28, 2 + ph * 4, `rgba(255,255,255,${a * 0.5 * (1 - ph)})`); }
    C(138, 377, 1.3, '#ffd27a');
  }
  RR(168, 348, 30, 66, 2, '#f4f2ec'); R(168, 372, 30, 1, '#b9b6ae'); R(171, 354, 1.6, 12, '#9a978f'); R(171, 378, 1.6, 16, '#9a978f');
  C(193, 352, 1.1, now < fx.fridge ? '#58e08a' : '#9a978f');
  if (now < fx.fridge) for (let j = 0; j < 2; j++) { ctx.strokeStyle = 'rgba(60,50,40,.3)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.arc(198, 400, 4 + j * 4 + wob(8) * 0.6, -0.7, 0.7); ctx.stroke(); }
  RR(212, 330, 28, 36, 2, '#f7f5ef'); R(221, 352, 10, 6, '#2b2320');
  const heat = now < fx.heat;
  if (heat) { P([223, 358, 226, 352.5 + wob(14), 229, 358], '#59b6ff'); }
  Ln([218, 366, 218, 388], '#b98c5a', 1.6); Ln([234, 366, 234, 388], '#b98c5a', 1.6);
  const hk = heat ? Math.min(1, (12 - (fx.heat - now)) / 4) : 0;
  for (let j = 0; j < 8; j++) RR(206 + j * 5.2, 388, 4, 22, 1.6, `rgb(${240 - 0 * hk},${238 - 90 * hk},${230 - 130 * hk})`);
  C(248, 344, 4, '#f7f5ef'); Ln([248, 344, 248 + (heat ? 2.5 : -2.5), 341.5], '#c5281c', 1);
  R(254, 386, 36, 2.4, '#7a5a3c');
  RR(260, 379, 24, 7, 1.6, '#20232b'); Ln([263, 379, 261, 368], '#20232b', 1.4); Ln([281, 379, 283, 368], '#20232b', 1.4);
  for (let j = 0; j < 4; j++) C(265 + j * 4.5, 382.5, 0.9, (now < fx.router || hash(j + Math.floor(now * (RM.matches ? 0.5 : 5))) > 0.5) ? '#7cf0a0' : '#2c5a3c');
  Ln([180, 318, 180, 328], '#1d1714', 0.8); P([172, 336, 188, 336, 184, 328, 176, 328], '#fff1c0');
  const g = ctx.createRadialGradient(180, 338, 2, 180, 338, 90); g.addColorStop(0, 'rgba(255,244,200,.5)'); g.addColorStop(1, 'rgba(255,244,200,0)'); ctx.fillStyle = g; ctx.fillRect(66, 318, 228, 96);
  // bin
  const open = now < fx.bin;
  RR(310, 392, 24, 28, 2, '#33684a'); C(314, 420, 3, '#1d1714');
  ctx.save(); ctx.translate(334, 392); ctx.rotate(open ? 1.1 : 0); R(-26, -3, 28, 3.4, '#28533a'); ctx.restore();
  // hints
  if (!touched) {
    const a = 0.35 + 0.25 * wob(2.2);
    for (const [hx, hy] of [[95, 374], [138, 372], [226, 348], [272, 380], [92, 282], [163, 267], [322, 404]]) {
      const r = 12 + (RM.matches ? 0 : ((now * 0.5 + hx * 0.01) % 1) * 5);
      ctx.strokeStyle = `rgba(30,20,16,${a * 0.9})`; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(hx, hy, r, 0, 6.3); ctx.stroke();
      ctx.strokeStyle = `rgba(255,250,235,${a + 0.3})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(hx, hy, r, 0, 6.3); ctx.stroke();
    }
  }
}

function drawSkyText() {
  const dark = skyCols()[2];
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const main = count === 0 ? `It is ${clock()}.`
    : count >= TOTAL ? `It is ${clock()}. All ${NUM[TOTAL].toLowerCase()} of them, now. Not one knows it was you.`
    : `It is ${clock()}. Since you got here, ${NUM[count].toLowerCase()} ${count === 1 ? 'person has' : 'people have'} done something for you.`;
  const f = F(17, 'bold'), lines = wrap(main, f, 322);
  ctx.font = f; ctx.fillStyle = dark ? '#fbf1dc' : '#1f2433';
  lines.forEach((l, i) => ctx.fillText(l, 180, 42 + i * 22));
  const small = now < fx.bin ? binText()
    : latest && now - latest.t < 9 ? `Just now: ${nameOf(latest.st)}, ${latest.st.far} away.`
    : !touched ? (count ? 'You have not touched anything yet.' : 'Somebody is up.')
    : count >= TOTAL ? '' : 'They are underneath. Go down.';
  const f2 = F(11.5, 'italic'), l2 = wrap(small, f2, 320);
  ctx.font = f2; ctx.fillStyle = dark ? 'rgba(251,241,220,.78)' : 'rgba(31,36,51,.8)';
  l2.forEach((l, i) => ctx.fillText(l, 180, 48 + lines.length * 22 + i * 14.5));
}

const BANDS = [[GROUND, '#463226'], [520, '#8d5439'], [1150, '#b6864d'], [1950, '#7f6b59'], [2750, '#585d6c'], [3500, '#3d3b4c'], [LINE, '#26232c'], [H + 400, '#26232c']];
function drawGround(vx0, vx1, vy0, vy1) {
  for (let i = 0; i < BANDS.length - 1; i++) {
    const y0 = BANDS[i][0], y1 = BANDS[i + 1][0];
    if (y1 + 12 < vy0 || y0 - 12 > vy1) continue;
    ctx.fillStyle = BANDS[i][1]; ctx.beginPath(); ctx.moveTo(vx0, y1 + 12);
    ctx.lineTo(vx0, i ? y0 : y0);
    if (i && i < 6) for (let x = vx0; x <= vx1 + 24; x += 24) ctx.lineTo(x, y0 + Math.sin(x / 47 + i * 2) * 7 + Math.sin(x / 13 + i) * 2);
    else ctx.lineTo(vx1, y0);
    ctx.lineTo(vx1 + 24, y1 + 12); ctx.closePath(); ctx.fill();
  }
  // stones
  const c0 = Math.floor(vx0 / 30), c1 = Math.ceil(vx1 / 30), r0 = Math.max(Math.floor(vy0 / 30), 15), r1 = Math.min(Math.ceil(vy1 / 30), Math.floor(H / 30));
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    const h = hash(r * 311 + c * 17);
    if (h > 0.42) continue;
    const x = c * 30 + hash(r + c * 91) * 30, y = r * 30 + hash(r * 7 + c) * 30;
    ctx.fillStyle = h < 0.21 ? 'rgba(0,0,0,.13)' : 'rgba(255,240,220,.1)';
    ctx.beginPath(); ctx.ellipse(x, y, 1.5 + h * 14, 1 + h * 7, h * 9, 0, 6.3); ctx.fill();
  }
  // pavement and road
  if (vy0 < 440) { R(vx0, GROUND, vx1 - vx0, 5, '#8f8c88'); R(vx0, GROUND, vx1 - vx0, 1.2, '#bdbab3'); }
  // things in the ground, off to the sides
  for (const [x, y, kind] of FINDS) {
    if (y < vy0 - 40 || y > vy1 + 40) continue;
    ctx.save(); ctx.translate(x, y); ctx.lineCap = 'round';
    if (kind === 0) { ctx.strokeStyle = 'rgba(240,225,200,.5)'; ctx.lineWidth = 1.6; ctx.beginPath(); for (let a = 0; a < 16; a += 0.3) { const r = 1 + a * 1.1; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.stroke(); }
    if (kind === 1) { ctx.rotate(0.5); Ln([-12, 0, 12, 0], 'rgba(240,230,210,.6)', 2.6); C(-12, -2, 2.4, 'rgba(240,230,210,.6)'); C(-12, 2, 2.4, 'rgba(240,230,210,.6)'); C(12, -2, 2.4, 'rgba(240,230,210,.6)'); C(12, 2, 2.4, 'rgba(240,230,210,.6)'); }
    if (kind === 2) { ctx.rotate(-0.4); RR(-4, -10, 8, 18, 3, 'rgba(120,190,160,.55)'); R(-1.5, -16, 3, 7, 'rgba(120,190,160,.55)'); }
    if (kind === 3) { C(0, 0, 5, 'rgba(210,170,80,.7)'); C(0, 0, 3.2, 'rgba(150,110,40,.6)'); }
    if (kind === 4) { ctx.strokeStyle = 'rgba(40,24,16,.5)'; ctx.lineWidth = 1.4; for (let j = 0; j < 5; j++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo((j - 2) * 6, 20, (j - 2) * 14, 30, (j - 2) * 16 + hash(j) * 8, 52 + hash(j + 3) * 20); ctx.stroke(); } }
    if (kind === 5) { ctx.rotate(0.9); ctx.strokeStyle = 'rgba(200,205,210,.55)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, 4, 0, 6.3); ctx.stroke(); Ln([4, 0, 16, 0], 'rgba(200,205,210,.55)', 1.6); Ln([12, 0, 12, 3], 'rgba(200,205,210,.55)', 1.4); Ln([15, 0, 15, 3], 'rgba(200,205,210,.55)', 1.4); }
    if (kind === 6) { Ln([-9, 0, -4, -2, 0, 1, 5, -2, 9, 0], 'rgba(225,150,150,.6)', 1.6); }
    ctx.restore();
  }
}
const FINDS = [[330, 530, 4], [-70, 528, 4], [470, 526, 4], [300, 462, 5], [-90, 620, 6], [430, 700, 2], [-150, 900, 3], [520, 1040, 1], [-60, 1300, 0], [450, 1500, 6],
  [-190, 1750, 2], [560, 1900, 0], [-100, 2200, 1], [440, 2500, 3], [-220, 2800, 0], [500, 3100, 0], [-80, 3400, 1], [470, 3800, 0], [-160, 4100, 0],
  [60, LINE + 120, 0], [250, LINE + 170, 0], [300, LINE + 70, 1], [150, LINE + 210, 0], [-120, LINE + 90, 0], [480, LINE + 150, 0]];

const MAIN = { w: 496, s: 502, e: 508, g: 514, d: 520 };
const ambient = [];
function stepAmbient(dt) {
  const h = hour(), busy = (h >= 6.5 && h < 9) || (h >= 17 && h < 21.5) ? 2.2 : h >= 23 || h < 5.5 ? 0.35 : 1.1;
  if (ambient.length < 60 && Math.random() < busy * dt) {
    const u = 'wsegd'[Math.floor(Math.random() * 5)];
    ambient.push({ u, side: Math.random() < 0.5 ? -1 : 1, d: -(120 + Math.random() * 420) });
  }
  for (let i = ambient.length - 1; i >= 0; i--) {
    const a = ambient[i]; a.d += Math.min(U[a.u].v, 420) * dt * (a.u === 's' ? 2 : 1);
    if (a.d > U[a.u].end - MAIN[a.u]) ambient.splice(i, 1);
  }
}
function drawMains(vx0, vx1, vy0) {
  if (vy0 > 540) return;
  for (const u of ['d', 'g', 'e', 's', 'w']) {
    const L = U[u], y = MAIN[u];
    Ln([vx0, y, vx1, y], '#1d1714', 4); Ln([vx0, y, vx1, y], L.col, 1.8);
    C(L.x, y, 3.4, '#1d1714'); C(L.x, y, 2, L.col);
  }
  for (let side = -1; side <= 1; side += 2) for (let i = 0; i < 6; i++) {
    const x0 = side < 0 ? 38 - (i + 1) * 152 : 348 + i * 152;
    if (x0 > vx1 || x0 + 150 < vx0) continue;
    'wsegd'.split('').forEach((u, j) => { const x = x0 + 40 + j * 16; if (x < 100 && x > 30) return; Ln([x, GROUND + 5, x, MAIN[u]], '#1d1714', 2.6); Ln([x, GROUND + 5, x, MAIN[u]], U[u].col, 1); });
  }
  ctx.textAlign = 'left'; ctx.font = F(9.6, 'italic'); ctx.fillStyle = 'rgba(246,238,219,.75)';
  ctx.fillText('everybody else on the street', 196, 536);
}
function drawAmbient(vy0, vy1) {
  for (const a of ambient) {
    const L = U[a.u]; let x, y;
    if (a.d < 0) { x = L.x - a.side * a.d; y = MAIN[a.u]; } else { x = L.x; y = MAIN[a.u] + a.d; }
    if (y < vy0 - 5 || y > vy1 + 5) continue;
    C(x, y, 1.7, 'rgba(255,253,242,.7)');
  }
}

function drawLanes(vy0, vy1) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const path = (u) => { const L = U[u]; ctx.beginPath(); ctx.moveTo(L.hx, GROUND - 6); ctx.lineTo(L.hx, L.jy); ctx.lineTo(L.x, L.jy); ctx.lineTo(L.x, L.end); ctx.lineTo(CX, L.end); };
  for (const u of ['d', 'g', 'e', 's', 'w']) {
    const L = U[u];
    path(u); ctx.strokeStyle = '#1d1714'; ctx.lineWidth = 6.4; ctx.stroke();
    path(u); ctx.strokeStyle = L.col; ctx.lineWidth = 3.4; ctx.stroke();
    path(u); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.2; ctx.setLineDash([3, 11]);
    ctx.lineDashOffset = RM.matches ? 0 : -L.flow * now * (u === 'e' ? 60 : u === 's' ? 8 : 22); ctx.stroke(); ctx.setLineDash([]);
  }
  for (const s of ST) {
    if (s.y + CH < vy0 - 10 || s.y > vy1 + 10) continue;
    for (const u of s.lanes) {
      const L = U[u], yy = s.y + L.off;
      if (END[u] === s) continue;
      Ln([L.x, yy, CX, yy], '#1d1714', 5.4); Ln([L.x, yy, CX, yy], L.col, 2.6); C(L.x, yy, 3.6, '#1d1714'); C(L.x, yy, 2.2, L.col);
    }
  }
  for (const p of pulses) {
    const L = U[p.u], tail = p.u === 'e' ? 240 : p.u === 'd' ? 90 : 26;
    const [hx, hy] = posAt(p.u, Math.min(p.d, L.len));
    if (hy < vy0 - tail - 20 || hy > vy1 + tail + 20) continue;
    ctx.beginPath();
    for (let q = 0; q <= tail; q += 6) { const d = p.d - p.dir * q; if (d < 0 || d > L.len) continue; const [x, y] = posAt(p.u, d); q ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.strokeStyle = p.quiet ? 'rgba(255,255,255,.55)' : '#fffdf2'; ctx.lineWidth = p.quiet ? 2 : 3.4; ctx.stroke();
    if (p.d <= L.len && p.d >= 0) { C(hx, hy, p.quiet ? 3 : 6.5, 'rgba(255,253,242,.35)'); C(hx, hy, p.quiet ? 2 : 4, '#fffdf2'); C(hx, hy, p.quiet ? 1 : 2.2, L.col); }
  }
}

function drawStation(s) {
  const x = CX, y = s.y;
  s.sh = shift();
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, CW, CH); ctx.clip();
  SCENE[s.id](s, x, y, s.kick);
  ctx.restore();
  ctx.lineJoin = 'miter'; ctx.strokeStyle = '#1d1714'; ctx.lineWidth = 3; ctx.strokeRect(x, y, CW, CH);
  if (s.kick > 0.02 && s.last) { ctx.strokeStyle = `rgba(255,248,214,${s.kick * 0.9})`; ctx.lineWidth = 2; ctx.strokeRect(x - 2.5, y - 2.5, CW + 5, CH + 5); }
  // the card
  const al = s.id === 'pump' && now < alarmUntil, n = nameOf(s), pad = 10, tw = CW - pad * 2;
  const fH = F(9.2, 'bold'), fS = F(10.2, 'italic'), fB = F(12.4), fR = F(12.4, 'italic');
  const head = wrap(s.place.toUpperCase(), fH, tw - 44);
  const staff = s.staff || `${n}, ${SHIFT[s.sh][0]}, until ${SHIFT[s.sh][1]}`;
  const idleText = (typeof s.idle === 'function' ? s.idle() : s.idle).replace(/\{n\}/g, n);
  const idle = wrap(idleText, fB, tw);
  let re = [];
  if (al) re = wrap(s.alarm, fR, tw);
  else if (s.last) re = wrap(s.re.replace('{ago}', ago(s.last.t)).replace('{cause}', CAUSE[s.last.cause]).replace(/\{n\}/g, n).replace('{month}', rainMonth()), fR, tw);
  const ch = pad + head.length * 11.5 + 13 + 6 + idle.length * 16.4 + (re.length ? 9 + re.length * 16.4 : 0) + pad - 3;
  const cy = y + CH + 9;
  ctx.fillStyle = 'rgba(20,12,8,.28)'; ctx.fillRect(x + 2.5, cy + 2.5, CW, ch);
  R(x, cy, CW, ch, '#f6eedb'); P([x + 22, cy + 0.5, x + 30, cy - 8, x + 38, cy + 0.5], '#f6eedb');
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  let ty = cy + pad + 8;
  ctx.font = fH; ctx.fillStyle = '#1d1714'; head.forEach((l) => { ctx.fillText(l, x + pad, ty); ty += 11.5; });
  ctx.textAlign = 'right'; ctx.fillStyle = '#8a7c66'; ctx.fillText(s.far, x + CW - pad, cy + pad + 8); ctx.textAlign = 'left';
  ctx.font = fS; ctx.fillStyle = s.reached ? '#2d6a4a' : '#8a7c66'; ctx.fillText(staff, x + pad, ty + 1.5); ty += 13;
  R(x + pad, ty - 6, tw, 0.6, '#cfc3a8'); ty += 10;
  ctx.font = fB; ctx.fillStyle = '#2a211c'; idle.forEach((l) => { ctx.fillText(l, x + pad, ty); ty += 16.4; });
  if (re.length) { ty += 9; R(x + pad - 4, ty - 13, 1.6, re.length * 16.4 + 1, al ? '#e08a1c' : '#b4391f'); ctx.font = fR; ctx.fillStyle = al ? '#9a5a08' : '#96301b'; re.forEach((l) => { ctx.fillText(l, x + pad + 2, ty); ty += 16.4; }); }
}

function drawBottom(vx0, vx1) {
  ctx.strokeStyle = '#f6eedb'; ctx.lineWidth = 1; ctx.setLineDash([7, 5]); ctx.beginPath(); ctx.moveTo(vx0, LINE); ctx.lineTo(vx1, LINE); ctx.stroke(); ctx.setLineDash([]);
  ctx.textAlign = 'center'; ctx.fillStyle = '#f6eedb';
  ctx.font = F(15.5, 'bold'); ctx.fillText('Everything above this line is somebody.', 180, LINE - 14);
  ctx.font = F(12.4, 'italic'); ctx.fillStyle = 'rgba(246,238,219,.7)'; ctx.fillText('Below it there is only weather, and rock.', 180, LINE + 26);
}

// ---------- frame ----------
function layout() {
  vw = document.documentElement.clientWidth; vh = innerHeight;
  dpr = Math.min(devicePixelRatio || 1, 2);
  S = Math.max(0.8, Math.min(vw / W, 1.7)); ox = (vw - W * S) / 2;
  cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
  cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
  world.style.width = W * S + 'px'; world.style.height = H * S + 'px';
  for (const o of buttons) { o.b.style.left = o.x * S + 'px'; o.b.style.top = o.y * S + 'px'; o.b.style.width = o.w * S + 'px'; o.b.style.height = o.h * S + 'px'; }
  wrapCache.clear();
}

let lastT = 0, nextFridge = 6;
function frame(ms) {
  const t = ms / 1000, dt = Math.min(0.1, t - lastT || 0); lastT = t; now = t;
  if (now > nextFridge) { fx.fridge = now + 9; launch('e', 'fridge'); nextFridge = now + 50 + Math.random() * 30; }
  step(dt); stepAmbient(dt);
  const sy = Math.max(0, scrollY);
  ctx.setTransform(dpr * S, 0, 0, dpr * S, dpr * ox, -dpr * sy);
  const vx0 = -ox / S - 2, vx1 = (vw - ox) / S + 2, vy0 = sy / S, vy1 = (sy + vh) / S;
  if (vy0 < GROUND) { sky(vx0, Math.min(0, vy0) - 5, vx1 - vx0, GROUND + 5 - Math.min(0, vy0)); if (skyCols()[2]) for (let j = 0; j < 70; j++) C(vx0 + hash(j) * (vx1 - vx0), hash(j + 200) * 240, 0.5 + hash(j + 9) * 0.7, `rgba(255,255,255,${0.25 + 0.5 * hash(j + 5)})`); drawHouse(vx0, vx1); drawSkyText(); }
  drawGround(vx0, vx1, vy0, vy1);
  drawMains(vx0, vx1, vy0);
  drawLanes(vy0, vy1);
  drawAmbient(vy0, vy1);
  for (const s of ST) if (s.y - 10 < vy1 && s.y + PITCH > vy0) drawStation(s);
  if (vy1 > LINE - 60) drawBottom(vx0, vx1);
  requestAnimationFrame(frame);
}

addEventListener('resize', layout);
layout();
setTimeout(() => launch('d', 'load'), 900);
requestAnimationFrame(frame);
})();
