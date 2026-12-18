// You didn't hear it from me
// A village of twenty-one invented neighbours. Tell one of them something dull
// and true; each teller removes a doubt and adds something, by temperament.
// Nothing is data: every person, house and sentence is made up.
(() => {
'use strict';

const NS = 'http://www.w3.org/2000/svg';
const $ = (s) => document.querySelector(s);
const svg = $('#map'), bubs = $('#bubs'), statusEl = $('#status'), live = $('#live');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function rng(seed) { let t = seed >>> 0; return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }

// ---------------------------------------------------------------- the people
// name (as said mid-sentence), label (lettered under the house), temperament,
// x, y (landscape, 0..1), kind of building, a note, rhyme partner, grudge
const V = [
  ['the one at number nine', 'You', 'you', .50, .40, 'house', ''],
  ['Mrs Hale', 'Mrs Hale', 'sure', .08, .14, 'house', 'Never repeats a thing unless she is certain. She is always certain.', 2],
  ['Mrs Gale', 'Mrs Gale', 'drama', .33, .40, 'house', 'Tells it better than it happened.', 1],
  ['Mr Dunn', 'Mr Dunn', 'grudge', .25, .14, 'house', 'Has not spoken to Mrs Finch since the hedge.', 4, 9],
  ['Mr Munn', 'Mr Munn', 'moral', .07, .64, 'house', 'Always wants to know what is behind it.', 3],
  ['old Tate', 'Old Tate', 'deaf', .15, .40, 'house', 'Hears most of it.', 6],
  ['Mrs Tait', 'Mrs Tait', 'drama', .20, .88, 'house', 'Likes a story to go somewhere.', 5],
  ['Miss Lowe', 'Miss Lowe', 'doubt', .42, .14, 'house', 'Does not believe a word, and passes it on so you can judge for yourself.', 8],
  ['Mr Rowe', 'Mr Rowe', 'sure', .53, .88, 'house', 'Was practically there.', 7],
  ['Mrs Finch', 'Mrs Finch', 'drama', .77, .14, 'house', 'Can always go one better.', 10],
  ['Mr Lynch', 'Mr Lynch', 'grudge', .85, .40, 'house', 'Blames Mr Rowe, as a rule.', 9, 8],
  ['Miss Marsh', 'Miss Marsh', 'moral', .76, .64, 'house', 'Feels sorry for the children.', 12],
  ['Mr March', 'Mr March', 'deaf', .93, .14, 'house', 'Gets the names nearly right.', 11],
  ['the vicar', 'St Jude’s', 'vicar', .60, .14, 'church', 'The vicar. Thinks the best of everyone, aloud, to everyone.'],
  ['Mrs Bolt', 'The Plough', 'pub', .58, .64, 'pub', 'Mrs Bolt, landlady. Tells the whole bar.'],
  ['Miss Quill', 'Quill’s', 'quill', .67, .40, 'shop', 'Miss Quill, the shop. Has it from three customers by noon.'],
  ['Mr Ives', 'Post Office', 'postie', .24, .64, 'post', 'Mr Ives. Goes to every door in the parish.'],
  ['the constable', 'Police house', 'constable', .69, .88, 'police', 'The constable. Takes an interest once it is serious.'],
  ['the doctor', 'Surgery', 'doctor', .93, .64, 'doctor', 'The doctor. Says nothing, loudly.'],
  ['young Abel', 'Abel’s', 'child', .37, .88, 'house', 'Aged seven. Repeats it word for word, to the person it is about.'],
  ['Mrs Pope', 'Mrs Pope', 'doubt', .84, .88, 'house', 'Not one to gossip, but.', 21],
  ['Mr Cope', 'Mr Cope', 'clam', .96, .88, 'house', 'Tells one person only, in the strictest confidence.', 20],
].map((a, id) => ({ id, name: a[0], label: a[1], temp: a[2], x: a[3], y: a[4], kind: a[5], note: a[6], rhyme: a[7], grudge: a[8] }));
const N = V.length;
const SUBJECTS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 20, 21];
const nm = (id) => V[id].name;

// the pond sits where a house would be
const POND = { x: .41, y: .64 };

// neighbours: whoever is close enough to talk to over a fence
const NB = V.map(() => new Set());
(() => {
  const d = (a, b) => Math.hypot((a.x - b.x) * 1.6, a.y - b.y);
  for (const a of V) for (const b of V) if (a.id < b.id && d(a, b) < .31) { NB[a.id].add(b.id); NB[b.id].add(a.id); }
  for (const a of V) {
    if (NB[a.id].size >= 2) continue;
    V.filter((b) => b !== a).sort((p, q) => d(a, p) - d(a, q)).slice(0, 2).forEach((b) => { NB[a.id].add(b.id); NB[b.id].add(a.id); });
  }
  for (const r of [8, 11, 16, 19]) { NB[14].add(r); NB[r].add(14); } // regulars at the Plough
})();
const EDGES = [];
for (let a = 0; a < N; a++) for (const b of NB[a]) if (a < b) EDGES.push([a, b]);

// ---------------------------------------------------------------- the story
// eight dull true things, and what each becomes, rung by rung
const ACTS = {
  ladder: ['bought a ladder', 'has been buying ladders', 'has been seen up a ladder after dark',
    'has been up a ladder looking in at bedroom windows', 'was caught on the Post Office roof at midnight',
    'is wanted for every burglary since the war'],
  bank: ['was in the bank on Tuesday', 'was in the bank a long while and came out pale', 'has been refused by the bank',
    'owes money all over the parish', 'has lost the house at cards', 'has been living on other people’s money for years'],
  doctor: ['saw the doctor about a knee', 'has been seeing a good deal of the doctor', 'has been given some news by the doctor',
    'has months, if that', 'is not expected to see the spring', 'has already died, quietly, and they are keeping it from us'],
  parcel: ['had a parcel come', 'has been getting parcels, plain ones', 'has parcels from abroad and signs for them in another name',
    'is receiving something by post that cannot be discussed', 'is running a business out of that shed which the magistrate knows all about',
    'is the reason the last constable was transferred'],
  light: ['had a light on late last night', 'has lights on at all hours', 'has somebody there at night who is gone by morning',
    'is carrying on with somebody from this very lane', 'is leaving, with somebody, and not with who you would think',
    'has a second family in the next parish'],
  vicar: ['was talking to the vicar by the gate', 'was a long while with the vicar, and one of them was upset', 'has had words with the vicar',
    'has been asked not to come back to church', 'struck the vicar, in the vestry', 'has been at the collection plate for years'],
  gate: ['is painting the front gate green', 'is painting everything, in a hurry', 'is doing the place up to sell',
    'has sold up, secretly, to a man from the city', 'has sold the whole lane out from under us for a road',
    'is the reason they are knocking the village down'],
  dog: ['has a new dog', 'has a dog that is not right', 'has a dog that went for a child', 'keeps a dog that has killed sheep',
    'keeps something in that yard that is not a dog', 'let it out on purpose'],
};
const SEEDS = Object.keys(ACTS);
const WHY = ['for the insurance', 'on account of the money', 'because of what happened with the sister', 'to spite the parish council',
  'since the drink took hold', 'which is what comes of marrying in from outside'];
const MORAL = ['It’s the children I feel sorry for.', 'I always said so.', 'You could tell by the curtains.', 'And the family so respectable.',
  'Not that it’s any business of mine.', 'Poor soul. We must all be very kind.'];
const RETORT = ['Well, you would say that, wouldn’t you.', 'Nobody had mentioned you, dear. Until now.', 'I am only saying what I was told.',
  'If there were nothing in it you would not be on my doorstep.', 'Then why have you gone red?'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function sentence(b, ch, plain) {
  ch = ch || [];
  const m = (f, t) => (!plain && ch.includes(f)) ? `<mark>${t}</mark>` : t;
  const lead = b.doubt ? 'I don’t believe a word of it, but they say'
    : ['I think', 'Apparently', cap(nm(b.src)) + ' tells me', '', 'Everybody knows', 'I saw it with my own eyes:'][b.sure];
  let s = lead ? m('lead', lead) + ' ' : '';
  let sn = nm(b.subj);
  if (!lead) sn = cap(sn);
  s += m('subj', sn) + ' ' + m('act', ACTS[b.seed][b.rung]);
  if (b.with != null) s += m('with', `, and ${nm(b.with)} is mixed up in it`);
  if (b.why != null) s += m('why', ', ' + WHY[b.why]);
  s += '.';
  if (b.sure === 0 && !b.doubt) s += ' Don’t quote me.';
  if (b.denied) s += ' ' + m('denied', b.subj === 0 ? 'And denies it, naturally.' : cap(nm(b.subj)) + ' denies it, which tells you everything.');
  if (b.hush) s += ' ' + m('hush', b.subj === 0 ? 'And has been from door to door trying to hush it up.'
    : b.hush > 1 ? 'And the one at number nine has been from door to door trying to hush it up.'
    : 'And the one at number nine is going round saying there is nothing in it, so there must be.');
  if (b.police) s += ' ' + m('police', 'The constable is making enquiries.');
  if (b.doc) s += ' ' + m('doc', 'The doctor won’t say a word, and you know what that means.');
  if (b.moral != null) s += ' ' + m('moral', MORAL[b.moral]);
  return s;
}
const clone = (b) => Object.assign({}, b);
const juice = (b) => b.rung * 3 + b.sure + (b.with != null ? 1 : 0) + (b.why != null ? 1 : 0) + (b.denied ? 1 : 0) + b.hush * 2 + (b.police ? 1 : 0) + (b.subj === 0 ? 10 : 0);
function merge(own, inc) {
  const o = clone(own);
  if (juice(inc) >= juice(own)) { o.subj = inc.subj; o.src = inc.src; }
  o.rung = Math.max(own.rung, inc.rung); o.sure = Math.max(own.sure, inc.sure);
  if (o.with == null) o.with = inc.with; if (o.why == null) o.why = inc.why; if (o.moral == null) o.moral = inc.moral;
  o.denied = own.denied || inc.denied; o.hush = Math.max(own.hush, inc.hush);
  o.police = own.police || inc.police; o.doc = own.doc || inc.doc; o.doubt = inc.doubt;
  if (o.with === o.subj) o.with = null;
  return o;
}

// each teller removes a doubt and adds something of their own
function mutate(v, b, from, again) {
  const ch = [], h = H[v.id];
  const surer = (n) => { const was = b.sure; b.sure = Math.min(5, b.sure + n); if (b.sure !== was) { ch.push('lead'); R.doubts++; } };
  const worse = () => { if (b.rung < 5) { b.rung++; ch.push('act'); } };
  b.src = from;
  if (b.doubt) { b.doubt = false; ch.push('lead'); R.doubts++; if (b.sure < 3) b.sure = 3; }
  else if (!again && Math.random() < .22) surer(1);
  if (again && Math.random() < .6) return ch;
  switch (v.temp) {
    case 'drama': worse(); break;
    case 'sure': surer(1); break;
    case 'quill': surer(2); break;
    case 'deaf':
      if (!h.swapped && b.subj !== 0) {
        h.swapped = true;
        const r = V[b.subj].rhyme != null ? V[b.subj].rhyme : pick(SUBJECTS.filter((i) => i !== b.subj && i !== v.id));
        if (r !== v.id) { b.subj = r; if (b.with === r) b.with = null; b.denied = false; ch.push('subj'); R.added++; }
      }
      break;
    case 'moral':
      if (b.why == null) { do { b.why = Math.floor(Math.random() * WHY.length); } while (b.seed === 'bank' && b.why === 1); ch.push('why'); }
      else if (b.moral == null) { b.moral = v.id === 11 ? 0 : Math.floor(Math.random() * 5); ch.push('moral'); }
      break;
    case 'grudge':
      if (b.with == null && v.grudge !== b.subj) { b.with = v.grudge; ch.push('with'); R.added++; } else worse();
      break;
    case 'doubt': b.doubt = true; ch.push('lead'); break;
    case 'vicar':
      if (b.rung > 0) { b.rung--; ch.push('act'); }
      if (b.moral == null) { b.moral = 5; ch.push('moral'); }
      surer(1); break;
    case 'pub': worse(); break;
    case 'postie': surer(1); break;
    case 'constable': if (b.rung >= 3 && !b.police) { b.police = true; ch.push('police'); } break;
    case 'doctor': if (!b.doc) { b.doc = true; ch.push('doc'); } break;
    default: break; // the child and Mr Cope change nothing
  }
  return ch;
}

// ---------------------------------------------------------------- memory
let S = { day: 0, shut: new Set(), sold: new Set(), lost: new Set() };
try {
  const j = JSON.parse(localStorage.getItem('l37') || 'null');
  if (j) S = { day: j.day | 0, shut: new Set(j.shut), sold: new Set(j.sold), lost: new Set(j.lost) };
} catch (e) { /* a fresh village */ }
const save = () => { try { localStorage.setItem('l37', JSON.stringify({ day: S.day, shut: [...S.shut], sold: [...S.sold], lost: [...S.lost] })); } catch (e) { /* private window */ } };
const weekday0 = new Date().getDay();
const dayName = () => DAYS[(weekday0 + S.day) % 7];

let H = V.map(() => ({ b: null, from: null, told: [], waves: new Set(), swapped: false, denied: false }));
let R = null; // today's rumour

// ---------------------------------------------------------------- clock
let now = 0; const timers = []; const flights = [];
const later = (ms, fn) => timers.push({ t: now + ms, fn });
let lastT = performance.now();
function frame(t) {
  const dt = Math.min(100, t - lastT); lastT = t; now += dt;
  for (let i = timers.length - 1; i >= 0; i--) if (timers[i].t <= now) { const f = timers[i].fn; timers.splice(i, 1); f(); }
  for (let i = flights.length - 1; i >= 0; i--) {
    const f = flights[i], p = clamp((now - f.t0) / f.dur, 0, 1);
    drawFlight(f, p);
    if (p >= 1) { flights.splice(i, 1); f.els.forEach((e) => e.remove()); f.cb(); }
  }
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- sound (silent until a tap)
let ac = null, noiseBuf = null;
function wake() {
  if (!ac) {
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ac = null; }
  } else if (ac.state === 'suspended') ac.resume();
}
addEventListener('pointerdown', wake); addEventListener('keydown', wake);
function whisper(px) {
  if (!ac || ac.state !== 'running') return;
  const t = ac.currentTime + .01, src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800 + Math.random() * 1800; bp.Q.value = 1.4;
  const g = ac.createGain(); g.gain.value = 0;
  const pan = ac.createStereoPanner(); pan.pan.value = clamp((px / W) * 2 - 1, -1, 1) * .8;
  let tt = t; const n = 3 + Math.floor(Math.random() * 4);
  for (let i = 0; i < n; i++) {
    const d = .06 + Math.random() * .07;
    g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(.05 + Math.random() * .04, tt + .02); g.gain.linearRampToValueAtTime(0, tt + d);
    bp.frequency.setValueAtTime(1500 + Math.random() * 2400, tt);
    tt += d + .02 + Math.random() * .03;
  }
  src.connect(bp).connect(g).connect(pan).connect(ac.destination); src.start(t, Math.random() * .5); src.stop(tt + .05);
}
function thump(at, f, vol) {
  if (!ac || ac.state !== 'running') return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .45, t + .09);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .13);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .15);
}
const knockSound = () => { thump(0, 190, .3); thump(.17, 180, .3); thump(.34, 185, .34); };
const clack = () => { thump(0, 420, .12); thump(.07, 300, .14); };

