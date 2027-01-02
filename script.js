// Nobody is talking to you
// A transistor radio on a windowsill. Every voice, language, tune and town on
// the dial is invented and generated here; nothing is data. The only real
// things are the visitor's own clock (the time pips, the hour that decides
// which distant stations come in) and what one station reads out in figures.
(() => {
'use strict';

const NS = 'http://www.w3.org/2000/svg';
const $ = (s) => document.querySelector(s);
const svg = $('#scene'), logEl = $('#log'), logList = $('#log ol'), sr = $('#sr');
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rnd = (a = 1) => Math.random() * a;
const pickR = (a) => a[Math.random() * a.length | 0];
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------------------------------------------------------------- speech

const PH = {
  a: { v: 1, f: [760, 1250, 2500] }, e: { v: 1, f: [480, 1900, 2550] }, i: { v: 1, f: [300, 2250, 2950] },
  o: { v: 1, f: [500, 900, 2450] }, u: { v: 1, f: [330, 800, 2300] }, 'ü': { v: 1, f: [300, 1750, 2200] },
  m: { v: .3, f: [250, 1050, 2200], d: .8 }, n: { v: .3, f: [250, 1600, 2500], d: .8 },
  l: { v: .5, f: [360, 1250, 2700], d: .7 }, r: { v: .45, f: [420, 1300, 1650], d: .6 },
  w: { v: .5, f: [300, 700, 2200], d: .6 }, y: { v: .5, f: [280, 2200, 2900], d: .6 },
  v: { v: .3, n: .08, nf: 3000, f: [300, 1300, 2300], d: .8 }, z: { v: .3, n: .18, nf: 4200, f: [300, 1600, 2500], d: .9 },
  s: { n: .35, nf: 4300 }, sh: { n: .4, nf: 2600 }, f: { n: .16, nf: 3600, d: .9 }, h: { n: .12, nf: 1400, d: .7 }, kh: { n: .25, nf: 1800, d: .9 },
  p: { stop: 1, nf: 900 }, t: { stop: 1, nf: 3800 }, k: { stop: 1, nf: 1900 },
  b: { stop: 1, nf: 700, vs: 1 }, d: { stop: 1, nf: 3000, vs: 1 }, g: { stop: 1, nf: 1600, vs: 1 },
};
function W(text) {
  const ph = [];
  for (let i = 0; i < text.length; i++) {
    const two = text.substr(i, 2);
    if (two === 'sh' || two === 'kh') { ph.push(two); i++; } else if (PH[text[i]]) ph.push(text[i]);
  }
  return { ph, text };
}
function makeLang(seed, C, V, shapes, size = 56) {
  const r = rng(seed), pick = (a) => a[r() * a.length | 0];
  const syl = () => pick(shapes).split('').map((ch) => ch === 'C' ? pick(C) : ch === 'V' ? pick(V) : ch);
  const mk = (n) => { const ph = []; for (let i = 0; i < n; i++) ph.push(...syl()); return { ph, text: ph.join('') }; };
  const lex = []; const seen = new Set();
  while (lex.length < size) { const w = mk(lex.length < 9 ? 1 : lex.length < 38 ? 2 : 3); if (!seen.has(w.text)) { seen.add(w.text); lex.push(w); } }
  return {
    lex, mk,
    word() { const u = Math.random(); return lex[Math.floor(u * u * lex.length)]; },
    sent(a, b) { const n = a + Math.random() * (b - a + 1) | 0; return Array.from({ length: n }, () => this.word()); },
  };
}
const LANG = [
  makeLang(11, ['m', 'n', 'l', 'r', 'v', 's', 't', 'k', 'd'], ['a', 'e', 'i', 'o', 'u'], ['CV', 'CV', 'CVn', 'V', 'CVl']),
  makeLang(23, ['k', 't', 'kh', 'sh', 'r', 'z', 'g', 'b'], ['a', 'o', 'u', 'e'], ['CVC', 'CV', 'CVC', 'VC']),
  makeLang(37, ['h', 'm', 'n', 'sh', 'l', 'y', 'w', 'd'], ['a', 'i', 'u', 'ü', 'e'], ['CV', 'CVV', 'CVn', 'CV']),
  makeLang(41, ['p', 't', 'k', 'm', 'n', 'l', 's', 'r', 'h', 'v'], ['a', 'e', 'i', 'o', 'u'], ['CV', 'CVC', 'V', 'CV']),
  makeLang(59, ['f', 's', 'z', 'l', 'y', 'n', 'p', 't'], ['i', 'e', 'ü', 'o', 'a'], ['CVs', 'CV', 'VC', 'CVV']),
];
// The ten figures, in the language of Osterhal, Havnlund and one other.
const DIG = ['oru', 'ki', 'tavo', 'sem', 'lani', 'pu', 'hade', 'mirok', 'esh', 'volu'].map(W);
const REGIONS = Array.from({ length: 11 }, (_, i) => { const w = LANG[3].mk(i % 3 ? 2 : 3); return { ph: w.ph, text: w.text[0].toUpperCase() + w.text.slice(1) }; });

// ---------------------------------------------------------------- audio

let ctx = null, bus, hp, vol, staticG, whistle, whistleG, noiseBuf, meterLevel = 0;

function audioInit() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const bq = (type, f, q, g) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; if (g) b.gain.value = g; return b; };
  bus = ctx.createGain();
  hp = bq('highpass', 230, .7);
  const lp = bq('lowpass', 3300, .8), lp2 = bq('lowpass', 3600, .6);
  const sh = ctx.createWaveShaper(); const c = new Float32Array(513);
  for (let i = 0; i < 513; i++) { const x = i / 256 - 1; c[i] = Math.tanh(1.7 * x) / Math.tanh(1.7); } sh.curve = c;
  const box = bq('peaking', 1150, .9, 5);
  vol = ctx.createGain(); vol.gain.value = 0;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 6;
  bus.connect(hp); hp.connect(lp); lp.connect(lp2); lp2.connect(sh); sh.connect(box); box.connect(vol); vol.connect(comp); comp.connect(ctx.destination);
  const ns = ctx.createBufferSource(); ns.buffer = noiseBuf; ns.loop = true;
  const nb = bq('bandpass', 1700, .35); staticG = ctx.createGain(); staticG.gain.value = 0;
  ns.connect(nb); nb.connect(staticG); staticG.connect(bus); ns.start();
  whistle = ctx.createOscillator(); whistle.frequency.value = 900; whistleG = ctx.createGain(); whistleG.gain.value = 0;
  whistle.connect(whistleG); whistleG.connect(bus); whistle.start();
}

// A is what a generator is handed: the context, its output, a place to keep
// long-lived nodes so they can be stopped, and a way to say what was heard.
function tone(A, type, f, t, dur, amp, o = {}) {
  const os = ctx.createOscillator(), g = ctx.createGain(); os.type = type; os.frequency.setValueAtTime(f, t);
  if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  if (o.det) os.detune.value = o.det;
  const a = o.att ?? .008, r = o.rel ?? .06;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + a);
  let end;
  if (o.decay) { g.gain.setTargetAtTime(0, t + a, o.decay); end = t + a + o.decay * 6; }
  else { const h = Math.max(t + a, t + dur); g.gain.setValueAtTime(amp, h); g.gain.linearRampToValueAtTime(0, h + r); end = h + r; }
  os.connect(g); g.connect(o.dest || A.out); os.start(t); os.stop(end + .05);
}
function hit(A, t, dur, amp, f, Q, o = {}) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const b = ctx.createBiquadFilter(); b.type = o.type || 'bandpass'; b.frequency.value = f; b.Q.value = Q;
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + (o.att ?? .004)); g.gain.setTargetAtTime(0, t + (o.att ?? .004) + (o.hold ?? 0), dur / 3);
  s.connect(b); b.connect(g); g.connect(o.dest || A.out); s.start(t, rnd(1.5)); s.stop(t + (o.att ?? 0) + (o.hold ?? 0) + dur * 2 + .05);
}
function filt(A, type, f, q, dest) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q || .7; b.connect(dest || A.out); A.keep(b); return b; }
function gainN(A, v, dest) { const g = ctx.createGain(); g.gain.value = v; g.connect(dest || A.out); A.keep(g); return g; }

