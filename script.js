// Treble's going, she's gone
// Six bells, rung in changes. Nothing here is data: the tower, the band and
// the old board are invented. The method (Plain Bob Minor) is real and is
// worked out on the page from its place notation.
(() => {
'use strict';

const $ = (id) => document.getElementById(id);
const cv = $('c'), g = cv.getContext('2d');
const boardEl = $('board'), recsEl = $('recs'), stagesEl = $('stages');
const sayEl = $('say'), standBtn = $('stand'), ropesEl = $('ropes');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const T = () => performance.now() / 1000;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;

const NAME = ['Treble', 'Two', 'Three', 'Four', 'Five', 'Tenor'];
const NTH = ['treble', '2nd', '3rd', '4th', '5th', 'tenor'];
const PLACE = ['Lead', 'Seconds', 'Thirds', 'Fourths', 'Fifths', 'Sixths'];
const BAND = ['E. Pask', 'C. Varley', 'M. Tench', 'D. Rainbird', 'H. Orrin', 'R. Sabberton'];
// how far each ringer will wait for the visitor, and how ragged they are
const RINGER = [{ f: .5, j: 1 }, { f: .9, j: 1.1 }, { f: .6, j: 1 }, { f: .3, j: .9 }, { f: .7, j: 1.3 }, { f: .15, j: .6 }];
// seconds between the pull and the note: heavier bells turn more slowly
const DLY = [.64, .67, .70, .74, .78, .84];
const ROUNDS = [1, 2, 3, 4, 5, 6];
const GAP = 1;      // the handstroke gap, in blows
const LA = .1;      // how far ahead of a pull the band is scheduled
const TMIN = 4.3;   // a bell cannot come round sooner than this many blows

const STAGES = [
  { key: 'hunt', label: 'Plain Hunt', what: 'Plain Hunt on six', go: 'Go, Plain Hunt.', calls: null },
  { key: 'course', label: 'Plain Bob', what: 'A plain course of Plain Bob Minor', go: 'Go, Plain Bob.', calls: 'ppppp' },
  { key: 'touch', label: 'a touch', what: 'A touch of Plain Bob Minor', go: 'Go, Plain Bob.', calls: 'pbpbpbpbpb' },
  // a true 720 found by search when the piece was made: every order once
  { key: 'extent', label: 'the extent', what: 'An extent of Plain Bob Minor', go: 'Go, Plain Bob.', calls: 'ppppbppppbppppsppppbppppbpppbppppbppspppssppppsppsppppssspbs' }
];

function change(row, pn) {
  const r = row.slice();
  let i = 0;
  while (i < 6) {
    if (pn !== 'x' && pn.indexOf(String(i + 1)) >= 0) i++;
    else { const t = r[i]; r[i] = r[i + 1]; r[i + 1] = t; i += 2; }
  }
  return r;
}
function build(st) {
  const rows = [], marks = {};
  let r = ROUNDS;
  if (!st.calls) {
    for (let k = 0; k < 12; k++) { r = change(r, k % 2 ? '16' : 'x'); rows.push(r); }
  } else {
    for (let L = 0; L < st.calls.length; L++) {
      const c = st.calls[L];
      for (let k = 0; k < 12; k++) {
        const pn = k < 11 ? (k % 2 ? '16' : 'x') : (c === 'b' ? '14' : c === 's' ? '1234' : '12');
        r = change(r, pn); rows.push(r);
      }
      if (c !== 'p') marks[L * 12 + 9] = c === 'b' ? 'Bob.' : 'Single.';
    }
  }
  return { rows, marks };
}
STAGES.forEach((s) => { s.n = build(s).rows.length; });

// ---------------------------------------------------------------- storage
let store = { open: 1, sel: 0, bell: 0, recs: [] };
try {
  const s = JSON.parse(localStorage.getItem('l51') || 'null');
  if (s && Array.isArray(s.recs)) store = Object.assign(store, s);
} catch (e) { /* no storage */ }
store.open = clamp(store.open | 0, 1, 4); store.sel = clamp(store.sel | 0, 0, store.open - 1);
const save = () => { try { localStorage.setItem('l51', JSON.stringify(store)); } catch (e) { /* */ } };

// ---------------------------------------------------------------- sound
let ac = null, master = null, aoff = null;
const bufs = [];
function makeBell(i) {
  const sr = 24000, len = Math.floor(sr * 2.5);
  const buf = ac.createBuffer(1, len, sr), d = buf.getChannelData(0);
  const ratio = [5 / 3, 3 / 2, 4 / 3, 5 / 4, 9 / 8, 1][i];
  const fn = 622 * ratio, heavy = 1 + (5 - i) * -.05 + .25;
  // hum, prime, tierce, quint, nominal and the upper partials of a bell
  const P = [[.25, .42, 3.0], [.5, .6, 2.1], [.6, .6, 1.6], [.75, .16, 1.0], [1, 1, 1.2], [1.5, .42, .7], [2.0, .3, .45], [2.66, .17, .3], [3.4, .1, .2], [4.15, .06, .14]];
  for (const [m, a, dec] of P) {
    for (let k = 0; k < 2; k++) {
      const f = fn * m * (k ? 1.0031 : 1), w = 2 * Math.PI * f / sr, amp = a * (k ? .45 : 1);
      const kd = 3.2 / (dec * heavy) / sr, ph = k * 1.3;
      for (let n = 0; n < len; n++) d[n] += amp * Math.exp(-n * kd) * Math.sin(w * n + ph);
    }
  }
  let lp = 0, peak = 0;
  for (let n = 0; n < len; n++) {
    if (n < 400) { lp += ((Math.random() * 2 - 1) - lp) * .35; d[n] += lp * 1.6 * Math.exp(-n / 70); }
    if (n < 48) d[n] *= n / 48;
    if (n > len - 2400) d[n] *= (len - n) / 2400;
    const v = Math.abs(d[n]); if (v > peak) peak = v;
  }
  for (let n = 0; n < len; n++) d[n] *= .9 / peak;
  bufs[i] = buf;
}
function initAudio() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    ac = new AC();
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 5;
    master = ac.createGain(); master.gain.value = .5;
    master.connect(comp); comp.connect(ac.destination);
    ac.resume();
    let i = 0;
    const next = () => { makeBell(i++); if (i < 6) setTimeout(next, 0); };
    next();
  } catch (e) { ac = null; }
}
function strike(bell, t, vol) {
  if (!ac || !bufs[bell - 1] || aoff == null) return;
  const src = ac.createBufferSource(); src.buffer = bufs[bell - 1];
  const gn = ac.createGain(); gn.gain.value = vol;
  src.connect(gn);
  if (ac.createStereoPanner) {
    const p = ac.createStereoPanner(); p.pan.value = (bell - 3.5) / 2.5 * .55;
    gn.connect(p); p.connect(master);
  } else gn.connect(master);
  src.start(Math.max(ac.currentTime, t + aoff));
}