// ---------------------------------------------------------------- the drawing
let W = 0, H2 = 0, SZ = 50, LS = 11, portrait = false;
let gWorld, gFx, gTop;
const houseEls = [];

function layout() {
  W = innerWidth; H2 = innerHeight; portrait = W < H2 * 1.05;
  const cols = portrait ? 4 : 6, rows = portrait ? 6 : 4;
  const padS = portrait ? 34 : 60;
  const availW = W - padS * 2, availH = H2 - 150;
  SZ = clamp(Math.min(availW / cols * .62, availH / rows * .5), 30, 78);
  LS = clamp(SZ * .21, 9.5, 14);
  const padT = 44 + SZ, padB = portrait ? 78 : 44;
  for (const v of V) {
    const u = portrait ? v.y : v.x, w = portrait ? v.x : v.y;
    const uu = portrait ? (u - .14) / .74 : (u - .07) / .89, ww = portrait ? (w - .07) / .89 : (w - .14) / .74;
    v.px = padS + uu * availW; v.py = padT + ww * (H2 - padT - padB);
  }
  POND.px = padS + (portrait ? (POND.y - .14) / .74 : (POND.x - .07) / .89) * availW;
  POND.py = padT + (portrait ? (POND.x - .07) / .89 : (POND.y - .14) / .74) * (H2 - padT - padB) - SZ * .3;
}

