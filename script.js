/* 50 · Two centimetres
   A first date happens almost entirely in the gap between two little
   fingers on a shared cinema armrest. Nothing here is data: the film, its
   credits and the person beside you are invented. */
(() => {
'use strict';

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
const live = document.getElementById('live');
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const D = Math.PI / 180;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const rnd = (a, b) => a + Math.random() * (b - a);
function say(s) { if (live.textContent !== s) live.textContent = s; }

/* ---------- colour ---------- */
function hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
function mix(a, b, t) { const A = hex(a), B = hex(b); return 'rgb(' + A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',') + ')'; }
function rgb(c) { return 'rgb(' + c.map(v => Math.round(clamp(v, 0, 1) * 255)).join(',') + ')'; }

/* ---------- people ---------- */
const PEOPLE = [
  { skin: '#e8b792', sleeve: '#d8a01c', cuff: '#f2c850', nail: '#c22a40', leg: '#6f7a3c' },
  { skin: '#8d5a3b', sleeve: '#ece5d2', cuff: '#ffffff', nail: null, leg: '#4a4658', watch: true },
  { skin: '#c68e6a', sleeve: '#2f8a74', cuff: '#49ab92', nail: '#f4d54e', leg: '#8a5530' },
  { skin: '#f1c9a5', sleeve: '#cf5530', cuff: '#e8744c', nail: '#23232e', leg: '#34586a' }
];
const TONES = ['#c68e6a', '#f1c9a5', '#8d5a3b', '#e0ac69', '#5c3a26'];
const TITLES = ['The Understudy\u2019s Umbrella', 'Late for the Ferry', 'A Month of Thursdays', 'Salt on the Windowsill', 'The Other Pelican'];
const CREDITS = [
  ['directed by', 'Odile Marsh'], ['written by', 'T. R. Okafor'], ['the understudy', 'Hester Vane'],
  ['the umbrella', 'Col Arroyo'], ['man with plates', 'Benno Whitlock'], ['woman in the rain', 'Ines Calloway'],
  ['the thing in the corridor', 'itself'], ['second pelican', 'uncredited'], ['music', 'Per Lindqvist-Shaw'],
  ['plates', 'forty-one, all broken'], ['filmed entirely', 'somewhere else']
];

let save = { p: 0, d: 0, held: false, tone: 0 };
try { const s = JSON.parse(localStorage.getItem('l50') || 'null'); if (s && typeof s.p === 'number') save = Object.assign(save, s); } catch (e) {}
function persist() { try { localStorage.setItem('l50', JSON.stringify(save)); } catch (e) {} }

/* ---------- the film ---------- */
// k kind, d seconds, L light colour, b brightness, c cover (how hidden a movement is), ev events
const FILM = [
  { k: 'title', d: 8, L: [.35, .8, .8], b: .5, c: .3 },
  { k: 'dawn', d: 16, L: [1, .78, .55], b: .85, c: .08 },
  { k: 'talk', d: 20, L: [.9, .8, .45], b: .62, c: .1, ev: [[7, 'pass']] },
  { k: 'comedy', d: 18, L: [1, .92, .5], b: .9, c: .25, ev: [[11.2, 'laugh']] },
  { k: 'night', d: 24, L: [.3, .4, .8], b: .13, c: .85, ev: [[22.3, 'scare']] },
  { k: 'chase', d: 20, L: [1, .6, .3], b: .6, c: .6 },
  { k: 'rain', d: 20, L: [.4, .55, .9], b: .3, c: .55 },
  { k: 'talk', d: 14, L: [.6, .85, .6], b: .6, c: .1, ev: [[8.5, 'laugh']] },
  { k: 'love', d: 26, L: [1, .5, .55], b: .78, c: 0, ev: [[15.5, 'kiss']] },
  { k: 'finale', d: 20, L: [.7, .6, 1], b: .5, c: .5 },
  { k: 'end', d: 6, L: [.35, .8, .8], b: .5, c: .2 },
  { k: 'credits', d: 26, L: [.9, .85, .75], b: .12, c: .4 }
];
let acc = 0; for (const s of FILM) { s.t0 = acc; acc += s.d; }
const FILM_LEN = acc;

/* ---------- state ---------- */
let S;
function reachOf(pk) { return 27 + 46 * Math.sin((8 + pk * 24) * D) + 6.75; }
function gap() { return (S.hx - reachOf(S.pk)) - (S.tx + reachOf(S.tpk)); }

function startDate() {
  const d = save.d;
  const settled = d >= 3 && save.held;
  S = {
    t: 0, si: -1, fired: {}, light: [.3, .6, .6], bright: .3, house: 0, over: false, fade: 1,
    who: PEOPLE[save.p % PEOPLE.length], title: TITLES[(save.p * 2 + d) % TITLES.length],
    settled,
    hx: settled ? -20 : 72, hxT: settled ? -20 : 72, hy: 4, hyT: 4, pk: 0, speed: 0, still: 0,
    tx: d === 0 ? -32 : -24, txT: d === 0 ? -32 : -24, ty: 0, tpk: 0, tFlip: 1, tFlipT: 1,
    W: settled ? 1 : clamp(.35 + .15 * d + (save.held ? .15 : 0), 0, .92),
    sus: 0, stage: settled ? 3 : 0, touchT: 0, linkT: 0, hook: 0, offer: false, offerT: 0, offerSpent: false,
    pull: 0, grab: 0, clammy: 0, sq: 0, tsq: 0, tsqAt: -1, best: settled ? 3 : 0,
    tLift: 0, tLiftT: 0, tLiftUntil: 0, drum: 0, tAway: 0, tAwayT: 0, awayN: 0, awayAt: 0, tGone: false,
    init: rnd(8, 12), cover: 0, laugh: 0, shake: 0, jolt: 0, awk: 1,
    reach: { s: 0, r: 0, t: 0 }, treach: { s: 0, r: 0, t: 0 }, tReachIn: rnd(18, 28), bucketTouch: false,
    pop: 1, popSeed: Math.random() * 1000, pass: 0, passing: false, lifted: 0,
    z: 0, zc: 0, hr: 70, beat: 0, pulse: 0, exit: null, parted: false, said: 0
  };
  if (settled) { S.hx = S.hxT = S.tx + 8; }
  S.eager = d >= 2 && save.held && !settled;
}

/* ---------- input ---------- */
const ptr = { down: false, id: -1, x: 0, y: 0, sx: 0, sy: 0, moved: 0, t0: 0, lastMove: 0 };
let keyStretch = false;
let view = { W: 1, H: 1, dpr: 1, strip: 100, sc: 1, cx: 0, cy: 0, fx: 0, fy: 30 };

function toWorld(px, py) { return [(px - view.cx) / view.sc + view.fx, (py - view.cy) / view.sc + view.fy]; }

function moveHand(dxmm, dymm) {
  if (S.over || S.exit || S.lifted > .05 || S.reach.s) return;
  if (S.stage <= 1) {
    S.hxT = clamp(S.hxT + dxmm, S.tx + 60, 150);
    S.hyT = clamp(S.hyT + dymm, -22, 26);
  } else {
    S.pull += dxmm;
  }
}

cv.addEventListener('pointerdown', e => {
  audioInit();
  if (ptr.down) return;
  ptr.down = true; ptr.id = e.pointerId; ptr.x = ptr.sx = e.clientX; ptr.y = ptr.sy = e.clientY;
  ptr.moved = 0; ptr.t0 = performance.now(); ptr.lastMove = ptr.t0;
  try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  e.preventDefault();
});
cv.addEventListener('pointermove', e => {
  if (!ptr.down || e.pointerId !== ptr.id) return;
  const dx = e.clientX - ptr.x, dy = e.clientY - ptr.y;
  ptr.x = e.clientX; ptr.y = e.clientY;
  ptr.moved += Math.abs(dx) + Math.abs(dy);
  if (Math.abs(dx) + Math.abs(dy) > .6) ptr.lastMove = performance.now();
  if (ptr.moved > 6) moveHand(dx / view.sc * .38, dy / view.sc * .38);
});
function pointerEnd(e) {
  if (!ptr.down || e.pointerId !== ptr.id) return;
  ptr.down = false;
  if (ptr.moved < 8 && performance.now() - ptr.t0 < 450) tap(e.clientX, e.clientY);
}
cv.addEventListener('pointerup', pointerEnd);
cv.addEventListener('pointercancel', pointerEnd);

function tap(px, py) {
  if (S.over) { if (S.fade <= 0.01) S.fade = -1; return; }
  const [wx, wy] = toWorld(px, py);
  if (Math.hypot(wx - BUCKET[0], wy - BUCKET[1]) < 62) { reachForPopcorn(); return; }
  if (S.stage === 3) { squeeze(); return; }
  // your own sleeve: a different hand
  if (wx > S.hx - 10 && wy > S.hy + 70 && wy < S.hy + 260 && Math.abs(wx - (S.hx + (wy - S.hy) * .25)) < 50) {
    save.tone = (save.tone + 1) % TONES.length; persist();
  }
}
function squeeze() {
  if (S.stage !== 3 || S.sq > .3) return;
  S.sq = 1; S.tsqAt = S.t + .45; thump(.5, 90);
}
function reachForPopcorn() {
  if (S.over || S.exit || S.lifted > .05 || S.reach.s || S.stage >= 2) return;
  if (S.stage === 1) { S.stage = 0; S.hxT = S.hx = S.hx + 1.2; }
  S.reach = { s: 1, r: 0, t: 0 };
  // sometimes, if they like you, they find they want some too
  if (!S.treach.s && S.tAway < .1 && !S.tGone && S.W > .5 && Math.random() < .5) S.tReachIn = Math.min(S.tReachIn, .35);
}

addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key;
  if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown' || k === ' ' || k === 'Enter' || k === 'p' || k === 'P') {
    audioInit(); e.preventDefault();
  }
  if (S.over && (k === ' ' || k === 'Enter')) { if (S.fade <= 0.01) S.fade = -1; return; }
  if (k === 'ArrowLeft') moveHand(-1, 0);
  else if (k === 'ArrowRight') moveHand(1, 0);
  else if (k === 'ArrowUp') moveHand(0, -1);
  else if (k === 'ArrowDown') moveHand(0, 1);
  else if (k === ' ') { if (S.stage === 3) { if (!e.repeat) squeeze(); } else keyStretch = true; }
  else if (k === 'p' || k === 'P' || k === 'Enter') { if (S.stage === 3) squeeze(); else reachForPopcorn(); }
});
addEventListener('keyup', e => { if (e.key === ' ') keyStretch = false; });

