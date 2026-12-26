// Wait for it.
// A wedding speech. The words are written; the only thing the visitor plays
// is the silence before the last one, against a room whose laughter spreads
// from table to table. Nothing is data: the couples, the guests and every
// joke are invented. Nothing typed or done is sent anywhere.
(() => {
'use strict';
const $ = id => document.getElementById(id);
const cv = $('room'), g = cv.getContext('2d');
const hand = $('hand'), card = $('card'), textEl = $('text'), noteEl = $('note'), countEl = $('count');
const skipB = $('skip'), waterB = $('water'), fluteB = $('flute'), live = $('live');
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const R = Math.random, rnd = (a, b) => a + R() * (b - a), pick = a => a[R() * a.length | 0];
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- the speech
const FRIENDS = [['Danny', 'he', 'him', 'his'], ['Ruth', 'she', 'her', 'her'], ['Callum', 'he', 'him', 'his'], ['Meera', 'she', 'her', 'her'], ['Joe', 'he', 'him', 'his'], ['Bex', 'she', 'her', 'her']];
const PARTNERS = [['Priya', 'she', 'her', 'her'], ['Tom', 'he', 'him', 'his'], ['Aisling', 'she', 'her', 'her'], ['Marcus', 'he', 'him', 'his'], ['Noor', 'she', 'her', 'her'], ['Will', 'he', 'him', 'his']];

const OPEN = { k: 'joke', tags: ['dry'], s: [0, .9],
  t: "Good evening. For those who don't know me, I have been {A}'s best friend for nineteen years. / For those who do, I can only apologise.",
  note: 'hold to speak. let go to stop. at each / WAIT — then go on' };
const JOKES = [
  { tags: ['dry', 'rude'], s: [0, .95], t: "{A} asked me to keep this short, clean, and under five minutes. / So I have had to lose most of {his} twenties." },
  { tags: ['family', 'silly'], s: [0, .8, .75], t: "People ask how we met. / We were both hiding from the same PE teacher. / One of us is still hiding." },
  { tags: ['dry'], s: [0, .8, .95], t: "{He} once drove four hours to help me move a sofa. / It was {his} sofa. / I still have it." },
  { tags: ['family', 'dry'], s: [0, 1.1], t: "When {A} first told me about {B}, {he} said: I've met someone, and I think it's serious. / I said: does {B} know?" },
  { tags: ['family'], s: [0, .85, .75], t: "{A} cooked for {B} on their third date. / And {B} still came back for a fourth. / We think it was the wi-fi." },
  { tags: ['family'], s: [0, 1], t: "I'd like to thank the caterers. {A} did offer to do the food {him}self. / But several of you have medical conditions." },
  { tags: ['pun', 'silly'], s: [0, .7, .95], groan: 1, t: "They met, as you know, at a cheese counter. / It was love at first Brie. / {He} just camembert to be without {bhim}." },
  { tags: ['family'], s: [0, .9, .8], t: "{B}, some advice. When {A} says {he} is five minutes away, / {he} has not left the house. / {He} has not found {his} shoes." },
  { tags: ['family', 'silly'], s: [0, .7, .95], nan: 1, t: "{A}'s nan told me earlier that I had better be funny. / No pressure, Jean. / She has brought a stopwatch." },
  { tags: ['dry'], s: [0, .8, .9], t: "{He} is the most organised person I know. / There is a spreadsheet for today. / I am row forty, and I am running late." },
  { tags: ['dry', 'family'], s: [0, .9, .65], t: "I asked {A} what I should say about {B}. {He} thought for a long time, and then {he} said: / don't mess this up. / So. No pressure." }
];
const RISKY = [
  { tags: ['rude'], s: [0, 0, 1.3], risk: .6, t: "I did promise not to mention the weekend in Prague. / So I will only say this: / the goat has made a full recovery." },
  { tags: ['rude'], s: [0, 1.25, .6], risk: .7, ex: 1, t: "{A} has had some terrible haircuts, some terrible cars, and some terrible partners. / Hello, Claire. / But today {he} finally got one right." }
];
const SINCERE = [
  { k: 'sincere', s: [0, .8, 1], note: 'slowly. let it land.', t: "But here is the thing about {A}. When my dad was ill, {he} turned up every Thursday, for a year. / {He} never mentioned it. / {He} still hasn't." },
  { k: 'sincere', s: [0, .8, 1], note: 'look at them. slowly.', t: "And {B}. I have never seen {him} as happy as {he} is when you walk into a room. / We have all noticed. / Thank you for that." }
];
const TOAST = { k: 'toast', s: [0, 0, 1], note: 'glass!', t: "So would you all please stand, / raise your glasses, / to {A} and {B}." };
const NOTES = ['the wait is the joke. not too long.', "don't talk over them — let it fall first", 'breathe. water is allowed.', 'look up.', 'nearly there.'];

let A, B, cards, weddings = 0;
try { weddings = +localStorage.getItem('l45.weddings') || 0; } catch (e) {}

function fill(t) {
  const cap = s => s[0].toUpperCase() + s.slice(1);
  return t.replace(/\{(\w+)\}/g, (m, k) => ({ A: A[0], B: B[0], he: A[1], him: A[2], his: A[3], He: cap(A[1]), His: cap(A[3]), bhim: B[2] })[k]);
}
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
function writeSpeech() {
  A = FRIENDS[(weddings + (R() * 2 | 0)) % FRIENDS.length]; B = PARTNERS[(weddings * 5 + (R() * 3 | 0)) % PARTNERS.length];
  const js = shuffle(JOKES.slice()).slice(0, 6).map(j => Object.assign({ k: 'joke' }, j));
  const risky = Object.assign({ k: 'joke', note: 'only if they are warm. if not: skip' }, pick(RISKY));
  const seq = [OPEN, js[0], js[1], js[2], SINCERE[0], js[3], risky, js[4], js[5], SINCERE[1], TOAST];
  let ni = 0;
  cards = seq.map(c => {
    const o = Object.assign({}, c);
    o.note = c.note || NOTES[ni++ % NOTES.length];
    o.segs = fill(c.t).split(' / ').map(s => s.split(' '));
    return o;
  });
  // two interruptions, somewhere in the middle
  const spots = shuffle([1, 2, 3, 5, 7, 8]).slice(0, 2), kinds = shuffle(['crash', 'phone', 'baby']);
  spots.forEach((ci, i) => { cards[ci].event = kinds[i]; cards[ci].eventAt = 2 + (R() * 3 | 0); });
}

// ---------------------------------------------------------------- the guests
const SKIN = ['#f1c9a5', '#e6b48c', '#c98d62', '#9c6a45', '#6f4a32', '#f6d7bd'];
const HAIR = ['#2b2530', '#5a3a22', '#8b5a2b', '#c9a24b', '#d8d4cf', '#a33b2a', '#3b2f2a'];
const FROCK = ['#1f7a6b', '#c2337a', '#2f5fb3', '#e3a51f', '#e2664a', '#8d6fc4', '#d9828a', '#3f6652', '#b3434d', '#f0c4c0'];
const SUIT = ['#2b2530', '#2c3a55', '#4a4650', '#5b6a78', '#3a3340'];
const TABLES = [
  // 0: the family of the friend
  [{ n: 'Mum', th: .5, soppy: 1.5, frock: 1 }, { n: 'Dad', th: .97, dur: 1.1, suit: 1, stone: 1 }, { n: 'Nan', th: .55, prude: .5, soppy: 1.3, old: 1, frock: 1 },
   { n: 'Pat', th: .18, dur: 3.8, shrill: 1, frock: 1, hat: 1 }, { n: 'Ray', th: .62, suit: 1, heckler: 1, bored: .9 }, { th: .5 }],
  // 1: the friends
  [{ th: .34, rude: 1.4, loud: 1 }, { n: 'Gaz', th: .26, rude: 1.5, loud: 1, dur: 2.8, suit: 1 }, { th: .36, rude: 1.3 }, { th: .4, rude: 1.3, frock: 1 }, { th: .38, rude: 1.4, suit: 1 }, { th: .42, rude: 1.2, frock: 1 }],
  // 2: the other family
  [{ th: .58, prude: .5, soppy: 1.4, frock: 1, hat: 1 }, { th: .66, prude: .4, suit: 1 }, { th: .5, frock: 1 }, { th: .55, prude: .3, suit: 1 }, { th: .6, prude: .6, old: 1, frock: 1 }, { th: .48 }],
  // 3: work
  [{ th: .56, dry: 1.3, bored: .9, suit: 1, phone: 1 }, { th: .58, dry: 1.3, bored: .8 }, { th: .52, dry: 1.2, frock: 1 }, { th: .6, dry: 1.3, bored: 1, suit: 1 }, { th: .55, frock: 1 }, { th: .6, dry: 1.2, bored: .8 }],
  // 4: the children
  [{ th: .3, kid: 1, bored: 1.6, silly: 1.6 }, { th: .28, kid: 1, bored: 1.8, silly: 1.6 }, { th: .85, teen: 1, bored: 2.5 }, { th: .32, kid: 1, bored: 1.5, silly: 1.5 }, { th: .3, kid: 1, bored: 1.7, silly: 1.6 }, { th: .55, parent: 1, soppy: 1.3, frock: 1 }],
  // 5: everyone else
  [{ n: 'Claire', th: .7, exg: 1, frock: 1 }, { th: .6, suit: 1 }, { th: .52, pun: 1.6, prude: .8, vicar: 1 }, { th: .5, old: 1, soppy: 1.3, frock: 1 }, { th: .56, old: 1, suit: 1 }, { th: .5, frock: 1 }]
];
let guests = [], tables = [], byName = {};
function seatGuests() {
  guests = []; byName = {};
  TABLES.forEach((specs, ti) => specs.forEach((s, j) => {
    const o = Object.assign({ th: .5, dur: rnd(1.3, 2.2), bored: .5, prude: .15, rude: 1, dry: 1, family: 1.1, pun: 1, silly: 1, soppy: 1 }, s);
    o.th += rnd(-.04, .04); o.ti = ti; o.j = j;
    o.w = o.kid ? .45 : rnd(.24, .4); o.att = .2; o.l = 0; o.lT = 0; o.lD = 1; o.lI = 0; o.lWait = -1; o.res = 0;
    o.moved = 0; o.frost = 0; o.lean = 0; o.stand = 0; o.standAt = -1; o.gone = 0; o.ph = R() * TAU; o.laughed = false;
    o.skin = pick(SKIN); o.hair = o.old ? '#d8d4cf' : pick(HAIR); o.style = o.kid ? 3 + (R() * 2 | 0) : R() * 5 | 0;
    o.col = o.vicar ? '#2b2530' : o.suit ? pick(SUIT) : o.frock || o.kid ? pick(FROCK) : (R() < .5 ? pick(SUIT) : pick(FROCK));
    o.tie = pick(FROCK); o.look = 0; o.pitch = o.kid ? rnd(480, 620) : o.frock ? rnd(300, 420) : rnd(140, 230);
    if (o.shrill) o.pitch = 520;
    if (o.n) byName[o.n] = o;
    guests.push(o);
  }));
}

// ---------------------------------------------------------------- state
let phase = 'mingle';          // mingle, speech, toast, after
let ci = -1, si = 0, wi = 0, wordT = 0, holding = false, talking = false, cardDone = true, flipT = 0, sipT = 0, sips = 4;
let beat = null;               // { t } while standing at a / mark
let pauseBefore = 0, heardSum = 0, heardN = 0, quietT = 0, runOn = 0;
let nerves = .66, roll = 0, L = 0, attMean = .2, warmMean = .3, distract = 0, distractX = .5, tings = 0, heckles = 0;
let pending = [], tags = [], timers = [], evalT = -1, evalInfo = null;
let stats, T = 0, toastT = 0, bandT0 = -1, afterReady = false;
let waiter = { bend: 0 }, babyOut = 0, babyCry = 0, phoneRing = 0;
const later = (t, f) => timers.push({ t: T + t, f });

function reset() {
  writeSpeech(); seatGuests();
  phase = 'mingle'; ci = -1; si = wi = 0; talking = false; cardDone = true; beat = null; sips = 4; sipT = 0;
  nerves = .66; roll = 0; tings = 0; heckles = 0; pending = []; tags = []; timers = []; evalT = -1; toastT = 0; bandT0 = -1; afterReady = false;
  babyOut = babyCry = phoneRing = 0; waiter.bend = 0; distract = 0;
  stats = { punch: 0, pauseSum: 0, stepped: 0, flops: 0, hits: 0, skipped: 0 };
  waterB.style.setProperty('--fill', '72%'); fluteB.classList.remove('up');
  textEl.className = 'title'; textEl.textContent = A[0] + ' & ' + B[0];
  noteEl.textContent = 'tap your glass for quiet. then begin.';
  countEl.textContent = weddings ? 'your ' + ordinal(weddings + 1) + ' of these' : '';
  skipB.hidden = true;
  layout();
}
function ordinal(n) { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }

// ---------------------------------------------------------------- the card
function showCard() {
  const c = cards[ci];
  textEl.className = ''; textEl.textContent = '';
  c.spans = c.segs.map((seg, s) => {
    if (s) { const b = document.createElement('span'); b.className = 'beat'; b.textContent = '/'; textEl.append(b, ' '); c.beats = c.beats || []; c.beats[s] = b; }
    return seg.map(w => { const e = document.createElement('span'); e.className = 'w'; e.textContent = w; textEl.append(e, ' '); return e; });
  });
  noteEl.textContent = c.note;
  countEl.textContent = (ci + 1) + ' of ' + cards.length;
  skipB.hidden = c.k === 'toast' || ci === 0;
  live.textContent = c.segs.map(s => s.join(' ')).join(' (wait) ');
  if (!RM) { card.classList.remove('flip'); void card.offsetWidth; card.classList.add('flip'); }
  requestAnimationFrame(measure);
}
function nextCard() {
  if (ci >= cards.length - 1) return;
  ci++; si = 0; wi = 0; cardDone = false; beat = null; talking = false; pauseBefore = 0; heardSum = heardN = 0; runOn = 0;
  flipT = RM ? .05 : .36; showCard();
}
function skipCard() {
  if (phase !== 'speech' || talking || ci >= cards.length - 1 || ci < 1) return;
  stats.skipped++; nextCard();
}

// ---------------------------------------------------------------- sound
let ac, master, rev, noiseBuf, clapBuf, murG, murF, laughG, applG, vOsc, vF1, vF2, vG, voices = 0;
function audio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); master = ac.createDynamicsCompressor(); master.threshold.value = -16; master.ratio.value = 5;
  const out = ac.createGain(); out.gain.value = .9; master.connect(out); out.connect(ac.destination);
  const sr = ac.sampleRate;
  noiseBuf = ac.createBuffer(1, sr * 2, sr); const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = R() * 2 - 1;
  clapBuf = ac.createBuffer(1, sr * 2, sr); const cd = clapBuf.getChannelData(0);
  for (let k = 0; k < 150; k++) { const at = R() * (cd.length - 900) | 0, a = rnd(.3, 1); for (let i = 0; i < 800; i++) cd[at + i] += (R() * 2 - 1) * a * Math.exp(-i / 130); }
  const ir = ac.createBuffer(2, sr * .8, sr);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (R() * 2 - 1) * Math.pow(1 - i / d.length, 3) * (i < 400 ? i / 400 : 1); }
  rev = ac.createConvolver(); rev.buffer = ir; const rg = ac.createGain(); rg.gain.value = .32; rev.connect(rg); rg.connect(master);
  const loop = (buf, rate) => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate || 1; s.start(); return s; };
  // the room talking among itself
  murF = ac.createBiquadFilter(); murF.type = 'bandpass'; murF.frequency.value = 520; murF.Q.value = .7;
  const murLP = ac.createBiquadFilter(); murLP.type = 'lowpass'; murLP.frequency.value = 1500;
  murG = ac.createGain(); murG.gain.value = 0; loop(noiseBuf, .8).connect(murF); murF.connect(murLP); murLP.connect(murG); murG.connect(master);
  // the room laughing
  const lf = ac.createBiquadFilter(); lf.type = 'bandpass'; lf.frequency.value = 1300; lf.Q.value = .6;
  const trem = ac.createGain(); trem.gain.value = .7; const lfo = ac.createOscillator(); lfo.frequency.value = 5.3; const lg = ac.createGain(); lg.gain.value = .3; lfo.connect(lg); lg.connect(trem.gain); lfo.start();
  laughG = ac.createGain(); laughG.gain.value = 0; loop(noiseBuf, 1.1).connect(lf); lf.connect(trem); trem.connect(laughG); laughG.connect(master);
  // hands
  const af = ac.createBiquadFilter(); af.type = 'bandpass'; af.frequency.value = 2300; af.Q.value = .5;
  applG = ac.createGain(); applG.gain.value = 0; loop(clapBuf, 1).connect(af); loop(clapBuf, 1.37).connect(af); af.connect(applG); applG.connect(master);
  // your own voice, through a rented PA
  vOsc = ac.createOscillator(); vOsc.type = 'sawtooth'; vOsc.frequency.value = 150;
  vF1 = ac.createBiquadFilter(); vF1.type = 'bandpass'; vF1.Q.value = 5; vF2 = ac.createBiquadFilter(); vF2.type = 'bandpass'; vF2.Q.value = 7;
  vG = ac.createGain(); vG.gain.value = 0; vOsc.connect(vF1); vOsc.connect(vF2); vF1.connect(vG); vF2.connect(vG); vG.connect(master); vG.connect(rev); vOsc.start();
}
const VOW = [[720, 1150], [420, 1950], [310, 2250], [520, 900], [360, 820], [600, 1700]];
function sayWord(w, dur, stress) {
  if (!ac) return;
  const syl = clamp(Math.round(w.replace(/[^a-z]/gi, '').length / 3), 1, 4), t0 = ac.currentTime + .01, d = dur / syl;
  const base = 128 + nerves * 46 + (stress ? 14 : 0);
  for (let k = 0; k < syl; k++) {
    const t = t0 + k * d, v = pick(VOW), p = base * (1 + rnd(-.05, .07) + nerves * rnd(-.05, .05)) * (/[.?]$/.test(w) && k === syl - 1 ? .86 : 1);
    vOsc.frequency.setTargetAtTime(p, t, .015); vF1.frequency.setValueAtTime(v[0], t); vF2.frequency.setValueAtTime(v[1], t);
    vG.gain.cancelScheduledValues(t); vG.gain.setValueAtTime(.0001, t); vG.gain.linearRampToValueAtTime(stress ? 1.5 : 1.15, t + .025); vG.gain.linearRampToValueAtTime(.0001, t + d * .92);
  }
}
function blip(o) { // one short pitched or noisy sound
  if (!ac) return;
  const t = ac.currentTime + (o.at || 0), gn = ac.createGain(), d = o.d || .1;
  let src;
  if (o.noise) { src = ac.createBufferSource(); src.buffer = noiseBuf; src.playbackRate.value = o.rate || 1; }
  else { src = ac.createOscillator(); src.type = o.type || 'triangle'; src.frequency.setValueAtTime(o.f, t); if (o.f2) src.frequency.exponentialRampToValueAtTime(o.f2, t + d); }
  let node = src;
  if (o.bp) { const f = ac.createBiquadFilter(); f.type = o.ft || 'bandpass'; f.frequency.value = o.bp; f.Q.value = o.q || 1.5; node.connect(f); node = f; }
  gn.gain.setValueAtTime(.0001, t); gn.gain.linearRampToValueAtTime(o.a || .2, t + (o.att || .012)); gn.gain.exponentialRampToValueAtTime(.0001, t + d);
  node.connect(gn);
  if (o.pan != null && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = clamp(o.pan, -1, 1); gn.connect(p); p.connect(master); if (o.rev) p.connect(rev); }
  else { gn.connect(master); if (o.rev) gn.connect(rev); }
  src.start(t, o.noise ? R() : 0); src.stop(t + d + .05);
}
function haha(p, intensity) { // one person, audibly
  if (!ac || voices > 5) return;
  voices++; const n = 3 + (intensity * 7 | 0) + (p.shrill ? 5 : 0), gap = p.shrill ? .13 : .17;
  for (let k = 0; k < n; k++) blip({ at: k * gap + rnd(0, .02), f: p.pitch * (1.5 - k * .035), f2: p.pitch * (1.1 - k * .03), type: 'sawtooth', bp: p.shrill ? 1500 : 950, q: 2.2, d: .11, a: (p.loud || p.shrill ? .2 : .12) * (1 - k / (n + 3)), pan: p.pan });
  setTimeout(() => voices--, n * gap * 1000);
}
function chorus(f1, f2, d, n, a, bp) { for (let k = 0; k < n; k++) blip({ at: rnd(0, .25), f: f1 * rnd(.8, 1.6), f2: f2 * rnd(.8, 1.5), type: 'sawtooth', bp: bp || 700, q: 1.2, d: d * rnd(.8, 1.2), a: a, att: .12, pan: rnd(-.8, .8) }); }
const groan = n => chorus(210, 130, .9, n, .05, 600);
const aww = n => chorus(330, 250, 1.1, n, .035, 900);
const cough = pan => { blip({ noise: 1, bp: 700, q: 1, d: .09, a: .22, pan }); blip({ at: .16, noise: 1, bp: 600, q: 1, d: .12, a: .18, pan }); };
function ting(at, pan) { [2140, 3420, 5270].forEach((f, i) => blip({ at: at || 0, f, type: 'sine', d: 1.1 - i * .3, a: .14 / (i + 1), pan: pan || 0, rev: 1 })); }
function crashSound() {
  for (let k = 0; k < 9; k++) { blip({ at: k * rnd(.05, .12), noise: 1, bp: rnd(1800, 5200), q: 3, d: rnd(.15, .5), a: .3, pan: .85 }); blip({ at: k * .09, f: rnd(900, 3800), type: 'square', d: rnd(.2, .7), a: .035, pan: .85 }); }
  blip({ noise: 1, bp: 300, q: .7, d: .35, a: .5, pan: .85 });
}
function ringSound(pan) { for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) blip({ at: r * 1.05 + k * .075, f: k % 2 ? 1760 : 1320, type: 'square', bp: 2000, q: 1, d: .07, a: .06, pan }); }
function wail(pan) { for (let k = 0; k < 2; k++) { blip({ at: k * .75, f: 520, f2: 430, type: 'sawtooth', bp: 1300, q: 2, d: .6, a: .12, att: .08, pan }); blip({ at: k * .75 + .05, f: 1050, f2: 880, type: 'sine', d: .5, a: .03, pan }); } }
function scrape(n) { for (let k = 0; k < n; k++) blip({ at: rnd(0, 1.4), noise: 1, rate: .5, bp: rnd(150, 400), q: 2, d: rnd(.15, .35), a: .16, att: .05, pan: rnd(-.9, .9) }); }
function whoop(pan) { blip({ f: 500, f2: 1300, type: 'triangle', d: .35, a: .1, att: .05, pan }); }
function band() { // four chords, a kick, a bass: enough for a dance floor
  if (!ac) return;
  bandT0 = ac.currentTime + .3; const spb = 60 / 118, chords = [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [7, 11, 14]], root = 110 * Math.pow(2, 3 / 12);
  const mix = ac.createGain(); mix.gain.setValueAtTime(.0001, bandT0); mix.gain.linearRampToValueAtTime(.7, bandT0 + 3); mix.gain.setValueAtTime(.7, bandT0 + spb * 56); mix.gain.linearRampToValueAtTime(.0001, bandT0 + spb * 64);
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; mix.connect(lp); lp.connect(master); lp.connect(rev);
  const note = (t, f, d, type, a) => { const o = ac.createOscillator(), e = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (type === 'sine') o.frequency.exponentialRampToValueAtTime(45, t + d); e.gain.setValueAtTime(a, t); e.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(e); e.connect(mix); o.start(t); o.stop(t + d + .02); };
  for (let b = 0; b < 64; b++) {
    const t = bandT0 + b * spb, ch = chords[(b >> 2) % 4];
    note(t, 150, .22, 'sine', .9);
    note(t, root / 2 * Math.pow(2, ch[0] / 12), spb * .45, 'sawtooth', .22); note(t + spb / 2, root * Math.pow(2, ch[0] / 12), spb * .4, 'sawtooth', .16);
    if (b % 2) ch.forEach(n => note(t, root * 2 * Math.pow(2, n / 12), spb * .5, 'triangle', .1));
    if (b % 4 === 3) note(t + spb * .5, root * 4 * Math.pow(2, ch[2] / 12), spb * .4, 'triangle', .07);
  }
}