function curve(a, b) {
  const lo = Math.min(a, b), hi = Math.max(a, b), A = V[lo], B = V[hi];
  const r = rng(lo * 97 + hi * 13 + 5)();
  const mx = (A.px + B.px) / 2, my = (A.py + B.py) / 2, dx = B.px - A.px, dy = B.py - A.py;
  const k = (r - .5) * .28;
  const cx = mx - dy * k, cy = my + dx * k;
  const P = V[a], Q = V[b];
  return `M${P.px.toFixed(1)} ${P.py.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${Q.px.toFixed(1)} ${Q.py.toFixed(1)}`;
}

function drawHouse(v) {
  const r = rng(v.id * 7919 + 11), s = SZ;
  const g = el('g', { transform: `translate(${v.px.toFixed(1)} ${v.py.toFixed(1)})`, class: 'house' }, gWorld);
  let w = s * (.78 + .2 * r()), bh = s * (.42 + .1 * r()), rh = s * (.32 + .1 * r());
  const side = r() < .5 ? -1 : 1;
  if (v.kind === 'pub') { w = s * 1.15; bh = s * .5; }
  if (v.kind === 'shop' || v.kind === 'post') w = s * 1.02;
  // shadow cut under the house, as if printed
  el('ellipse', { cx: 0, cy: 1, rx: w * .62, ry: s * .07, class: 'ink', opacity: .25 }, g);
  if (v.kind === 'church') {
    const tw = s * .34, th = s * 1.02;
    el('rect', { x: -w / 2, y: -th, width: tw, height: th, class: 'ink' }, g);
    el('polygon', { points: `${-w / 2 - 2},${-th} ${-w / 2 + tw / 2},${-th - s * .3} ${-w / 2 + tw + 2},${-th}`, class: 'ink' }, g);
    el('path', { d: `M${-w / 2 + tw / 2} ${-th - s * .3}v${-s * .2}m${-s * .07} ${s * .07}h${s * .14}`, class: 'inkl', 'stroke-width': 2.4 }, g);
    el('rect', { x: -w / 2 + tw * .3, y: -th * .78, width: tw * .4, height: s * .18, rx: tw * .2, class: 'win' }, g);
  }
  el('rect', { x: -w / 2, y: -bh, width: w, height: bh, class: 'ink' }, g);
  const apex = side * w * .08 * r();
  el('polygon', { points: `${-w / 2 - s * .07},${-bh} ${apex - w * .12},${-bh - rh} ${apex + w * .12},${-bh - rh} ${w / 2 + s * .07},${-bh}`, class: 'ink' }, g);
  el('line', { x1: -w / 2 + 2, y1: -bh, x2: w / 2 - 2, y2: -bh, class: 'cutl', 'stroke-width': 1.6 }, g);
  for (let i = 0; i < 4; i++) {
    const x = -w * .3 + i * w * .2 + r() * 3, y = -bh - rh * (.3 + .4 * r());
    el('line', { x1: x, y1: y, x2: x + s * .1, y2: y + 1.5, class: 'cutl', 'stroke-width': 1.3 }, g);
  }
  if (v.kind !== 'church') el('rect', { x: side * w * .28 - s * .06, y: -bh - rh - s * .14, width: s * .12, height: s * .26, class: 'ink' }, g);
  // door and windows
  const dw = s * .17, dh = bh * .66, dx = v.kind === 'house' ? -side * w * .22 : 0;
  el('rect', { x: dx - dw / 2, y: -dh, width: dw, height: dh, class: 'cut door' }, g);
  el('path', { d: `M${dx - dw * .8} ${-dh * .72}L${dx + dw * .8} ${-dh * .5}M${dx - dw * .8} ${-dh * .3}L${dx + dw * .8} ${-dh * .42}`, class: 'bar' }, g);
  const ws = s * .2, wy = -bh * .82;
  const wx = v.kind === 'house' ? [side * w * .2] : [-w * .32, w * .32];
  for (const x of wx) {
    el('rect', { x: x - ws / 2, y: wy, width: ws, height: ws, class: 'win' }, g);
    el('path', { d: `M${x} ${wy}v${ws}M${x - ws / 2} ${wy + ws / 2}h${ws}`, class: 'inkl', 'stroke-width': 1.4 }, g);
    el('path', { d: `M${x - ws * .62} ${wy - ws * .1}L${x + ws * .62} ${wy + ws * 1.1}M${x + ws * .62} ${wy - ws * .1}L${x - ws * .62} ${wy + ws * 1.1}`, class: 'slat' }, g);
  }
  if (v.kind === 'pub') {
    el('path', { d: `M${w / 2 + s * .2} 0v${-s * .78}h${-s * .2}`, class: 'inkl', 'stroke-width': 2.6 }, g);
    el('rect', { x: w / 2 - s * .08, y: -s * .74, width: s * .22, height: s * .26, class: 'ink' }, g);
    el('circle', { cx: w / 2 + s * .03, cy: -s * .61, r: s * .06, class: 'cut' }, g);
  }
  if (v.kind === 'shop') for (let i = 0; i < 6; i++) el('rect', { x: -w / 2 + i * w / 6, y: -bh - 1, width: w / 12, height: s * .11, class: 'cut' }, g);
  if (v.kind === 'post') { el('rect', { x: -w / 2 - s * .22, y: -s * .34, width: s * .13, height: s * .34, rx: s * .06, class: 'ink' }, g); el('line', { x1: -w / 2 - s * .19, y1: -s * .25, x2: -w / 2 - s * .12, y2: -s * .25, class: 'cutl', 'stroke-width': 1.4 }, g); }
  if (v.kind === 'police') { el('line', { x1: dx, y1: -dh, x2: dx, y2: -dh - s * .1, class: 'cutl', 'stroke-width': 1.4 }, g); el('circle', { cx: dx, cy: -dh - s * .13, r: s * .06, class: 'cut' }, g); }
  if (v.kind === 'doctor') el('path', { d: `M${dx - s * .3} ${-bh * .5}h${s * .12}m${-s * .06} ${-s * .06}v${s * .12}`, class: 'cutl', 'stroke-width': 2 }, g);
  // the board that goes up afterwards
  const sg = el('g', { class: 'sale' }, g), bx = (v.kind === 'pub' ? -1 : 1) * (w / 2 + s * .2);
  el('line', { x1: bx, y1: 0, x2: bx, y2: -s * .62, class: 'inkl', 'stroke-width': 2.4 }, sg);
  el('rect', { x: bx - s * .2, y: -s * .66, width: s * .4, height: s * .24, fill: '#f4e409', stroke: '#17121f', 'stroke-width': 2 }, sg);
  const st = el('text', { x: bx, y: -s * .49, 'text-anchor': 'middle', 'font-size': s * .13, 'font-weight': 900, 'font-family': 'Georgia, serif', fill: '#17121f' }, sg); st.textContent = 'SALE';
  if (v.id === 0) g.classList.add('mine');
  return g;
}