// ---------------------------------------------------------------- the ringing
let E = { mode: 'idle', me: store.bell, rows: [], call: null, remark: null };
let idleSay = 'Take a rope.';
let review = null;
const ropes = ROUNDS.map(() => ({ pulls: [] }));

function say(text) { sayEl.textContent = text; }
function call(text) { E.call = { text, t: T() }; say(text); }
function ropePull(bell, t, stroke) {
  const a = ropes[bell - 1].pulls; a.push({ t, stroke }); if (a.length > 4) a.shift();
}
function gauss() { return (Math.random() + Math.random() + Math.random() + Math.random() - 2) * .87; }

function start(bell) {
  if (E.mode !== 'idle') return;
  initAudio();
  const now = T();
  const stage = STAGES[store.sel];
  ropes.forEach((r) => { r.pulls = []; });
  E = {
    mode: 'ring', me: bell, stage, method: build(stage), rows: [], ptr: { r: 0, p: 0 },
    goRow: null, endRow: Infinity, roundsFrom: 0, b: .40, C: .55, vNext: 0, lock: 0, buf: 0,
    myStroke: 0, hint: 1, streak: 0, last: [], aborts: 0, failed: false, done: false, stats: null,
    t0: now, S0: bell === 1 ? null : now + 3.0, cues: [], lastRemark: -9, goes: 0, cur: 0, jf: 0,
    misses: 0, call: null, remark: null, nudged: false
  };
  store.bell = bell; save();
  review = null;
  call('Look to.');
  E.cues.push({ t: now + 1.15, text: bell === 1 ? 'Treble\u2019s going\u2026' : 'Treble\u2019s going.' });
  if (bell !== 1) E.cues.push({ t: E.S0 - DLY[0], text: 'She\u2019s gone.' });
  E.pulls = 0;
  E.cues.push({ t: now + 1.7, hold: 1, text: bell === 1 ? 'Treble, pull when you are ready.' : NAME[bell - 1] + ': pull as your ' + bell + ' meets the ring.' });
  E.cues.sort((a, b) => a.t - b.t);
  setChrome();
}

function bound(r) {
  const nx = E.rows[r + 1];
  if (nx) return nx.S - .5 * nx.b;
  const row = E.rows[r];
  if (!row) return Infinity;
  return row.S + 6 * row.b + row.delay + ((r + 1) % 2 === 0 ? GAP * row.b : 0) - .5 * row.b;
}
function ensureRow(k) {
  while (E.rows.length <= k) {
    const n = E.rows.length, prev = E.rows[n - 1], b = E.b;
    const S = n === 0 ? E.S0 : prev.S + 6 * prev.b + prev.delay + (n % 2 === 0 ? GAP * b : 0);
    let bells = ROUNDS, mi = -1, cl = null;
    const M = E.method.rows.length;
    if (E.goRow != null && n >= E.goRow && n - E.goRow < M) {
      mi = n - E.goRow; bells = E.method.rows[mi]; cl = E.method.marks[mi] || null;
      if (mi === M - 1) { cl = 'That\u2019s all.'; E.endRow = n + 4; E.done = true; }
    }
    if (n === E.endRow - 1) cl = 'Stand.';
    const act = bells.slice();
    // a rattled band starts making mistakes of its own
    if (n > 1 && E.C < .3 && Math.random() < (.3 - E.C) * 1.5) {
      const i = Math.floor(Math.random() * 5);
      if (act[i] !== E.me && act[i + 1] !== E.me) { const t = act[i]; act[i] = act[i + 1]; act[i + 1] = t; }
    }
    E.rows.push({ n, bells, act, S, b, delay: 0, delay0: 0, blows: [null, null, null, null, null, null], me: null, missed: false, call: cl, mi, entered: false });
  }
}
function reflow(from) {
  for (let n = from + 1; n < E.rows.length; n++) {
    const p = E.rows[n - 1], r = E.rows[n];
    r.S = p.S + 6 * p.b + p.delay + (n % 2 === 0 ? GAP * r.b : 0);
  }
}