/* ---------- sound ---------- */
let AC = null, master, filmBus, filmLP, roomBus, noiseBuf, rustleG, verb;
function audioInit() {
  if (AC) { if (AC.state === 'suspended' && !document.hidden) AC.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  AC = new C();
  master = AC.createGain(); master.gain.value = .8; master.connect(AC.destination);
  filmLP = AC.createBiquadFilter(); filmLP.type = 'lowpass'; filmLP.frequency.value = 5000;
  filmBus = AC.createGain(); filmBus.gain.value = .5; filmBus.connect(filmLP);
  // a big soft room for the film
  const len = AC.sampleRate * 1.6, ib = AC.createBuffer(2, len, AC.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ib.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
  verb = AC.createConvolver(); verb.buffer = ib;
  const wet = AC.createGain(); wet.gain.value = .35;
  filmLP.connect(master); filmLP.connect(verb); verb.connect(wet); wet.connect(master);
  roomBus = AC.createGain(); roomBus.gain.value = 1; roomBus.connect(master);
  noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
  const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const rs = AC.createBufferSource(); rs.buffer = noiseBuf; rs.loop = true;
  const rf = AC.createBiquadFilter(); rf.type = 'bandpass'; rf.frequency.value = 2600; rf.Q.value = .7;
  rustleG = AC.createGain(); rustleG.gain.value = 0; rs.connect(rf); rf.connect(rustleG); rustleG.connect(roomBus); rs.start();
  // join the film where it is
  const sc = FILM[S.si]; if (sc) music(sc, AC.currentTime - (S.t - sc.t0));
}
function tone(dest, type, f, t, d, g, o) {
  if (!AC || t + d < AC.currentTime) return;
  o = o || {};
  const os = AC.createOscillator(), gn = AC.createGain();
  os.type = type; os.frequency.setValueAtTime(f, Math.max(t, 0));
  if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + d);
  if (o.det) os.detune.value = o.det;
  const a = o.a || .01, ts = Math.max(t, AC.currentTime);
  gn.gain.setValueAtTime(0, ts); gn.gain.linearRampToValueAtTime(g, ts + a);
  if (o.hold) { gn.gain.setValueAtTime(g, t + d - (o.r || .3)); gn.gain.linearRampToValueAtTime(0, t + d); }
  else gn.gain.exponentialRampToValueAtTime(.0008, t + d);
  os.connect(gn); gn.connect(dest); os.start(ts); os.stop(t + d + .05);
}
function noise(dest, t, d, g, type, f, q, o) {
  if (!AC || t + d < AC.currentTime) return;
  o = o || {};
  const s = AC.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q || 1;
  const gn = AC.createGain(), ts = Math.max(t, AC.currentTime), a = o.a || .005;
  gn.gain.setValueAtTime(0, ts); gn.gain.linearRampToValueAtTime(g, ts + a);
  if (o.hold) { gn.gain.setValueAtTime(g, t + d - (o.r || .3)); gn.gain.linearRampToValueAtTime(0, t + d); }
  else gn.gain.exponentialRampToValueAtTime(.0008, t + d);
  s.connect(fl); fl.connect(gn); gn.connect(dest); s.start(ts, Math.random()); s.stop(t + d + .05);
}
const N = n => 220 * Math.pow(2, n / 12); // semitones from A3
function pad(notes, t, d, g) { for (const n of notes) { tone(filmBus, 'triangle', N(n), t, d, g, { a: 1.2, hold: 1, r: 1.5, det: -6 }); tone(filmBus, 'sine', N(n), t, d, g * .8, { a: 1.5, hold: 1, r: 1.5, det: 7 }); } }
function pluck(n, t, g) { tone(filmBus, 'triangle', N(n), t, .28, g || .12); }
function mumble(t, f) { if (!AC || t < AC.currentTime) return; noise(filmBus, t, .12, .1, 'bandpass', f * 5 + rnd(-80, 80), 4); tone(filmBus, 'sawtooth', f * rnd(.94, 1.08), t, .13, .03); }
function music(sc, t0) {
  if (!AC) return;
  const d = sc.d;
  if (sc.k === 'title') { pad([-9, -2, 3, 7], t0, d, .05); [3, 7, 10, 15, 19].forEach((n, i) => pluck(n, t0 + 1.5 + i * .45, .08)); }
  else if (sc.k === 'dawn') { pad([-4, 3, 8], t0, d / 2, .05); pad([-9, 0, 5], t0 + d / 2 - .5, d / 2 + .5, .05); for (let i = 0; i < 12; i++) pluck([8, 12, 15, 12][i % 4], t0 + 2 + i * 1.05, .05); }
  else if (sc.k === 'talk') { for (let t = .6; t < d - .3; t += rnd(.17, .3)) { const a = Math.floor(t / 3.5) % 2 === 0; if (Math.random() < .8) mumble(t0 + t, a ? 105 : 170); } }
  else if (sc.k === 'comedy') {
    const tune = [0, 4, 7, 4, 2, 5, 9, 5]; for (let i = 0; i < 30; i++) { const t = i * .36; if (t < 10.6) pluck(tune[i % 8] + 3, t0 + t, .09); }
    tone(filmBus, 'sine', 1400, t0 + 10.5, .7, .09, { to: 220 });
    for (let i = 0; i < 7; i++) noise(filmBus, t0 + 11.2 + i * .13 * (1 + i * .2), .25, .22 - i * .02, 'highpass', 2500 + i * 300, 1);
    pluck(-9, t0 + 13.3, .12); pluck(-2, t0 + 13.6, .12);
  }
  else if (sc.k === 'night') {
    tone(filmBus, 'sine', 49, t0, d - 3.2, .16, { a: 2, hold: 1, r: 1 });
    tone(filmBus, 'sine', 880, t0 + 6, d - 9.5, .018, { a: 5, hold: 1, r: .4, to: 1245 });
    tone(filmBus, 'sine', 932, t0 + 6, d - 9.5, .018, { a: 5, hold: 1, r: .4, to: 1320 });
    for (let i = 0; i < 7; i++) noise(filmBus, t0 + 3 + i * 2.6, .4, .03, 'lowpass', 300, 1);
    const ts = t0 + 22.3; [0, 1, 6, 7, 13].forEach(n => tone(filmBus, 'sawtooth', N(n - 12), ts, 1.4, .09, { a: .02 }));
    noise(filmBus, ts, .9, .3, 'bandpass', 1200, .5);
  }
  else if (sc.k === 'chase') {
    for (let i = 0; i < d / .1875 - 2; i++) { const t = t0 + i * .1875; noise(filmBus, t, .06, i % 4 === 2 ? .12 : .05, 'highpass', 5000, 1); if (i % 2 === 0) tone(filmBus, 'sawtooth', N([-24, -24, -21, -19][Math.floor(i / 8) % 4]), t, .17, .09); if (i % 8 === 0) tone(filmBus, 'sine', 110, t, .2, .25, { to: 45 }); }
    for (let i = 0; i < 4; i++) noise(filmBus, t0 + 2 + i * 4.6, 2.2, .07, 'bandpass', 500, 2, { a: 1, hold: 1, r: 1.1 });
  }
  else if (sc.k === 'rain') { noise(filmBus, t0, d, .09, 'lowpass', 2200, .4, { a: 1, hold: 1, r: 1.5 }); [3, 0, -2, -5, 3, 2, -2, -9].forEach((n, i) => tone(filmBus, 'sine', N(n), t0 + 2 + i * 2.2, 2.4, .09)); }
  else if (sc.k === 'love') {
    const ch = [[-7, 2, 9, 14], [-9, 0, 9, 16], [-12, 2, 7, 14], [-7, 2, 9, 18]];
    ch.forEach((c, i) => { const g = i === 2 ? .065 : .04; for (const n of c) tone(filmBus, 'sawtooth', N(n), t0 + i * d / 4, d / 4 + .8, g * .5, { a: 1.6, hold: 1, r: 1.6, det: rnd(-9, 9) }); pad(c.slice(1), t0 + i * d / 4, d / 4 + .8, g * .6); });
  }
  else if (sc.k === 'finale') { pad([-12, -5, 0, 4], t0, d, .05); for (let i = 0; i < 9; i++) { const t = t0 + .8 + i * 2.1; tone(filmBus, 'sine', 95, t, .7, .35, { to: 38 }); noise(filmBus, t + .05, 1.3, .1, 'highpass', 3000, .5); } [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => pluck(n, t0 + 13 + i * .5, .1)); }
  else if (sc.k === 'end') { pad([-9, -2, 3, 7, 10], t0, d + 1, .06); }
  else if (sc.k === 'credits') { const w = [3, 7, 10, 7, 5, 8, 12, 8, 0, 3, 7, 3, 2, 5, 10, 5]; for (let i = 0; i < 16 * 3; i++) { const t = i * .5; if (t < d - 2) { pluck(w[i % 16], t0 + t, .07); if (i % 4 === 0) tone(filmBus, 'triangle', N(w[i % 16] - 24), t0 + t, 1.6, .08); } } }
}
function laughSound(size) {
  if (!AC) return; const t = AC.currentTime + .05;
  for (let v = 0; v < 5; v++) { const f = [500, 800, 1100, 1500, 2100][v], off = rnd(0, .25), rate = rnd(.15, .21); for (let i = 0; i < 12; i++) noise(roomBus, t + off + i * rate, .14, size * .07 * Math.pow(.84, i), 'bandpass', f, 3); }
}
function gasp() { if (!AC) return; const t = AC.currentTime; for (let i = 0; i < 3; i++) noise(roomBus, t + i * .04, .5, .08, 'bandpass', 1500 + i * 500, 2, { a: .08 }); }
function thump(g, f) { if (!AC) return; tone(roomBus, 'sine', f || 62, AC.currentTime, .16, g, { to: 38 }); }
function crunch() { if (!AC) return; const t = AC.currentTime; for (let i = 0; i < 7; i++) noise(roomBus, t + i * rnd(.08, .14), .05, .05, 'bandpass', rnd(2500, 6000), 3); }
function shuffle() { if (!AC) return; const t = AC.currentTime; for (let i = 0; i < 6; i++) noise(roomBus, t + i * .55, .5, .06, 'lowpass', 500, 1, { a: .2 }); }
document.addEventListener('visibilitychange', () => { if (!AC) return; if (document.hidden) AC.suspend(); else AC.resume(); });

/* ---------- what the other hand does ---------- */
function warm(x) { S.W = clamp(S.W + x, 0, 1); }
function tense(sec) { S.tLiftT = 1; S.tLiftUntil = S.t + sec; }
function hold() {
  S.stage = 3; S.best = 3; S.offer = false; S.pull = 0; S.hook = 0; S.tFlipT = -1; S.pk = 0; S.tpk = 0;
  S.hr += 30; thump(.5, 70); say('They are holding your hand.');
}
function letGo(g) { S.stage = 0; S.tFlipT = 1; S.hxT = S.hx = S.tx + 2 * reachOf(0) + g; S.pull = 0; S.hook = 0; S.pk = 0; S.grab = 0; }
function contact() {
  if (S.offer) { hold(); return; }
  if (S.W >= .45) {
    S.stage = 1; S.best = Math.max(S.best, 1); S.touchT = 0; S.hr += 25; thump(.35, 70);
    say('Your little fingers are touching. Neither of you moves.');
  } else {
    // the mutual flinch, as if the armrest were hot
    S.txT = Math.max(-62, S.tx - 13); S.hxT = S.hx + 7; S.tpk = 0; S.pk = 0; warm(.1); tense(2); S.hr += 20; S.jolt = .5;
    say('You touched. Both hands spring apart.');
  }
}
function noticed() {
  S.sus = 0; S.grace = S.t + 2.5;
  if (S.W < .4) { S.txT = Math.max(-60, S.tx - rnd(8, 12)); warm(-.03); tense(2.2); say('They noticed. Their hand moves away a little.'); }
  else if (S.W < .6) { tense(2.6); warm(.02); say('They noticed. Their hand goes very still.'); }
  else { tense(.8); warm(.03); S.init = Math.min(S.init, 1.3); say('They noticed.'); }
}
function fire(ev) {
  if (ev === 'laugh') {
    S.laugh = 2.6; laughSound(1); warm(.04); if (S.stage === 0 && gap() < 15) warm(.04);
    if (S.stage === 0 && S.W > .45 && S.tAway < .1) S.txT = Math.min(S.txT + 1.5, S.tx + Math.max(0, gap() - 1.5));
  } else if (ev === 'scare') {
    S.jolt = 1; gasp(); S.hr += 40;
    if (S.stage === 0 && gap() < 12 && S.W >= .4 && S.tAway < .1 && !S.reach.s && !S.treach.s && !S.tGone) { S.tx = S.txT = S.tx + gap() * .5; hold(); S.grab = 4.5; say('They grabbed your hand.'); }
    else if (S.stage === 3) { S.sq = 1; S.tsq = 1; }
  } else if (ev === 'pass') {
    if (S.stage < 3 && !S.reach.s && !S.treach.s) { S.passing = true; S.pass = 0; shuffle(); say('Somebody is squeezing past along the row. Both of you move your arms.'); if (S.stage > 0) { S.stage = 0; S.hook = 0; S.offer = false; S.tFlipT = 1; } }
  } else if (ev === 'kiss') {
    if (S.stage >= 1) warm(.08);
    else if (gap() < 10 && S.W >= .6) S.init = 0;
  }
}

function update(dt) {
  S.t += dt;
  if (S.fade > 0) S.fade = Math.max(0, S.fade - dt * .8);
  else if (S.fade < 0) { S.fade -= dt * 1.2; if (S.fade < -2) { startDate(); update(0); return; } }

  /* film */
  let si = FILM.length - 1;
  for (let i = 0; i < FILM.length; i++) if (S.t < FILM[i].t0 + FILM[i].d) { si = i; break; }
  const sc = FILM[si], st = S.t - sc.t0;
  if (si !== S.si) { S.si = si; if (S.t < FILM_LEN) music(sc, AC ? AC.currentTime - st : 0); if (sc.k === 'end' && (S.tAway > .5 || S.W < .2)) { S.tGone = true; S.tAwayT = 1; } }
  if (sc.ev) for (const [et, name] of sc.ev) { const key = si + name; if (st >= et && !S.fired[key]) { S.fired[key] = 1; fire(name); } }
  let b = sc.b, L = sc.L;
  if (sc.k === 'night' && st > 22.3) { b = .8; L = [.6, 1, .6]; }
  if (sc.k === 'finale') b = .35 + .3 * Math.pow(Math.max(0, Math.sin((st - .8) / 2.1 * Math.PI * 2 - 1.2)), 2);
  const lk = Math.min(1, dt * 2.5);
  for (let i = 0; i < 3; i++) S.light[i] = lerp(S.light[i], L[i], lk);
  S.bright = lerp(S.bright, b, lk);
  if (sc.k === 'credits') S.house = clamp((st - 5) / 7, 0, 1);
  S.awk = sc.k === 'love' ? 2.4 : 1;
  S.laugh = Math.max(0, S.laugh - dt); S.jolt = Math.max(0, S.jolt - dt * 1.4);
  let cover = sc.c; if (S.laugh > 0) cover = Math.max(cover, .9); if (S.reach.s === 3 || S.postReach > 0) cover = Math.max(cover, .85);
  cover *= 1 - S.house; S.cover = cover;
  S.postReach = Math.max(0, (S.postReach || 0) - dt);

  /* squeezing past */
  if (S.passing) { S.pass += dt / 5.2; if (S.pass >= 1) { S.passing = false; } }
  const wantLift = S.passing && S.pass < .72;
  const wasLift = S.lifted;
  S.lifted = clamp(S.lifted + (wantLift ? dt * 2.2 : -dt * 1.4), 0, 1);
  if (wasLift > 0 && S.lifted === 0 && !S.tGone) {
    // they put it back a little nearer, or not
    const g = gap(); S.txT = S.tx = S.tx + (S.W >= .45 ? Math.min(7, Math.max(0, g - 3)) : -7); S.postReach = 1.2;
  }

  const busy = S.lifted > 0 || S.over || !!S.exit;

  /* your hand */
  const stretching = (keyStretch || (ptr.down && performance.now() - ptr.lastMove > 320 && performance.now() - ptr.t0 > 320)) && S.stage === 0 && !S.reach.s && !busy;
  const phx = S.hx, ppk = S.pk;
  if (S.stage <= 1 && !S.reach.s) {
    S.hx += (S.hxT - S.hx) * Math.min(1, dt * 9); S.hy += (S.hyT - S.hy) * Math.min(1, dt * 9);
    if (S.stage === 0) S.pk = clamp(S.pk + (stretching ? dt * .3 : -dt * .5), 0, 1);
    let g = gap();
    if (g < 0 && S.tAway < .3 && S.lifted === 0 && !S.treach.s) {
      if (S.pk > ppk) S.pk = Math.max(ppk, S.pk + g / 19); g = gap();
      if (g < 0) { S.hx -= g; S.hxT = Math.max(S.hxT, S.hx - .3); }
    }
  }
  const toward = Math.max(0, phx - S.hx) + Math.max(0, S.pk - ppk) * 19 * .35, away = Math.max(0, S.hx - phx);
  S.speed = lerp(S.speed, (toward + away) / Math.max(dt, .001), Math.min(1, dt * 8));
  S.still = S.speed < .6 ? S.still + dt : 0;
  if (AC) rustleG.gain.setTargetAtTime(clamp(S.speed / 300, 0, .05) + (S.passing && S.pass < .8 ? .03 : 0), AC.currentTime, .05);

  const tHere = S.tAway < .1 && S.lifted === 0 && !S.treach.s && !S.tGone;
  let g = gap();

  /* being noticed */
  if (S.stage === 0 && tHere && !S.reach.s && g < 45) {
    if (S.t > (S.grace || 0)) S.sus += (toward + away * .25) * (1 - cover) * S.awk * .08;
    if (toward / Math.max(dt, .001) > 70 && g < 22 && cover < .8) { S.sus = 0; S.grace = S.t + 2; S.txT = Math.max(-62, S.tx - 16); warm(-.14); tense(3); S.hr += 15; say('Too fast. Their hand pulls away.'); }
    if (S.sus >= 1) noticed();
  }
  S.sus = Math.max(0, S.sus - dt * .12);

  /* their hand */
  if (S.tLiftT && S.t > S.tLiftUntil) S.tLiftT = 0;
  S.tLift += (S.tLiftT - S.tLift) * Math.min(1, dt * 7);
  S.tx += clamp(S.txT - S.tx, -dt * 45, dt * 3.2);
  S.tFlip += clamp(S.tFlipT - S.tFlip, -dt * 3, dt * 3);
  S.tAway += clamp(S.tAwayT - S.tAway, -dt * .8, dt * .9);
  S.drum = S.stage === 0 && S.W < .3 && tHere ? S.drum + dt : 0;

  if (S.stage === 0 && tHere && !busy) {
    // the tell: a little finger that leans your way
    const want = g < 34 ? clamp((S.W - .45) * 1.7, 0, .75) : 0;
    const ptk = S.tpk; S.tpk += clamp(want - S.tpk, -dt * .4, dt * .12);
    if (gap() < 1.5 && S.tpk > ptk && S.W < .85) S.tpk = ptk;
    if (S.still > 1.5 && g < 14) warm(.012 * dt);
    S.init -= dt;
    if (S.init <= 0) {
      S.init = rnd(8, 15);
      if (S.W >= .5 && S.still > 2.5 && (cover > .35 || Math.random() < .45)) {
        const room = S.W >= .85 || S.eager ? g + .2 : g - 1.5;
        if (room > .3) S.txT = S.tx + Math.min(room, S.eager ? 40 : rnd(2, 4.5));
      } else if (S.W < .18 && S.awayN < 2) { S.tAwayT = 1; S.awayN++; S.awayAt = S.t; say('Their hand leaves the armrest.'); }
    }
    if (gap() <= .4 && !S.reach.s) contact();
  }
  if (S.tAwayT === 1 && !S.tGone && S.awayN === 1 && S.t - S.awayAt > 20 && S.stage === 0) { S.tAwayT = 0; S.W = .32; S.txT = S.tx = -34; S.init = 12; }
  if (S.eager && S.stage === 0 && S.t > 7 && tHere && !busy) { S.W = Math.max(S.W, .9); S.init = Math.min(S.init, .5); }

  if (S.stage === 1) {
    if (gap() > 2.5) { S.stage = 0; warm(-.05); say('You moved away.'); }
    else {
      if (S.still > .3) S.touchT += dt; warm(.012 * dt);
      if (S.touchT > 4 && S.W >= .55 && tHere && !busy) { S.stage = 2; S.best = Math.max(S.best, 2); S.linkT = 0; S.pull = 0; S.hr += 25; thump(.4, 70); say('Their little finger hooks over yours.'); }
    }
  } else if (S.stage === 2) {
    S.linkT += dt; warm(.012 * dt);
    S.hook += ((S.offer ? 0 : 1) - S.hook) * Math.min(1, dt * 4);
    S.hx = S.hxT = S.tx + reachOf(S.tpk) + reachOf(S.pk) - 9 * S.hook;
    S.pull *= Math.pow(.6, dt);
    if (S.pull > 12) { letGo(9); warm(-.08); say('You unhooked your finger.'); }
    else if (S.pull < -7) {
      if (S.offer || S.W >= .6) hold();
      else { letGo(4); S.txT = Math.max(-62, S.tx - 16); warm(-.1); tense(2); say('Too soon. Their hand slips away.'); }
    }
    else if (!S.offer && !S.offerSpent && S.linkT > 6 && S.W >= .72) { S.offer = true; S.offerT = 0; S.tFlipT = -1; S.tpk = 0; say('They turn their hand over, palm up, and leave it there.'); }
    else if (S.offer) { S.offerT += dt; if (S.offerT > 12) { S.offer = false; S.offerSpent = true; S.tFlipT = 1; warm(-.06); S.stage = 1; S.touchT = 0; say('They turn their hand back over.'); } }
  } else if (S.stage === 3) {
    S.hx = S.hxT = lerp(S.hx, S.tx + 8, Math.min(1, dt * 6)); S.hy = S.hyT = lerp(S.hy, -3, Math.min(1, dt * 6));
    S.pull *= Math.pow(.7, dt);
    if (!S.settled) S.clammy = Math.min(1, S.clammy + dt / 55);
    warm(.01 * dt);
    if (S.tsqAt > 0 && S.t >= S.tsqAt) { S.tsqAt = -1; S.tsq = 1; thump(.4, 75); warm(.01); }
    if (S.grab > 0) { S.grab -= dt; if (S.grab <= 0 && S.W < .7 && !S.exit) { letGo(6); warm(.15); say('They let go, and leave their hand where it is.'); } }
    if (S.pull > 26 && !S.exit && !S.settled) { letGo(11); S.offer = true; S.offerT = 0; S.tFlipT = -1; S.clammy *= .3; say('You let go. Their hand stays open.'); }
  }
  if (S.stage === 0 && S.offer) { S.offerT += dt; if (S.offerT > 6) { S.offer = false; S.tFlipT = 1; } }
  S.sq = Math.max(0, S.sq - dt * 3); S.tsq = Math.max(0, S.tsq - dt * 2.5);

  /* popcorn */
  stepReach(S.reach, dt, true); stepReach(S.treach, dt, false);
  if (!S.treach.s && !busy && !S.tGone && S.tAway < .1 && (S.stage <= 1 || S.settled)) {
    S.tReachIn -= dt;
    if (S.tReachIn <= 0) {
      S.tReachIn = rnd(22, 38);
      if (S.pop > 0 || (S.reach.s && S.W > .6)) { if (S.stage === 1) S.stage = 0; S.treach = { s: 1, r: 0, t: 0 }; }
    }
  }
  if (S.reach.s === 2 && S.treach.s === 2 && !S.bucketTouch) {
    S.bucketTouch = true; warm(S.pop <= 0 ? .2 : .1); S.reach.t -= 1; S.treach.t -= 1; S.hr += 30; thump(.35, 70);
    say(S.pop <= 0 ? 'Both hands are in the empty bucket.' : 'Your hands meet in the popcorn.');
  }
  if (!S.reach.s || !S.treach.s) S.bucketTouch = false;

  /* how closely you are watching the hands instead of the film */
  g = gap();
  const zt = S.settled ? .12 : S.exit ? 0 : (S.reach.s || S.treach.s || S.lifted > 0) ? .2 : S.stage >= 1 ? 1 : S.tAway > .5 ? 0 : clamp(1 - (g - 3) / 22, 0, 1) * .85;
  S.z += (zt - S.z) * Math.min(1, dt * (zt < S.z ? 2.6 : 1.1));
  S.zc += ((S.stage >= 1 && !S.reach.s && !S.settled && !S.exit ? 1 : 0) - S.zc) * Math.min(1, dt * .9);
  const hrT = S.settled ? 62 : 68 + 55 * S.z + 25 * S.zc - (S.stage === 3 ? clamp(S.t - 0, 0, 20) : 0);
  S.hr += (hrT - S.hr) * Math.min(1, dt * .35);
  S.beat += dt * S.hr / 60;
  if (S.beat >= 1) { S.beat -= 1; S.pulse = 1; const hg = S.settled ? 0 : .04 + .5 * S.z * S.z + .2 * S.zc; if (AC && hg > .05) { tone(roomBus, 'sine', 58, AC.currentTime, .13, hg, { to: 36 }); tone(roomBus, 'sine', 50, AC.currentTime + 18 / S.hr, .12, hg * .6, { to: 34 }); } }
  S.pulse = Math.max(0, S.pulse - dt * 4);
  if (AC) { filmLP.frequency.setTargetAtTime(lerp(5200, 650, clamp(S.z + S.zc * .3, 0, 1)), AC.currentTime, .3); filmBus.gain.setTargetAtTime(lerp(.5, .28, S.z), AC.currentTime, .3); }

  /* the lights */
  if (S.house > .45 && !S.parted && (S.stage === 1 || S.stage === 2)) { S.parted = true; S.stage = 0; S.offer = false; S.tFlipT = 1; S.hook = 0; S.txT = S.tx - 10; S.hxT = S.hx + 9; S.pk = 0; S.tpk = 0; say('The lights come up. Both hands move apart.'); }
  if (S.t >= FILM_LEN && !S.exit) {
    const kind = S.tGone ? 'gone' : S.stage === 3 ? 'held' : S.W >= .5 ? 'warm' : 'polite';
    S.exit = { t: 0, kind };
    if (kind === 'gone' || S.W < .25) { save.p++; save.d = 0; save.held = false; }
    else { save.d++; save.held = kind === 'held' || (kind === 'warm' && S.best >= 2); }
    persist();
    say(kind === 'held' ? 'They stand up, still holding your hand.' : kind === 'warm' ? 'They stand, then reach back and squeeze your hand once, in the light.' : kind === 'gone' ? 'They have already gone.' : 'They pick up their coat.');
  }
  if (S.exit) { S.exit.t += dt; if (S.exit.t > 7.5 && !S.over) { S.over = true; } }
}
function stepReach(R, dt, mine) {
  if (!R.s) return;
  R.t += dt;
  if (R.s === 1) { R.r = Math.min(1, R.r + dt / .85); if (R.r >= 1) { R.s = 2; R.t = 0; crunch(); S.pop = Math.max(0, S.pop - .075); } }
  else if (R.s === 2) { if (R.t > 1.25) { R.s = 3; } }
  else { R.r = Math.max(0, R.r - dt / .9); if (R.r <= 0) { R.s = 0; if (mine) S.postReach = 1.6; else if (S.W >= .5 && S.stage === 0) S.txT = S.tx + clamp(gap() - 2, 0, 4); } }
}

/* ---------- drawing ---------- */
const BUCKET = [0, 172];
function rr(x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function cap(x1, y1, x2, y2, w, col) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }

const FB = [-27, -9, 9, 27], FL = [58, 66, 61, 46], FA = [-6, -2, 2, 8], FW = [16, 16.5, 15.5, 13.5];
// a right hand, palm down, fingers toward the screen. o: skin, nail, pk, lift, curl, drum, flip, shadow
function hand(x, y, rot, mirror, o) {
  const flip = o.flip == null ? 1 : o.flip, up = flip < 0;
  const skin = o.skin, dark = mix(skin, '#4a1d24', .28), lite = mix(skin, '#fff2e0', .45);
  for (let pass = 0; pass < 2; pass++) {
    const sh = pass === 0;
    ctx.save();
    if (sh) ctx.translate(3 + 7 * (o.lift || 0), 4 + 9 * (o.lift || 0));
    ctx.translate(x, y); ctx.rotate(rot); ctx.scale((mirror ? -1 : 1) * (Math.abs(flip) * .8 + .2) * (flip < 0 ? -1 : 1), 1);
    const s = 1 + .03 * (o.lift || 0) - .035 * (o.sq || 0); ctx.scale(s, s);
    const col = sh ? 'rgba(20,4,10,.42)' : skin;
    // thumb
    cap(-30, 12, -30 - 34, 12 - 30, 19, col);
    // fingers
    for (let i = 0; i < 4; i++) {
      let a = (FA[i] + (i === 3 ? (o.pk || 0) * 24 : 0) + (o.splay || 0) * (i - 1.5) * 3) * D;
      let len = FL[i] * (1 - .38 * (o.curl || 0));
      if (o.drum) { const ph = (o.drum * 2.2 - i * .13) % 1; if (ph > 0 && ph < .25) len *= 1 - .12 * Math.sin(ph / .25 * Math.PI); }
      const bx = FB[i], by = -30, ex = bx + Math.sin(a) * len, ey = by - Math.cos(a) * len;
      cap(bx, by, ex, ey, FW[i], col);
      if (!sh) {
        if (!up) {
          ctx.strokeStyle = dark; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
          const mx = bx + Math.sin(a) * len * .5, my = by - Math.cos(a) * len * .5, px = Math.cos(a), py = Math.sin(a);
          ctx.beginPath(); ctx.moveTo(mx - px * 4.5, my - py * 4.5); ctx.lineTo(mx + px * 4.5, my + py * 4.5); ctx.stroke();
          // nail
          const nx = bx + Math.sin(a) * (len - 2), ny = by - Math.cos(a) * (len - 2);
          cap(nx - Math.sin(a) * 4, ny + Math.cos(a) * 4, nx + Math.sin(a) * 1.5, ny - Math.cos(a) * 1.5, FW[i] * .56, o.nail || lite);
        } else {
          ctx.strokeStyle = dark; ctx.lineWidth = 1; ctx.beginPath();
          for (const f of [.3, .62]) { const mx = bx + Math.sin(a) * len * f, my = by - Math.cos(a) * len * f; ctx.moveTo(mx - 4, my); ctx.lineTo(mx + 4, my); }
          ctx.stroke();
        }
      }
    }
    // palm
    ctx.fillStyle = col; rr(-37, -40, 74, 84, 22); ctx.fill();
    if (!sh) {
      ctx.strokeStyle = dark; ctx.lineCap = 'round';
      if (!up) { ctx.lineWidth = 1.2; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(FB[i], -27, 5.5, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); } if (!o.nail) { /* thumbnail */ } cap(-61, -15, -64, -18, 10, o.nail || lite); }
      else { ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(-26, -18); ctx.quadraticCurveTo(0, -6, 30, -20); ctx.moveTo(-30, -2); ctx.quadraticCurveTo(-4, 4, 26, -6); ctx.moveTo(-14, -22); ctx.quadraticCurveTo(-22, 10, -6, 38); ctx.stroke(); ctx.fillStyle = mix(skin, '#fff2e0', .16); ctx.beginPath(); ctx.ellipse(-20, 14, 13, 20, -.3, 0, 7); ctx.fill(); }
      if (o.clammy > .15 && !up) { ctx.strokeStyle = 'rgba(255,255,255,' + (o.clammy * .5).toFixed(2) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(4, 2, 22, -2.3, -1.5); ctx.stroke(); ctx.beginPath(); ctx.arc(-2, 6, 14, -2.1, -1.4); ctx.stroke(); }
    }
    ctx.restore();
  }
}
function arm(ex, ey, wx, wy, sleeve, cuff, lift, extra) {
  const dx = wx - ex, dy = wy - ey, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
  const cx = wx - ux * 6, cy = wy - uy * 6;
  cap(ex + 4 + 6 * lift, ey + 6 + 8 * lift, cx + 4 + 6 * lift, cy + 6 + 8 * lift, 62, 'rgba(20,4,10,.4)');
  cap(ex, ey, cx, cy, 62, sleeve);
  ctx.lineCap = 'butt'; ctx.strokeStyle = cuff; ctx.lineWidth = 64; ctx.beginPath(); ctx.moveTo(cx - ux * 22, cy - uy * 22); ctx.lineTo(cx, cy); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 1.2; ctx.beginPath();
  for (let i = -3; i <= 3; i++) { const ox = -uy * i * 8.5, oy = ux * i * 8.5; ctx.moveTo(cx - ux * 22 + ox, cy - uy * 22 + oy); ctx.lineTo(cx + ox, cy + oy); }
  ctx.stroke();
  if (extra === 'button') { ctx.fillStyle = '#e9dcc0'; ctx.beginPath(); ctx.arc(cx - ux * 11 + uy * 18, cy - uy * 11 - ux * 18, 4, 0, 7); ctx.fill(); }
  if (extra === 'watch') { ctx.lineCap = 'butt'; ctx.strokeStyle = '#2a2a30'; ctx.lineWidth = 56; ctx.beginPath(); ctx.moveTo(cx + ux * 1, cy + uy * 1); ctx.lineTo(cx + ux * 12, cy + uy * 12); ctx.stroke(); ctx.fillStyle = '#d8d2bd'; ctx.beginPath(); ctx.arc(cx + ux * 6.5, cy + uy * 6.5, 11, 0, 7); ctx.fill(); }
}