function build() {
  layout();
  svg.setAttribute('viewBox', `0 0 ${W} ${H2}`);
  while (svg.firstChild) svg.firstChild.remove();
  const defs = el('defs', {}, svg);
  const f = el('filter', { id: 'lino', filterUnits: 'userSpaceOnUse', x: 0, y: 0, width: W, height: H2 }, defs);
  el('feTurbulence', { type: 'fractalNoise', baseFrequency: .05, numOctaves: 2, seed: 4, result: 'n' }, f);
  el('feDisplacementMap', { in: 'SourceGraphic', in2: 'n', scale: clamp(SZ * .055, 1.6, 3.6), xChannelSelector: 'R', yChannelSelector: 'G' }, f);
  el('rect', { x: 0, y: 0, width: W, height: H2, class: 'ground' }, svg);
  gWorld = el('g', { filter: 'url(#lino)' }, svg);
  const r = rng(37);
  // field furrows
  for (let i = 0; i < 9; i++) {
    const x = r() * W, y = r() * H2, a = r() * 60 - 30, L = SZ * (1.2 + r());
    if (V.some((v) => Math.hypot(v.px - x, v.py - SZ * .4 - y) < SZ * 1.3)) continue;
    const g = el('g', { transform: `translate(${x} ${y}) rotate(${a})`, opacity: .34 }, gWorld);
    for (let k = 0; k < 5; k++) el('line', { x1: -L / 2 + r() * 6, y1: k * 6, x2: L / 2 - r() * 6, y2: k * 6, class: 'inkl', 'stroke-width': 1.5 }, g);
  }
  // lanes
  for (const [a, b] of EDGES) el('path', { d: curve(a, b), class: 'lane', 'stroke-width': SZ * .17 }, gWorld);
  for (const [a, b] of EDGES) el('path', { d: curve(a, b), class: 'lane2', 'stroke-width': 1.6 }, gWorld);
  // a gate across the lane to anyone who is no longer speaking to you
  for (const i of NB[0]) {
    const tp = el('path', { d: curve(0, i), fill: 'none' }, gWorld), L = tp.getTotalLength();
    const a = tp.getPointAtLength(L * .4), b = tp.getPointAtLength(L * .4 + 2); tp.remove();
    const ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI, gw = SZ * .2;
    const g = el('g', { transform: `translate(${a.x.toFixed(1)} ${a.y.toFixed(1)}) rotate(${ang.toFixed(1)})`, class: 'gate' }, gWorld);
    el('path', { d: `M0 ${-gw}V${gw}M${-gw * .28} ${-gw}V${gw}M${gw * .28} ${-gw}V${gw}M${-gw * .28} ${-gw * .8}L${gw * .28} ${gw * .8}`, class: 'inkl', 'stroke-width': 2.6 }, g);
    V[i].gate = g;
  }
  // pond
  el('ellipse', { cx: POND.px, cy: POND.py, rx: SZ * .62, ry: SZ * .34, class: 'ink' }, gWorld);
  for (let k = 0; k < 3; k++) el('path', { d: `M${POND.px - SZ * (.36 - k * .1)} ${POND.py - SZ * .12 + k * SZ * .12}q${SZ * .12} ${-SZ * .06} ${SZ * .24} 0t${SZ * .24} 0`, class: 'cutl', 'stroke-width': 1.5 }, gWorld);
  // trees
  let placed = 0;
  for (let i = 0; i < 90 && placed < (portrait ? 12 : 18); i++) {
    const x = 16 + r() * (W - 32), y = 50 + r() * (H2 - 110);
    if (V.some((v) => Math.abs(v.px - x) < SZ * .85 && y > v.py - SZ * 1.25 && y < v.py + LS + SZ * .5)) continue;
    if (Math.hypot(POND.px - x, POND.py - y) < SZ) continue;
    if (x < 90 && y > H2 - 100) continue;
    if (x > W - 250 && y < 110) continue;
    const t = SZ * (.2 + r() * .1);
    el('line', { x1: x, y1: y, x2: x, y2: y - t * 1.5, class: 'inkl', 'stroke-width': 2.4 }, gWorld);
    el('circle', { cx: x, cy: y - t * 2, r: t, class: 'ink' }, gWorld);
    el('path', { d: `M${x - t * .5} ${y - t * 2.2}q${t * .3} ${-t * .4} ${t * .7} ${-t * .2}M${x - t * .2} ${y - t * 1.7}q${t * .3} ${-t * .3} ${t * .6} 0`, class: 'cutl', 'stroke-width': 1.3 }, gWorld);
    placed++;
  }
  // houses, back to front
  houseEls.length = 0;
  for (const v of V.slice().sort((a, b) => a.py - b.py)) houseEls[v.id] = drawHouse(v);
  gFx = el('g', {}, svg);
  gTop = el('g', {}, svg);
  for (const v of V) {
    const t = el('text', { x: v.px, y: v.py + LS + 3, class: 'label', 'font-size': LS }, gTop); t.textContent = v.label; v.lab = t;
    const hit = el('rect', { x: v.px - SZ * .62, y: v.py - SZ * 1.08, width: SZ * 1.24, height: SZ * 1.08 + LS + 8, class: 'hit', tabindex: 0, role: 'button', 'aria-label': v.id ? `${v.label}. ${v.note}` : 'Your house, number nine' }, gTop);
    hit.addEventListener('click', (e) => { e.stopPropagation(); v.id === 0 ? toggleYou() : openCard(v.id); });
    hit.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hit.dispatchEvent(new MouseEvent('click')); } });
  }
  for (const fl of flights) makeFlightEls(fl);
  paint();
}