function enterRow(row) {
  const r = row.n;
  row.entered = true;
  E.b += (lerp(.40, .315, E.C) - E.b) * .12;
  if (r % 2 === 0) {
    const M = E.method.rows.length;
    if (E.goRow == null && E.endRow === Infinity) {
      const k = r - E.roundsFrom, L = E.last.slice(-3);
      const ok = L.length === 3 && L.every((e) => Math.abs(e) < .42) && L.filter((e) => Math.abs(e) < .27).length >= 2;
      if ((k >= 4 && ok) || (k >= 20 && E.C > .2)) {
        E.goRow = r + 2; row.call = E.goes++ ? 'Go again.' : E.stage.go;
        E.stats = { n: 0, ok: 0, loose: 0, bad: 0, miss: 0 }; E.hint = 1;
      }
    } else if (E.goRow != null && !E.done && r >= E.goRow && r - E.goRow < M - 2 && E.C < .08) {
      E.aborts++; E.goRow = null; E.C = .35;
      if (E.aborts >= 3) { E.failed = true; E.endRow = r + 1; row.call = 'Stand.'; }
      else { row.call = 'Rounds.'; E.roundsFrom = r + 2; E.last = []; }
      E.rows.length = Math.min(E.rows.length, r + 2);
    }
  }
  if (row.call) call(row.call);
}

function pull() {
  if (E.mode !== 'ring' && E.mode !== 'stood') return;
  const now = T(), D = DLY[E.me - 1];
  if (E.S0 == null) {
    if (now < E.t0 + 1.3) return;
    E.S0 = now + D; call('She\u2019s gone.');
    E.remark = { text: 'Treble: pull as your 1 meets the ring.', t: now, hold: 2 };
  }
  if (now < E.lock) { E.buf = now; return; }
  const v = now + D;
  let r = E.vNext;
  while (r <= E.endRow && v > bound(r)) { miss(r); r++; }
  E.vNext = r;
  if (r > E.endRow) return;
  if (r >= E.rows.length) { if (r === 0) ensureRow(0); else return; }
  E.rows[r].me = { t: v, pull: now, err: 0, kind: null };
  E.vNext = r + 1; E.lock = now + TMIN * E.b; E.buf = 0;
  E.pulls++;
  ropePull(E.me, now, E.myStroke); E.myStroke ^= 1;
  strike(E.me, v, .95);
}
function miss(r) {
  if (r > E.endRow) return;
  ensureRow(r);
  const row = E.rows[r];
  if (row.missed || row.me) return;
  row.missed = true; E.misses++;
  score('miss', 0, row, row.bells.indexOf(E.me));
}
function judge(row) {
  const p = row.bells.indexOf(E.me), m = row.me;
  const ideal = row.S + (p > 0 ? row.delay0 : 0) + p * row.b;
  let e = (m.t - ideal) / row.b;
  if (row.n === 0 && E.me === 1) e = 0;
  m.err = e;
  const a = Math.abs(e);
  m.kind = a < .27 ? 'ok' : a < .55 ? 'loose' : 'bad';
  score(m.kind, e, row, p);
}
function score(kind, e, row, p) {
  if (E.mode !== 'ring') return;
  E.last.push(kind === 'miss' ? 9 : e);
  if (kind === 'ok') { E.C += E.goRow == null ? .07 : .045; E.streak++; E.hint -= .06; }
  else if (kind === 'loose') { E.C -= .02; E.streak = 0; E.hint += .12; }
  else if (kind === 'bad') { E.C -= .13; E.streak = 0; E.hint = 1; }
  else { E.C -= .18; E.streak = 0; E.hint = 1; }
  E.C = clamp(E.C, 0, 1);
  E.hint = clamp(E.hint, E.goRow == null || E.stage.key === 'hunt' ? .12 : .3, 1);
  if (row.mi >= 0 && E.stats) { E.stats.n++; E.stats[kind]++; }
  // the conductor, to you
  const now = T(), N = NAME[E.me - 1];
  if (E.remark && E.remark.hold) return;
  if (now - E.lastRemark < 2.6 && kind !== 'miss') return;
  let s = null;
  if (kind === 'miss') s = E.misses <= 3 ? N + ', pull!' : N + '!';
  else if (kind === 'bad') {
    if (e < 0) s = N + ', hold up.' + (p > 0 ? ' ' + PLACE[p] + '.' : '');
    else s = p === 0 ? N + ', lead!' : N + ', keep up: after the ' + NAME[row.bells[p - 1] - 1].toLowerCase() + '.';
  } else if (kind === 'loose') { if (Math.random() < .5) s = e < 0 ? N + ', wait for it.' : N + ', closer.'; }
  else if (E.streak === 10) s = 'Good striking.';
  else if (E.streak === 30) s = 'Lovely.';
  else if (E.streak === 70) s = 'Listen to that.';
  if (s) { E.remark = { text: s, t: now }; E.lastRemark = now; say(s); }
}

function stand() {
  if (E.mode !== 'ring') return;
  if (E.S0 == null || !E.rows.length) { E.mode = 'idle'; idleSay = 'Take a rope.'; setChrome(); return; }
  if (E.done) return;
  E.failed = true;
  const r = E.ptr.r;
  E.endRow = r % 2 ? r : r + 1;
  E.rows.length = Math.min(E.rows.length, E.endRow + 1);
  E.goRow = E.goRow != null && E.goRow > E.endRow ? null : E.goRow;
  call('Stand.');
}