function drawBucket() {
  const [bx, by] = BUCKET, R = 44;
  ctx.fillStyle = 'rgba(20,4,10,.4)'; ctx.beginPath(); ctx.arc(bx + 5, by + 7, R + 2, 0, 7); ctx.fill();
  for (let i = 0; i < 16; i++) { ctx.fillStyle = i % 2 ? '#f3ead6' : '#d2303a'; ctx.beginPath(); ctx.moveTo(bx, by); ctx.arc(bx, by, R, i * Math.PI / 8, (i + 1) * Math.PI / 8 + .01); ctx.fill(); }
  ctx.fillStyle = '#6e1c22'; ctx.beginPath(); ctx.arc(bx, by, R - 7, 0, 7); ctx.fill();
  ctx.fillStyle = '#e9dcc0'; ctx.beginPath(); ctx.arc(bx, by, R - 20, 0, 7); ctx.fill(); // the bottom
  const n = Math.round(S.pop * 46) + 3;
  for (let i = 0; i < n; i++) {
    const h = Math.sin(i * 12.9898 + S.popSeed) * 43758.5453, u = h - Math.floor(h), h2 = Math.sin(i * 78.233 + S.popSeed) * 12345.678, v = h2 - Math.floor(h2);
    const rad = Math.sqrt(u) * (R - 14) * (n < 8 ? .55 : 1), an = v * 6.283, px = bx + Math.cos(an) * rad, py = by + Math.sin(an) * rad;
    ctx.fillStyle = i % 3 ? '#fbf1cf' : '#f3d877'; ctx.beginPath(); ctx.arc(px, py, 6.5, 0, 7); ctx.arc(px + 4, py - 3, 4.5, 0, 7); ctx.arc(px - 3, py + 4, 4, 0, 7); ctx.fill();
  }
}