function paint() {
  for (const v of V) {
    const g = houseEls[v.id]; if (!g) continue;
    const drawn = R && H[v.id].denied;
    g.classList.toggle('shut', S.shut.has(v.id) || !!drawn);
    g.classList.toggle('sold', S.sold.has(v.id));
    g.classList.toggle('heard', !!(R && H[v.id].b));
    v.lab.classList.toggle('shutlab', S.shut.has(v.id));
    if (v.gate) v.gate.style.display = S.lost.has(v.id) ? '' : 'none';
  }
  // the day wears on as the story gets round
  const total = V.filter((v) => v.id && !S.shut.has(v.id)).length || 1;
  const k = R ? clamp(R.heard / total, 0, 1) * (R.ended ? 1 : .85) : 0;
  const mix = (a, b) => Math.round(a + (b - a) * k);
  const root = document.documentElement.style;
  root.setProperty('--ground', `rgb(${mix(201, 150)},${mix(184, 132)},${mix(232, 205)})`);
  root.setProperty('--lane', `rgb(${mix(230, 184)},${mix(220, 168)},${mix(247, 228)})`);
  const heard = R ? R.heard : 0;
  statusEl.innerHTML = `${dayName()}<small>${R ? `${heard} of ${total} have heard` : S.shut.size ? `${S.shut.size} ${S.shut.size === 1 ? 'house has' : 'houses have'} the shutters closed` : 'a quiet morning'}</small>`;
}