function tick(now) {
  if (ac) { const d = ac.currentTime - now; aoff = aoff == null ? d : aoff + (d - aoff) * .03; }
  if (E.mode === 'idle') return;
  while (E.cues.length && now >= E.cues[0].t) {
    const c = E.cues.shift();
    if (c.hold) { if (E.pulls < c.hold) { E.remark = { text: c.text, t: now, hold: c.hold }; say(c.text); } }
    else call(c.text);
  }
  if (E.S0 == null) {
    return;
  }
  if (E.mode === 'ring') {
    for (;;) {
      if (E.ptr.r > E.endRow) { E.mode = 'stood'; E.tStood = now; break; }
      ensureRow(E.ptr.r);
      const row = E.rows[E.ptr.r], p = E.ptr.p;
      if (p === 0 && !row.entered) {
        if (now < row.S - 1.1) break;
        enterRow(row);
        if (E.ptr.r > E.endRow) continue;
        ensureRow(Math.min(E.ptr.r + 2, E.endRow));
      }
      const bell = row.act[p];
      if (bell === E.me) { adv(); continue; }
      const D = DLY[bell - 1];
      let planned = row.S + row.delay + p * row.b;
      const prow = p > 0 ? row : E.rows[row.n - 1];
      const pbell = prow ? (p > 0 ? row.act[p - 1] : prow.act[5]) : 0;
      if (pbell === E.me) {
        const f = RINGER[bell - 1].f, latest = planned + f * 1.6 * row.b;
        let want = planned;
        if (prow.me) want = Math.min(Math.max(planned, prow.me.t + .72 * row.b), latest);
        else if (!prow.missed) {
          if (now < latest - D) break;            // waiting to see your rope move
          want = Math.max(planned, now + D);
        }
        const d = want - planned;
        if (d > .001) { row.delay += d; if (p === 0) row.delay0 += d; reflow(row.n); }
        planned = want;
      }
      if (now < planned - D - LA) break;
      const jit = gauss() * row.b * (.015 + .085 * (1 - E.C)) * RINGER[bell - 1].j;
      const t = Math.max(planned + jit, now + .02);
      row.blows[p] = { bell, t };
      ropePull(bell, t - D, row.n % 2);
      strike(bell, t, (.5 + .3 * E.C) * (.92 + Math.random() * .16));
      adv();
    }
  }
  if (E.buf && now >= E.lock) { if (now - E.buf < .2) pull(); else E.buf = 0; }
  while (E.vNext <= E.endRow && E.vNext < E.rows.length && now > bound(E.vNext)) { miss(E.vNext); E.vNext++; }
  while (E.jf < E.rows.length) {
    const row = E.rows[E.jf];
    if (row.me && !row.me.kind) { if (now >= row.me.t) judge(row); else break; }
    else if (!row.me && !row.missed && E.jf >= E.vNext) break;
    E.jf++;
  }
  if (E.mode === 'stood' && now > E.tStood + 2.4) finish();
}
function adv() { if (++E.ptr.p > 5) { E.ptr.p = 0; E.ptr.r++; } }

function finish() {
  const ok = E.done && !E.failed && E.stats;
  if (ok) {
    const M = E.method.rows.length, a = E.rows[E.goRow], z = E.rows[E.goRow + M - 1];
    const idx = STAGES.indexOf(E.stage);
    const first = !store.recs.some((r) => r.k === E.stage.key);
    store.recs.unshift({ d: Date.now(), k: E.stage.key, n: M, s: Math.round(z.S + 6 * z.b - a.S), bell: E.me, ok: E.stats.ok, first });
    store.recs.length = Math.min(store.recs.length, 6);
    if (idx + 2 > store.open) { store.open = Math.min(4, idx + 2); store.sel = Math.min(idx + 1, 3); }
    save();
    const q = E.stats.ok / E.stats.n;
    idleSay = q > .85 ? 'Well struck. Take a rope.' : q > .6 ? 'It came round. Take a rope.' : 'It came round, somehow. Take a rope.';
    review = { rows: E.rows, goRow: E.goRow, M, me: E.me };
  } else {
    idleSay = E.aborts >= 3 ? 'We\u2019ll say no more about that. Take a rope.' : 'Take a rope.';
    review = null;
  }
  E.mode = 'idle'; E.call = null; E.remark = null;
  say(idleSay);
  ropes.forEach((r) => { r.pulls = []; });
  renderBoard(); setChrome();
}

// ---------------------------------------------------------------- the board
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
function whenText(ms) {
  const d = new Date(ms), m = d.getMonth(), n = d.getDate();
  let s;
  if (m === 0 && n === 1) s = 'New Year\u2019s Day';
  else if (m === 11 && n === 31) s = 'New Year\u2019s Eve';
  else if (m === 11 && n === 25) s = 'Christmas Day';
  else s = WDAY[d.getDay()] + ' ' + n + ' ' + MONTH[m];
  return s + ' ' + d.getFullYear();
}
function dur(s) {
  const m = Math.floor(s / 60), r = s % 60;
  return (m ? m + (m === 1 ? ' minute ' : ' minutes ') : '') + r + ' seconds';
}
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function renderBoard() {
  recsEl.textContent = '';
  for (const r of store.recs.slice(0, 4)) {
    const st = STAGES.find((s) => s.key === r.k) || STAGES[0];
    const a = el('article');
    a.append(el('p', 'when', 'On ' + whenText(r.d)), el('p', 'what', st.what), el('p', 'how', r.n + ' changes in ' + dur(r.s)));
    const who = el('p', 'who');
    BAND.forEach((nm, i) => {
      who.append((i ? ' \u00b7 ' : '') + (i === 0 ? 'Treble ' : i === 5 ? 'Tenor ' : (i + 1) + ' '));
      who.append(i === r.bell - 1 ? el('b', null, 'a visitor') : nm);
    });
    a.append(who);
    a.append(el('p', 'note', r.ok + ' of ' + r.n + ' blows struck true.' + (r.first ? ' The first in the method by the ringer of the ' + NTH[r.bell - 1] + '.' : '')));
    recsEl.append(a);
  }
  const old = el('article', 'old');
  old.append(el('p', 'when', 'On New Year\u2019s Day 1927'), el('p', 'what', 'An extent of Plain Bob Minor'), el('p', 'how', '720 changes in 26 minutes'),
    el('p', 'note', 'Every order the six bells have, once each, and none twice.'));
  recsEl.append(old);
  stagesEl.textContent = '';
  STAGES.forEach((s, i) => {
    const b = el('button'); b.type = 'button';
    b.append(s.label, el('small', null, String(s.n)));
    b.setAttribute('aria-pressed', String(i === store.sel));
    b.setAttribute('aria-label', s.what + ', ' + s.n + ' changes' + (i >= store.open ? ', not yet: ring the one before it first' : ''));
    b.disabled = i >= store.open;
    b.addEventListener('click', () => { store.sel = i; save(); renderBoard(); });
    stagesEl.append(b);
  });
  layoutBoard();
}
ROUNDS.forEach((n) => {
  const b = el('button'); b.type = 'button';
  b.setAttribute('aria-label', 'Take the rope of the ' + NTH[n - 1] + ' and begin');
  b.addEventListener('click', () => start(n));
  ropesEl.append(b);
});