// ---------------------------------------------------------------- what the room does
function say(p, text, dur) { if (!p || p.gone) return; tags = tags.filter(t => t.p !== p); tags.push({ p, text, t0: T, d: dur || 2.4 }); live.textContent = (p.n || 'A guest') + ': ' + text; }
function laugh(p, intensity, delay) {
  if (p.gone || p.lWait >= 0 || (p.l > .2 && p.lT < p.lD * .5)) return;
  p.lWait = delay || 0; p.lI = clamp(intensity, .25, 1); p.laughed = true;
}
function startLaugh(p) {
  p.lT = 0; p.lD = p.dur * (.55 + p.lI) * (1 + roll * .12); p.lWait = -1; p.frost *= .5;
  if (p.loud || p.shrill || p.kid || R() < .3) haha(p, p.lI);
}
function taste(p, c) { let m = 0; for (const t of c.tags) m += p[t] || 1; return m / c.tags.length; }
function windowMax() { return .75 + 1.5 * attMean; }

function land(c, s, pause, heard) {
  const str = c.s[s];
  if (c.k === 'toast') { if (s === 0) standUp(); else if (s === 2) finale(); return; }
  if (!str) return;
  stats.punch++; stats.pauseSum += Math.min(pause, 4);
  guests.forEach(p => p.laughed = false);
  if (c.k === 'sincere') {
    const q = pause < .35 ? .3 : pause < 1.1 ? lerp(.3, 1, (pause - .35) / .75) : pause < 4.5 ? 1 : .6;
    let n = 0;
    guests.forEach(p => {
      if (p.gone) return;
      const stim = str * q * heard * p.soppy + .45 * p.w - .35 * (1 - p.att) + rnd(-.1, .1);
      if (stim > (p.kid || p.teen ? .95 : .62)) { p.moved = Math.max(p.moved, 2.5 + stim * 2); p.w = clamp(p.w + .1 * stim); p.att = clamp(p.att + .2); n++; }
      else if (q > .8) p.att = clamp(p.att + .08);
    });
    if (n > 12) { later(.5, () => aww(Math.min(9, n / 3 | 0))); nerves -= .06; stats.hits++; }
    else if (n < 4) { later(1.1, () => cough(rnd(-.8, .8))); nerves += .05; }
    if (n > 8 && byName.Mum.moved && s === c.s.length - 1) later(1.4, () => say(byName.Mum, 'oh, bless.', 2));
    return;
  }
  const M = windowMax();
  const q = pause < .12 ? .06 : pause < .45 ? lerp(.15, 1, (pause - .12) / .33) : pause <= M ? 1 : Math.max(.15, 1 - (pause - M) / 1.3 * .85);
  const eff = str * q * heard * (1 + .12 * roll);
  const risk = c.risk || 0;
  guests.forEach(p => {
    if (p.gone) return;
    let stim = eff * taste(p, c) + .36 * p.w - .42 * (1 - p.att) + rnd(-.11, .11);
    if (risk) {
      stim -= risk * p.prude * (1.25 - warmMean) * 2.2;
      if (c.ex && p.exg) stim = -1;
      if (stim < p.th - .3 && (p.prude > .3 || p.exg)) { p.frost = Math.min(1.5, p.frost + (p.exg ? 1.5 : .7)); p.w = clamp(p.w - .1); }
    }
    if (c.nan && p.n === 'Nan') stim = s === 1 ? -1 : stim + .3;
    p.res = stim;
    if (stim > p.th) laugh(p, stim - p.th + .35, rnd(0, .3));
  });
  pending.push({ t: 0, c, s });
  evalT = 1.7; evalInfo = { c, s, q, pause, heard, last: s === c.s.length - 1 };
  if (c.groan && q > .5 && heard > .5) later(.25, () => groan(4 + (warmMean * 6 | 0)));
  if (c.ex && s === 1) { byName.Claire.look = 0; later(.9, () => say(byName.Claire, 'charming.', 2.2)); }
  if (c.nan && s === 1) later(.5, () => say(byName.Nan, 'hmph.', 1.4));
}
function evaluate() {
  const e = evalInfo, here = guests.filter(p => !p.gone), n = here.filter(p => p.laughed).length, frac = n / here.length;
  if (frac < .22) {
    stats.flops++; nerves += .14; roll = 0;
    here.forEach(p => { if (!p.laughed) { p.att = clamp(p.att - .07 * (1 + p.bored)); p.w = clamp(p.w - .03); } else { p.lD *= .5; } });
    later(.5, () => cough(rnd(-.9, .9)));
    if (n <= 2 && byName.Pat.laughed && R() < .7) later(1.2, () => say(byName.Pat, 'ha! …no?', 1.8));
    if (e.pause < .12 && stats.flops === 1) noteEl.textContent = 'you ran straight through it. WAIT at the /';
    else if (e.heard < .5 && stats.flops < 3) noteEl.textContent = 'they did not hear that. let the noise fall first.';
  } else {
    stats.hits++; nerves -= .04 + .13 * frac; roll = Math.min(3, roll + (frac > .5 ? 1 : .4));
    here.forEach(p => p.att = clamp(p.att + .12 + .2 * frac));
    if (frac > .7 && byName.Gaz.l > .3 && R() < .5) later(.4, () => whoop(byName.Gaz.pan));
    if (e.c.risk && e.last && frac > .4) { // it has to be repeated for Nan
      const nan = byName.Nan, nb = guests.find(p => p.ti === 0 && p.j === 3);
      later(1.5, () => say(nan, 'what was that?', 1.6));
      later(2.7, () => say(nb, e.c.ex ? '…Claire. She is over there.' : '…a goat, Jean.', 1.8));
      later(4.1, () => { nan.frost = 0; nan.lI = 1; nan.lWait = 0; nan.w = clamp(nan.w + .2); guests.forEach(p => { if (!p.gone && p.res + .25 > p.th && R() < .6) laugh(p, .4, rnd(.2, .7)); }); });
    }
  }
}
function heckle(text) {
  if (heckles >= 2) return; heckles++;
  const r = byName.Ray; say(r, text, 2.2); nerves += .1;
  blip({ f: 150, f2: 120, type: 'sawtooth', bp: 700, q: 2, d: .5, a: .16, att: .04, pan: r.pan });
  guests.forEach(p => { if (p.ti !== 0 && R() < .25) laugh(p, .3, rnd(.3, .8)); });
}
function standUp() {
  scrape(10);
  guests.forEach(p => { if (!p.gone) p.cold = p.w < .12; p.standAt = p.cold ? -1 : T + .2 + (1 - p.w) * 2.2 + rnd(0, .5); p.att = 1; });
}
function finale() {
  phase = 'toast'; toastT = 0; cardDone = true; skipB.hidden = true;
  fluteB.classList.add('up');
  const up = guests.filter(p => !p.gone && !p.cold).length, m = warmMean;
  later(.7, () => { chorus(190, 170, .9, 4 + (m * 10 | 0), .05, 800); say(guests[7], 'to ' + A[0] + ' and ' + B[0] + '!', 2); if (m > .5) say(byName.Mum, A[0] + ' and ' + B[0] + '!', 2); });
  later(1.5, () => { for (let k = 0; k < up * .7; k++) ting(rnd(0, 1.3), rnd(-.9, .9)); });
  later(2.6, () => { applTarget = .12 + m * .75; if (m > .55) for (let k = 0; k < 5; k++) later(rnd(.3, 3), () => whoop(rnd(-.8, .8))); });
  later(2.6 + 2.5 + m * 5, () => applTarget = 0);
  later(5.2, () => {
    const avg = stats.punch ? stats.pauseSum / stats.punch : 0;
    const v = stats.skipped > 3 ? 'was that all of it?' : stats.stepped > 5 ? 'could not hear half of it.' : avg < .3 ? 'lovely. bit fast.' : stats.flops > stats.hits ? 'well. it is over now.' : avg > 1.8 ? 'I timed it. Long.' : m > .62 ? 'I timed it. Very good.' : 'that was nice, dear.';
    say(byName.Nan, v, 4.5);
  });
  later(7, () => { const d = byName.Dad; if (m > .66) { d.lI = .6; d.lWait = 0; say(d, 'well done.', 3); } else if (m < .3) say(byName.Ray, 'is the bar open?', 3); });
  later(8.5, () => {
    if (m > .42) band();
    phase = 'after'; weddings++; try { localStorage.setItem('l45.weddings', weddings); } catch (e) {}
  });
  later(13, () => {
    afterReady = true; const nx = FRIENDS[weddings % FRIENDS.length][0];
    textEl.className = 'title'; textEl.textContent = 'sit down.';
    noteEl.textContent = 'next Saturday: ' + nx + "'s. tap for that one.";
    countEl.textContent = stats.hits + ' landed, ' + stats.flops + ' did not' + (stats.skipped ? ', ' + stats.skipped + ' skipped' : '');
    if (!RM) { card.classList.remove('flip'); void card.offsetWidth; card.classList.add('flip'); }
  });
}
let applTarget = 0;