// ---------------------------------------------------------------- flights along the lanes
function makeFlightEls(f) {
  if (f.els) f.els.forEach((e) => e.remove());
  const d = curve(f.a, f.b);
  const u = el('path', { d, class: 'trailu', 'stroke-width': 8 }, gFx), t = el('path', { d, class: 'trail', 'stroke-width': 4.5 }, gFx);
  const c = el('circle', { r: 6, class: 'fly' }, gFx);
  f.L = t.getTotalLength(); f.els = [u, t, c]; f.path = t; f.head = c;
}
function drawFlight(f, p) {
  const e = reduce ? 1 : p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
  const head = f.L * e, tail = reduce ? 0 : Math.max(0, head - f.L * .38);
  for (const pe of [f.els[0], f.els[1]]) { pe.setAttribute('stroke-dasharray', `${(head - tail).toFixed(1)} ${(f.L + 10).toFixed(1)}`); pe.setAttribute('stroke-dashoffset', (-tail).toFixed(1)); }
  const pt = f.path.getPointAtLength(head); f.head.setAttribute('cx', pt.x); f.head.setAttribute('cy', pt.y);
  if (reduce) f.els.forEach((x) => x.setAttribute('opacity', p < .15 ? p / .15 : p > .8 ? (1 - p) / .2 : 1));
}
function fly(a, b, cb) {
  const f = { a, b, t0: now, dur: 650 + Math.hypot(V[a].px - V[b].px, V[a].py - V[b].py) * 1.1, cb };
  makeFlightEls(f); flights.push(f);
}

// ---------------------------------------------------------------- bubbles
function place(b, v) {
  const w = b.offsetWidth, h = b.offsetHeight;
  const x = clamp(v.px - w / 2, 8, Math.max(8, W - w - 13));
  let top = v.py - SZ * 1.12 - h - 12, below = false;
  if (top < 6) { top = v.py + LS + 18; below = true; if (top + h > H2 - 8) top = Math.max(6, H2 - 8 - h); }
  b.style.left = x + 'px'; b.style.top = top + 'px';
  b.classList.toggle('below', below);
  b.style.setProperty('--tx', clamp(v.px - x, 18, w - 18) + 'px');
}
function bubble(cls, html, v) {
  const b = document.createElement('div'); b.className = 'bub ' + cls; b.innerHTML = html;
  bubs.appendChild(b); if (v) { place(b, v); b.anchor = v; }
  return b;
}
const says = [];
function dismiss(b) { const i = says.indexOf(b); if (i >= 0) says.splice(i, 1); b.classList.add('out'); setTimeout(() => b.remove(), 320); }
function say(id, who, html, important) {
  const max = W < 600 ? 2 : 3;
  if (!important && says.length >= max) return;
  while (says.length >= max) dismiss(says[0]);
  const b = bubble('say', `<h2>${who}</h2><p>${html}</p>`, V[id]);
  says.push(b);
  const words = b.textContent.split(/\s+/).length;
  later(2600 + words * 150, () => { if (says.includes(b)) dismiss(b); });
  live.textContent = b.textContent;
}

let card = null, cardId = -1;
function closeCard() { if (card) { card.remove(); card = null; cardId = -1; } }
function openCard(id) {
  if (notes) return;
  if (cardId === id) { closeCard(); return; }
  closeCard(); closeYou();
  const v = V[id], h = H[id];
  let s = `<h2>${v.label}</h2><p class="note">${v.note}</p>`;
  if (S.sold.has(id)) s += '<p>Gone. The house is for sale.</p>';
  else if (S.shut.has(id)) s += '<p>Shutters closed. Not at home to anybody.</p>';
  else {
    if (S.lost.has(id)) s += '<p>Not speaking to you.</p>';
    if (R && h.b && h.b.subj === id) s += '<p>Has heard. Has drawn the curtains.</p>';
    else if (R && h.b) {
      s += `<p>Heard it from ${nm(h.from) === V[0].name ? 'you' : nm(h.from)}. Tells it like this:</p><p><q>${sentence(h.b, [], true)}</q></p>`;
      if (h.told.length) s += `<p class="note">Has told ${[...new Set(h.told)].map(nm).join(', ')}.</p>`;
      if (!R.ended && R.corrections < 3 && !S.lost.has(id)) s += '<button type="button" data-act="correct">That isn’t what I said</button>';
      else if (R.corrections >= 3) s += '<p class="note">Sees you coming and does not answer the door.</p>';
    } else s += `<p>${R ? 'Has not heard a thing. Yet.' : 'Has not heard a thing today.'}</p>`;
  }
  s += '<button type="button" class="x" data-act="close" aria-label="Close">✕</button>';
  card = bubble('card', s, v); cardId = id;
  card.addEventListener('click', (e) => {
    e.stopPropagation();
    const a = e.target.dataset && e.target.dataset.act;
    if (a === 'close') closeCard();
    if (a === 'correct') { closeCard(); correct(id); }
  });
}