// ---------------------------------------------------------------- layout
let W = 0, H = 0, dpr = 1, Lz = {}, bg = null;
function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function layout() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const wide = W >= 700 && W / H > 1.2;
  const bw = wide ? clamp(W * .3, 230, 310) : 0;
  const beamY = Math.round(H * (H < 560 ? .53 : .6)), beamH = Math.max(12, Math.round(H * .02));
  const floorY = H - Math.max(56, Math.round(H * .075));
  const cx = wide ? (W + bw + 30) / 2 : W / 2;
  const colW = Math.min(wide ? W - bw - 70 : W - 20, 520);
  const callH = Math.max(46, Math.min(72, H * .085));
  const slot = Math.min(colW / 9, 44, (beamY - callH) / (H < 560 ? 5.2 : 9.5));
  const areaH = floorY - beamY - beamH;
  Lz = {
    wide, bw, beamY, beamH, floorY, cx, slot, rowH: slot * .84, callH, areaH,
    top: wide ? 14 : 8, sb: beamY - callH, x0: cx - 2.5 * slot,
    span: Math.min(colW * .96, 600), ropeX: []
  };
  for (let i = 0; i < 6; i++) Lz.ropeX[i] = cx + (i - 2.5) * Lz.span / 6;
  paintBg();
  const bs = ropesEl.children;
  for (let i = 0; i < 6; i++) {
    const w = Lz.span / 6;
    bs[i].style.cssText = 'left:' + (Lz.ropeX[i] - w / 2) + 'px;top:' + (beamY + beamH) + 'px;width:' + w + 'px;height:' + (areaH - 6) + 'px';
  }
  layoutBoard();
}
function layoutBoard() {
  const s = boardEl.style;
  if (Lz.wide) {
    s.left = '24px'; s.top = '24px'; s.width = Lz.bw + 'px'; s.maxHeight = (Lz.beamY - 40) + 'px';
  } else {
    const w = Math.min(W - 20, 440);
    s.left = (W - w) / 2 + 'px'; s.top = '10px'; s.width = w + 'px';
    s.maxHeight = Math.round(review ? Lz.sb * .5 : Lz.sb - 14) + 'px';
  }
  Lz.boardBottom = boardEl.getBoundingClientRect().bottom;
}
function setChrome() {
  const ringing = E.mode !== 'idle';
  boardEl.classList.toggle('away', ringing && !Lz.wide);
  ropesEl.hidden = ringing;
  standBtn.hidden = !ringing;
  layoutBoard();
}
function dayness() {
  const d = new Date(), h = d.getHours() + d.getMinutes() / 60;
  return clamp(Math.min(h - 6.5, 17.5 - h) / 1.5, 0, 1);
}
function paintBg() {
  bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height;
  const c = bg.getContext('2d'); c.scale(dpr, dpr);
  const day = dayness();
  const mix = (a, b) => 'rgb(' + a.map((v, i) => Math.round(lerp(v, b[i], day))).join(',') + ')';
  c.fillStyle = mix([139, 154, 130], [182, 196, 162]); c.fillRect(0, 0, W, H);
  const r = rnd(51);
  for (let i = 0; i < 150; i++) {           // limewash, unevenly brushed
    const x = r() * W, y = r() * H, rw = 80 + r() * 220, rh = 5 + r() * 16;
    c.fillStyle = r() < .5 ? 'rgba(255,255,240,.028)' : 'rgba(40,60,30,.022)';
    c.beginPath(); c.ellipse(x, y, rw, rh, (r() - .5) * .16, 0, 7); c.fill();
  }
  if (day < 1) {                              // one lamp, after dark
    const gr = c.createRadialGradient(Lz.cx, Lz.beamY + Lz.areaH * .2, 10, Lz.cx, Lz.beamY, Math.max(W, H) * .7);
    gr.addColorStop(0, 'rgba(255,214,140,' + (.3 * (1 - day)) + ')'); gr.addColorStop(1, 'rgba(20,30,30,' + (.28 * (1 - day)) + ')');
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
  }
  // the beam the ropes come through
  c.fillStyle = 'rgba(30,40,25,.22)'; c.fillRect(0, Lz.beamY + Lz.beamH, W, 7);
  c.fillStyle = '#3b2a1c'; c.fillRect(0, Lz.beamY, W, Lz.beamH);
  c.fillStyle = '#5a412b'; c.fillRect(0, Lz.beamY, W, 2);
  c.fillStyle = '#1e140c';
  for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(Lz.ropeX[i], Lz.beamY + Lz.beamH, 9, 3.5, 0, 0, 7); c.fill(); }
  // skirting and floor
  c.fillStyle = '#e6e0c8'; c.fillRect(0, Lz.floorY - 7, W, 7);
  c.fillStyle = '#6a5136'; c.fillRect(0, Lz.floorY, W, H - Lz.floorY);
  c.strokeStyle = 'rgba(30,18,8,.35)'; c.lineWidth = 1;
  for (let x = (Lz.cx % 86) - 86; x < W; x += 86) { c.beginPath(); c.moveTo(x, Lz.floorY); c.lineTo(x - 14, H); c.stroke(); }
}