function foreground() {
  const w = S.who, lit = S.house;
  const xa = view.fx - view.W / 2 / view.sc - 20, xb = view.fx + view.W / 2 / view.sc + 20;
  const ya = view.fy - (view.cy) / view.sc - 20, yb = view.fy + (view.H - view.cy) / view.sc + 20;
  ctx.fillStyle = '#3a1a22'; ctx.fillRect(xa, ya, xb - xa, yb - ya);
  // carpet flecks would be lost in the dark; a strip of aisle lights instead
  const i0 = Math.floor(xa / 560) - 1, i1 = Math.ceil(xb / 560);
  for (let i = i0; i <= i1; i++) {
    const sx = i * 560;
    // seat backs of the row in front
    ctx.fillStyle = '#7d1a2a'; rr(sx + 40, -420, 480, 170, 46); ctx.fill();
    ctx.fillStyle = '#a3283a'; rr(sx + 52, -412, 456, 40, 20); ctx.fill();
    // our cushions
    ctx.fillStyle = '#b02c40'; rr(sx + 44, -150, 472, 640, 50); ctx.fill();
    ctx.strokeStyle = '#8a1e30'; ctx.lineWidth = 4; rr(sx + 62, -132, 436, 620, 40); ctx.stroke();
    // who is in it
    const leg = i === -1 ? w.leg : i === 0 ? '#2f4a80' : i === 1 ? '#6b6b70' : null;
    if (leg && !(i === -1 && S.exit && S.exit.t > (S.exit.kind === 'warm' ? 6.2 : 2.4)) && !(i === 0 && S.exit && S.exit.kind === 'held' && S.exit.t > 2.4)) {
      for (const lx of [150, 400]) { ctx.fillStyle = 'rgba(20,4,10,.35)'; rr(sx + lx - 72 + 6, -230 + 8, 150, 760, 70); ctx.fill(); ctx.fillStyle = leg; rr(sx + lx - 75, -230, 150, 760, 70); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.16)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx + lx + 40, -190); ctx.lineTo(sx + lx + 44, 500); ctx.stroke(); }
    } else if (i === -2) { ctx.fillStyle = '#31564e'; ctx.beginPath(); ctx.ellipse(sx + 280, 120, 190, 150, .3, 0, 7); ctx.fill(); ctx.fillStyle = '#27463f'; ctx.beginPath(); ctx.ellipse(sx + 330, 60, 90, 70, -.4, 0, 7); ctx.fill(); }
  }
  for (let i = i0; i <= i1 + 1; i++) {
    const ax = i * 560;
    if (i === 0 && S.settled) { // folded up between the seat backs, out of the way
      ctx.fillStyle = '#34202a'; rr(-30, 330, 60, 200, 20); ctx.fill(); continue;
    }
    ctx.fillStyle = 'rgba(20,4,10,.35)'; rr(ax - 48 + 6, -150 + 8, 100, 700, 40); ctx.fill();
    ctx.fillStyle = '#34202a'; rr(ax - 50, -232, 100, 780, 44); ctx.fill();
    ctx.fillStyle = '#46303a'; rr(ax - 40, -120, 80, 660, 34); ctx.fill();
    ctx.fillStyle = '#1c1016'; ctx.beginPath(); ctx.arc(ax, -182, 37, 0, 7); ctx.fill();
    if (i === 0) { ctx.fillStyle = '#efe9da'; ctx.beginPath(); ctx.arc(0, -182, 31, 0, 7); ctx.fill(); ctx.strokeStyle = '#d6cfbc'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -182, 24, 0, 7); ctx.stroke(); cap(-4, -180, -26, -214, 5, '#d2303a'); cap(-12, -192, -15, -197, 5, '#f3ead6'); }
    if (i === 1) { arm(ax + 30, 420, ax - 4, 40, '#7b7f86', '#8f949c', 0); ctx.fillStyle = '#b98a6c'; rr(ax - 34, -40, 62, 86, 26); ctx.fill(); }
  }
  if (!S.settled) drawBucket();
  else { ctx.save(); ctx.translate(250, 60); drawBucket(); ctx.restore(); }

  /* the two hands */
  const tone = TONES[save.tone], jx = S.jolt > 0 ? Math.sin(S.jolt * 30) * S.jolt * 3 : 0;
  const lf = ease(S.lifted), sh = S.laugh > 0 && !RM ? Math.sin(S.t * 22) * Math.min(1, S.laugh) * 1.1 : 0;
  const trem = RM ? 0 : (Math.sin(S.t * 31) + Math.sin(S.t * 47.3)) * .28 * S.z * S.z * (S.stage === 3 ? .2 : 1);
  const ex = S.exit, B = S.settled ? [250 + BUCKET[0], 60 + BUCKET[1]] : BUCKET;

  // theirs
  let tr = ease(S.treach.r), ta = ease(S.tAway);
  let tX = S.tx + jx * .6, tY = S.ty + sh, tRot = 0, tLift = S.tLift + S.jolt;
  tX = lerp(tX, -170, lf); tY = lerp(tY, 130, lf);
  tX = lerp(tX, B[0] - 16, tr); tY = lerp(tY, B[1] - 4 + (S.treach.s === 2 ? Math.sin(S.t * 14) * 3 : 0), tr); tRot = 1.75 * tr;
  tX = lerp(tX, -200, ta); tY = lerp(tY, 330, ta); tRot += ta * .9;
  let exo = 0;
  if (ex) {
    if (ex.kind === 'held') exo = ease((ex.t - 1.2) / 3);
    else if (ex.kind === 'warm') { const go = ease(ex.t / 1.2) - ease((ex.t - 2.2) / 1) + ease((ex.t - 5) / 1.3); tX = lerp(tX, -220, go); tY = lerp(tY, 380, go); if (ex.t > 3.2 && ex.t < 5) { tX = S.hx - 10; tY = S.hy - 6; tLift = .6; } }
    else { const go = ease((ex.t - .6) / 1.6); tX = lerp(tX, -230, go); tY = lerp(tY, 400, go); tRot += go; }
  }
  const joined = S.stage === 3 && !S.treach.s && S.lifted === 0;
  const tElbow = [lerp(-152, -240, Math.max(ta, lf * .4)), 318];

  // yours
  let rr_ = ease(S.reach.r);
  let hX = S.hx + trem + jx, hY = S.hy + sh * .8 + trem * .6, hRot = 0;
  hX = lerp(hX, 175, lf); hY = lerp(hY, 120, lf);
  hX = lerp(hX, B[0] + 16, rr_); hY = lerp(hY, B[1] - 4 + (S.reach.s === 2 ? Math.sin(S.t * 13 + 1) * 3 : 0), rr_); hRot = -1.75 * rr_;
  const hElbow = [lerp(Math.max(152, S.hx + 56), 240, lf * .4), 318];

  ctx.save();
  if (exo > 0) ctx.translate(-260 * exo, -620 * exo);
  const tHidden = S.tGone && S.tAway > .97 || (ex && ex.kind !== 'held' && ex.kind !== 'warm' && ex.t > 2.4) || (ex && ex.kind === 'warm' && ex.t > 6.4);
  const tOver = ex && ex.kind === 'warm' && ex.t > 3.2 && ex.t < 5;
  const drawT = () => {
    if (tHidden) return;
    const wr = [tX - Math.sin(tRot) * -44, tY + Math.cos(tRot) * 44];
    arm(tElbow[0], tElbow[1], wr[0], wr[1], w.sleeve, w.cuff, tLift * .5, w.watch ? 'watch' : null);
    hand(tX, tY, tRot, false, { skin: w.skin, nail: w.nail, pk: S.tpk + (S.stage === 2 ? S.hook * .25 : 0), lift: tLift + lf + tr * .6, flip: joined ? -1 : S.tFlip, drum: S.drum > 2 ? S.drum : (FILM[S.si].k === 'chase' && S.stage === 0 && !RM ? S.t * .42 : 0), curl: tr * .5 + (joined || S.offer ? 0 : .05 + .04 * Math.sin(S.t * .7) - .05 * S.tLift), splay: S.offer ? .5 : S.tLift * .35, sq: tOver ? 1 : 0 });
  };
  const drawMe = () => {
    const wr = [hX + Math.sin(hRot) * -44, hY + Math.cos(hRot) * 44];
    arm(hElbow[0], hElbow[1], wr[0], wr[1], '#3f6ea8', '#5c8cc4', lf * .5, 'button');
    hand(hX, hY, hRot + (joined ? -.1 : 0), true, { skin: tone, pk: S.pk, lift: lf + rr_ * .6 + (joined ? .25 : 0), curl: rr_ * .5 + (joined ? .15 : 0), sq: S.sq, clammy: joined ? S.clammy : 0 });
  };
  if (tOver) { drawMe(); drawT(); }
  else if (S.stage === 2 && !S.offer) { drawMe(); drawT(); }
  else { drawT(); drawMe(); }
  if (joined) {
    // their fingertips, come up between yours
    ctx.save(); ctx.translate(hX, hY); ctx.rotate(hRot - .1);
    const k = 1 + .25 * S.tsq;
    for (const [fx, a] of [[-18, .1], [0, 0], [18, -.08], [39, -.3]]) { cap(fx, -40, fx + Math.sin(a) * 15 * k, -40 + 15 * k, 12.5, w.skin); cap(fx + Math.sin(a) * 9 * k, -40 + 9 * k, fx + Math.sin(a) * 14 * k, -40 + 14 * k, 7, w.nail || mix(w.skin, '#fff2e0', .45)); }
    cap(44, 26, 20, 14 - 3 * S.tsq + Math.sin(S.t * .9) * 2.5, 16, w.skin);
    ctx.restore();
  }
  ctx.restore();

  /* people squeezing past */
  if (S.passing || S.pass > 0 && S.pass < 1) {
    const p = S.pass;
    for (let k = 0; k < 2; k++) {
      const px = lerp(xb + 260 + k * 520, xa - 900 + k * 520, p), py = -205 + (RM ? 0 : Math.sin(p * 40 + k * 2) * 10);
      ctx.fillStyle = 'rgba(20,4,10,.4)'; ctx.beginPath(); ctx.ellipse(px + 14, py + 22, 150, 215, 0, 0, 7); ctx.fill();
      ctx.fillStyle = k ? '#3f3340' : '#59452f'; ctx.beginPath(); ctx.ellipse(px, py, 135, 205, 0, 0, 7); ctx.fill(); // coat and shoulders
      ctx.fillStyle = k ? '#2e2530' : '#463623'; ctx.beginPath(); ctx.ellipse(px + 30, py + 150, 80, 90, .3, 0, 7); ctx.fill(); // the bag, held high
      ctx.fillStyle = k ? '#c9c2b4' : '#2a1c18'; ctx.beginPath(); ctx.arc(px - 6, py, 74, 0, 7); ctx.fill(); // top of a head
      ctx.fillStyle = k ? '#e9e2d0' : '#3a2822'; ctx.beginPath(); ctx.arc(px - 22, py - 6, 46, 0, 7); ctx.fill();
    }
  }
}