// your own house
let you = null;
function closeYou() { if (you) { you.remove(); you = null; } }
function toggleYou() { if (notes) return; if (you) closeYou(); else { closeCard(); openYou(); } }
function confidants() { return [...NB[0]].filter((i) => !S.shut.has(i) && !S.lost.has(i)); }
let lastPick = { c: null, s: null, a: null };
function openYou() {
  closeYou();
  let s;
  const conf = confidants();
  if (!R && !conf.length) {
    s = `<h2>Number nine</h2><p>Nobody on the lane will hear a word from you now, and ${S.shut.size} ${S.shut.size === 1 ? 'house has' : 'houses have'} the shutters closed. It is very quiet.</p><p>You do know one more thing, as it happens.</p><button type="button" data-act="move">Move somewhere nobody knows you</button>`;
  } else if (!R) {
    const subj = SUBJECTS.filter((i) => !S.sold.has(i));
    s = `<h2>Number nine <span>— you know something.</span></h2><p>Tell <select data-k="c" aria-label="Whom to tell">${conf.map((i) => `<option value="${i}">${nm(i)}</option>`).join('')}</select><br>that you think <select data-k="s" aria-label="About whom">${subj.map((i) => `<option value="${i}">${nm(i)}</option>`).join('')}</select><br><select data-k="a" aria-label="Did what">${SEEDS.map((k) => `<option value="${k}">${ACTS[k][0]}</option>`).join('')}</select>.</p><p class="note">It is true, and not very interesting. Add: “Don’t quote me.”</p><button type="button" data-act="tell">Go on, then</button>`;
  } else if (R.knocking != null && !R.ended) {
    const fb = R.final, about = fb.subj === 0;
    s = `<h2>${nm(R.knocking)} <span>at your door</span></h2><p><q>${about ? 'I thought you ought to hear what is being said. ' : 'You will never guess. '}${sentence(fb, [], true)}${about ? ' I told them I would ask you straight.' : ' But you didn’t hear it from me.'}</q></p>`;
    if (R.corrections < 3) s += '<button type="button" data-act="deny">That isn’t what I said</button>';
    s += `<button type="button" class="soft" data-act="accept">${about ? 'Shut the door' : 'Well, I never'}</button>`;
  } else {
    s = `<h2>Number nine</h2><p>You told ${nm(R.conf)}:</p><p><q>${R.origText}</q></p><p class="note">It is out of your hands. Knock on any door to hear how it is going.</p>`;
  }
  you = bubble('you', s, V[0]);
  if (!R && conf.length) {
    const sel = (k) => you.querySelector(`select[data-k="${k}"]`);
    if (lastPick.c != null && conf.includes(+lastPick.c)) sel('c').value = lastPick.c;
    sel('s').selectedIndex = lastPick.s != null ? clamp(lastPick.s, 0, sel('s').options.length - 1) : Math.floor(Math.random() * sel('s').options.length);
    sel('a').selectedIndex = lastPick.a != null ? lastPick.a : Math.floor(Math.random() * SEEDS.length);
  }
  you.addEventListener('click', (e) => {
    e.stopPropagation();
    const a = e.target.dataset && e.target.dataset.act;
    if (a === 'tell') {
      const g = (k) => you.querySelector(`select[data-k="${k}"]`);
      lastPick = { c: g('c').value, s: (g('s').selectedIndex + 1) % g('s').options.length, a: (g('a').selectedIndex + 1) % SEEDS.length };
      start(+g('c').value, +g('s').value, g('a').value);
    }
    if (a === 'deny') { const at = R.knocking; R.knocking = null; closeYou(); correct(at); }
    if (a === 'accept') { closeYou(); parish(); }
    if (a === 'move') { S = { day: 0, shut: new Set(), sold: new Set(), lost: new Set() }; save(); closeYou(); paint(); openYou(); }
  });
}
document.addEventListener('click', () => { closeCard(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeCard(); } });

// ---------------------------------------------------------------- the rumour goes round
function start(conf, subj, seed) {
  const b = { seed, rung: 0, sure: 0, subj, src: 0, with: null, why: null, moral: null, denied: false, hush: 0, police: false, doc: false, doubt: false };
  H = V.map(() => ({ b: null, from: null, told: [], waves: new Set(), swapped: false, denied: false }));
  R = { orig: clone(b), origText: sentence(b, [], true), conf, heard: 0, pending: 0, tok: 0, waveN: 1, tellings: 0, doubts: 0, added: 0, corrections: 0, knocking: null, ended: false, final: null };
  H[0].b = clone(b); H[0].waves.add(0);
  closeYou(); paint();
  R.pending++;
  whisper(V[0].px);
  fly(0, conf, () => { H[0].told.push(conf); hear(conf, 0, clone(b), 0); R.pending--; checkEnd(); });
}

function hear(to, from, msg, wave) {
  const h = H[to], v = V[to];
  if (S.shut.has(to) || to === 0) return;
  if (h.waves.has(wave)) { if (h.b && juice(msg) > juice(h.b) && h.b.subj !== to) h.b = merge(h.b, msg); return; }
  h.waves.add(wave);
  const first = !h.b, old = h.b;
  h.b = old ? merge(old, msg) : clone(msg);
  h.from = from;
  if (first) R.heard++;
  whisper(v.px);
  const who = cap(v.name);
  if (h.b.subj === to) {
    if (!h.denied) {
      h.denied = true; h.b.denied = true; clack();
      say(to, who, '<q>It is a lie. Who told you that?</q>', true);
      if (R.waveN < 8) tell(to, clone(h.b), R.waveN++, ['denied'], true);
    }
    paint(); return;
  }
  const b = clone(h.b), ch = mutate(v, b, from, !!old);
  if (old) { if (b.denied && !old.denied) ch.push('denied'); if (b.hush > old.hush) ch.push('hush'); if (b.subj !== old.subj && !ch.includes('subj')) ch.push('subj'); }
  h.b = b; R.tellings++;
  const extra = v.temp === 'clam' ? ' <span>— in confidence</span>' : v.temp === 'pub' ? ' <span>— to the whole bar</span>' : v.temp === 'child' ? ' <span>— loudly</span>' : '';
  say(to, who + extra, `<q>${sentence(b, ch)}</q>`, ch.length > 0 && (ch.includes('act') || ch.includes('subj') || ch.includes('with') || R.tellings < 4 || Math.random() < .5));
  paint();
  tell(to, clone(b), wave, ch, false);
}

function tell(id, msg, wave, ch, all) {
  const v = V[id];
  R.pending++;
  later(1100 + Math.random() * 1400, () => {
    const open = (n) => n !== 0 && n !== id && !S.shut.has(n) && !H[n].waves.has(wave);
    let ls = shuffle([...NB[id]].filter(open));
    const k = all || v.temp === 'pub' ? 99 : v.temp === 'clam' || v.temp === 'child' ? 1 : 3;
    ls = ls.slice(0, k);
    if (v.temp === 'child' && msg.subj > 0 && open(msg.subj) && !ls.includes(msg.subj)) ls.unshift(msg.subj);
    if (v.temp === 'postie') ls = ls.concat(shuffle(V.map((x) => x.id).filter((n) => open(n) && !ls.includes(n))).slice(0, 2));
    ls.forEach((to, i) => {
      R.pending++;
      later(i * 620, () => { H[id].told.push(to); fly(id, to, () => { hear(to, id, clone(msg), wave); R.pending--; checkEnd(); }); });
    });
    R.pending--; checkEnd();
  });
}

function checkEnd() {
  if (!R || R.pending !== 0 || R.ended || R.knocking != null) return;
  const tok = ++R.tok;
  later(2400, () => { if (R && R.tok === tok && R.pending === 0 && !R.ended && R.knocking == null) knock(); });
}