function voice(A, o, dest) {
  const out = gainN(A, (o.amp || 1) * 2.6, dest);
  const osc = ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = o.pitch;
  const pre = ctx.createBiquadFilter(); pre.type = 'lowpass'; pre.frequency.value = 2400;
  const vg = ctx.createGain(); vg.gain.value = 0;
  osc.connect(pre); pre.connect(vg);
  const F = [0, 1, 2].map((i) => {
    const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = [6, 9, 11][i]; b.frequency.value = [500, 1500, 2500][i];
    const g = ctx.createGain(); g.gain.value = [1, .7, .35][i]; vg.connect(b); b.connect(g); g.connect(out); return b;
  });
  const ns = ctx.createBufferSource(); ns.buffer = noiseBuf; ns.loop = true;
  const nbp = ctx.createBiquadFilter(); nbp.type = 'bandpass'; nbp.Q.value = 1.3; nbp.frequency.value = 3000;
  const ng = ctx.createGain(); ng.gain.value = 0; ns.connect(nbp); nbp.connect(ng); ng.connect(out);
  osc.start(); ns.start(0, rnd(1.5)); A.keep(osc); A.keep(ns);
  return { osc, vg, ng, nbp, F, out, tract: o.tract || 1 };
}
function speak(V, phs, t, o) {
  const n = phs.length, d0 = o.dur || .075, amp = o.amp || 1;
  for (let i = 0; i < n; i++) {
    const p = PH[phs[i]], x = n > 1 ? i / (n - 1) : 0;
    V.osc.frequency.setTargetAtTime(o.f0 + ((o.f1 ?? o.f0) - o.f0) * x, t, .025);
    if (p.stop) {
      V.vg.gain.setTargetAtTime(p.vs ? .06 * amp : 0, t, .006); V.ng.gain.setTargetAtTime(0, t, .004);
      t += .04; V.nbp.frequency.setValueAtTime(p.nf, t);
      V.ng.gain.setTargetAtTime(.3 * amp, t, .002); V.ng.gain.setTargetAtTime(0, t + .014, .006); t += .028;
    } else {
      const d = d0 * (p.d || 1) * (p.v === 1 ? (o.long || 1.3) : 1);
      if (p.f) for (let k = 0; k < 3; k++) V.F[k].frequency.setTargetAtTime(p.f[k] * V.tract, t, .014);
      V.vg.gain.setTargetAtTime((p.v || 0) * amp, t, .012);
      if (p.n) V.nbp.frequency.setValueAtTime(p.nf, t);
      V.ng.gain.setTargetAtTime((p.n || 0) * amp, t, .01);
      t += d;
    }
  }
  V.vg.gain.setTargetAtTime(0, t, .02); V.ng.gain.setTargetAtTime(0, t, .015);
  return t;
}
function sayWords(V, words, t, st) {
  const n = words.length;
  for (let i = 0; i < n; i++) {
    const x = n > 1 ? i / (n - 1) : 0, b = st.base, g = st.range;
    let hi = b * (1 + g * (1 - x * .7)), lo = b * (1 + g * (.35 - x * .5));
    if (i === n - 1) { if (st.end === 'rise') { hi = b * (1 + g * .2); lo = b * (1 + g * 1.1); } else if (st.end !== 'flat') lo = b * (1 - g * .5); }
    if (st.end === 'flat') hi = lo = b;
    t = speak(V, words[i].ph, t, { dur: st.rate, f0: hi, f1: lo, amp: st.amp, long: st.long }) + (st.gap ?? .035);
  }
  return t;
}
const txt = (ws) => ws.map((w) => w.text).join(' ');
function chime(A, t, notes, step = .32) { notes.forEach((m, i) => tone(A, 'sine', mtof(m), t + i * step, .05, .3, { decay: .35 })); return t + notes.length * step + .5; }

const MORSE = { a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....', i: '..', j: '.---', k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.', s: '...', t: '-', u: '..-', v: '...-', w: '.--', x: '-..-', y: '-.--', z: '--..', 7: '--...' };