// ---------------------------------------------------------------- drawing
const INK = '#1b2019', BLUE = '#1d3cae', RED = '#ad2219', RUST = '#8c3f16';
const SERIF = 'Georgia, "Times New Roman", serif';
function eob(x) { const c = 1.1, y = x - 1; return 1 + (c + 1) * y * y * y + c * y * y; }
function ropeOff(i, now) {
  const a = ropes[i].pulls;
  let pl = null;
  for (let k = a.length - 1; k >= 0; k--) if (a[k].t <= now) { pl = a[k]; break; }
  if (!pl) return a.length ? (a[0].stroke ? 1 : 0) : 0;
  const u = (now - pl.t) / .85;
  if (u >= 1) return pl.stroke ? 0 : 1;
  if (reduce.matches) { const q = Math.min(1, u * 3); return pl.stroke ? 1 - q : q; }
  if (pl.stroke) return 1 - eob(u);
  return u < .16 ? -.12 * Math.sin(u / .16 * Math.PI / 2) : -.12 + 1.12 * eob((u - .16) / .84);
}
function xs(u) { return Lz.x0 + clamp(u, -1.15, 6.9) * Lz.slot; }

function drawScore(now) {
  const rows = E.rows, { slot, rowH, sb, top } = Lz;
  if (!rows.length) return;
  while (rows[E.cur + 1] && now >= rows[E.cur + 1].S) E.cur++;
  if (E.cur >= rows.length) E.cur = rows.length - 1;
  const c0 = rows[E.cur];
  let rf;
  if (now < rows[0].S) rf = Math.max(-1.4, (now - rows[0].S) / 2.4);
  else {
    const nS = rows[E.cur + 1] ? rows[E.cur + 1].S : c0.S + 7 * c0.b + c0.delay;
    rf = E.cur + clamp((now - c0.S) / (nS - c0.S), 0, 1);
  }
  if (reduce.matches) rf = Math.floor(rf);
  const yOf = (r) => sb - rowH * .55 - (rf + 1.3 - r) * rowH;
  const size = slot * .8;
  g.save();
  g.beginPath(); g.rect(0, top, W, sb - top); g.clip();
  const first = Math.max(0, Math.floor(rf + 1.3 - (sb - top) / rowH) - 1), last = Math.min(rows.length - 1, Math.ceil(rf + 2.4));
  const fade = (y) => clamp((y - top - rowH * .4) / (rowH * 3), 0, 1);
  g.textAlign = 'center'; g.lineJoin = 'round'; g.lineCap = 'round';
  // hints: where the line goes next
  if (E.mode === 'ring' && E.hint > .02) {
    g.strokeStyle = BLUE; g.fillStyle = BLUE; g.lineWidth = 1.5;
    let px = null, py = null;
    const lb = rows[E.vNext - 1];
    if (lb && lb.me) { px = xs((lb.me.t - lb.S) / lb.b); py = yOf(lb.n); }
    for (let r = E.vNext; r <= Math.min(E.vNext + 1, last, E.endRow); r++) {
      const row = rows[r]; if (!row) break;
      const p = row.bells.indexOf(E.me), x = xs(p + (p > 0 ? row.delay0 / row.b : 0)), y = yOf(r);
      g.globalAlpha = E.hint * .75;
      if (px != null) { g.setLineDash([2, 5]); g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke(); g.setLineDash([]); }
      g.beginPath(); g.arc(x, y, size * .5, 0, 7); g.stroke();
      px = x; py = y;
    }
    g.globalAlpha = 1;
  }
  // the blue line and the treble's red one
  for (const which of E.me === 1 ? [1] : [1, E.me]) {
    g.beginPath(); let open = false;
    for (let r = first; r <= last; r++) {
      const row = rows[r]; let t = null;
      if (which === E.me) { if (row.me) t = row.me.t; }
      else { const i = row.act.indexOf(1); if (row.blows[i]) t = row.blows[i].t; }
      if (t == null) { open = false; continue; }
      const x = xs((t - row.S) / row.b), y = yOf(r);
      if (open) g.lineTo(x, y); else g.moveTo(x, y);
      open = true;
    }
    g.strokeStyle = which === E.me ? BLUE : RED; g.lineWidth = which === E.me ? Math.max(2.5, slot * .085) : 1.5;
    g.globalAlpha = which === E.me ? .5 : .55; g.stroke();
  }
  g.globalAlpha = 1;
  for (let r = first; r <= last; r++) {
    const row = rows[r], y = yOf(r), a = fade(y);
    if (a <= 0 || y > sb + rowH) continue;
    const by = y + size * .33;
    if (row.mi >= 0 && E.stage.calls && row.mi % 12 === 11) {
      g.globalAlpha = a * .35; g.strokeStyle = INK; g.lineWidth = 1;
      g.beginPath(); g.moveTo(Lz.x0 - slot * .5, y + rowH * .5); g.lineTo(Lz.x0 + slot * 5.5, y + rowH * .5); g.stroke();
    }
    for (let p = 0; p < 6; p++) {
      const bl = row.blows[p]; if (!bl) continue;
      const x = xs((bl.t - row.S) / row.b), dt = now - bl.t;
      g.font = size + 'px ' + SERIF;
      if (dt < 0) {
        g.globalAlpha = a * .5; g.strokeStyle = bl.bell === 1 ? RED : INK; g.lineWidth = 1;
        g.strokeText(String(bl.bell), x, by);
      } else {
        const k = dt < .2 && !reduce.matches ? 1 + .22 * (1 - dt / .2) : 1;
        if (k !== 1) g.font = size * k + 'px ' + SERIF;
        g.globalAlpha = a; g.fillStyle = bl.bell === 1 ? RED : INK;
        g.fillText(String(bl.bell), x, by + (k - 1) * size * .3);
      }
    }
    if (row.me) {
      const m = row.me, x = xs((m.t - row.S) / row.b), dt = now - m.t;
      const k = dt >= 0 && dt < .2 && !reduce.matches ? 1 + .22 * (1 - dt / .2) : 1;
      g.font = 'bold ' + size * k + 'px ' + SERIF; g.fillStyle = BLUE;
      g.globalAlpha = a * (dt < 0 ? .42 : 1);
      g.fillText(String(E.me), x, by + (k - 1) * size * .3);
      if (m.kind === 'bad') {
        g.strokeStyle = RUST; g.lineWidth = 2; g.globalAlpha = a;
        g.beginPath(); g.moveTo(x - size * .3, by + 5); g.lineTo(x + size * .3, by + 5); g.stroke();
      }
    } else if (row.missed) {
      const p = row.bells.indexOf(E.me);
      g.globalAlpha = a * .8; g.strokeStyle = RUST; g.lineWidth = 1.5; g.setLineDash([3, 3]);
      g.beginPath(); g.arc(xs(p), y, size * .36, 0, 7); g.stroke(); g.setLineDash([]);
    }
    if (row.call && row.entered) {
      g.globalAlpha = a * .8; g.fillStyle = INK; g.textAlign = 'right';
      g.font = 'italic ' + Math.max(11, slot * .34) + 'px ' + SERIF;
      g.fillText(/^Go/.test(row.call) ? 'go' : row.call.replace(/\.$/, '').toLowerCase(), Lz.x0 - slot * .8, y + 4);
      g.textAlign = 'center';
    }
  }
  // where your note would land if you pulled now
  if ((E.mode === 'ring') && now >= E.lock) {
    const v = now + DLY[E.me - 1];
    let r = E.vNext;
    while (r < rows.length && v > bound(r)) r++;
    const row = rows[r];
    if (row && r <= E.endRow) {
      const x = xs((v - row.S) / row.b), y = yOf(r);
      g.globalAlpha = .34; g.fillStyle = BLUE; g.font = 'bold ' + size + 'px ' + SERIF;
      g.fillText(String(E.me), x, y + size * .33);
      g.globalAlpha = .7; g.beginPath(); g.moveTo(x - 4, y - size * .62); g.lineTo(x + 4, y - size * .62); g.lineTo(x, y - size * .62 + 6); g.fill();
    }
  }
  g.restore();
}