function correct(at) {
  if (!R || R.ended) return;
  const h = H[at]; if (!h.b) return;
  R.corrections++; R.tok++;
  if (R.knocking != null) { R.knocking = null; closeYou(); }
  const b = h.b; b.hush = R.corrections;
  const ch = ['hush'];
  if (R.corrections === 2 && b.with == null && b.subj !== 0) { b.with = 0; ch.push('with'); R.added++; }
  if (R.corrections >= 3 && b.subj !== 0) { b.subj = 0; if (b.with === 0) b.with = null; b.denied = true; ch.push('subj'); R.added++; }
  say(at, cap(V[at].name), `<q>${RETORT[(R.corrections + at) % RETORT.length]}</q>`, true);
  R.pending++;
  later(1700, () => { say(at, cap(V[at].name), `<q>${sentence(b, ch)}</q>`, true); tell(at, clone(b), R.waveN++, ch, true); R.pending--; checkEnd(); });
  paint();
}

function knock() {
  let best = null;
  for (const v of V) { const b = H[v.id].b; if (v.id && b && b.subj !== v.id && (!best || juice(b) > juice(best))) best = b; }
  if (!best) best = H[0].b;
  R.final = clone(best); R.final.doubt = false;
  const ns = [...NB[0]].filter((i) => !S.shut.has(i) && H[i].b && !H[i].denied);
  const bringer = ns.filter((i) => i !== R.conf)[0] != null ? pick(ns.filter((i) => i !== R.conf)) : ns[0];
  if (bringer == null) { parish(); return; }
  R.final.src = H[bringer].from != null ? H[bringer].from : bringer;
  if (R.final.src === 0) R.final.src = bringer === 2 ? 15 : 2;
  R.knocking = bringer;
  fly(bringer, 0, () => { knockSound(); closeCard(); openYou(); });
}

// ---------------------------------------------------------------- the parish notes
let notes = null;
function parish() {
  R.ended = true; R.knocking = null;
  if (!R.final) R.final = clone(H[0].b);
  const f = R.final, o = R.orig;
  const finalText = sentence(f, [], true);
  const core = R.origText.replace(' Don’t quote me.', '');
  const fw = new Set(finalText.toLowerCase().replace(/[^a-z’ ]/g, ' ').split(/\s+/));
  const ow = core.split(' ');
  const kept = ow.filter((w) => fw.has(w.toLowerCase().replace(/[^a-z’]/g, '')));
  const struck = ow.map((w) => fw.has(w.toLowerCase().replace(/[^a-z’]/g, '')) ? `<b>${w}</b>` : `<s>${w}</s>`).join(' ');
  const shut = [...new Set([o.subj, f.subj, f.with].filter((i) => i != null && i > 0))];
  const sold = f.rung >= 4 && f.subj > 0 ? [f.subj] : [];
  let lost = [R.conf];
  if (f.subj === 0) lost = [...NB[0]];
  else if (f.with === 0) lost = lost.concat(shuffle([...NB[0]].filter((i) => i !== R.conf)).slice(0, 1));
  R.cons = { shut, sold, lost };
  const cons = [];
  for (const i of shut) cons.push(sold.includes(i) ? `${cap(nm(i))} is leaving. There is a board up.` : `${cap(nm(i))} has closed the shutters${i === o.subj && i !== f.subj ? ', having bought a ladder or whatever it was' : ''}.`);
  if (f.subj === 0) cons.push('Nobody on the lane is speaking to you.');
  else cons.push(`${cap(nm(R.conf))} has been asked who started it, and is not speaking to you.`);
  const acts0 = ACTS[o.seed][0];
  const consText = cons.join(' ').replace('having bought a ladder or whatever it was', `having only ${acts0.replace(/^(is|was|has|had) /, (m) => ({ 'is ': 'been ', 'was ': 'been ', 'has ': 'got ', 'had ': 'had ' })[m])}`).replace('having only bought', 'having only bought').replace('having only saw', 'having only seen');
  const html = `<h1>Parish Notes</h1><p class="dateline">${dayName()} evening · common knowledge</p>
<h3>What you said</h3><p class="said">${struck}</p>
<h3>What is now known</h3><p class="said">${finalText}</p>
<ul><li>It went through <b>${R.tellings}</b> ${R.tellings === 1 ? 'telling' : 'tellings'}, and <b>${R.doubts}</b> ${R.doubts === 1 ? 'doubt was' : 'doubts were'} removed on the way.</li>
<li>${R.added ? `<b>${R.added}</b> ${R.added === 1 ? 'person was' : 'people were'} added who had nothing to do with it.` : 'Nobody was added, for once.'}</li>
${R.corrections ? `<li>You corrected it <b>${R.corrections}</b> ${R.corrections === 1 ? 'time' : 'times'}. Each correction was passed on as news.</li>` : ''}
<li>Of your ${ow.length} words, ${kept.length ? `<b>${kept.length}</b> survived: ${kept.map((w) => '“' + w.replace(/[.,]/g, '') + '”').join(', ')}.` : 'none survived.'}</li></ul>
<h3>By morning</h3><p>${consText}</p>
<button type="button" data-act="next">Next morning</button>`;
  closeCard(); closeYou(); says.slice().forEach(dismiss);
  notes = bubble('notes', html, null);
  notes.addEventListener('click', (e) => { e.stopPropagation(); if (e.target.dataset && e.target.dataset.act === 'next') morning(); });
  paint();
  const btn = notes.querySelector('button'); if (btn) btn.focus({ preventScroll: true });
}

function morning() {
  const c = R.cons;
  c.shut.forEach((i) => S.shut.add(i)); c.sold.forEach((i) => { S.sold.add(i); S.shut.add(i); }); c.lost.forEach((i) => S.lost.add(i));
  S.day++; save();
  R = null; H = V.map(() => ({ b: null, from: null, told: [], waves: new Set(), swapped: false, denied: false }));
  notes.remove(); notes = null;
  clack(); paint(); openYou();
}

// ---------------------------------------------------------------- go
let rz = 0;
addEventListener('resize', () => {
  clearTimeout(rz);
  rz = setTimeout(() => {
    build();
    says.slice().forEach(dismiss);
    if (card) place(card, card.anchor);
    if (you) place(you, you.anchor);
  }, 120);
});
document.addEventListener('visibilitychange', () => { lastT = performance.now(); });
build();
openYou();
requestAnimationFrame((t) => { lastT = t; frame(t); });
})();