function interruption(kind) {
  if (kind === 'crash') { distract = 1; distractX = 1; waiter.bend = 1; crashSound(); later(1.6, () => { guests.forEach(p => { if (p.kid) laugh(p, .5, rnd(0, .4)); }); }); later(2.2, () => say(byName.Ray, 'sack the juggler!', 1.8)); }
  else if (kind === 'phone') { const p = guests.find(q => q.phone); distract = 1.25; distractX = p.x / W; phoneRing = 3.3; ringSound(p.pan); later(2.6, () => say(p, 'sorry. sorry.', 1.6)); }
  else { const p = guests.find(q => q.parent); distract = 1.5; distractX = p.x / W; babyCry = 4.6; wail(p.pan); later(1.5, () => wail(p.pan)); later(3, () => wail(p.pan + .3)); p.standAt = T + .5; babyOut = .001; }
}

// ---------------------------------------------------------------- input
function press() {
  audio();
  if (phase === 'mingle') { tapGlass(); return; }
  if (phase === 'after') { if (afterReady) reset(); return; }
  if (phase !== 'speech') return;
  holding = true;
  if (cardDone && flipT <= 0) nextCard();
}
function release() { holding = false; }
function tapGlass() {
  audio(); fluteB.classList.add('ting'); setTimeout(() => fluteB.classList.remove('ting'), 160);
  if (phase === 'mingle') {
    ting(0); ting(.28); ting(.56);
    phase = 'speech'; guests.forEach(p => p.att = p.teen ? .3 : rnd(.7, .85)); quietT = -1.5;
    later(1.1, () => { if (ci < 0) nextCard(); });
    return;
  }
  if (phase !== 'speech') { ting(0); return; }
  ting(0); ting(.25); tings++;
  if (tings > 2) { heckle('sit down!'); return; }
  guests.forEach(p => p.att = clamp(p.att + (tings === 1 ? .35 : .2))); quietT = -1;
}
function sip() {
  audio(); if (phase !== 'speech' || sipT > 0 || sips <= 0 || talking) return;
  sips--; sipT = 1.5; nerves = Math.max(.05, nerves - .17); waterB.classList.add('sip'); waterB.style.setProperty('--fill', (sips * 18) + '%');
  later(1.2, () => { waterB.classList.remove('sip'); blip({ noise: 1, bp: 300, q: 1, d: .06, a: .2 }); });
}
const down = e => { if (e.button) return; e.preventDefault(); press(); };
cv.addEventListener('pointerdown', down); card.addEventListener('pointerdown', e => { if (e.target === skipB) return; down(e); });
addEventListener('pointerup', release); addEventListener('pointercancel', release); addEventListener('blur', release);
addEventListener('contextmenu', e => e.preventDefault());
skipB.addEventListener('click', e => { e.stopPropagation(); audio(); skipCard(); });
waterB.addEventListener('click', sip); fluteB.addEventListener('click', tapGlass);
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'Space') { if (document.activeElement && document.activeElement.tagName === 'BUTTON') document.activeElement.blur(); e.preventDefault(); if (!e.repeat) press(); }
  else if (e.key === 'ArrowRight') { audio(); skipCard(); }
  else if (e.key === 'w' || e.key === 'W') sip();
  else if (e.key === 'g' || e.key === 'G') tapGlass();
});
addEventListener('keyup', e => { if (e.code === 'Space') release(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { release(); if (ac) ac.suspend(); } else if (ac) ac.resume(); });

// ---------------------------------------------------------------- update
function beginWord() {
  const c = cards[ci], w = c.segs[si][wi], el = c.spans[si][wi];
  let d = (.15 + .036 * w.length) / (1 + .55 * nerves);
  const last = wi === c.segs[si].length - 1;
  sayWord(w, d, last && c.s[si] > 0);
  if (/[,:;]$/.test(w)) d += .13; else if (/[.?!]$/.test(w)) d += .24;
  if (c.k === 'sincere') d *= 1.15;
  wordT = d; el.classList.add('now');
  const h = clamp(1 - L * 2.2 - distract * .9);
  heardSum += h; heardN++;
  if (L > .18) stats.stepped += d;
  if (c.event && si === 0 && wi === c.eventAt) { const k = c.event; c.event = null; later(d * .5, () => interruption(k)); }
}
function update(dt) {
  T += dt;
  for (let i = timers.length - 1; i >= 0; i--) if (timers[i].t <= T) { const f = timers[i].f; timers.splice(i, 1); f(); }
  if (flipT > 0) flipT -= dt; if (sipT > 0) sipT -= dt;
  distract = Math.max(0, distract - dt * .42); if (phoneRing > 0) phoneRing -= dt; if (babyCry > 0) babyCry -= dt;
  waiter.bend = Math.max(0, waiter.bend - dt * .3);
  if (babyOut > 0 && babyOut < 1) { babyOut = Math.min(1, babyOut + dt / 5); if (babyOut >= 1) guests.forEach(p => { if (p.parent) p.gone = 1; }); }

  // speaking
  const c = cards && ci >= 0 ? cards[ci] : null;
  if (phase === 'speech' && c && !cardDone) {
    const can = holding && flipT <= 0 && sipT <= 0;
    if (can && !talking) {
      if (beat) { pauseBefore = beat.t; c.beats[si].classList.remove('at'); c.beats[si].classList.add('done'); beat = null; }
      // coming in as the laugh falls, not after it has died: the room rolls
      if (si === 0 && wi === 0 && L > .03 && L < .3) roll = Math.min(3, roll + .5);
      talking = true; runOn = 0; quietT = 0; beginWord();
    }
    if (talking) {
      wordT -= dt;
      if (!holding) runOn++;
      if (wordT <= 0) {
        const seg = c.segs[si], el = c.spans[si][wi]; el.classList.remove('now'); el.classList.add('said');
        const w = seg[wi]; wi++;
        if (wi >= seg.length) {
          land(c, si, pauseBefore, heardN ? heardSum / heardN : 1); heardSum = heardN = 0;
          si++; wi = 0;
          if (si >= c.segs.length) { cardDone = true; talking = false; quietT = 0; }
          else if (!holding) { talking = false; beat = { t: 0 }; c.beats[si].classList.add('at'); quietT = 0; }
          else { pauseBefore = 0; c.beats[si].classList.add('done'); beginWord(); }
        } else {
          // on letting go, you finish the phrase you are in: up to four words to the next stop
          let stop = !holding;
          if (stop) { const left = seg.length - wi; if (left <= 4 && !/[.,:;?!]$/.test(w)) stop = false; if (/[.,:;?!]$/.test(w)) stop = true; }
          if (stop) { talking = false; quietT = 0; } else beginWord();
        }
      }
    }
  }
  if (beat) { beat.t += dt; if (!beat.creak && c && c.k !== 'sincere' && beat.t > windowMax() + .15) { beat.creak = 1; R() < .5 ? cough(rnd(-.9, .9)) : scrape(2); } }

  // the room
  const M = windowMax();
  let sumL = 0, sumA = 0, sumW = 0, n = 0;
  const upcoming = beat && c ? c : null;
  const quiet = phase === 'speech' && !talking && L < .05 && distract < .3 && sipT <= 0 && flipT <= 0 && ci >= 0;
  quietT = quiet ? quietT + dt : Math.min(quietT, 0);
  for (const p of guests) {
    if (p.gone) continue;
    // laughing
    if (p.lWait >= 0) { p.lWait -= dt; if (p.lWait < 0) startLaugh(p); }
    if (p.lT < p.lD) {
      p.lT += dt * (talking ? 2.6 : 1);
      const u = p.lT / p.lD; p.l = p.lI * (u < .08 ? u / .08 : u < .55 ? 1 : Math.max(0, 1 - (u - .55) / .45));
      if (!talking) p.w = clamp(p.w + dt * .075 * p.l);
    } else p.l = Math.max(0, p.l - dt * 3);
    p.res *= Math.exp(-dt / .9);
    if (p.moved > 0) p.moved -= dt;
    p.frost = Math.max(0, p.frost - dt * .03);
    // attention
    if (phase === 'speech') {
      if (talking) p.att = clamp(p.att + dt * .035 * (p.teen ? .2 : 1), 0, .92);
      if (upcoming && upcoming.k !== 'sincere' && beat.t > M) p.att = clamp(p.att - dt * .11 * (.6 + p.bored));
      else if (!upcoming && quietT > 2.2) p.att = clamp(p.att - dt * .05 * (.5 + p.bored));
      else if (upcoming && upcoming.k === 'sincere' && beat.t > 5) p.att = clamp(p.att - dt * .06);
    } else if (phase === 'mingle') p.att = .2;
    // leaning in at a pause
    let lt = 0;
    if (upcoming && p.att > .4) { const k = upcoming.k === 'sincere' ? 5 : M; lt = beat.t < k ? clamp(beat.t / .5) : Math.max(0, 1 - (beat.t - k) / .8); }
    p.lean += (lt - p.lean) * Math.min(1, dt * 7);
    p.look += ((distract > .3 ? (distractX * W > p.x ? 1 : -1) : 0) - p.look) * Math.min(1, dt * 6);
    // standing
    const st = p.standAt >= 0 && T > p.standAt ? 1 : 0; p.stand += (st - p.stand) * Math.min(1, dt * 5);
    sumL += p.l; sumA += p.att; sumW += p.w; n++;
  }
  L = sumL / n; attMean = sumA / n; warmMean = sumW / n;

  // laughter is caught from the people at your table, and a little from the room
  for (let i = pending.length - 1; i >= 0; i--) {
    const pd = pending[i]; pd.t += dt;
    if (pd.t > 2) { pending.splice(i, 1); continue; }
    if (R() < dt * 9) {
      const tl = [0, 0, 0, 0, 0, 0]; guests.forEach(p => tl[p.ti] += p.l / 6);
      guests.forEach(p => { if (!p.gone && p.l < .05 && p.lWait < 0 && p.res + .34 * tl[p.ti] + .2 * L > p.th && !talking) laugh(p, .35 + tl[p.ti] * .4, rnd(0, .25)); });
    }
  }
  if (evalT > 0) { evalT -= dt; if (evalT <= 0) evaluate(); }

  // consequences of silence
  if (phase === 'speech') {
    if (beat && c.k !== 'sincere' && beat.t > M + 2.4 && R() < dt * .6) heckle(pick(['get on with it!', 'take your time…']));
    else if (!beat && quietT > 8 && R() < dt * .4) { heckle('we have a buffet to get to!'); quietT = 3; }
    if (beat && c.k !== 'sincere' && beat.t > M) nerves += dt * .035;
    if (quietT > 3.5 && R() < dt * .12) cough(rnd(-.9, .9));
    if (attMean < .34 && R() < dt * .1) { const p = pick(guests); if (!p.gone && p.att < .3 && !p.kid) say(p, pick(['…and then the taxi never came', '…is there a pudding?', '…she looks lovely though', '…how long has it been?']), 2); }
  }
  nerves = clamp(nerves - dt * .004, .05, 1);

  // mixing desk
  if (ac) {
    const t = ac.currentTime;
    const mur = phase === 'mingle' ? .34 : phase === 'after' ? .22 : phase === 'toast' ? .1 : clamp((.62 - attMean) * 1.1, 0, .4);
    murG.gain.setTargetAtTime(mur * (.8 + .2 * Math.sin(T * 3.1) * Math.sin(T * 1.3)), t, .25);
    murF.frequency.setTargetAtTime(520 + 160 * Math.sin(T * .9), t, .2);
    laughG.gain.setTargetAtTime(clamp(L * 1.5, 0, .85), t, .09);
    applG.gain.setTargetAtTime(applTarget, t, applTarget ? .3 : .9);
  }
}

// ---------------------------------------------------------------- drawing
let W = 0, H = 0, D = 1, wallY = 0, tableTop = 0;
function measure() { const r = hand.getBoundingClientRect(); tableTop = r.top + 46; }
function layout() {
  D = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
  cv.width = W * D; cv.height = H * D;
  measure();
  const wide = W / H > 1.05;
  const room = Math.min(tableTop, H * .78); // the floor we have, above our own table
  let rows;
  if (wide) { wallY = room * .34; rows = [[room * .52, .62, [.18, .5, .82], [3, 4, 5]], [room * .8, 1, [.13, .5, .87], [0, 1, 2]]]; }
  else { wallY = room * .27; rows = [[room * .43, .62, [.27, .73], [4, 5]], [room * .63, .8, [.25, .75], [3, 2]], [room * .86, 1, [.26, .74], [0, 1]]]; }
  const base = wide ? Math.min(W / 8.4, room * .2) : Math.min(W / 4.6, room * .13);
  tables = [];
  rows.forEach(([y, sc, xs, ids]) => xs.forEach((fx, k) => { tables[ids[k]] = { x: W * fx, y, R: base * sc, sc }; }));
  guests.forEach(p => {
    const t = tables[p.ti], a = Math.PI * (1.04 + (p.j + .5) / 6 * .92);
    p.r = t.R * (p.kid ? .16 : .185); p.x = t.x + Math.cos(a) * t.R * 1.1; p.y = t.y + Math.sin(a) * t.R * .46 - p.r * (p.kid ? 1.5 : 2.1);
    p.depth = Math.sin(a); p.pan = clamp((p.x / W - .5) * 1.8, -1, 1);
  });
}
addEventListener('resize', layout);

function ell(x, y, rx, ry, col) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, Math.abs(ry), 0, 0, TAU); g.fill(); }
function drawTent() {
  g.fillStyle = '#f6efe2'; g.fillRect(0, 0, W, H);
  const ax = W / 2, ay = -H * .12;
  // roof panels, alternately a shade deeper
  for (let i = 0; i < 12; i++) {
    const x0 = W * (i / 12 * 1.4 - .2), x1 = W * ((i + 1) / 12 * 1.4 - .2);
    g.fillStyle = i % 2 ? '#f3ead9' : '#fbf6ec'; g.beginPath(); g.moveTo(ax, ay); g.lineTo(x0, wallY * .7); g.quadraticCurveTo((x0 + x1) / 2, wallY * .7 + 16, x1, wallY * .7); g.fill();
  }
  // back wall with windows on to the evening
  g.fillStyle = '#efe5d1'; g.fillRect(0, wallY * .7, W, wallY * .32);
  const nw = W > 700 ? 7 : 4, ww = W / nw;
  for (let i = 0; i < nw; i++) {
    const x = i * ww + ww * .2, w = ww * .6, y = wallY * .76, h = wallY * .22;
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#f6d9a8'); gr.addColorStop(.6, '#f0c4c0'); gr.addColorStop(.61, '#6f9a78'); gr.addColorStop(1, '#3f6652');
    g.fillStyle = gr; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w * .3); g.quadraticCurveTo(x + w / 2, y - w * .2, x + w, y + w * .3); g.lineTo(x + w, y + h); g.fill();
    g.strokeStyle = '#fbf6ec'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.stroke();
  }
  // floor
  g.fillStyle = '#c3cbb0'; g.fillRect(0, wallY * 1.02, W, H);
  g.fillStyle = '#b6c0a3'; for (let i = 0; i < 9; i++) { const y = wallY * 1.02 + Math.pow(i / 9, 1.8) * (H - wallY); g.fillRect(0, y, W, 1.5); }
  g.fillStyle = '#d9c8a4'; g.fillRect(0, wallY * 1.0, W, wallY * .035);
  // strings of lamps
  const beatNow = bandT0 > 0 && ac ? (ac.currentTime - bandT0) / (60 / 118) : -1;
  for (let s = 0; s < 4; s++) {
    const x1 = W * [-.05, .3, .7, 1.05][s], y1 = wallY * .72;
    g.strokeStyle = 'rgba(63,102,82,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(ax, ay + H * .14); g.quadraticCurveTo((ax + x1) / 2, y1 * .95, x1, y1); g.stroke();
    for (let k = 1; k < 9; k++) {
      const u = k / 9, mx = (ax + x1) / 2, my = y1 * .95, x = (1 - u) * (1 - u) * ax + 2 * u * (1 - u) * mx + u * u * x1, y = (1 - u) * (1 - u) * (ay + H * .14) + 2 * u * (1 - u) * my + u * u * y1;
      const on = beatNow >= 0 && beatNow < 64 ? ['#e3a51f', '#d9828a', '#9db59a', '#f6efe2'][(k + s + (beatNow / 2 | 0)) % 4] : '#e9b949';
      ell(x, y + 3, 3.2, 3.2, on);
    }
  }
  // bunting with their names on it
  const txt = (A[0] + ' & ' + B[0]).toUpperCase(), n = txt.length, bw = Math.min(W * .86, n * 44), pw = bw / n, bx = (W - bw) / 2, by = wallY * .42;
  g.strokeStyle = '#3f6652'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(bx - 10, by - 4); g.quadraticCurveTo(W / 2, by + pw * .5, bx + bw + 10, by - 4); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 ' + (pw * .56) + 'px "American Typewriter","Courier New",monospace';
  for (let i = 0; i < n; i++) {
    const u = (i + .5) / n, x = bx + u * bw, y = by - 4 + 4 * u * (1 - u) * pw * .27 * 2;
    if (txt[i] === ' ') continue;
    g.fillStyle = ['#f0c4c0', '#9db59a', '#fffdf6'][i % 3]; g.beginPath(); g.moveTo(x - pw * .44, y); g.lineTo(x + pw * .44, y); g.lineTo(x + pw * .44, y + pw * .8); g.lineTo(x, y + pw * 1.08); g.lineTo(x - pw * .44, y + pw * .8); g.fill();
    g.fillStyle = '#2b2530'; g.fillText(txt[i], x, y + pw * .46);
  }
}
function drawWaiter() {
  const s = tables[2] ? tables[tables.length > 4 ? 5 : 2].sc : 1, r = Math.max(7, W * .011 + 5), x = W - r * 2.4, y = wallY * 1.02 + r * 2.2 + waiter.bend * r * 2.4;
  g.fillStyle = '#2b2530'; g.beginPath(); g.moveTo(x - r * 1.4, y + r * 5); g.lineTo(x - r * 1.2, y + r * 1.2); g.quadraticCurveTo(x, y + r * .5, x + r * 1.2, y + r * 1.2); g.lineTo(x + r * 1.4, y + r * 5); g.fill();
  g.fillStyle = '#fffdf6'; g.beginPath(); g.moveTo(x - r * .35, y + r * .9); g.lineTo(x + r * .35, y + r * .9); g.lineTo(x, y + r * 2.6); g.fill();
  ell(x, y, r, r, '#e6b48c'); ell(x, y - r * .45, r * 1.02, r * .7, '#3b2f2a'); ell(x, y + r * .1, r * .96, r * .75, '#e6b48c');
  g.fillStyle = '#2b2530'; ell(x - r * .32, y + r * .05, r * .1, r * (waiter.bend > .2 ? .16 : .1), '#2b2530'); ell(x + r * .32, y + r * .05, r * .1, r * (waiter.bend > .2 ? .16 : .1), '#2b2530');
  if (waiter.bend > .2) ell(x, y + r * .5, r * .2, r * .22, '#2b2530');
  // the tray, or where it went
  if (waiter.bend > 0 || T < 0) { for (let k = 0; k < 5; k++) ell(x - r * (1.5 + k * 1.3), wallY * 1.02 + r * (7.6 + (k % 2) * .7), r * .8, r * .28, k % 2 ? '#fffdf6' : '#e9e2d0'); }
  else { g.fillStyle = '#b9b1a6'; g.fillRect(x - r * 3.2, y + r * 1.7, r * 2.2, r * .22); ell(x - r * 2.1, y + r * 1.5, r * .8, r * .25, '#fffdf6'); }
}
function drawGuest(p, t) {
  if (p.gone) return;
  let x = p.x, y = p.y, r = p.r * (1 + .07 * p.lean);
  const k = RM ? .3 : 1;
  if (p.parent && babyOut > 0) { x = lerp(p.x, W + r * 3, clamp((babyOut - .12) / .88)); y -= Math.abs(Math.sin(babyOut * 40)) * r * .12; }
  y += r * .16 * p.lean - p.stand * r * 1.7;
  const bored = phase === 'speech' && p.att < .36 && p.l < .1, phoneOut = bored && (p.teen || p.dry > 1 || p.phone) || (p.phone && phoneRing > 0) || (p.teen && phase !== 'toast');
  const whisper = (phase === 'mingle' || (bored && !phoneOut)) ? (p.j % 2 ? -1 : 1) : 0;
  let dance = 0;
  if (bandT0 > 0 && ac) { const b = (ac.currentTime - bandT0) / (60 / 118); if (b > 0 && b < 64 && p.w > .25) dance = Math.abs(Math.sin(b * Math.PI + p.ph * .2)) * p.w * k; }
  const bob = (Math.abs(Math.sin(t * 10.5 + p.ph)) * .26 * p.l + dance * .5) * r * k;
  const tilt = (Math.sin(t * 9 + p.ph) * .07 * p.l - .12 * p.l) * k + whisper * .16 + p.look * .1 + (phoneOut ? .0 : 0);
  // shoulders
  const sh = r * (p.kid ? 1.25 : 1.6), by = y + r * .85 - bob * .5;
  g.fillStyle = p.col; g.beginPath(); g.moveTo(x - sh, by + r * 4); g.lineTo(x - sh, by + r * .7); g.quadraticCurveTo(x - sh, by, x - sh * .45, by); g.lineTo(x + sh * .45, by); g.quadraticCurveTo(x + sh, by, x + sh, by + r * .7); g.lineTo(x + sh, by + r * 4); g.fill();
  if (p.suit) { g.fillStyle = '#fffdf6'; g.beginPath(); g.moveTo(x - r * .4, by); g.lineTo(x + r * .4, by); g.lineTo(x, by + r * 1.5); g.fill(); g.fillStyle = p.tie; g.fillRect(x - r * .1, by + r * .1, r * .2, r * 1.1); }
  if (p.vicar) { g.fillStyle = '#fffdf6'; g.fillRect(x - r * .3, by, r * .6, r * .22); }
  if (p.frost > .4 && !p.stand) { g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = r * .22; g.beginPath(); g.moveTo(x - sh * .7, by + r * 1.5); g.lineTo(x + sh * .7, by + r * 1.25); g.stroke(); }
  if (p.parent && babyOut < 1) { ell(x + sh * .75, by + r * .5, r * .5, r * .5, '#f6d7bd'); if (babyCry > 0) ell(x + sh * .75, by + r * .62, r * .2, r * .22, '#7a2b33'); }
  // raised glass
  if (p.stand > .5 && phase !== 'speech' || (p.stand > .5 && si >= 2)) {
    const up = p.stand, gx = x + sh * 1.05, gy = by - r * .9 * up;
    g.strokeStyle = p.col; g.lineWidth = r * .42; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + sh * .8, by + r * .7); g.lineTo(gx, gy + r * .5); g.stroke();
    ell(gx, gy + r * .45, r * .24, r * .24, p.skin); g.fillStyle = '#e6c26a'; g.fillRect(gx - r * .14, gy - r * .35, r * .28, r * .6);
  }
  // head
  g.save(); g.translate(x, y - bob); g.rotate(tilt + (phoneOut ? .0 : 0)); if (phoneOut) g.translate(0, r * .22);
  if (p.style === 1 || p.style === 3) ell(0, r * .15, r * 1.16, r * 1.25, p.hair);        // long hair behind
  ell(0, 0, r, r * 1.06, p.skin);
  g.fillStyle = p.hair;
  if (p.style === 0) { g.beginPath(); g.ellipse(0, -r * .32, r * 1.03, r * .8, 0, Math.PI, TAU); g.fill(); }
  else if (p.style === 1) { g.beginPath(); g.ellipse(0, -r * .28, r * 1.06, r * .86, 0, Math.PI * .95, TAU * 1.01); g.fill(); }
  else if (p.style === 2) { g.beginPath(); g.ellipse(-r * .9, -r * .1, r * .22, r * .35, 0, 0, TAU); g.ellipse(r * .9, -r * .1, r * .22, r * .35, 0, 0, TAU); g.fill(); } // bald, with sides
  else if (p.style === 3) { g.beginPath(); g.ellipse(0, -r * .5, r * 1.02, r * .62, 0, Math.PI, TAU); g.fill(); g.fillRect(-r * 1.02, -r * .52, r * 2.04, r * .3); }
  else { g.beginPath(); g.ellipse(0, -r * .55, r * .95, r * .75, 0, 0, TAU); g.fill(); ell(0, r * .12, r * .92, r * .86, p.skin); }
  if (p.hat) { ell(r * .5, -r * .95, r * .55, r * .3, p.tie); ell(r * .7, -r * 1.2, r * .12, r * .34, p.tie); }
  if (p.kid && phase !== 'mingle' && p.j % 2 === 0) { g.fillStyle = p.tie; g.beginPath(); g.moveTo(-r * .6, -r * .9); g.lineTo(0, -r * 2.1); g.lineTo(r * .6, -r * .9); g.fill(); }
  // face
  const ink = '#2b2530', ex = r * .36, ey = -r * .02, lx = p.look * r * .12 + whisper * r * .12;
  g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = Math.max(1, r * .11); g.lineCap = 'round';
  if (p.l > .45) { for (const s of [-1, 1]) { g.beginPath(); g.arc(s * ex, ey + r * .08, r * .16, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } }
  else if (phoneOut) { for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * ex - r * .13, ey + r * .1); g.lineTo(s * ex + r * .13, ey + r * .1); g.stroke(); } }
  else { const er = r * (.1 + .03 * p.lean); ell(-ex + lx, ey, er, er * (1 + .5 * p.lean), ink); ell(ex + lx, ey, er, er * (1 + .5 * p.lean), ink); }
  if (p.frost > .4 || (p.stone && p.l < .1 && phase === 'speech')) { g.beginPath(); g.moveTo(-ex - r * .2, ey - r * .34); g.lineTo(-ex + r * .18, ey - r * .22); g.moveTo(ex + r * .2, ey - r * .34); g.lineTo(ex - r * .18, ey - r * .22); g.stroke(); }
  if (p.old) { g.strokeStyle = 'rgba(43,37,48,.55)'; g.lineWidth = Math.max(1, r * .07); g.beginPath(); g.arc(-ex, ey, r * .25, 0, TAU); g.moveTo(ex + r * .25, ey); g.arc(ex, ey, r * .25, 0, TAU); g.stroke(); g.strokeStyle = ink; g.lineWidth = Math.max(1, r * .11); }
  const my = r * .48;
  if (p.l > .12) { ell(0, my, r * (.2 + .2 * p.l), r * (.1 + .3 * p.l), '#7a2b33'); if (p.l > .5) { g.fillStyle = '#fffdf6'; g.fillRect(-r * .22, my - r * .32 * p.l, r * .44, r * .1); } }
  else if (p.moved > 0) { g.beginPath(); g.arc(0, my - r * .05, r * .2, Math.PI * .15, Math.PI * .85); g.stroke(); if (p.soppy > 1.2) ell(ex + r * .05, ey + r * .3 + ((p.moved * 1.3) % 1) * r * .3, r * .08, r * .12, '#7eb2c4'); }
  else if (p.frost > .4) { g.beginPath(); g.arc(0, my + r * .22, r * .26, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); }
  else if (whisper && !phoneOut) { ell(whisper * r * .1, my, r * .12, r * (.07 + .06 * Math.abs(Math.sin(t * 7 + p.ph))), ink); }
  else if (p.lean > .5) { ell(0, my, r * .1, r * .08, ink); }
  else { const sm = clamp((p.w - .3) * 1.6 + (phase === 'after' ? .4 : 0), -.12, 1) * (bored ? 0 : 1); g.beginPath(); if (sm > .05) g.arc(0, my - r * .3 * sm, r * (.24 + .1 * sm), Math.PI * (.5 - .32 * sm - .06), Math.PI * (.5 + .32 * sm + .06)); else { g.moveTo(-r * .2, my); g.lineTo(r * .2, my); } g.stroke(); }
  g.restore();
  if (phoneOut) { g.fillStyle = '#bfe3f2'; g.fillRect(x - r * .3, by + r * .6, r * .6, r * .9); g.fillStyle = 'rgba(191,227,242,.28)'; g.beginPath(); g.moveTo(x - r * .3, by + r * .6); g.lineTo(x + r * .3, by + r * .6); g.lineTo(x + r * .8, y - bob); g.lineTo(x - r * .8, y - bob); g.fill(); }
}
function drawTable(t, i) {
  const { x, y, R: r } = t, ry = r * .4;
  g.fillStyle = 'rgba(43,37,48,.14)'; g.beginPath(); g.ellipse(x, y + r * .62, r * 1.05, ry * .8, 0, 0, TAU); g.fill();
  g.fillStyle = '#eab7b5'; g.beginPath(); g.ellipse(x, y + r * .5, r * .93, ry * .9, 0, 0, Math.PI); g.lineTo(x - r, y); g.lineTo(x + r, y); g.fill();
  g.strokeStyle = 'rgba(179,67,77,.25)'; g.lineWidth = 1; for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(x + k * r * .28, y + ry * Math.sqrt(1 - k * k * .0784) * .98); g.lineTo(x + k * r * .26, y + r * .5 + ry * .9 * Math.sqrt(1 - k * k * .0784)); g.stroke(); }
  ell(x, y, r, ry, '#fffdf6');
  // flowers in a jar, a table number, glasses
  ell(x, y - ry * .05, r * .13, ry * .16, '#b6d3d6'); g.fillStyle = '#b6d3d6'; g.fillRect(x - r * .1, y - r * .2, r * .2, r * .2);
  [[-.09, -.24, '#9db59a'], [.08, -.26, '#9db59a'], [0, -.33, '#d9828a'], [-.12, -.31, '#f0c4c0'], [.12, -.33, '#e3a51f'], [.02, -.22, '#3f6652']].forEach(f => ell(x + f[0] * r, y + f[1] * r, r * .075, r * .075, f[2]));
  for (let k = 0; k < 6; k++) { const a = Math.PI * (.1 + k * .16), gx = x - Math.cos(a) * r * .68, gy = y + Math.sin(a) * ry * .55 - ry * .1; g.fillStyle = 'rgba(230,194,106,.9)'; g.fillRect(gx - r * .025, gy - r * .12, r * .05, r * .12); ell(gx + r * .12, gy, r * .1, ry * .1, '#efe6d2'); }
}
function drawSetting(ty) { // what is in front of you: the order of the day, and a dinner you did not eat
  if (W < 1000 || H - ty < 150) return;
  const x = W * .5 - 420, y = ty + 44, d = new Date();
  g.save(); g.translate(x, y); g.rotate(-.05);
  g.fillStyle = 'rgba(43,37,48,.12)'; g.fillRect(3, 5, 150, 104); g.fillStyle = '#f0c4c0'; g.fillRect(0, 0, 150, 104); g.fillStyle = '#fffdf6'; g.fillRect(6, 6, 138, 92);
  g.fillStyle = '#2b2530'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '700 13px "American Typewriter","Courier New",monospace'; g.fillText(A[0] + ' & ' + B[0], 75, 26);
  g.font = 'italic 11px Georgia,serif'; g.fillStyle = '#6a6470'; g.fillText(d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), 75, 44);
  g.font = '10px "American Typewriter","Courier New",monospace'; g.fillStyle = '#2b2530';
  ['dinner', 'SPEECHES', 'cake · dancing'].forEach((l, i) => { g.fillStyle = i === 1 ? '#b3434d' : '#8a8390'; g.fillText(l, 75, 62 + i * 13); });
  g.restore();
  const px = W * .5 + 370, py = ty + 92;
  ell(px + 3, py + 5, 62, 30, 'rgba(43,37,48,.1)'); ell(px, py, 62, 30, '#fffdf6'); g.strokeStyle = '#e2dac6'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(px, py, 62, 30, 0, 0, TAU); g.stroke(); g.beginPath(); g.ellipse(px, py, 42, 19, 0, 0, TAU); g.stroke();
  ell(px - 8, py - 2, 22, 9, '#d9c8a4'); ell(px + 14, py + 4, 9, 5, '#9db59a'); ell(px + 4, py + 7, 6, 3, '#e2664a');
  g.strokeStyle = '#b9b1a6'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(px - 84, py - 14); g.lineTo(px - 74, py + 22); g.moveTo(px + 78, py - 16); g.lineTo(px + 86, py + 22); g.stroke();
}
function drawTags() {
  g.textBaseline = 'middle'; g.textAlign = 'left';
  const fs = Math.max(12, Math.min(15, W * .017 + 6)); g.font = 'italic ' + fs + 'px Georgia,"Times New Roman",serif';
  for (let i = tags.length - 1; i >= 0; i--) {
    const tg = tags[i], age = T - tg.t0; if (age > tg.d || tg.p.gone) { tags.splice(i, 1); continue; }
    const a = clamp(age / .15) * clamp((tg.d - age) / .3), w = g.measureText(tg.text).width + 16, h = fs + 10;
    const px = tg.p.x, py = tg.p.y - tg.p.r * 1.5 - tg.p.stand * tg.p.r * 1.7; let x = clamp(px - w / 2, 6, W - w - 6), y = Math.max(6, py - h - 8);
    g.globalAlpha = a; g.fillStyle = '#2b2530'; g.beginPath(); g.moveTo(px - 5, y + h - 1); g.lineTo(px, y + h + 7); g.lineTo(px + 5, y + h - 1); g.fill();
    g.beginPath(); g.roundRect(x, y, w, h, 4); g.fill(); g.fillStyle = '#fffdf6'; g.fillText(tg.text, x + 8, y + h / 2 + 1); g.globalAlpha = 1;
  }
}
function draw(t) {
  g.setTransform(D, 0, 0, D, 0, 0);
  drawTent(); drawWaiter();
  const order = tables.map((tb, i) => i).sort((a, b) => tables[a].y - tables[b].y);
  for (const i of order) {
    const gs = guests.filter(p => p.ti === i).sort((a, b) => a.depth - b.depth);
    for (const p of gs) if (!(p.parent && babyOut > .12)) drawGuest(p, t);
    drawTable(tables[i], i);
  }
  for (const p of guests) if (p.parent && babyOut > .12) drawGuest(p, t);
  // our own table, and its cloth
  const ty = tableTop;
  g.fillStyle = 'rgba(43,37,48,.16)'; g.beginPath(); g.ellipse(W / 2, ty + 4, W * .78, 26, 0, Math.PI, TAU); g.fill();
  g.fillStyle = '#fffdf6'; g.beginPath(); g.ellipse(W / 2, ty + 16, W * .8, 30, 0, Math.PI, TAU); g.fill(); g.fillRect(0, ty + 15, W, H);
  g.fillStyle = '#f3ead9'; g.fillRect(0, ty + 15 + (H - ty) * .7, W, H);
  drawSetting(ty);
  drawTags();
  // the edges close in when it is going badly
  const v = clamp((nerves - .3) * 1.1) * (phase === 'speech' ? 1 : .2);
  if (v > .02) { const gr = g.createRadialGradient(W / 2, H * .45, Math.min(W, H) * .3, W / 2, H * .45, Math.max(W, H) * .75); gr.addColorStop(0, 'rgba(43,37,48,0)'); gr.addColorStop(1, 'rgba(43,37,48,' + (v * .62).toFixed(3) + ')'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
  // the card in a hand that is not steady
  if (!RM) { const a = nerves * nerves * 4.2; hand.style.transform = 'translate(' + ((Math.sin(t * 31) + Math.sin(t * 47.3)) * a * .5).toFixed(2) + 'px,' + ((Math.sin(t * 37.7) + Math.cos(t * 23.1)) * a * .5).toFixed(2) + 'px) rotate(' + (Math.sin(t * 19.3) * a * .12).toFixed(3) + 'deg)'; }
}

let lastT = 0;
function frame(ms) {
  const t = ms / 1000, dt = Math.min(.05, t - lastT || .016); lastT = t;
  update(dt); draw(t);
  requestAnimationFrame(frame);
}
reset();
requestAnimationFrame(frame);
})();