const GEN = {
  news(A, s) {
    const L = LANG[s.lang], V = voice(A, s.voice); let k = 1 + (rnd(5) | 0);
    return (t) => {
      if (k-- <= 0) { k = 5 + (rnd(4) | 0); t = chime(A, t, s.chime); A.say(t, '(chimes) ' + s.ident.text + ', ' + s.ident.text); t = sayWords(V, [s.ident, s.ident], t, { ...s.style, rate: .085, gap: .3, end: 'flat' }); return t + .7; }
      const ws = L.sent(4, 10); A.say(t, txt(ws) + '.');
      return sayWords(V, ws, t, { ...s.style, end: Math.random() < .15 ? 'rise' : 'fall' }) + .3 + rnd(.5);
    };
  },
  forecast(A) {
    const L = LANG[3], V = voice(A, { pitch: 105, tract: .97 }); let i = rnd(REGIONS.length) | 0;
    const st = { rate: .078, base: 104, range: .04, end: 'flat', amp: 1, gap: .06 };
    return (t) => {
      const R = REGIONS[i++ % REGIONS.length];
      const ws = [L.word(), DIG[1 + (rnd(8) | 0)], L.word()]; if (Math.random() < .6) ws.push(DIG[rnd(10) | 0]);
      A.say(t, R.text + ': ' + txt(ws) + '.');
      t = sayWords(V, [R], t, st) + .22;
      return sayWords(V, ws, t, { ...st, end: 'fall', range: .08 }) + .75;
    };
  },
  lesson(A) {
    const V = voice(A, { pitch: 215, tract: 1.17 }); let order = [], st = { rate: .1, base: 215, range: .12, end: 'fall', amp: 1, long: 1.5 };
    return (t) => {
      if (!order.length) order = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
      const n = order.shift();
      A.say(t, (n ? '•'.repeat(n) : '—') + ' ' + DIG[n].text + ' … ' + DIG[n].text, true);
      if (n) for (let i = 0; i < n; i++) { tone(A, 'sine', 880, t, .09, .28); t += .3; }
      else { tone(A, 'sine', 330, t, .6, .25); t += .8; }
      t = sayWords(V, [DIG[n]], t + .35, st);
      t = sayWords(V, [DIG[n]], t + 1.7, { ...st, base: 205 });   // the gap is for the listener to say it
      return t + 1.1;
    };
  },
  numbers(A) {
    // The one broadcast that is about the listener: their clock, their date,
    // how long they have listened, where they last were, how often they come.
    const V = voice(A, { pitch: 190, tract: 1.15 }), now = new Date(), p = (v, n) => String(Math.floor(v) % 10 ** n).padStart(n, '0');
    const groups = [
      p(now.getHours(), 2) + p(now.getMinutes(), 2) + ((now.getDay() + 6) % 7 + 1),
      p(now.getDate(), 2) + p(now.getMonth() + 1, 2) + now.getFullYear() % 10,
      p(state.listen, 5), p(state.lastOther, 5), p(state.visits, 5),
    ];
    const box = [76, 79, 83, 81, 79, 76, 72, 74];
    const st = { rate: .095, base: 190, range: 0, end: 'flat', amp: 1, gap: .24, long: 1.4 };
    const q = [];
    q.push((t) => { A.say(t, '(musical box)', true); box.forEach((m, i) => tone(A, 'triangle', mtof(m), t + i * .3, .04, .25, { decay: .3 })); return t + box.length * .3 + .9; });
    q.push((t) => { const w = W('atensa'); A.say(t, 'atensa, atensa', true); return sayWords(V, [w, w], t, { ...st, gap: .5 }) + .7; });
    for (const g of groups) for (let k = 0; k < 2; k++) q.push((t) => {
      const ws = g.split('').map((c) => DIG[+c]); A.say(t, k ? '〃' : txt(ws), !k);
      return sayWords(V, ws, t, st) + (k ? 1.1 : .55);
    });
    q.push((t) => { A.say(t, 'oru oru oru', true); return sayWords(V, [DIG[0], DIG[0], DIG[0]], t, { ...st, gap: .4 }) + 3; });
    let i = 0, first = true;
    return (t) => { if (first) { first = false; return t + 1.2; } const f = q[i]; i = (i + 1) % q.length; return f(t); };
  },
  phonein(A, s) {
    const L = LANG[s.lang], host = voice(A, { pitch: 125, tract: 1 });
    const line = filt(A, 'bandpass', 1300, 1.4), caller = voice(A, { pitch: 100 + rnd(130), tract: 1.1, amp: 1.5 }, line);
    let who = 0, left = 1;
    return (t) => {
      if (left-- <= 0) { who ^= 1; left = 1 + (rnd(who ? 4 : 2) | 0); if (who) { hit(A, t, .03, .2, 2500, 2); t += .25; } }
      const ws = L.sent(who ? 4 : 3, who ? 11 : 7);
      A.say(t, (who ? '' : '– ') + txt(ws) + (who ? '.' : '?'));
      const st = who ? { rate: .07 + rnd(.02), base: caller.osc.frequency.value, range: .3, end: 'fall', amp: 1 } : { rate: .07, base: 125, range: .22, end: Math.random() < .6 ? 'rise' : 'fall', amp: 1 };
      const e = sayWords(who ? caller : host, ws, t, st);
      if (who && Math.random() < .5) speak(host, ['m'], t + (e - t) * (.4 + rnd(.4)), { dur: .22, f0: 120, f1: 105, amp: .6 });
      return e + (who ? .15 + rnd(.3) : .3);
    };
  },
  sports(A, s) {
    const L = LANG[s.lang], V = voice(A, { pitch: 140, tract: 1.02 });
    const cb = filt(A, 'bandpass', 900, .5), cg = gainN(A, .05, cb);
    const ns = ctx.createBufferSource(); ns.buffer = noiseBuf; ns.loop = true; ns.connect(cg); ns.start(); A.keep(ns);
    let e = .3 + rnd(.3);
    return (t) => {
      e = clamp(e + rnd(.3) - .1, .1, 1);
      cg.gain.setTargetAtTime(.04 + .22 * e * e, t, .6);
      if (e > .93) {
        A.say(t, '— — ' + 'a'.repeat(9) + '! (a goal, i think)', true);
        const end = speak(V, ['g', 'a', 'l'], t, { dur: .1, long: 17, f0: 300, f1: 235, amp: 1.2 });
        cg.gain.setTargetAtTime(.75, t + .15, .15); cg.gain.setTargetAtTime(.12, t + 5, 1.5);
        tone(A, 'sine', 2300, t + 2.6, .7, .08, { to: 2250 });
        e = .25; return end + 2.2;
      }
      const ws = L.sent(2, 6); A.say(t, txt(ws) + (e > .7 ? '!' : ','));
      return sayWords(V, ws, t, { rate: .074 - e * .022, base: 135 + e * 95, range: .12 + e * .2, end: e > .6 ? 'rise' : 'fall', amp: .8 + e * .3 }) + (1 - e) * .5 + .05;
    };
  },
  orator(A, s) {
    const L = LANG[s.lang];
    const dl = ctx.createDelay(1); dl.delayTime.value = .29; const fb = ctx.createGain(); fb.gain.value = .36; dl.connect(fb); fb.connect(dl); dl.connect(A.out); A.keep(dl);
    const pre = gainN(A, 1); pre.connect(dl);
    const V = voice(A, { pitch: 112, tract: .96 }, pre); let k = 0;
    return (t) => {
      const x = k / 8; k++;
      if (k > 9) { k = 0; A.say(t, '(applause)'); hit(A, t, 2.2, .3, 1900, .4, { att: .5, hold: 1.5 }); return t + 4.5; }
      const ws = L.sent(2, 5); A.say(t, txt(ws) + (x > .7 ? '!' : ' —'));
      return sayWords(V, ws, t, { rate: .095 - x * .02, base: 110 + x * 70, range: .15 + x * .25, end: x > .5 ? 'rise' : 'fall', amp: .6 + x * .5, gap: .08, long: 1.6 }) + 1.5 - x * .9 + rnd(.4);
    };
  },
  waltz(A) {
    const lp = filt(A, 'lowpass', 1900, .8), key = 55 + (rnd(5) | 0), beat = 60 / 170;
    const prog = [0, 0, 7, 7, 7, 7, 0, 0, 0, 0, 5, 5, 7, 7, 0, 0], sc = [0, 2, 4, 5, 7, 9, 11];
    let bar = rnd(16) | 0, deg = 7 + (rnd(5) | 0);
    const note = (d) => key + 12 + 12 * Math.floor(d / 7) + sc[((d % 7) + 7) % 7];
    return (t) => {
      A.say(t, 'dance band. a waltz, accordion');
      const root = prog[bar % 16], r = key + root - 12;
      tone(A, 'triangle', mtof(bar % 2 ? r - 5 : r), t, beat * .8, .42, { dest: A.out });
      const tri = root === 7 ? [0, 4, 10] : [0, 4, 7];
      for (const b of [1, 2]) for (const iv of tri) tone(A, 'square', mtof(key + root + iv), t + b * beat, beat * .4, .05, { dest: lp });
      const rh = pickR([[3], [2, 1], [1, 1, 1], [1.5, .5, 1], [1, 2]]); let tt = t;
      for (const len of rh) {
        deg = clamp(deg + pickR([-2, -1, -1, 1, 1, 2]), 3, 15);
        if (bar % 8 === 7) deg = 7;
        for (const det of [-7, 7]) tone(A, 'sawtooth', mtof(note(deg)), tt, len * beat * .9, .09, { dest: lp, det, att: .03 });
        tt += len * beat;
      }
      bar++; return t + 3 * beat;
    };
  },
  pop(A) {
    const lp = filt(A, 'lowpass', 700, 2), V = voice(A, { pitch: 330, tract: 1.18, amp: .8 }), beat = 60 / 112, key = 57 + (rnd(4) | 0);
    const prog = [9, 5, 0, 7], pent = [0, 2, 4, 7, 9, 12, 14, 16], syl = [['l', 'a'], ['n', 'a'], ['y', 'e'], ['o'], ['d', 'a'], ['l', 'u']];
    let bar = rnd(4) | 0, m = 3;
    return (t) => {
      A.say(t, 'a pop song. drum machine');
      const root = key + prog[bar % 4] - 24;
      for (let b = 0; b < 4; b++) {
        const bt = t + b * beat;
        if (b % 2 === 0) tone(A, 'sine', 120, bt, .12, .7, { to: 45, rel: .05 }); else hit(A, bt, .12, .35, 1900, .8);
        hit(A, bt + beat / 2, .03, .1, 3200, 1.5, { type: 'highpass' });
        for (const h of [0, .5]) tone(A, 'sawtooth', mtof(root + (h && b % 2 ? 12 : 0)), bt + h * beat, beat * .4, .22, { dest: lp });
        if ((bar & 7) < 6 && Math.random() < .8) {
          m = clamp(m + pickR([-1, -1, 0, 1, 1, 2, -2]), 0, 7);
          const f = mtof(key + 12 + pent[m]); speak(V, pickR(syl), bt, { dur: beat * .55, long: 1, f0: f, f1: f, amp: .9 });
        }
      }
      bar++; return t + 4 * beat;
    };
  },
  organ(A) {
    const lp = filt(A, 'lowpass', 1000, .7), ch = [[2, 0], [7, 0], [9, 1], [2, 0], [10, 1], [7, 0], [9, 1], [2, 0]]; let i = rnd(8) | 0;
    return (t) => {
      A.say(t, 'solemn music, an organ');
      const [r, maj] = ch[i++ % 8], b = 48 + r;
      for (const iv of [-12, 0, maj ? 4 : 3, 7, 12]) tone(A, 'sawtooth', mtof(b + iv), t, 3.1, .075, { dest: lp, att: .22, rel: .5, det: rnd(10) - 5 });
      return t + 3.4;
    };
  },
  choir(A) {
    const mix = gainN(A, 2.2); [[700, 6, 1], [1150, 8, .6], [2600, 9, .25]].forEach(([f, q, g]) => { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const gg = ctx.createGain(); gg.gain.value = g; b.connect(gg); gg.connect(mix); A.keep(b); A.fin = A.fin || []; A.fin.push(b); });
    const inp = ctx.createGain(); A.fin.forEach((b) => inp.connect(b)); A.keep(inp);
    const ch = [[0, 7, 12, 16], [-3, 4, 9, 12], [-7, 5, 9, 12], [-5, 2, 7, 11]]; let i = 0;
    return (t) => {
      A.say(t, 'a choir, very far off');
      for (const iv of ch[i++ % 4]) for (const det of [-9, 8]) tone(A, 'sawtooth', mtof(55 + iv), t, 4.2, .1, { dest: inp, att: .7, rel: .9, det });
      return t + 5;
    };
  },
  singer(A) {
    const V = voice(A, { pitch: 294, tract: 1.16 });
    const lfo = ctx.createOscillator(); lfo.frequency.value = 5.4; const lg = ctx.createGain(); lg.gain.value = 4.5; lfo.connect(lg); lg.connect(V.osc.frequency); lfo.start(); A.keep(lfo);
    const dlp = filt(A, 'lowpass', 520, .7);
    for (const f of [147, 220.5]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const g = ctx.createGain(); g.gain.value = .11; o.connect(g); g.connect(dlp); o.start(); A.keep(o); }
    const cents = [0, 150, 350, 500, 700, 850, 1050, 1200, 1350]; let d = 4;
    return (t) => {
      A.say(t, 'a woman singing. no words i know');
      const n = 3 + (rnd(6) | 0), ph = [pickR(['y', 'l', 'h', 'n']), pickR(['a', 'e', 'o', 'a'])];
      let tt = t + .1, total = 0; const ns = [];
      for (let i = 0; i < n; i++) { d = clamp(d + pickR([-2, -1, -1, 1, 1, 2]), 0, 8); const len = i === n - 1 ? .9 + rnd(.9) : pickR([.22, .22, .4, .7]); ns.push([d, len]); total += len; }
      speak(V, ph, t, { dur: total, long: 1, f0: 294 * Math.pow(2, cents[ns[0][0]] / 1200), amp: .9 });
      for (const [dd, len] of ns) { V.osc.frequency.setTargetAtTime(294 * Math.pow(2, cents[dd] / 1200), tt, .035); tt += len; }
      return t + total + .2 + .7 + rnd(1.6);
    };
  },
  elsewhere(A, s) {
    const L = LANG[s.lang], V = voice(A, { pitch: 205, tract: 1.16 }), motif = [67, 72, 71, 67, 64, 69, 67], id = L.lex[40]; let k = 0;
    const st = { rate: .074, base: 205, range: .2, end: 'fall', amp: 1 };
    return (t) => {
      const ph = k++ % 6;
      if (ph < 2) { if (!ph) A.say(t, '(a tune on bells, twice)'); motif.forEach((m, i) => tone(A, 'sine', mtof(m + 5), t + i * .42, .05, .3, { decay: .45 })); return t + motif.length * .42 + .8; }
      if (ph === 2) { A.say(t, id.text + ' ' + L.lex[3].text + ' ' + id.text + '.'); return sayWords(V, [id, L.lex[3], id], t, { ...st, rate: .09, gap: .15 }) + .9; }
      const ws = L.sent(5, 10); A.say(t, txt(ws) + '.'); return sayWords(V, ws, t, st) + .45;
    };
  },
  pips(A) {
    let next = Math.ceil((Date.now() + 150) / 1000) * 1000; const at = (ms) => ctx.currentTime + (ms - Date.now()) / 1000;
    return () => {
      const sec = Math.round(next / 1000) % 60, t = Math.max(at(next), ctx.currentTime + .01);
      tone(A, 'sine', 1000, t, sec === 0 ? .5 : .1, .4, { att: .003, rel: .01 });
      A.say(t, sec === 0 ? '—— ' + new Date(next).toTimeString().slice(0, 5) : sec % 10 === 0 ? '· ' + sec + 's' : '·');
      next += 1000; return at(next) - .3;
    };
  },
  morse(A) {
    const msg = 'vvv vvv de kq7 kq7  ', u = .068; let i = 0;
    return (t) => {
      const c = msg[i++ % msg.length]; if (c === ' ') { A.say(t, '/'); return t + u * 5; }
      const code = MORSE[c]; A.say(t, code);
      for (const s of code) { const d = s === '.' ? u : u * 3; tone(A, 'sine', 640, t, d, .4, { att: .004, rel: .006 }); t += d + u; }
      return t + u * 2;
    };
  },
  rtty(A) {
    const o = ctx.createOscillator(); o.frequency.value = 1275; const g = gainN(A, .16); o.connect(g); o.start(); A.keep(o);
    return (t) => { A.say(t, 'a teleprinter. not for ears'); for (let i = 0; i < 22; i++) o.frequency.setValueAtTime(Math.random() < .5 ? 1275 : 1445, t + i * .022); return t + 22 * .022; };
  },
  jam(A, s) {
    const g = gainN(A, .4), bp = filt(A, 'bandpass', 1100, .6, g);
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 96; const l = ctx.createOscillator(); l.frequency.value = 2.7; const lg = ctx.createGain(); lg.gain.value = 26;
    l.connect(lg); lg.connect(o.frequency); o.connect(bp); o.start(); l.start(); A.keep(o); A.keep(l);
    const under = gainN(A, .45), sub = { ...A, out: under }, or = GEN.orator(sub, s);;
    return (t) => { A.say(t, 'a buzz-saw, on purpose. someone speaking under it'); return or(t); };
  },
  baby(A) {
    const bp = filt(A, 'bandpass', 520, 1), bg = gainN(A, 0, bp);
    const ns = ctx.createBufferSource(); ns.buffer = noiseBuf; ns.loop = true; ns.connect(bg); ns.start(); A.keep(ns);
    const hum = ctx.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 100; const hg = gainN(A, .035); hum.connect(hg); hum.start(); A.keep(hum);
    const tune = [72, 76, 79, 76, 72, 76, 79, 84, 81, 77, 74, 77, 79, 76, 72, 72]; let i = 0, gapn = .55, rest = 0, tn = 0;
    return (t) => {
      A.say(t, 'no station. somebody asleep, breathing. a musical box');
      bg.gain.setTargetAtTime(.5, t, .35); bg.gain.setTargetAtTime(.02, t + 1.1, .2); bg.gain.setTargetAtTime(.3, t + 1.7, .4); bg.gain.setTargetAtTime(0, t + 2.7, .3);
      if (tn < t) tn = t;
      while (tn < t + 3.5) {
        if (rest > 0) { rest--; tn += 3.5; if (!rest) { gapn = .5; hit(A, tn - .6, .25, .12, 900, .5, { att: .1 }); } break; }
        tone(A, 'sine', mtof(tune[i++ % 16] + 12), tn, .03, .16, { decay: .4 }); tn += gapn; gapn *= 1.045;
        if (gapn > 1.7) rest = 3 + (rnd(3) | 0);   // it winds down, and later someone winds it up
      }
      return t + 3.5;
    };
  },
};