/* the film, in a 240 x 100 frame */
function script(sz) { return 'italic ' + sz + 'px "Snell Roundhand","Apple Chancery","Lucida Handwriting","Segoe Script","URW Chancery L","Z003",cursive'; }
function film(sc, st) {
  const u = st / sc.d, k = sc.k;
  const tm = RM ? Math.floor(st / 2) * 2 : st;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (k === 'title' || k === 'end') {
    ctx.fillStyle = '#0e4b54'; ctx.fillRect(0, 0, 240, 100);
    ctx.strokeStyle = '#17616b'; ctx.lineWidth = .8; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(120, 150, 60 + i * 14, 0, 7); ctx.stroke(); }
    ctx.globalAlpha = ease(st / 1.5) * (1 - ease((st - sc.d + 1.2) / 1.2)); ctx.fillStyle = '#f6ecd2';
    const txt = k === 'end' ? 'The End' : S.title; let fs = k === 'end' ? 34 : 22; ctx.font = script(fs);
    const wd = ctx.measureText(txt).width; if (wd > 210) { fs *= 210 / wd; ctx.font = script(fs); }
    ctx.fillText(txt, 120, 46);
    ctx.fillRect(100, 66, 40, .6);
    ctx.globalAlpha = 1;
  } else if (k === 'dawn') {
    const g = ctx.createLinearGradient(0, 0, 0, 70); g.addColorStop(0, '#f6a56c'); g.addColorStop(1, '#fbe6a2'); ctx.fillStyle = g; ctx.fillRect(0, 0, 240, 100);
    ctx.fillStyle = '#fff4c9'; ctx.beginPath(); ctx.arc(170, 62 - u * 26, 13, 0, 7); ctx.fill();
    ctx.fillStyle = '#b67fa0'; ctx.beginPath(); ctx.moveTo(0, 66); ctx.quadraticCurveTo(50, 36, 110, 62); ctx.quadraticCurveTo(180, 40, 240, 64); ctx.lineTo(240, 100); ctx.lineTo(0, 100); ctx.fill();
    ctx.fillStyle = '#7d4f7c'; ctx.beginPath(); ctx.moveTo(0, 78); ctx.quadraticCurveTo(90, 60, 240, 80); ctx.lineTo(240, 100); ctx.lineTo(0, 100); ctx.fill();
    ctx.fillStyle = '#3c2a4a'; ctx.fillRect(0, 88, 240, 12); ctx.fillStyle = '#f6d98a'; for (let i = 0; i < 9; i++) ctx.fillRect(i * 30 - ((tm * 14) % 30), 93.5, 14, 1);
    const cx = lerp(-30, 150, u); ctx.fillStyle = '#d6322f'; rr(cx, 81, 26, 8, 2.5); ctx.fill(); rr(cx + 6, 76, 13, 7, 2.5); ctx.fill(); ctx.fillStyle = '#1d1420'; ctx.beginPath(); ctx.arc(cx + 6, 89.5, 2.6, 0, 7); ctx.arc(cx + 20, 89.5, 2.6, 0, 7); ctx.fill();
  } else if (k === 'talk') {
    const a = Math.floor(st / 3.5) % 2 === 0, alt = sc.t0 > 100;
    ctx.fillStyle = a ? (alt ? '#5d8f6f' : '#d9a441') : (alt ? '#c97a56' : '#7fa08a'); ctx.fillRect(0, 0, 240, 100);
    ctx.fillStyle = a ? '#00000022' : '#ffffff22'; ctx.fillRect(a ? 150 : 0, 0, 90, 100);
    ctx.save(); if (!a) { ctx.translate(240, 0); ctx.scale(-1, 1); }
    ctx.fillStyle = a ? '#3a2430' : '#283a44'; ctx.beginPath(); ctx.ellipse(86, 118, 62, 40, 0, 0, 7); ctx.fill();
    ctx.fillStyle = a ? '#e9b48e' : '#a8704e'; ctx.beginPath(); ctx.arc(92, 48, 27, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(114, 42); ctx.lineTo(127, 54); ctx.lineTo(113, 58); ctx.fill(); rr(80, 68, 20, 18, 4); ctx.fill();
    ctx.fillStyle = a ? '#5a2f24' : '#1d1418'; ctx.beginPath(); ctx.arc(86, 40, 28, Math.PI * .75, Math.PI * 1.9); ctx.fill();
    ctx.fillStyle = '#1d1418'; ctx.beginPath(); ctx.arc(106, 43, 2, 0, 7); ctx.fill();
    const open = RM ? .5 : .5 + .5 * Math.sin(st * 9 + Math.sin(st * 3.1) * 3); ctx.fillStyle = '#6a1f28'; ctx.beginPath(); ctx.ellipse(110, 63, 5, .8 + 2.6 * open, 0, 0, 7); ctx.fill();
    ctx.restore();
  } else if (k === 'comedy') {
    ctx.fillStyle = '#f5d046'; ctx.fillRect(0, 0, 240, 100);
    ctx.fillStyle = '#f9e38c'; ctx.fillRect(20, 14, 46, 34); ctx.fillRect(150, 10, 70, 22); ctx.fillStyle = '#ef8a3c'; ctx.fillRect(150, 32, 70, 3);
    for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? '#f6f1e2' : '#2a2a33'; ctx.fillRect(i * 15, 76 + j * 12, 15, 12); }
    const fallU = clamp((st - 10.6) / .9, 0, 1), px = lerp(20, 150, clamp(st / 10.6, 0, 1));
    ctx.save(); ctx.translate(px, 76); ctx.rotate(ease(fallU) * 1.45);
    ctx.fillStyle = '#2f6fb3'; rr(-8, -34, 16, 30, 5); ctx.fill(); ctx.fillStyle = '#e9b48e'; ctx.beginPath(); ctx.arc(0, -42, 8, 0, 7); ctx.fill(); ctx.fillStyle = '#f6f1e2'; rr(-9, -53, 18, 7, 3); ctx.fill();
    const step = fallU > 0 ? 0 : Math.sin(tm * 7) * 4; cap(-3, -5, -3 - step, 0, 5, '#1d2440'); cap(3, -5, 3 + step, 0, 5, '#1d2440');
    cap(6, -26, 16, -22, 4.5, '#2f6fb3');
    ctx.restore();
    for (let i = 0; i < 13; i++) {
      let x = px + 17 + Math.sin(tm * 2.2 + i * .35) * i * .32 * (1 - fallU), y = 53 - i * 2.6;
      if (fallU > 0) { const ft = st - 10.6, vx = 18 + i * 7, vy = -30 - i * 4; x += vx * ft; y = Math.min(96 - (i % 3) * 5, y + vy * ft + 90 * ft * ft); }
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#3a6fb5'; ctx.lineWidth = .7; ctx.beginPath(); ctx.ellipse(x, y, 8, 1.6, fallU > 0 ? i : 0, 0, 7); ctx.fill(); ctx.stroke();
    }
  } else if (k === 'night') {
    ctx.fillStyle = '#04060e'; ctx.fillRect(0, 0, 240, 100);
    ctx.strokeStyle = '#111a33'; ctx.lineWidth = 1; for (let i = 0; i < 5; i++) { const s = 1 - i * .19; ctx.strokeRect(120 - 110 * s, 50 - 46 * s, 220 * s, 92 * s); }
    const sw = Math.sin(tm * .6) * 42; const g = ctx.createRadialGradient(120 + sw, 54, 2, 120 + sw, 54, 34); g.addColorStop(0, 'rgba(200,210,160,.34)'); g.addColorStop(1, 'rgba(200,210,160,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(120 + sw, 54, 34, 0, 7); ctx.fill();
    if (u > .62 && st < 22.3) { ctx.fillStyle = 'rgba(190,255,190,' + (.25 + .5 * ease((u - .62) * 6)).toFixed(2) + ')'; ctx.beginPath(); ctx.arc(116, 49, .9, 0, 7); ctx.arc(124, 49, .9, 0, 7); ctx.fill(); }
    if (st >= 22.3) {
      const p = RM ? 1 : ease((st - 22.3) / .16), al = RM ? ease((st - 22.3) / .7) : 1; ctx.globalAlpha = al;
      ctx.save(); ctx.translate(120, 50); ctx.scale(.55 + .45 * p, .55 + .45 * p);
      ctx.fillStyle = '#b9f0b0'; ctx.beginPath(); ctx.ellipse(0, 0, 80, 56, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#04060e'; ctx.beginPath(); ctx.arc(-30, -14, 15, 0, 7); ctx.arc(30, -14, 15, 0, 7); ctx.fill(); ctx.fillStyle = '#f4f24a'; ctx.beginPath(); ctx.arc(-28, -12, 5, 0, 7); ctx.arc(32, -12, 5, 0, 7); ctx.fill();
      ctx.fillStyle = '#04060e'; ctx.beginPath(); ctx.moveTo(-46, 18); for (let i = 0; i <= 12; i++) ctx.lineTo(-46 + i * 7.7, 18 + (i % 2 ? 14 : 0)); ctx.lineTo(46, 38); ctx.lineTo(-46, 38); ctx.fill();
      ctx.restore(); ctx.globalAlpha = 1;
    }
  } else if (k === 'chase') {
    ctx.fillStyle = '#f08a3a'; ctx.fillRect(0, 0, 240, 100); ctx.fillStyle = '#f7c25e'; ctx.beginPath(); ctx.arc(60, 30, 16, 0, 7); ctx.fill();
    for (let l = 0; l < 3; l++) { ctx.fillStyle = ['#c95a2c', '#8f3b26', '#4a1f1c'][l]; const off = tm * (20 + l * 45); ctx.beginPath(); ctx.moveTo(0, 100); for (let x = 0; x <= 240; x += 8) ctx.lineTo(x, 58 + l * 13 + Math.sin((x + off) * (.03 + l * .012)) * (9 - l * 2)); ctx.lineTo(240, 100); ctx.fill(); }
    for (let c = 0; c < 2; c++) { const x = 70 + c * 78 + Math.sin(tm * 1.3 + c * 2) * 12, y = 84 + Math.sin((x + tm * 110) * .054) * 5; ctx.fillStyle = c ? '#d6322f' : '#16131a'; rr(x, y - 8, 28, 8, 2.5); ctx.fill(); rr(x + 6, y - 13, 14, 7, 2.5); ctx.fill(); ctx.fillStyle = '#f7e6c0'; ctx.beginPath(); ctx.arc(x + 7, y, 2.8, 0, 7); ctx.arc(x + 21, y, 2.8, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,230,190,.5)'; ctx.beginPath(); ctx.ellipse(x - 10, y - 2, 9, 3.5, 0, 0, 7); ctx.fill(); }
  } else if (k === 'rain') {
    ctx.fillStyle = '#243a5c'; ctx.fillRect(0, 0, 240, 100);
    const g = ctx.createRadialGradient(190, 26, 1, 190, 26, 40); g.addColorStop(0, 'rgba(255,220,150,.7)'); g.addColorStop(1, 'rgba(255,220,150,0)'); ctx.fillStyle = g; ctx.fillRect(140, 0, 100, 80);
    ctx.fillStyle = '#15233a'; ctx.fillRect(188.5, 26, 3, 74); ctx.fillRect(0, 88, 240, 12);
    const fx = lerp(210, 60, u); ctx.fillStyle = '#0e1626'; rr(fx - 5, 62, 10, 26, 4); ctx.fill(); ctx.beginPath(); ctx.arc(fx, 56, 5, 0, 7); ctx.fill(); ctx.fillStyle = '#d6322f'; ctx.beginPath(); ctx.arc(fx, 50, 17, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#0e1626'; ctx.fillRect(fx - .6, 50, 1.2, 20);
    ctx.strokeStyle = 'rgba(190,215,255,.5)'; ctx.lineWidth = .7; ctx.beginPath();
    for (let i = 0; i < 46; i++) { const x = (i * 53.7) % 240, sp = 60 + (i * 17) % 50, y = ((tm * sp + i * 37) % 120) - 10; ctx.moveTo(x, y); ctx.lineTo(x - 1.5, y + 7); }
    ctx.stroke();
  } else if (k === 'love') {
    const g = ctx.createLinearGradient(0, 0, 0, 70); g.addColorStop(0, '#c5326e'); g.addColorStop(1, '#fba64f'); ctx.fillStyle = g; ctx.fillRect(0, 0, 240, 100);
    ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(120, 68, 30, 0, 7); ctx.fill();
    ctx.fillStyle = '#7a2a5e'; ctx.fillRect(0, 68, 240, 32); ctx.fillStyle = 'rgba(255,217,138,.5)'; for (let i = 0; i < 5; i++) ctx.fillRect(120 - 22 + i * 3, 72 + i * 5.5, 44 - i * 6, 1.4);
    const e = ease(st / 15.5), lean = ease((st - 13.5) / 2);
    for (const s of [-1, 1]) { const x = 120 + s * lerp(74, 11.5, e); ctx.fillStyle = '#2a1030'; ctx.save(); ctx.translate(x, 96); ctx.rotate(s * lean * .1); rr(-8, -52, 16, 56, 6); ctx.fill(); ctx.beginPath(); ctx.arc(-s * 1, -61, 8.5, 0, 7); ctx.fill(); ctx.restore(); }
    ctx.strokeStyle = '#2a1030'; ctx.lineWidth = .8; for (let i = 0; i < 3; i++) { const bx = 40 + i * 14 + tm * 2, by = 22 + i * 5; ctx.beginPath(); ctx.moveTo(bx - 3, by - 1.5); ctx.quadraticCurveTo(bx, by + 1, bx + 3, by - 1.5); ctx.stroke(); }
  } else if (k === 'finale') {
    ctx.fillStyle = '#120f2e'; ctx.fillRect(0, 0, 240, 100);
    for (let i = 0; i < 9; i++) {
      const bt = st - .8 - i * 2.1; if (bt < 0 || bt > 3.2) continue;
      const bx = 40 + (i * 67) % 170, by = 20 + (i * 29) % 30, rad = 28 * (1 - Math.pow(1 - Math.min(1, bt / 1.6), 3)), al = clamp(1.3 - bt / 2.4, 0, 1);
      ctx.fillStyle = ['#ff8ab0', '#ffe27a', '#8fe8d8', '#ffffff', '#ffa25e'][i % 5]; ctx.globalAlpha = al;
      for (let j = 0; j < 16; j++) { const an = j * Math.PI / 8; ctx.beginPath(); ctx.arc(bx + Math.cos(an) * rad, by + Math.sin(an) * rad + bt * bt * 1.5, 1.5, 0, 7); ctx.arc(bx + Math.cos(an + .2) * rad * .6, by + Math.sin(an + .2) * rad * .6 + bt * bt * 1.5, 1.1, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = '#07061a'; for (let i = 0; i < 14; i++) { const h = 26 + (i * 37) % 26; ctx.fillRect(i * 18 - 3, 100 - h, 15, h); }
    ctx.fillStyle = '#f7d77a'; for (let i = 0; i < 60; i++) { const h = Math.sin(i * 12.9898) * 43758.5453, h2 = Math.sin(i * 78.233) * 43758.5453; ctx.fillRect(Math.floor((h - Math.floor(h)) * 13.99) * 18 - 1 + (i % 4) * 3, 97 - Math.floor((h2 - Math.floor(h2)) * 6) * 4, 1.6, 2); }
    for (const s of [-1, 1]) { ctx.fillStyle = '#07061a'; rr(120 + s * 5.5 - 4, 30, 8, 22, 3); ctx.fill(); ctx.beginPath(); ctx.arc(120 + s * 5, 25, 4.6, 0, 7); ctx.fill(); } ctx.fillStyle = '#07061a'; ctx.fillRect(96, 50, 48, 50);
  } else if (k === 'credits') {
    ctx.fillStyle = '#0a0809'; ctx.fillRect(0, 0, 240, 100);
    const y0 = 108 - st * 12.5;
    CREDITS.forEach((c, i) => { const y = y0 + i * 26; if (y < -14 || y > 112) return; ctx.fillStyle = '#9a8f7c'; ctx.font = 'italic 5.4px Palatino,"Palatino Linotype","Book Antiqua",Georgia,serif'; ctx.fillText(c[0], 120, y); ctx.fillStyle = '#efe6d0'; ctx.font = '8px Palatino,"Palatino Linotype","Book Antiqua",Georgia,serif'; ctx.fillText(c[1].toUpperCase().split('').join('\u200A'), 120, y + 9); });
  }
}

function strip() {
  const { W, H, strip: sh } = view, lit = S.house;
  const sc = FILM[S.si], st = S.t - sc.t0, L = S.light, b = S.bright;
  // the wall
  ctx.fillStyle = rgb([lerp(.05, .42, lit) + L[0] * b * .05, lerp(.03, .16, lit) + L[1] * b * .04, lerp(.035, .2, lit) + L[2] * b * .05]); ctx.fillRect(0, 0, W, sh);
  let sw = Math.min(W * .94, sh * .8 * 2.4), shh = sw / 2.4; const sx = (W - sw) / 2, sy = sh * .07;
  // glow
  const gl = ctx.createRadialGradient(W / 2, sy + shh / 2, shh * .3, W / 2, sy + shh / 2, sw * .85); gl.addColorStop(0, rgb(L.map(v => v * b * .5)).replace('rgb', 'rgba').replace(')', ',.55)')); gl.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gl; ctx.fillRect(0, 0, W, sh);
  // curtains
  for (const s of [-1, 1]) { const x0 = s < 0 ? 0 : sx + sw, cw = sx; for (let i = 0; i < Math.ceil(cw / 14); i++) { const sh2 = .5 + .5 * Math.sin(i * 1.9); ctx.fillStyle = rgb([(.16 + .1 * sh2) * (.35 + b * L[0] * .5 + lit), (.03 + .03 * sh2) * (.35 + b * L[1] * .5 + lit), (.06 + .04 * sh2) * (.35 + b * L[2] * .5 + lit)]); ctx.fillRect(x0 + i * 14, 0, 14.5, sy + shh + sh * .04); } }
  ctx.save(); ctx.beginPath(); ctx.rect(sx, sy, sw, shh); ctx.clip(); ctx.translate(sx, sy); ctx.scale(sw / 240, sw / 240);
  if (S.t < FILM_LEN) film(sc, st); else { ctx.fillStyle = '#d9d2c2'; ctx.fillRect(0, 0, 240, 100); }
  if (lit > 0) { ctx.fillStyle = 'rgba(200,190,170,' + (lit * .35).toFixed(2) + ')'; ctx.fillRect(0, 0, 240, 100); }
  ctx.restore();
  // heads of the rows in front
  const hr = Math.max(9, sh * .075), n = Math.ceil(W / (hr * 3.3)) + 1, bob = S.laugh > 0 && !RM ? Math.min(1, S.laugh) : 0;
  const leaving = S.t >= FILM_LEN - 14 ? (S.t - (FILM_LEN - 14)) / 14 : 0;
  for (let row = 0; row < 2; row++) {
    const r = hr * (row ? 1.25 : 1), base = sh - (row ? 0 : hr * 1.5);
    for (let i = -1; i < n; i++) {
      const h = Math.sin(i * 91.7 + row * 13.1) * 43758.5; const u = h - Math.floor(h);
      if (u < .22) continue; if (leaving > u * 1.4) continue;
      const pair = u > .8 ? (r * .55) : 0, x = (i + (row ? .5 : 0)) * hr * 3.3 * (row ? 1.2 : 1) + u * 8 + pair, y = base - r * (.9 + u * .5) - (S.jolt > 0 ? S.jolt * 3 : 0) + (bob ? Math.sin(S.t * 19 + i * 2) * bob * 1.6 : 0);
      ctx.fillStyle = rgb([lerp(.035, .2, lit), lerp(.02, .12, lit), lerp(.03, .14, lit)]);
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(x, y + r * 2.3, r * 2, r * 1.5, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = rgb(L.map(v => v * b * .7 + lit * .2)); ctx.lineWidth = Math.max(1, r * .1); ctx.beginPath(); ctx.arc(x, y, r - ctx.lineWidth / 2, -2.3, -.85); ctx.stroke();
    }
  }
  // the seat backs just in front swallow the bottom edge
  const g = ctx.createLinearGradient(0, sh - hr * 1.2, 0, sh + hr * 2.2); g.addColorStop(0, 'rgba(10,4,7,0)'); g.addColorStop(.45, 'rgba(10,4,7,' + lerp(.95, .5, lit) + ')'); g.addColorStop(1, 'rgba(10,4,7,0)'); ctx.fillStyle = g; ctx.fillRect(0, sh - hr * 1.2, W, hr * 3.4);
}

function draw() {
  const { W, H, dpr } = view;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const zz = ease(S.z), zc = ease(S.zc);
  view.strip = H * lerp(.36, .15, Math.min(1, zz + zc * .15));
  const fgH = H - view.strip, base = Math.min(H * .64 / 470, W / 235);
  view.sc = lerp(base, Math.max(base, Math.min(base * 2.6, W / 205)), .6 * zz + .4 * zc);
  const gm = S.stage === 3 ? S.tx + 6 : S.tx + reachOf(S.tpk) + Math.max(0, gap()) / 2;
  view.fx = lerp(8, gm, Math.min(1, zz * 1.15)); view.fy = lerp(4, 28, zz) - 32 * zc;
  view.cx = W / 2; view.cy = view.strip + fgH * .5;
  ctx.fillStyle = '#0d0709'; ctx.fillRect(0, 0, W, H);

  ctx.save(); ctx.beginPath(); ctx.rect(0, view.strip - 2, W, fgH + 2); ctx.clip();
  ctx.save(); ctx.translate(view.cx, view.cy); ctx.scale(view.sc, view.sc); ctx.translate(-view.fx, -view.fy);
  foreground();
  ctx.restore();
  // what light there is
  const L = S.light, b = S.bright, lit = S.house;
  const A = [0, 1, 2].map(i => lerp(Math.min(1, [.27, .17, .24][i] + L[i] * b * .9), [1, .95, .86][i], lit));
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = rgb(A); ctx.fillRect(0, view.strip - 2, W, fgH + 2);
  // light falls from the screen, so the far end of everything is brighter
  const fall = ctx.createLinearGradient(0, view.strip, 0, H); fall.addColorStop(0, '#ffffff'); fall.addColorStop(1, rgb([lerp(.5, .85, lit), lerp(.45, .82, lit), lerp(.55, .85, lit)])); ctx.fillStyle = fall; ctx.fillRect(0, view.strip - 2, W, fgH + 2);
  ctx.globalCompositeOperation = 'screen';
  const sp = ctx.createLinearGradient(0, view.strip, 0, view.strip + fgH * .6); sp.addColorStop(0, rgb(L.map(v => v * b * .3 * (1 - lit)))); sp.addColorStop(1, '#000'); ctx.fillStyle = sp; ctx.fillRect(0, view.strip, W, fgH * .6);
  ctx.globalCompositeOperation = 'source-over';
  ctx.restore();

  strip();

  // the edges close in with your pulse
  const v = (1 - lit) * (.55 + .25 * zz + (RM ? 0 : .05 * S.pulse * zz));
  const vg = ctx.createRadialGradient(W / 2, view.cy, Math.min(W, H) * .3, W / 2, view.cy, Math.max(W, H) * .75); vg.addColorStop(0, 'rgba(8,2,5,0)'); vg.addColorStop(1, 'rgba(8,2,5,' + v.toFixed(3) + ')'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  const f = Math.abs(S.fade) > 1 ? 1 : Math.abs(S.fade); if (f > 0) { ctx.fillStyle = 'rgba(13,7,9,' + f.toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); }
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  view.W = innerWidth; view.H = innerHeight; view.dpr = dpr;
  cv.width = Math.round(view.W * dpr); cv.height = Math.round(view.H * dpr);
}
addEventListener('resize', resize);

let last = 0;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
  if (!document.hidden) { update(dt); draw(); }
  requestAnimationFrame(frame);
}
startDate(); update(0); resize(); requestAnimationFrame(frame);
})();