function drawRopes(now) {
  const { beamY, beamH, areaH, floorY } = Lz;
  const topY = beamY + beamH, travel = areaH * .42, sh = areaH * .24, sw = clamp(Lz.span / 6 * .2, 9, 16);
  let follow = 0;
  if (E.mode === 'ring' && E.rows[E.vNext]) {
    const row = E.rows[E.vNext], p = row.bells.indexOf(E.me);
    follow = p > 0 ? row.bells[p - 1] : (E.rows[E.vNext - 1] ? E.rows[E.vNext - 1].bells[5] : 0);
    if (follow === E.me) follow = 0;
  }
  g.save(); g.beginPath(); g.rect(0, topY, W, floorY - topY - 7); g.clip();
  for (let i = 0; i < 6; i++) {
    const x = Lz.ropeX[i], off = ropeOff(i, now);
    const sy = topY + areaH * .48 - off * travel, end = sy + sh + areaH * .24;
    const mine = E.me === i + 1;
    g.strokeStyle = 'rgba(30,45,25,.2)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(x + 7, topY); g.lineTo(x + 7, end + 4); g.stroke();
    g.strokeStyle = '#d8c79c'; g.lineWidth = 3.2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, topY - 2); g.lineTo(x, end); g.stroke();
    g.lineWidth = 2.6; g.beginPath(); g.ellipse(x + 5, end - 9, 5, 10, 0, 0, 7); g.stroke();
    // the sally
    const n = 7, h = sh / n;
    for (let k = 0; k < n; k++) {
      g.fillStyle = k % 2 ? '#f1ead6' : (mine ? '#2342b8' : '#ad1f2b');
      const y = sy + k * h, inset = k === 0 || k === n - 1 ? 2 : 0;
      g.fillRect(x - sw / 2 + inset, y, sw - inset * 2, h + .6);
    }
    g.fillStyle = 'rgba(0,0,0,.13)'; g.fillRect(x + sw / 2 - 3, sy, 3, sh);
  }
  g.restore();
  // numbers on the floor under each rope
  const fy = floorY + (H - floorY) * .5;
  for (let i = 0; i < 6; i++) {
    const x = Lz.ropeX[i], mine = E.me === i + 1;
    g.textAlign = 'center';
    if (mine) { g.fillStyle = '#2342b8'; g.beginPath(); g.arc(x, fy, 13, 0, 7); g.fill(); }
    if (follow === i + 1 && E.hint > .05) {
      g.globalAlpha = E.hint; g.strokeStyle = '#f1ead6'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, fy, 13, 0, 7); g.stroke(); g.globalAlpha = 1;
    }
    g.fillStyle = '#f1ead6'; g.font = (mine ? 'bold ' : '') + '17px ' + SERIF;
    g.fillText(String(i + 1), x, fy + 6);
  }
}