// ---------------------------------------------------------------- stations

const BW = .0075;
const BAND = {
  LW: { lo: 150, hi: 285, n0: .13, ticks: [150, 200, 250], st: [
    { f: 164, name: 'ORMSKER', g: 'pips', p: [.9, .9], fd: .1, bear: .6, sr: 'time signal' },
    { f: 207, name: 'HAVNLUND', g: 'forecast', p: [.85, .9], fd: .2, bear: -.5, sr: 'a man reading a list' },
    { f: 256, name: 'ST ULM', g: 'organ', p: [.75, .8], fd: .25, bear: .2, sr: 'organ music', lv: 1.7 }] },
  MW: { lo: 520, hi: 1620, n0: .12, ticks: [600, 800, 1000, 1200, 1400, 1600], st: [
    { f: 585, name: 'VELISA', g: 'news', lang: 0, voice: { pitch: 118, tract: 1 }, style: { rate: .068, base: 118, range: .2, amp: 1 }, ident: W('velisa'), chime: [72, 76, 79], p: [1, 1], fd: .1, bear: .3, sr: 'a man reading news' },
    { f: 693, name: 'DROMME', g: 'waltz', p: [.9, .9], fd: .15, bear: -.7, sr: 'dance music', lv: 1.4 },
    { f: 810, name: 'OSTERHAL', g: 'lesson', p: [.85, .9], fd: .15, bear: 1, sr: 'a lesson', relog: 0 },
    { f: 909, name: 'VELISA II', g: 'phonein', lang: 0, p: [.9, .9], fd: .15, bear: .3, sr: 'two people talking, one by telephone' },
    { f: 1053, name: 'QUENT', g: 'sports', lang: 1, p: [.2, .9], fd: .5, bear: -.2, sr: 'a sports commentary' },
    { f: 1215, name: 'BRAVONNE', g: 'pop', p: [.07, .8], fd: .6, bear: .8, sr: 'a pop song', lv: .6 },
    { f: 1341, name: 'LISK', g: 'orator', lang: 2, p: [.06, .75], fd: .7, bear: -1, sr: 'a speech to a crowd' },
    { f: 1440, name: 'TOLVA', g: 'singer', p: [.06, .75], fd: .75, bear: .1, sr: 'a woman singing', lv: .8 },
    { f: 1604, name: '', g: 'baby', p: [.45, .45], fd: .12, bear: 1.3, sr: 'a baby monitor' }] },
  SW: { lo: 5800, hi: 7500, n0: .2, ticks: [6000, 6500, 7000, 7500], st: [
    { f: 5935, g: 'rtty', p: [.6, .7], fd: .3, bear: 0, sr: 'a teleprinter' },
    { f: 6120, g: 'elsewhere', lang: 4, p: [.8, .5], fd: .6, bear: .9, sr: 'a woman reading news' },
    { f: 6410, g: 'morse', p: [.7, .7], fd: .45, bear: -.6, sr: 'morse code', relog: 0 },
    { f: 6785, g: 'numbers', p: [.9, .9], fd: .3, bear: .4, sr: 'a woman reading figures', relog: 0 },
    { f: 7105, g: 'jam', lang: 2, p: [.35, .85], fd: .3, bear: -1.1, sr: 'jamming' },
    { f: 7340, g: 'choir', p: [.12, .8], fd: .8, bear: 0, sr: 'a choir', lv: 1.6 }] },
};
for (const k in BAND) { const B = BAND[k]; B.key = k; B.st.forEach((s, i) => { s.x = (s.f - B.lo) / (B.hi - B.lo); s.band = k; s.ph = [rnd(6), rnd(6), .05 + rnd(.06), .11 + rnd(.1)]; s.q = []; }); }

let saved = {}; try { saved = JSON.parse(localStorage.getItem('l52') || '{}') || {}; } catch (e) {}
const state = { on: false, band: 'MW', x: .105, vol: .7, aL: .15, aA: .3, listen: 0, lastOther: 0, visits: (saved.v | 0) + 1, night: 0 };
let lines = Array.isArray(saved.l) ? saved.l.slice(-12).map((l) => ({ ...l, old: 1 })) : [];
function save() { try { localStorage.setItem('l52', JSON.stringify({ v: state.visits, l: lines.slice(-12).map(({ t, f, x }) => ({ t, f, x })) })); } catch (e) {} }
save();

function goLive(s) {
  const out = ctx.createGain(); out.gain.value = 0; out.connect(bus);
  const nodes = [];
  const A = { ctx, out, keep: (n) => nodes.push(n), say: (t, text, nl) => s.q.push({ t, text, nl }) };
  s.out = out; s.nodes = nodes; s.q = []; s.gen = GEN[s.g](A, s); s.h = ctx.currentTime + .06; s.live = true;
}
function kill(s) {
  if (!s.live) return; s.live = false; const out = s.out, nodes = s.nodes;
  out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(0, ctx.currentTime, .03);
  setTimeout(() => { nodes.forEach((n) => { try { n.stop && n.stop(); } catch (e) {} try { n.disconnect(); } catch (e) {} }); try { out.disconnect(); } catch (e) {} }, 350);
  s.gen = null; s.q = [];
}
function killAll() { for (const k in BAND) BAND[k].st.forEach(kill); }

function power(s) {
  const base = s.p[0] + (s.p[1] - s.p[0]) * state.night;
  const dir = .6 + .4 * Math.cos(state.aA - s.bear) ** 2;
  const len = s.band === 'SW' ? .06 + .94 * state.aL : .72 + .28 * state.aL;
  return base * dir * len;
}