function drawVoice(now) {
  const { sb, callH, cx } = Lz;
  g.textAlign = 'center';
  const big = clamp(callH * .42, 21, 30);
  if (E.mode === 'idle') {
    g.fillStyle = INK; g.font = 'italic ' + big + 'px ' + SERIF;
    g.fillText(idleSay, cx, sb + callH * .6, W - 24);
    return;
  }
  if (E.call) {
    const a = clamp(1.25 - (now - E.call.t) / 2.6, 0, 1);
    if (a > 0) { g.globalAlpha = a; g.fillStyle = INK; g.font = 'italic bold ' + big + 'px ' + SERIF; g.fillText(E.call.text, cx, sb + callH * .46, W - 24); }
  }
  if (E.remark) {
    if (E.remark.hold) { if (E.pulls >= E.remark.hold) E.remark.hold = 0; E.remark.t = now - .8; }
    const a = clamp(1.25 - (now - E.remark.t) / 2.8, 0, 1);
    if (a > 0) { g.globalAlpha = a; g.fillStyle = '#6e2a0a'; g.font = 'italic ' + Math.max(16, big * .7) + 'px ' + SERIF; g.fillText(E.remark.text, cx, sb + callH * .84, W - 24); }
  }
  g.globalAlpha = 1;
}

// the whole performance, lead beside lead, as such things are printed
function drawReview() {
  const R = review, L = 12, nL = R.M / L;
  let x = 12, y = Lz.boardBottom + 12, w = W - 24, h = Lz.sb - y - 4;
  if (Lz.wide) { w = Math.min(W - Lz.bw - 90, 760); x = Lz.cx - w / 2; y = 16; h = Lz.sb - 20; }
  if (h < 70) return;
  let c = 0, per = 1, bands = 1;
  for (c = 24; c >= 2.5; c -= .5) {
    per = Math.max(1, Math.floor((w + c * 1.6) / (c * 7.6)));
    bands = Math.ceil(nL / per);
    if (bands * c * 12.2 <= h) break;
  }
  if (c < 2.5) return;
  const colW = c * 7.6, rh = c * .84, bh = c * 12.2;
  g.lineJoin = 'round'; g.lineCap = 'round'; g.textAlign = 'center';
  for (let l = 0; l < nL; l++) {
    const band = Math.floor(l / per), col = l % per, n = Math.min(per, nL - band * per);
    const ox = x + (w - (n * colW - c * 1.6)) / 2 + col * colW + c * .5, oy = y + (h - bands * bh) / 2 + band * bh + rh * .6;
    const px = (row, t) => ox + clamp((t - row.S) / row.b, -.5, 5.5) * c;
    for (const which of R.me === 1 ? [0, 1] : [0, 1, R.me]) {
      if (which) g.beginPath();
      let open = false;
      for (let j = -1; j < L; j++) {
        const row = R.rows[R.goRow + l * L + j]; if (!row) continue;
        const yy = oy + (j + 1) * rh;
        if (!which) {
          g.fillStyle = INK; g.globalAlpha = j < 0 ? .3 : .62;
          if (c >= 11) g.font = c * .78 + 'px ' + SERIF;
          for (const bl of row.blows) {
            if (!bl || (bl.bell === 1 && c >= 11)) continue;
            if (c >= 11) g.fillText(String(bl.bell), px(row, bl.t), yy + c * .27);
            else { g.beginPath(); g.arc(px(row, bl.t), yy, Math.max(.7, c * .11), 0, 7); g.fill(); }
          }
          continue;
        }
        let t = null;
        if (which === R.me) { if (row.me) t = row.me.t; }
        else { const i = row.act.indexOf(1); if (row.blows[i]) t = row.blows[i].t; }
        if (t == null) { open = false; continue; }
        if (open) g.lineTo(px(row, t), yy); else g.moveTo(px(row, t), yy);
        open = true;
      }
      if (which) {
        g.globalAlpha = 1; g.strokeStyle = which === R.me ? BLUE : RED;
        g.lineWidth = which === R.me ? Math.max(1.4, c * .16) : Math.max(.8, c * .07); g.stroke();
      }
    }
  }
  g.globalAlpha = 1;
}

let lastDay = -1;
function frame() {
  const now = T();
  tick(now);
  const dn = Math.round(dayness() * 20);
  if (dn !== lastDay) { lastDay = dn; paintBg(); }
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(bg, 0, 0);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (E.mode !== 'idle') drawScore(now);
  else if (review) drawReview();
  drawVoice(now);
  drawRopes(now);
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- input
cv.addEventListener('pointerdown', (e) => { if (E.mode !== 'idle') { e.preventDefault(); pull(); } });
standBtn.addEventListener('click', stand);
addEventListener('keydown', (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  if (E.mode === 'idle') {
    if (e.key >= '1' && e.key <= '6') { e.preventDefault(); start(+e.key); }
    return;
  }
  if (e.key === 'Escape') { stand(); return; }
  if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown') {
    if (e.target === standBtn && e.key !== 'ArrowDown') return;
    e.preventDefault(); pull();
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && E.mode !== 'idle') {   // nobody rings with the tower empty
    E.mode = 'idle'; E.call = null; E.remark = null; idleSay = 'Take a rope.'; review = null;
    ropes.forEach((r) => { r.pulls = []; });
    setChrome();
  }
});
addEventListener('resize', layout);

layout();
renderBoard();
setChrome();
requestAnimationFrame(frame);
})();