let dom = null, domSince = 0, cur = null, crackleAt = 0;
function tick() {   // scheduling, a few times a second
  if (!ctx || !state.on || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  for (const s of BAND[state.band].st) {
    if (!s.live) continue; let guard = 0;
    while (s.h < now + .55 && guard++ < 10) s.h = Math.max(s.gen(Math.max(s.h, now + .03)), s.h + .02);
  }
  if (now > crackleAt) {
    const q = 1 - meterLevel, A = { out: bus };
    if (Math.random() < .5 * q) hit(A, now + rnd(.2), .012 + rnd(.03), .1 + rnd(.25) * q, 800 + rnd(2500), .6);
    if (state.band !== 'SW' && Math.random() < .012 * (.3 + state.night)) hit(A, now + .05, .5, .5, 500, .3, { att: .02 });
    crackleAt = now + .12;
  }
}
setInterval(tick, 90);

function audioFrame(dt) {
  const now = ctx.currentTime, B = BAND[state.band], tt = performance.now() / 1000;
  let sum = 0, best = null, bd = 9, car = null, cd = 9;
  for (const s of B.st) {
    const dx = state.x - s.x, p = power(s);
    const fade = 1 - s.fd * (.5 + .5 * Math.sin(tt * s.ph[2] * 6 + s.ph[0]) * Math.sin(tt * s.ph[3] * 6 + s.ph[1]));
    s.a = p * fade * Math.exp(-((dx / BW) ** 2)); s.pw = p * fade; sum += s.a;
    const want = Math.abs(dx) < BW * 3.4 && p > .01;
    if (want && !s.live) goLive(s); else if (!want && s.live) kill(s);
    if (Math.abs(dx) < cd) { cd = Math.abs(dx); car = s; }
    if (!best || s.a > best.a) { best = s; bd = Math.abs(dx); }
  }
  const n0 = B.n0;
  for (const s of B.st) if (s.live) { s.share = s.a / (sum + n0); s.out.gain.setTargetAtTime(s.share * (s.lv || 1), now, .04); }
  staticG.gain.setTargetAtTime(n0 / (sum + n0) * .4, now, .05);
  const r = cd / BW;
  whistle.frequency.setTargetAtTime(clamp(r * 620, 40, 5200), now, .02);
  whistleG.gain.setTargetAtTime(r > .45 && r < 7 ? car.pw * .07 * Math.exp(-((r / 3.4) ** 2)) * Math.min(1, (r - .45) * 2) : 0, now, .03);
  hp.frequency.setTargetAtTime(230 + 1100 * clamp((bd / BW) ** 2 * .45, 0, 1), now, .05);
  vol.gain.setTargetAtTime(state.vol * state.vol * 1.1, now, .04);
  meterLevel += (sum / (sum + n0) - meterLevel) * Math.min(1, dt * 8);
  state.listen += dt;

  const d = best && best.live && best.share > .5 ? best : null;
  if (d !== dom) { dom = d; domSince = now; sr.textContent = d ? ''  : 'Static.'; if (d) sr.textContent = Math.round(freq()) + ' kilohertz: ' + d.sr + '.'; }
  for (const s of B.st) if (s.live) while (s.q.length && s.q[0].t <= now) { const e = s.q.shift(); if (s === dom && now - domSince > 2.2) logAppend(s, e.text, e.nl); }
}

// ---------------------------------------------------------------- the log

const CAP = 84;
function freq() { const B = BAND[state.band]; return B.lo + state.x * (B.hi - B.lo); }
function logAppend(s, text, nl) {
  const now = ctx.currentTime;
  if (cur && cur.s === s && !nl && text.length > 14 && cur.line.x.includes(text)) return;
  if (cur && cur.s === s && cur.full && !nl) { if (now - cur.fullAt < (s.relog ?? 30)) return; cur = null; }
  if (!cur || cur.s !== s || nl || cur.full) {
    const d = new Date();
    cur = { s, line: { t: String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'), f: String(Math.round(freq())), x: '' } };
    lines.push(cur.line); if (lines.length > 14) lines.shift();
    if (s.g !== 'numbers') state.lastOther = Math.round(freq());
  }
  const L = cur.line; L.x += (L.x ? ' ' : '') + text;
  if (L.x.length > CAP) { L.x = L.x.slice(0, CAP).replace(/\s\S*$/, '') + ' …'; cur.full = true; cur.fullAt = now; }
  renderLog(); save();
}
function renderLog() {
  const show = lines.slice(-10); logList.textContent = '';
  for (const l of show) {
    const li = document.createElement('li'); if (l.old) li.className = 'old';
    for (const k of ['t', 'f', 'x']) { const sp = document.createElement('span'); sp.textContent = l[k]; li.appendChild(sp); }
    logList.appendChild(li);
  }
  logList.scrollTop = logList.scrollHeight;
}

// ---------------------------------------------------------------- the picture

function E(parent, tag, attrs, text) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; parent.appendChild(e); return e; }
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16));
const mix = (a, b, t) => { const A = hex(a), B2 = hex(b); return '#' + A.map((v, i) => Math.round(v + (B2[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
let dusk = 0, nightV = 0;
const C = (h) => mix(h, '#0b1130', nightV * .62);   // everything in the room darkens with the hour

let D = {}, lay = {};
function hourLight() {
  const d = new Date(), h = d.getHours() + d.getMinutes() / 60, e = Math.cos((h - 13.5) / 12 * Math.PI);
  nightV = sstep(.12, -.35, e); dusk = Math.max(0, 1 - Math.abs(e) / .4); state.night = sstep(.25, -.2, e);
  return { day: sstep(-.05, .45, e), pm: h > 12 };
}

function build() {
  const Wd = innerWidth, Hd = innerHeight, hl = hourLight();
  const portrait = Wd < 760 || Wd < Hd * 1.12;
  svg.setAttribute('viewBox', `0 0 ${Wd} ${Hd}`); svg.textContent = ''; D = {};
  const R = portrait ? { w: 400, h: 500 } : { w: 760, h: 330 };
  let rs, rx, ry, sillY, win, card;
  if (portrait) {
    const cardH = clamp(Hd * .25, 120, 250);
    sillY = Hd - cardH - 30; rs = Math.min((Wd - 28) / R.w, (sillY - 104) / R.h); rx = (Wd - R.w * rs) / 2; ry = sillY - R.h * rs;
    win = { x: 10, y: 10, w: Wd - 20, h: sillY - 10 };
    card = { x: 52, y: sillY + 30, w: Wd - 52 - 14, h: cardH - 14 };
  } else {
    const cardW = clamp(Wd * .25, 250, 350); sillY = Hd * .85;
    const availW = Wd - cardW - 90;
    rs = Math.min(availW * .86 / R.w, (sillY - Hd * .27) / R.h, 1.5); rx = 36 + (availW - R.w * rs) / 2; ry = sillY - R.h * rs;
    win = { x: 36, y: Hd * .06, w: availW, h: sillY - Hd * .06 };
    card = { x: win.x + win.w + 42, y: Hd * .22, w: cardW, h: clamp(Hd * .52, 200, 400) };
  }
  lay = { rs, rx, ry, R, portrait };
  Object.assign(logEl.style, { left: card.x + 'px', top: card.y + 'px', width: card.w + 'px', height: card.h + 'px', fontSize: (portrait ? 14 : 15.5) + 'px', filter: `brightness(${1 - nightV * .3})` });
  const lh = (portrait ? 14 : 15.5) * 1.6;
  logList.style.height = Math.max(2, Math.floor((card.h - 16 - lh) / lh)) * lh + 'px';
  renderLog();

  const defs = E(svg, 'defs', {});
  const skyTop = mix(mix('#0a0f24', '#9cb3c6', hl.day), '#56608c', dusk * .7), skyBot = mix(mix('#222a4c', '#e7e4d8', hl.day), hl.pm ? '#f0a37f' : '#f3c3a6', dusk * .8);
  const sg = E(defs, 'linearGradient', { id: 'sky', x1: 0, y1: 0, x2: 0, y2: 1 }); E(sg, 'stop', { offset: 0, 'stop-color': skyTop }); E(sg, 'stop', { offset: 1, 'stop-color': skyBot });
  const lg = E(defs, 'radialGradient', { id: 'lamp' }); E(lg, 'stop', { offset: 0, 'stop-color': '#ffcf7a', 'stop-opacity': .75 }); E(lg, 'stop', { offset: 1, 'stop-color': '#ffb24a', 'stop-opacity': 0 });
  const gp = E(defs, 'pattern', { id: 'grille', width: 15, height: 9, patternUnits: 'userSpaceOnUse' }); E(gp, 'rect', { x: 2, y: 2.5, width: 11, height: 4, rx: 2, fill: C('#8f7f58') });
  const wp = E(defs, 'pattern', { id: 'paper', width: 46, height: 46, patternUnits: 'userSpaceOnUse' });
  E(wp, 'rect', { width: 46, height: 46, fill: C('#d3a99a') }); E(wp, 'rect', { x: 0, width: 2, height: 46, fill: C('#c99c8d') }); E(wp, 'circle', { cx: 24, cy: 23, r: 2.2, fill: C('#dcb8aa') });
  const gx = win.x + 12, gy = win.y + 12, gw = win.w - 24, gh = win.h - 12;
  const cp = E(defs, 'clipPath', { id: 'glass' }); E(cp, 'rect', { x: gx, y: gy, width: gw, height: gh });

  E(svg, 'rect', { width: Wd, height: Hd, fill: 'url(#paper)' });
  E(svg, 'rect', { x: win.x, y: win.y, width: win.w, height: win.h, fill: C('#efe9dc') });
  const v = E(svg, 'g', { 'clip-path': 'url(#glass)' });
  E(v, 'rect', { x: gx, y: gy, width: gw, height: gh, fill: 'url(#sky)' });
  const hy = portrait ? ry - 26 : gy + gh * .52, rr = rng(7);
  let hp2 = `M${gx} ${hy}`; for (let i = 0; i <= 24; i++) hp2 += ` L${gx + gw * i / 24} ${hy - 14 * Math.sin(i * .55 + 1) - 8 * Math.sin(i * 1.3)}`;
  E(v, 'path', { d: hp2 + ` L${gx + gw} ${gy + gh} L${gx} ${gy + gh}Z`, fill: mix(mix('#141a30', '#8aa09e', hl.day), '#4a4f77', dusk * .6) });
  const mx = gx + gw * (portrait ? .2 : .09), mTop = portrait ? gy + 14 : gy + gh * .1, mBot = hy - 8;
  E(v, 'path', { d: `M${mx} ${mBot} L${mx} ${mTop} M${mx} ${mTop + 6} L${mx - 26} ${mBot + 6} M${mx} ${mTop + 6} L${mx + 26} ${mBot + 6}`, stroke: mix('#0a0d1a', '#55606b', hl.day), 'stroke-width': 1.3, fill: 'none' });
  D.mast = [0, .5, 1].map((k) => E(v, 'circle', { cx: mx, cy: mTop + (mBot - mTop) * k * .8, r: 2.4, fill: '#ff3b2e' }));
  const roofY = portrait ? ry - 4 : gy + gh * .7, roofCol = mix(mix('#07080f', '#5b5660', hl.day), '#2c2a45', dusk * .5);
  let x0 = gx - 10; while (x0 < gx + gw) {
    const w = 50 + rr() * 70, h = 16 + rr() * 40;
    E(v, 'path', { d: `M${x0} ${roofY + 60} L${x0} ${roofY - h} L${x0 + w / 2} ${roofY - h - 16} L${x0 + w} ${roofY - h} L${x0 + w} ${roofY + 60}Z`, fill: roofCol });
    E(v, 'rect', { x: x0 + w * .68, y: roofY - h - 24, width: 7, height: 20, fill: roofCol });
    for (let k = 0; k < 2; k++) if (rr() < .75) E(v, 'rect', { x: x0 + w * (.22 + k * .36), y: roofY - h + 6, width: 8, height: 10, fill: '#ffd56e', opacity: rr() < .35 + nightV * .3 ? nightV * .95 + dusk * .3 : 0 });
    x0 += w + 2;
  }
  E(svg, 'rect', { x: win.x + win.w / 2 - 4, y: win.y, width: 8, height: win.h, fill: C('#efe9dc') });
  E(svg, 'rect', { x: win.x - 16, y: sillY, width: win.w + 32, height: 15, fill: C('#f6f1e6') });
  E(svg, 'rect', { x: win.x - 12, y: sillY + 15, width: win.w + 24, height: 7, fill: C('#a88779'), opacity: .7 });
  E(svg, 'ellipse', { cx: rx + R.w * rs / 2, cy: sillY + 3, rx: R.w * rs * .52, ry: 5, fill: '#000', opacity: .22 });

  // aerial
  lay.ab = { x: rx + R.w * rs * .9, y: ry + 4 * rs }; lay.aMax = clamp(ry - 12, 56, 250);
  const ag = E(svg, 'g', {}); D.aer = [5, 3.6, 2.4].map((w) => E(ag, 'line', { stroke: C('#d5d8da'), 'stroke-width': w * Math.max(.8, rs), 'stroke-linecap': 'round' }));
  D.aTip = E(ag, 'circle', { r: 4 * Math.max(.8, rs), fill: C('#e9ecee') });
  D.aHit = E(ag, 'circle', { r: 26, fill: 'transparent', 'data-r': 'aerial' });

  // the set
  const g = E(svg, 'g', { transform: `translate(${rx} ${ry}) scale(${rs})`, 'data-r': 'body' });
  const P = portrait
    ? { glass: { x: 14, y: 16, w: 372, h: 150 }, keys: { x: 16, y: 184 }, kw: 46, volK: { x: 270, y: 208, r: 27 }, tuneK: { x: 344, y: 208, r: 31 }, sp: { x: 14, y: 254, w: 372, h: 230 } }
    : { glass: { x: 322, y: 28, w: 414, h: 150 }, keys: { x: 324, y: 204 }, kw: 52, volK: { x: 604, y: 250, r: 34 }, tuneK: { x: 692, y: 250, r: 38 }, sp: { x: 26, y: 28, w: 272, h: 276 } };
  E(g, 'rect', { x: 18, y: R.h - 4, width: 30, height: 8, rx: 2, fill: C('#3b3f46') }); E(g, 'rect', { x: R.w - 48, y: R.h - 4, width: 30, height: 8, rx: 2, fill: C('#3b3f46') });
  E(g, 'rect', { width: R.w, height: R.h, rx: 24, fill: C('#6d94b0') });
  E(g, 'rect', { x: 0, y: 0, width: R.w, height: R.h - 7, rx: 24, fill: C('#8fb6d1') });
  E(g, 'rect', { x: 8, y: 6, width: R.w - 16, height: 10, rx: 5, fill: C('#b4d1e4'), opacity: .7 });
  E(g, 'rect', { x: P.sp.x, y: P.sp.y, width: P.sp.w, height: P.sp.h, rx: 12, fill: C('#efe4c8') });
  E(g, 'rect', { x: P.sp.x + 10, y: P.sp.y + 10, width: P.sp.w - 20, height: P.sp.h - 44, rx: 6, fill: 'url(#grille)' });
  E(g, 'text', { x: P.sp.x + P.sp.w / 2, y: P.sp.y + P.sp.h - 12, 'text-anchor': 'middle', 'font-size': 13, fill: C('#7a6a45'), class: 'dl', 'letter-spacing': '.3em' }, 'COMPANION');
  E(g, 'text', { x: P.sp.x + P.sp.w - 14, y: P.sp.y + P.sp.h - 13, 'text-anchor': 'end', 'font-size': 7, fill: C('#9a8a63'), class: 'dn' }, '7 TRANSISTOR');

  // keys
  D.keys = {};
  ['OFF', 'LW', 'MW', 'SW'].forEach((k, i) => {
    const kg = E(g, 'g', { 'data-r': 'key', 'data-k': k }), x = P.keys.x + i * (P.kw + 4);
    E(kg, 'rect', { x, y: P.keys.y, width: P.kw, height: 44, rx: 5, fill: C('#55708a') });
    const cap = E(kg, 'g', {});
    E(cap, 'rect', { x: x + 2, y: P.keys.y, width: P.kw - 4, height: 34, rx: 4, fill: C(k === 'OFF' ? '#d9533f' : '#f3ead4') });
    E(cap, 'text', { x: x + P.kw / 2, y: P.keys.y + 22, 'text-anchor': 'middle', 'font-size': 12, fill: C(k === 'OFF' ? '#fff3e6' : '#4d4a42'), class: 'dl' }, k);
    D.keys[k] = cap;
  });
  // knobs
  const knob = (K, role, label) => {
    const kg = E(g, 'g', { 'data-r': role });
    E(kg, 'circle', { cx: K.x, cy: K.y + 3, r: K.r + 2, fill: '#000', opacity: .22 });
    E(kg, 'circle', { cx: K.x, cy: K.y, r: K.r, fill: C('#d9dcdc') });
    const rot = E(kg, 'g', {});
    E(rot, 'circle', { cx: K.x, cy: K.y, r: K.r - 3, fill: C('#f3ead4'), stroke: C('#b9ac8a'), 'stroke-width': 5, 'stroke-dasharray': '2.5 3' });
    E(rot, 'circle', { cx: K.x, cy: K.y, r: K.r - 9, fill: C('#f6efdc') });
    E(rot, 'rect', { x: K.x - 1.5, y: K.y - K.r + 8, width: 3, height: K.r * .45, rx: 1.5, fill: C('#d9533f') });
    E(g, 'text', { x: K.x, y: K.y + K.r + 14, 'text-anchor': 'middle', 'font-size': 8.5, fill: C('#f3f6f8'), class: 'dl' }, label);
    return { rot, K };
  };
  D.volK = knob(P.volK, 'vol', 'VOLUME'); D.tuneK = knob(P.tuneK, 'tunek', 'TUNING');

  // dial glass: drawn bright, it is the only lamp in the room
  const G = P.glass, dg = E(g, 'g', { 'data-r': 'tune' });
  E(dg, 'rect', { x: G.x - 4, y: G.y - 4, width: G.w + 8, height: G.h + 8, rx: 10, fill: C('#d9dcdc') });
  E(dg, 'rect', { x: G.x, y: G.y, width: G.w, height: G.h, rx: 7, fill: '#17130f' });
  D.glow = E(dg, 'ellipse', { cx: G.x + G.w / 2, cy: G.y + G.h / 2, rx: G.w * .62, ry: G.h * .9, fill: 'url(#lamp)', opacity: 0, 'pointer-events': 'none' });
  const sx0 = G.x + 34, sx1 = G.x + G.w - 66; lay.sw = sx1 - sx0; lay.sx0 = sx0; lay.G = G;
  D.rows = {}; D.lit = E(dg, 'g', { opacity: .42 });
  ['LW', 'MW', 'SW'].forEach((k, ri) => {
    const B = BAND[k], y = G.y + 36 + ri * 44, rg = E(D.lit, 'g', { class: 'row' }); D.rows[k] = rg;
    const X = (f) => sx0 + (f - B.lo) / (B.hi - B.lo) * (sx1 - sx0);
    E(rg, 'text', { x: G.x + 9, y: y + 3.5, 'font-size': 10, fill: '#ffcf7a', class: 'dl' }, k);
    E(rg, 'line', { x1: sx0, y1: y, x2: sx1, y2: y, stroke: '#f3e6c0', 'stroke-width': .8 });
    for (let i = 0; i <= 44; i++) { const xx = sx0 + (sx1 - sx0) * i / 44; E(rg, 'line', { x1: xx, y1: y, x2: xx, y2: y + (i % 4 ? 2.5 : 5), stroke: '#f3e6c0', 'stroke-width': .6 }); }
    for (const f of B.ticks) E(rg, 'text', { x: X(f), y: y + 13, 'text-anchor': 'middle', 'font-size': 6.8, fill: '#f3e6c0', class: 'dn' }, k === 'SW' ? (f / 1000).toFixed(1) : f);
    let tier = 0;
    for (const s of B.st) {
      if (s.name == null) continue;
      if (s.name) { E(rg, 'circle', { cx: X(s.f), cy: y, r: 1.7, fill: '#ffcf7a' }); E(rg, 'text', { x: X(s.f), y: y - 6 - (tier++ % 2) * 9.5, 'text-anchor': 'middle', 'font-size': portrait ? 7.4 : 8, fill: '#f3e6c0', class: 'dl' }, s.name); }
    }
    if (k === 'SW') { [[5900, 6200, '49 m'], [7100, 7350, '41 m']].forEach(([a, b, t]) => { E(rg, 'line', { x1: X(a), y1: y - 5, x2: X(b), y2: y - 5, stroke: '#ffcf7a', 'stroke-width': 2 }); E(rg, 'text', { x: (X(a) + X(b)) / 2, y: y - 9, 'text-anchor': 'middle', 'font-size': 7, fill: '#f3e6c0', class: 'dn' }, t); }); }
  });
  // meter
  const mcx = G.x + G.w - 33, mcy = G.y + 96;
  E(D.lit, 'path', { d: `M${mcx - 21} ${mcy - 24} A 32 32 0 0 1 ${mcx + 21} ${mcy - 24}`, stroke: '#f3e6c0', 'stroke-width': 1, fill: 'none' });
  for (let i = -2; i <= 2; i++) { const a = i * .33; E(D.lit, 'line', { x1: mcx + Math.sin(a) * 32, y1: mcy - Math.cos(a) * 32, x2: mcx + Math.sin(a) * 36, y2: mcy - Math.cos(a) * 36, stroke: i > 0 ? '#ff6a4d' : '#f3e6c0', 'stroke-width': 1 }); }
  E(D.lit, 'text', { x: mcx, y: mcy + 12, 'text-anchor': 'middle', 'font-size': 6, fill: '#f3e6c0', class: 'dn' }, 'SIGNAL');
  D.mNeedle = E(dg, 'line', { x1: mcx, y1: mcy, x2: mcx, y2: mcy - 31, stroke: '#f3e6c0', 'stroke-width': 1.2 }); D.mc = [mcx, mcy];
  E(dg, 'circle', { cx: mcx, cy: mcy, r: 2.4, fill: '#f3e6c0' });
  D.needle = E(dg, 'rect', { y: G.y + 7, width: 1.6, height: G.h - 14, fill: '#ff4a32' });
  E(dg, 'rect', { x: G.x, y: G.y, width: G.w, height: G.h * .42, rx: 7, fill: '#fff', opacity: .045 });
  D.spill = E(svg, 'ellipse', { cx: rx + (G.x + G.w / 2) * rs, cy: sillY + 8, rx: G.w * rs * .6, ry: 16, fill: 'url(#lamp)', opacity: 0, 'pointer-events': 'none' });
  paint(true);
}

let shownMeter = 0;
function paint(all) {
  const { G, sx0, sw } = lay;
  D.needle.setAttribute('x', sx0 + state.x * sw - .8);
  D.tuneK.rot.setAttribute('transform', `rotate(${state.x * 1500} ${D.tuneK.K.x} ${D.tuneK.K.y})`);
  D.volK.rot.setAttribute('transform', `rotate(${-140 + state.vol * 280} ${D.volK.K.x} ${D.volK.K.y})`);
  const jit = state.on && !reduce ? (Math.random() - .5) * .03 * (1 - meterLevel) : 0;
  shownMeter += ((state.on ? meterLevel : 0) + jit - shownMeter) * .25;
  if (state.on) D.glow.setAttribute('opacity', .42 + shownMeter * .16);
  D.mNeedle.setAttribute('transform', `rotate(${-40 + shownMeter * 80} ${D.mc[0]} ${D.mc[1]})`);
  const a = state.aA, L = lay.aMax * state.aL, b = lay.ab;
  D.aer.forEach((ln, i) => { const l0 = L * i / 3, l1 = L * (i + 1) / 3; ln.setAttribute('x1', b.x + Math.sin(a) * l0); ln.setAttribute('y1', b.y - Math.cos(a) * l0); ln.setAttribute('x2', b.x + Math.sin(a) * l1); ln.setAttribute('y2', b.y - Math.cos(a) * l1); });
  const tx = b.x + Math.sin(a) * L, ty = b.y - Math.cos(a) * L;
  D.aTip.setAttribute('cx', tx); D.aTip.setAttribute('cy', ty); D.aHit.setAttribute('cx', tx); D.aHit.setAttribute('cy', ty);
  if (all) {
    D.lit.setAttribute('opacity', state.on ? 1 : .42); D.glow.setAttribute('opacity', state.on ? .5 : 0); D.spill.setAttribute('opacity', state.on ? .25 + nightV * .5 : 0);
    for (const k in D.rows) D.rows[k].setAttribute('opacity', !state.on || k === state.band ? 1 : .38);
    for (const k in D.keys) D.keys[k].setAttribute('transform', (state.on ? k === state.band : k === 'OFF') ? 'translate(0 7)' : '');
  }
}

// ---------------------------------------------------------------- hands

function setOn(on, band) {
  if (on && !ctx) audioInit();
  if (band) { if (band !== state.band && ctx) killAll(); state.band = band; }
  if (on && ctx.state !== 'running') ctx.resume();
  if (on && !state.on) { const A = { out: vol }; tone(A, 'sine', 70, ctx.currentTime + .01, .08, .25, { to: 35 }); }
  if (!on && state.on) { killAll(); vol.gain.setTargetAtTime(0, ctx.currentTime, .02); staticG.gain.setTargetAtTime(0, ctx.currentTime, .02); whistleG.gain.setTargetAtTime(0, ctx.currentTime, .02); dom = null; cur = null; meterLevel = 0; sr.textContent = 'Off.'; }
  state.on = on; paint(true);
}
function tuneBy(dx) { state.x = clamp(state.x + dx, 0, 1); }

let drag = null;
svg.addEventListener('pointerdown', (e) => {
  const t = e.target.closest('[data-r]'); if (!t) return;
  svg.focus({ preventScroll: true });
  let role = t.dataset.r; const inner = e.target.closest('[data-r="key"],[data-r="tune"],[data-r="tunek"],[data-r="vol"]'); if (inner) role = inner.dataset.r;
  if (role === 'key') { const k = inner.dataset.k; if (k === 'OFF') setOn(false); else setOn(true, k); return; }
  if (role !== 'aerial' && !state.on) { setOn(true); }
  if (role === 'body') return;
  drag = { role, x: e.clientX, y: e.clientY };
  try { svg.setPointerCapture(e.pointerId); } catch (err) {}
  e.preventDefault();
});
svg.addEventListener('pointermove', (e) => {
  if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
  if (drag.role === 'tunek') tuneBy((dx - dy) / lay.rs / 2600);
  else if (drag.role === 'tune') tuneBy(dx / lay.rs / lay.sw * .45);
  else if (drag.role === 'vol') state.vol = clamp(state.vol + (dx - dy) / 160, 0, 1);
  else if (drag.role === 'aerial') {
    const r = svg.getBoundingClientRect(), px = e.clientX - r.left - lay.ab.x, py = lay.ab.y - (e.clientY - r.top);
    state.aA = clamp(Math.atan2(px, Math.max(py, 1)), -1.35, 1.35); state.aL = clamp(Math.hypot(px, py) / lay.aMax, .12, 1);
  }
});
const endDrag = () => { drag = null; };
svg.addEventListener('pointerup', endDrag); svg.addEventListener('pointercancel', endDrag);
svg.addEventListener('wheel', (e) => { if (state.on) { tuneBy(clamp(e.deltaY, -60, 60) * .00012); e.preventDefault(); } }, { passive: false });
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key; let used = true;
  if (k === ' ' || k === '0') setOn(!state.on);
  else if (k === '1' || k === '2' || k === '3') setOn(true, ['LW', 'MW', 'SW'][+k - 1]);
  else if (k === 'ArrowLeft' || k === 'ArrowRight') tuneBy((k === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? .02 : .0015));
  else if (k === 'ArrowUp' || k === 'ArrowDown') state.vol = clamp(state.vol + (k === 'ArrowUp' ? .06 : -.06), 0, 1);
  else if (k === '[' || k === ']') state.aA = clamp(state.aA + (k === '[' ? -.12 : .12), -1.35, 1.35);
  else if (k === ',' || k === '.') state.aL = clamp(state.aL + (k === ',' ? -.1 : .1), .12, 1);
  else used = false;
  if (used) e.preventDefault();
});
document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (state.on) ctx.resume(); });

let last = performance.now(), mastT = 0, rebuildAt = Date.now() + 60000, rz = 0;
function frame(ms) {
  const dt = Math.min(.1, (ms - last) / 1000); last = ms;
  if (state.on && ctx && ctx.state === 'running') audioFrame(dt);
  paint(false);
  mastT += dt; const b = reduce ? .8 : .35 + .65 * (.5 + .5 * Math.sin(mastT * 1.6)) ** 3;
  if (D.mast) D.mast.forEach((m) => m.setAttribute('opacity', (.25 + nightV * .75) * b));
  if (Date.now() > rebuildAt && !drag) { rebuildAt = Date.now() + 60000; build(); }
  requestAnimationFrame(frame);
}
addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(build, 80); });
build(); requestAnimationFrame(frame);
})();
