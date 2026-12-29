// It was always the plan.
// A pinball table. One ball is one life. Whatever the ball happens to hit is
// shown on the display twice: what happened, and what it will be called.
// When the ball is lost the whole path is written up as an obituary in which
// every ricochet was a decision. Nothing is data: every name, trade, town and
// figure is invented or counted from the visitor's own game.
(() => {
'use strict';

const W = 400, H = 760;           // the table, in its own units
const DC = 132, DR = 27;          // the display, in dots
const G = 950, R = 8, FR = 6, MAXV = 1700;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (id) => document.getElementById(id);
const tbl = $('tbl'), dmd = $('dmd'), cab = $('cab'), card = $('card'), clip = $('clip'), live = $('live');
const tc = tbl.getContext('2d'), dc = dmd.getContext('2d');
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const fmt = (n) => Math.round(n).toLocaleString('en-GB');

// ---------------------------------------------------------------- invented people
const FIRSTS = ['Norma', 'Desmond', 'Avril', 'Clive', 'Maureen', 'Gordon', 'Beryl', 'Keith', 'Pauline', 'Trevor', 'Glenys', 'Barry', 'Denise', 'Roy', 'Sheila', 'Malcolm', 'Lorna', 'Ivor', 'Wendy', 'Ken'];
const SURS = ['Pell', 'Tubb', 'Garside', 'Quill', 'Mossop', 'Farrant', 'Hobday', 'Skerry', 'Winch', 'Purkiss', 'Dack', 'Ormerod', 'Lumb', 'Yapp', 'Cragg', 'Fenby'];
const PARTNERS = ['Robin', 'Lesley', 'Hilary', 'Sandy', 'Chris', 'Pat', 'Val', 'Sam', 'Ali', 'Jan'];
const KIDS = ['Kit', 'Bea', 'Ned', 'Dot', 'Gus', 'Fay', 'Rex', 'Una', 'Hal', 'Ivy'];
const PLACES = ['a fire drill', 'a rail replacement bus', 'a leaving do', 'a planning appeal', 'the wrong wedding', 'the queue for the photocopier', 'a first-aid course', 'a car boot sale'];
const CITIES = ['Antwerp', 'Lisbon', 'Osaka', 'Perth', 'Tulsa', 'Leipzig', 'Turin', 'Halifax'];
const SECTORS = ['Retail', 'Haulage', 'Payroll', 'Carpets', 'Signage', 'Pensions', 'Drains', 'Freight', 'Lifts', 'Paint', 'Cement', 'Tyres'];
const VOCS = ['Law', 'Music', 'French', 'Drama', 'Maths', 'Latin', 'Art', 'Dance', 'Greek', 'Botany', 'Optics'];
const TITLES = ['', 'Assistant Manager', 'Manager', 'Head', 'Director', 'Chair'];
const TITLES_D = ['', 'ASSISTANT', 'MANAGER', 'HEAD', 'DIRECTOR', 'CHAIR'];
const some = (a, n) => { const c = a.slice(), o = []; while (o.length < n) o.push(c.splice(Math.floor(Math.random() * c.length), 1)[0]); return o; };

// ---------------------------------------------------------------- storage
let store = { n: 0, best: null, lives: [] };
try { const s = JSON.parse(localStorage.getItem('l48') || 'null'); if (s && Array.isArray(s.lives)) store = s; } catch (e) {}
const save = () => { try { localStorage.setItem('l48', JSON.stringify(store)); } catch (e) {} };

// ---------------------------------------------------------------- geometry
const segs = [];
const seg = (x1, y1, x2, y2, o) => { const s = Object.assign({ x1, y1, x2, y2, e: 0.42 }, o); segs.push(s); return s; };
seg(4, 200, 4, 690);                         // left wall
seg(4, 690, 130, 762);                       // left apron
seg(368, 200, 368, 750);                     // plunger lane, inner
seg(368, 690, 242, 762);                     // right apron
seg(396, 200, 396, 750);                     // plunger lane, outer
seg(368, 748, 396, 748);                     // plunger lane floor
const GATE = seg(368, 200, 393, 162, { gate: true });
seg(36, 590, 36, 640); seg(36, 640, 108, 682);       // left rail
seg(336, 590, 336, 640); seg(336, 640, 264, 682);    // right rail
seg(64, 555, 64, 622); seg(64, 622, 104, 650);
const SLING = [seg(104, 650, 64, 555, { kind: 'sling', i: 0, e: 0.6 })];
seg(308, 555, 308, 622); seg(308, 622, 268, 650);
SLING.push(seg(268, 650, 308, 555, { kind: 'sling', i: 1, e: 0.6 }));
for (let i = 0; i < 4; i++) seg(132 + 36 * i, 100, 132 + 36 * i, 140, { e: 0.5 });
seg(37, 260, 37, 400, { kind: 'plan', e: 0.5 });     // channel guide, P L A N on its face
seg(37, 400, 58, 445);
seg(368, 236, 316, 250);                     // roof over the hole
seg(368, 284, 324, 292);                     // shelf under it
seg(366, 338, 366, 388, { kind: 'promo', e: 0.55 });
seg(4, 470, 46, 540, { e: 0.5 }); seg(46, 540, 4, 560);          // a shoulder on each wall, so the
seg(368, 470, 326, 540, { e: 0.5 }); seg(326, 540, 368, 560); // way out at the side takes a bounce
const BUMP = [{ x: 150, y: 215, r: 20 }, { x: 222, y: 215, r: 20 }, { x: 186, y: 272, r: 20 }];
const PEG = { x: 200, y: 15, r: 7 };
const HOLE = { x: 350, y: 278 };
const PLAN_Y = [285, 312, 339, 366];
const flips = [
  { px: 110, py: 688, L: 58, rest: 0.5, up: -0.5, a: 0.5, w: 0, on: false },
  { px: 262, py: 688, L: 58, rest: Math.PI - 0.5, up: Math.PI + 0.5, a: Math.PI - 0.5, w: 0, on: false },
];

// ---------------------------------------------------------------- state
let L = null;            // the life in play
let balls = [];
let now = 0;             // seconds since load
let charge = 0, charging = false;
const held = new Set();
let inputKind = 'key';
let shove = 0, shoveX = 0;
let spinA = 0, spinV = 0, spinAcc = 0;
const flash = { bump: [0, 0, 0], sling: [0, 0], promo: 0, hole: 0, lane: [0, 0, 0], peg: 0 };
let lastKnock = 0, lastPeg = -9, lastPromo = -9;
let staticDirty = true, dmdDirty = true;

function newLife() {
  const first = pick(FIRSTS), sur = pick(SURS);
  L = {
    first, sur, sectors: some(SECTORS, 3), vocs: some(VOCS, 3), city: pick(CITIES), partner: pick(PARTNERS),
    place: pick(PLACES), kidNames: some(KIDS, 3), kids: [], voc: null, vocAt: 0, vocN: 0, vocLastAt: 0,
    bump: [0, 0, 0], slings: 0, spins: 0, abroad: 0, abroadAt: 0, plan: [0, 0, 0, 0], planDone: 0, planAt: 0, planT: 0,
    level: 0, promoAt: 0, peer: 0, met: false, metAt: 0, vows: 0, nudges: 0, tiltHeat: 0, tilt: false,
    gap: false, sabb: 0, t: 0, score: 0, touched: 0, started: false, dead: false, deadAt: 0, cause: 'c',
    told60: false, told100: false, kidsHome: 0,
  };
  balls = [mkBall(382, 739, true)];
  charge = 0; charging = false;
  msg = null; hintAt = now;
  staticDirty = dmdDirty = true;
  if (clip.classList.contains('side')) clip.classList.add('old'); else hideClip();
}
function mkBall(x, y, main) {
  return { x, y, vx: 0, vy: 0, r: main ? R : 6.2, main, inPlay: !main, held: 0, still: 0, z: {}, out: '', launched: false, hue: 0, name: '' };
}
const age = () => Math.floor(18 + L.t / 2.4);
const power = () => { const a = 18 + L.t / 2.4; return a < 60 ? 1 : Math.max(0.5, 1 - (a - 60) * 0.011); };
const mainBall = () => balls.find((b) => b.main);
const inLane = (b) => b && !b.inPlay && b.x > 368 && b.y > 700 && Math.abs(b.vy) < 60;

// ---------------------------------------------------------------- sound
let AC = null, master = null, noiseBuf = null, muted = false;
function audio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  master = AC.createGain(); master.gain.value = 0.55;
  const comp = AC.createDynamicsCompressor();
  master.connect(comp); comp.connect(AC.destination);
  noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function tone(f, dur, vol, type, f2, delay) {
  if (!AC || muted) return;
  const t = AC.currentTime + (delay || 0), o = AC.createOscillator(), g = AC.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol, fc, type, delay) {
  if (!AC || muted) return;
  const t = AC.currentTime + (delay || 0), s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf; s.loop = true; f.type = type || 'lowpass'; f.frequency.value = fc;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * 0.9); s.stop(t + dur + 0.02);
}
const bell = (f, vol, delay) => { tone(f, 0.7, vol, 'sine', 0, delay); tone(f * 2.76, 0.25, vol * 0.3, 'sine', 0, delay); };
const sfx = {
  flip() { noise(0.05, 0.5, 900); tone(120, 0.07, 0.4, 'sine', 60); },
  flop() { noise(0.03, 0.15, 500); },
  bump(i) { noise(0.04, 0.5, 1400); tone(90, 0.09, 0.5, 'sine', 45); bell([523, 659, 784][i], 0.16); },
  sling() { noise(0.03, 0.4, 2200, 'highpass'); tone(240, 0.05, 0.3, 'square', 120); },
  knock(v) { noise(0.025, Math.min(0.25, v / 3000), 700); },
  target() { tone(330, 0.06, 0.3, 'triangle', 200); noise(0.02, 0.3, 1800); },
  chime(a) { a.forEach((f, i) => bell(f, 0.2, i * 0.11)); },
  tick() { noise(0.008, 0.18, 3000, 'highpass'); },
  launch(c) { noise(0.25, 0.3, 500 + c * 1500, 'bandpass'); tone(80, 0.12, 0.4, 'sine', 40); },
  hole() { tone(160, 0.2, 0.4, 'sine', 70); noise(0.06, 0.3, 500); },
  pop() { tone(200, 0.1, 0.4, 'sine', 420); noise(0.04, 0.3, 1200); },
  drain() { [392, 330, 262, 196].forEach((f, i) => bell(f, 0.2, i * 0.22)); tone(65, 1.4, 0.25, 'sine', 40, 0.7); },
  tilt() { tone(110, 0.8, 0.4, 'sawtooth', 55); },
  shove() { noise(0.12, 0.4, 200); tone(50, 0.15, 0.5, 'sine', 35); },
};

// ---------------------------------------------------------------- the display
const FONT = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 27, 17], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  0: [14, 17, 19, 21, 25, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14], 2: [14, 17, 1, 2, 4, 8, 31], 3: [30, 1, 1, 14, 1, 1, 30],
  4: [2, 6, 10, 18, 31, 2, 2], 5: [31, 16, 30, 1, 1, 17, 14], 6: [6, 8, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8],
  8: [14, 17, 17, 14, 17, 17, 14], 9: [14, 17, 17, 15, 1, 2, 12],
  '.': [0, 0, 0, 0, 0, 12, 12], ',': [0, 0, 0, 0, 12, 4, 8], ':': [0, 12, 12, 0, 12, 12, 0], '-': [0, 0, 0, 31, 0, 0, 0],
  '+': [0, 4, 4, 31, 4, 4, 0], "'": [4, 4, 8, 0, 0, 0, 0], '!': [4, 4, 4, 4, 4, 0, 4], '?': [14, 17, 1, 2, 4, 0, 4], '/': [1, 1, 2, 4, 8, 16, 16],
};
const dbuf = new Uint8Array(DC * DR);
let msg = null, hintAt = 0, dmdOff = null, dmdPitch = 4;
function dtext(s, col, row, lv) {
  for (let i = 0; i < s.length; i++) {
    const g = FONT[s[i]]; if (!g) continue;
    for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (g[r] & (16 >> c)) {
      const x = col + i * 6 + c; if (x >= 0 && x < DC) dbuf[(row + r) * DC + x] = lv;
    }
  }
}
const dcentre = (s, row, lv) => dtext(s, Math.floor((DC - (s.length * 6 - 1)) / 2), row, lv);
function say(a, b, pri) {
  pri = pri || 1; a = a.toUpperCase(); b = b.toUpperCase();
  if (msg && msg.pri > pri && now - msg.t < 1.7) return;
  msg = { a, b, pri, t: now }; dmdDirty = true;
  if (pri >= 3) live.textContent = b.charAt(0) + b.slice(1).toLowerCase() + '.';
}
function hints() {
  if (L.dead) return ['PRESS FOR THE NEXT ONE'];
  return inputKind === 'touch'
    ? ['HOLD, THEN LET GO', 'TAP LEFT + RIGHT SIDES', 'SWIPE UP: LEAN ON IT']
    : ['HOLD SPACE, LET GO', 'Z AND / ARE FLIPPERS', 'UP ARROW: LEAN ON IT'];
}
let lastDmdKey = '';
function renderDMD() {
  // decide what is on it
  let top = '', topR = '', a = '', b = '', bN = 99;
  const waiting = !L.dead && inLane(mainBall()) && !charging;
  if (L.started) {
    top = L.planT > 0 ? 'X2 PLAN ' + Math.ceil(L.planT) : L.sur.toUpperCase() + ' ' + age();
    topR = fmt(L.score);
  }
  if (msg && now - msg.t < 4.2) {
    a = msg.a; b = msg.b; bN = Math.floor((now - msg.t - 0.45) * 40);
  } else if (L.dead || waiting) {
    const hs = hints(), k = Math.floor((now - hintAt) / 3.2) % hs.length;
    if (!L.started) {
      top = ''; a = (L.first + ' ' + L.sur).toUpperCase();
    } else a = L.dead ? (L.first + ' ' + L.sur).toUpperCase() : 'BACK IN THE LANE';
    b = hs[k];
  }
  const key = top + '|' + topR + '|' + a + '|' + b + '|' + Math.min(bN, 23) + '|' + L.started + charging;
  if (key === lastDmdKey && !dmdDirty) return;
  lastDmdKey = key; dmdDirty = false;
  dbuf.fill(0);
  if (!L.started && !(msg && now - msg.t < 4.2)) {
    dcentre(store.best && Math.floor(now / 6) % 2 ? ('BEST: ' + store.best.name + ' ' + fmt(store.best.score)).toUpperCase().slice(0, 22) : 'IT WAS ALWAYS THE PLAN', 1, 3);
  } else {
    dtext(top, 0, 1, 2);
    dtext(topR, DC - (topR.length * 6 - 1), 1, 3);
  }
  dcentre(a, 10, 1);
  if (bN > 0) dcentre(b.slice(0, bN), 19, 3);
  // paint
  const p = dmdPitch, cw = dmd.width, ch = dmd.height;
  dc.setTransform(1, 0, 0, 1, 0, 0);
  if (!dmdOff || dmdOff.width !== cw || dmdOff.height !== ch) {
    dmdOff = document.createElement('canvas'); dmdOff.width = cw; dmdOff.height = ch;
    const o = dmdOff.getContext('2d');
    o.fillStyle = '#0d0605'; o.fillRect(0, 0, cw, ch);
    o.fillStyle = '#2a0f09';
    for (let y = 0; y < DR; y++) for (let x = 0; x < DC; x++) o.fillRect((x + 1) * p + p * 0.14, (y + 1) * p + p * 0.14, p * 0.72, p * 0.72);
  }
  dc.drawImage(dmdOff, 0, 0);
  const cols = ['', '#a5300f', '#ff5a1f', '#ffb347'];
  for (let lv = 1; lv <= 3; lv++) {
    dc.fillStyle = cols[lv];
    for (let y = 0; y < DR; y++) for (let x = 0; x < DC; x++) if (dbuf[y * DC + x] === lv)
      dc.fillRect((x + 1) * p + p * 0.1, (y + 1) * p + p * 0.1, p * 0.8, p * 0.8);
  }
}

// ---------------------------------------------------------------- what happens, and what it is called
function add(n) { L.score += n * (L.planT > 0 ? 2 : 1); }
function ev(type, d) {
  if (L.dead && type !== 'kidleft') return;
  switch (type) {
    case 'launch':
      if (!L.started) { L.started = true; say('LEFT THE PLUNGER', 'CAME INTO THE WORLD', 3); }
      else say('LEFT THE PLUNGER AGAIN', 'RETURNED REFRESHED', 3);
      break;
    case 'weak': say('FELL BACK DOWN', 'WAS NOT YET READY', 3); break;
    case 'lane': {
      const v = L.vocs[d]; flash.lane[d] = 1; add(500);
      if (L.voc === d) say('SAME GAP AGAIN', 'STILL ' + v, 1);
      else if (L.voc === null) { L.voc = d; L.vocAt = age(); say('FELL THROUGH A GAP', 'CHOSE ' + v, 3); }
      else { L.voc = d; L.vocN++; L.vocLastAt = age(); say('FELL THROUGH ANOTHER', 'RETRAINED: ' + v, 3); }
      sfx.chime([659, 784]); break;
    }
    case 'bump': {
      const s = L.sectors[d], n = ++L.bump[d]; flash.bump[d] = 1; add(100); sfx.bump(d);
      say('BOUNCED OFF ' + s, n === 1 ? 'WENT INTO ' + s : n + ' POSTS IN ' + s, 1); break;
    }
    case 'sling': {
      const n = ++L.slings; flash.sling[d] = 1; add(10); sfx.sling();
      say('KNOCKED SIDEWAYS', n > 1 ? 'STRATEGIC PIVOT ' + n : 'A STRATEGIC PIVOT', 1); break;
    }
    case 'spin': say('WENT ROUND IN CIRCLES', 'NETWORKED', 1); break;
    case 'orbit': {
      const n = ++L.abroad; if (n === 1) L.abroadAt = age(); add(750); sfx.chime([523, 698, 880]);
      say('FLUNG UP THE SIDE', n === 1 ? 'A YEAR IN ' + L.city : 'BACK TO ' + L.city, 2); break;
    }
    case 'plan': {
      sfx.target();
      if (L.planT > 0 || L.plan[d]) { add(50); break; }
      L.plan[d] = 1; add(250);
      const n = L.plan[0] + L.plan[1] + L.plan[2] + L.plan[3];
      if (n === 4) {
        L.planT = 20; L.planDone++; L.planAt = age(); add(2500); sfx.chime([523, 659, 784, 1047]);
        say('HIT ALL FOUR LETTERS', 'A FIVE-YEAR PLAN: X2', 3);
      } else say('HIT THE LETTER ' + 'PLAN'[d], n === 1 ? 'BEGAN A PLAN' : 'CONTINUED THE PLAN', 2);
      break;
    }
    case 'planend': L.plan = [0, 0, 0, 0]; say('TWENTY SECONDS PASSED', 'PLAN DELIVERED IN FULL', 3); break;
    case 'promo':
      if (now - lastPromo < 0.5) break; lastPromo = now; flash.promo = 1; sfx.target();
      if (L.level < 5) {
        L.level++; L.promoAt = age(); add(1000 * L.level); sfx.chime([440, 554, 659]);
        say('HIT A WALL', 'PROMOTED: ' + TITLES_D[L.level], 3);
      } else { L.peer++; add(500); say('HIT THE SAME WALL', 'DECLINED A PEERAGE', 2); }
      break;
    case 'hole':
      flash.hole = 1; sfx.hole();
      if (!L.met) { L.met = true; L.metAt = age(); add(1000); say('FELL IN A HOLE', 'MET ' + L.partner, 3); }
      else if (L.kids.length < 3) {
        const k = L.kidNames[L.kids.length]; L.kids.push(k); add(2000);
        say('FELL IN THE SAME HOLE', 'HAD ' + k, 3);
        const c = mkBall(HOLE.x, HOLE.y, false); c.held = 2.0; c.hue = [48, 168, 322][L.kids.length - 1]; c.name = k; balls.push(c);
      } else { L.vows++; add(500); say('IN THE HOLE AGAIN', 'RENEWED THEIR VOWS', 2); }
      break;
    case 'kidleft': L.kidsHome++; if (!L.dead) say(d + ' ROLLED AWAY', d + ' LEFT HOME', 2); break;
    case 'peg':
      flash.peg = 1; add(50); sfx.target();
      if (now - lastPeg > 2.5) say('HIT THE TOP', age() < 25 ? 'PEAKED EARLY' : 'REACHED THE TOP', 1);
      lastPeg = now; break;
    case 'nudge': L.nudges++; say('SHOVED THE TABLE', 'USED CONTACTS', 2); break;
    case 'tilt': L.tilt = true; sfx.tilt(); say('TILT', 'UNDER INVESTIGATION', 4); break;
    case 'gap': L.gap = true; sfx.chime([392, 523]); say('DROPPED STRAIGHT OUT', 'TOOK A GAP YEAR', 4); break;
    case 'outlane': say('SLID DOWN THE SIDE', d ? 'BURNED OUT' : 'RESTRUCTURED', 3); break;
    case 'stuck': L.sabb++; say('NOTHING WAS HAPPENING', 'TOOK A SABBATICAL', 2); break;
    case 'sixty': say('FLIPPERS ARE SLOWING', 'SEMI-RETIRED', 3); break;
    case 'hundred': add(10000); sfx.chime([523, 659, 784, 1047, 1319]); say('STILL GOING', 'A TELEGRAM ARRIVED', 3); break;
  }
  dmdDirty = true;
}

// ---------------------------------------------------------------- physics
function hitSeg(b, s) {
  const dx = s.x2 - s.x1, dy = s.y2 - s.y1;
  let t = ((b.x - s.x1) * dx + (b.y - s.y1) * dy) / (dx * dx + dy * dy);
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const cx = s.x1 + dx * t, cy = s.y1 + dy * t;
  let nx = b.x - cx, ny = b.y - cy;
  const d2 = nx * nx + ny * ny;
  if (d2 >= b.r * b.r) return;
  const d = Math.sqrt(d2) || 1e-6; nx /= d; ny /= d;
  b.x = cx + nx * b.r; b.y = cy + ny * b.r;
  const vn = b.vx * nx + b.vy * ny;
  if (vn >= 0) return;
  const e = vn > -60 ? 0 : s.e;
  b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
  const imp = -vn;
  if (imp > 220 && now - lastKnock > 0.05) { lastKnock = now; sfx.knock(imp); }
  if (b.main && imp > 80) L.touched++;
  if (s.kind === 'sling' && imp > 110 && t > 0.1 && t < 0.9) {
    b.vx += nx * 430; b.vy += ny * 430;
    if (b.main) ev('sling', s.i); else { flash.sling[s.i] = 1; sfx.sling(); add(10); }
  } else if (s.kind === 'plan' && imp > 70 && nx > 0.5) {
    let k = -1; for (let i = 0; i < 4; i++) if (Math.abs(b.y - PLAN_Y[i]) < 13) k = i;
    if (k >= 0) { if (b.main) ev('plan', k); else { add(50); sfx.target(); } }
  } else if (s.kind === 'promo' && imp > 90 && nx < -0.5) {
    if (b.main) ev('promo'); else { add(100); sfx.target(); }
  }
}
function hitCircle(b, c, kind, i) {
  let nx = b.x - c.x, ny = b.y - c.y;
  const rr = b.r + c.r, d2 = nx * nx + ny * ny;
  if (d2 >= rr * rr) return;
  const d = Math.sqrt(d2) || 1e-6; nx /= d; ny /= d;
  b.x = c.x + nx * rr; b.y = c.y + ny * rr;
  const vn = b.vx * nx + b.vy * ny;
  if (vn >= 0) return;
  if (kind === 'peg') { b.vx -= vn * nx; b.vy -= vn * ny; if (vn < -150) { b.vx *= 0.3; b.vy *= 0.3; } }
  else { b.vx -= 1.5 * vn * nx; b.vy -= 1.5 * vn * ny; }
  if (b.main && vn < -80) L.touched++;
  if (kind === 'bump' && vn < -40) {
    b.vx += nx * 360; b.vy += ny * 360;
    if (b.main) ev('bump', i); else { flash.bump[i] = 1; sfx.bump(i); add(100); }
  } else if (kind === 'peg' && vn < -150) { if (b.main) ev('peg'); }
}
function hitFlipper(b, f) {
  const ex = Math.cos(f.a), ey = Math.sin(f.a);
  let t = (b.x - f.px) * ex + (b.y - f.py) * ey;
  t = t < 0 ? 0 : t > f.L ? f.L : t;
  const cx = f.px + ex * t, cy = f.py + ey * t;
  let nx = b.x - cx, ny = b.y - cy;
  const rr = b.r + FR, d2 = nx * nx + ny * ny;
  if (d2 >= rr * rr) return;
  const d = Math.sqrt(d2) || 1e-6; nx /= d; ny /= d;
  b.x = cx + nx * rr; b.y = cy + ny * rr;
  const svx = -f.w * (cy - f.py), svy = f.w * (cx - f.px);
  const vn = (b.vx - svx) * nx + (b.vy - svy) * ny;
  if (vn >= 0) return;
  const e = vn > -60 ? 0 : 0.3;
  b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
  if (b.main && vn < -300) L.touched++;
}
function zone(b, k, inside, fn) { if (inside) { if (!b.z[k]) { b.z[k] = 1; fn(); } } else b.z[k] = 0; }

function step(h) {
  const pw = power();
  for (const f of flips) {
    const active = f.on && !L.tilt && !L.dead;
    const tgt = active ? f.up : f.rest, sp = (active ? 30 * pw : 14) * h, dd = tgt - f.a;
    const mv = Math.abs(dd) <= sp ? dd : Math.sign(dd) * sp;
    f.a += mv; f.w = mv / h;
  }
  for (let bi = balls.length - 1; bi >= 0; bi--) {
    const b = balls[bi];
    if (b.held > 0) {
      b.held -= h;
      if (b.held <= 0) { b.vx = -rnd(240, 380); b.vy = rnd(20, 120); b.x = HOLE.x - 4; b.z.hole = 1; b.holeCool = 0.8; sfx.pop(); }
      continue;
    }
    if (b.holeCool > 0) b.holeCool -= h;
    const py = b.y;
    b.vy += G * h;
    b.vx *= 1 - 0.06 * h; b.vy *= 1 - 0.06 * h;
    const sp2 = b.vx * b.vx + b.vy * b.vy;
    if (sp2 > MAXV * MAXV) { const k = MAXV / Math.sqrt(sp2); b.vx *= k; b.vy *= k; }
    b.x += b.vx * h; b.y += b.vy * h;
    // the arch
    if (b.y < 200) {
      const dx = b.x - 200, dy = b.y - 200, d = Math.sqrt(dx * dx + dy * dy), lim = 196 - b.r;
      if (d > lim) {
        const nx = -dx / d, ny = -dy / d;
        b.x = 200 - nx * lim; b.y = 200 - ny * lim;
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) { const e = vn > -80 ? 0 : 0.2; b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; }
      }
    }
    for (let i = 0; i < segs.length; i++) { const s = segs[i]; if (s.gate && !b.inPlay) continue; hitSeg(b, s); }
    for (let i = 0; i < 3; i++) hitCircle(b, BUMP[i], 'bump', i);
    hitCircle(b, PEG, 'peg', 0);
    hitFlipper(b, flips[0]); hitFlipper(b, flips[1]);

    // sensors
    if (!b.inPlay && b.x < 358) { b.inPlay = true; if (b.main) ev('launch'); b.launched = false; }
    if (b.main && b.launched && !b.inPlay && b.y > 735 && Math.abs(b.vy) < 30) { b.launched = false; ev('weak'); }
    for (let i = 0; i < 3; i++) zone(b, 'l' + i, b.y > 108 && b.y < 132 && b.x > 132 + 36 * i && b.x < 168 + 36 * i, () => { if (b.main) ev('lane', i); else add(100); });
    zone(b, 'orb', b.x < 37 && b.y > 285 && b.y < 320 && b.vy < -150, () => { if (b.main) ev('orbit'); else add(200); });
    if (b.x < 52 && (py - 425) * (b.y - 425) < 0) {
      if (spinV < 4 && b.main) ev('spin');
      spinV = Math.min(60, spinV + Math.abs(b.vy) / 45) * (b.vy < 0 ? 1 : 1);
    }
    zone(b, 'oL', b.x < 36 && b.y > 645 && b.y < 680, () => { b.out = 'l'; if (b.main) ev('outlane', 0); });
    zone(b, 'oR', b.x > 336 && b.x < 368 && b.y > 645 && b.y < 680, () => { b.out = 'r'; if (b.main) ev('outlane', 1); });
    // the hole
    {
      const dx = b.x - HOLE.x, dy = b.y - HOLE.y;
      if (dx * dx + dy * dy < 150 && !(b.holeCool > 0) && b.inPlay) {
        b.x = HOLE.x; b.y = HOLE.y; b.vx = b.vy = 0; b.held = b.main ? 1.5 : 0.8;
        if (b.main) ev('hole'); else { add(100); sfx.hole(); }
      }
    }
    // nothing happening
    if (b.inPlay && sp2 < 100) { b.still += h; if (b.still > 2.5) { b.still = 0; b.vx = rnd(-220, 220); b.vy = -rnd(280, 420); if (b.main) ev('stuck'); } } else b.still = 0;
    // lost
    if (b.y > 778) {
      if (b.main) {
        if (!L.gap && L.t < 7 && !L.tilt) {
          ev('gap'); b.x = 382; b.y = 739; b.vx = b.vy = 0; b.inPlay = false; b.out = ''; b.z = {};
        } else { balls.splice(bi, 1); die(b.out || 'c'); }
      } else { balls.splice(bi, 1); ev('kidleft', b.name); }
    }
  }
  // balls against each other
  for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
    const a = balls[i], b = balls[j]; if (a.held > 0 || b.held > 0) continue;
    let nx = b.x - a.x, ny = b.y - a.y; const rr = a.r + b.r, d2 = nx * nx + ny * ny;
    if (d2 >= rr * rr) continue;
    const d = Math.sqrt(d2) || 1e-6; nx /= d; ny /= d;
    const ov = (rr - d) / 2; a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov;
    const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (vn < 0) { a.vx += vn * nx * 0.95; a.vy += vn * ny * 0.95; b.vx -= vn * nx * 0.95; b.vy -= vn * ny * 0.95; }
  }
}

function update(dt) {
  const m = mainBall();
  if (!L.dead && m && m.inPlay) {
    const a0 = age();
    L.t += dt;
    if (L.planT > 0) { L.planT -= dt; if (L.planT <= 0) { L.planT = 0; ev('planend'); } dmdDirty = true; }
    if (age() !== a0) dmdDirty = true;
    if (!L.told60 && age() >= 60) { L.told60 = true; ev('sixty'); }
    if (!L.told100 && age() >= 100) { L.told100 = true; ev('hundred'); }
  }
  // the plunger
  const can = !L.dead && inLane(m);
  if (charging && !can) { charging = false; charge = 0; }
  if (!charging && can && held.size) charging = true;
  if (charging) charge = Math.min(1, charge + dt / 0.9);
  // spinner
  if (spinV > 0.3) {
    spinA += spinV * dt; spinAcc += spinV * dt;
    while (spinAcc > Math.PI * 2) { spinAcc -= Math.PI * 2; if (!L.dead) { L.spins++; add(20); sfx.tick(); dmdDirty = true; } }
    spinV *= Math.pow(0.35, dt);
  }
  for (const k of ['bump', 'sling', 'lane']) for (let i = 0; i < flash[k].length; i++) flash[k][i] = Math.max(0, flash[k][i] - dt * 3.5);
  flash.promo = Math.max(0, flash.promo - dt * 3); flash.hole = Math.max(0, flash.hole - dt * 1.2); flash.peg = Math.max(0, flash.peg - dt * 4);
  if (L.tiltHeat > 0) L.tiltHeat = Math.max(0, L.tiltHeat - dt / 3.5);
  shove = Math.max(0, shove - dt * 6);
}

function launch() {
  const m = mainBall();
  if (!m || !inLane(m) || L.dead) { charge = 0; return; }
  m.vy = -(1010 + 680 * charge) * rnd(0.975, 1.025);
  m.launched = true;
  sfx.launch(charge);
  charge = 0;
}
function nudge(dir) {
  if (L.dead || L.tilt) return;
  const m = mainBall(); if (!m || !m.inPlay) return;
  for (const b of balls) if (b.inPlay && b.held <= 0) { b.vx += dir * rnd(50, 110); b.vy -= rnd(110, 170); }
  shove = RM ? 0 : 1; shoveX = dir; sfx.shove();
  L.tiltHeat += 1;
  ev('nudge');
  if (L.tiltHeat > 2.6) ev('tilt');
}

// ---------------------------------------------------------------- the write-up
const list = (a) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const num = (n) => n <= 12 ? NUM[n] : String(n);
const times = (n) => n === 1 ? 'once' : n === 2 ? 'twice' : num(n) + ' times';
function obituary() {
  const S = L.sur, a = age(), ps = [];
  const cause = L.cause === 'l' ? 'down the left-hand side, following a restructuring' : L.cause === 'r' ? 'down the right-hand side, of overwork' : 'peacefully, between the flippers';
  const verdict = a < 24 ? 'had by then done everything on the list' : a < 45 ? 'never left a thing to chance' : a < 80 ? 'knew from the first where all of it was going' : 'saw every bounce of it coming';
  let p = `${L.first} ${S}, who has died aged ${a}, ${cause}, ${verdict}.`;
  if (L.gap) p += ' A gap year came first, taken at eighteen and described ever after as essential.';
  if (L.voc === null) p += ` ${S} saw early that to specialise was a trap, and declined to.`;
  else {
    const v0 = L.vocN ? null : L.vocs[L.voc];
    if (v0) p += ` At ${L.vocAt}, after long reflection, ${S} elected to read ${v0}.`;
    else p += ` At ${L.vocAt}, after long reflection, ${S} elected a course of study, and at ${L.vocLastAt} came the considered decision to retrain in ${L.vocs[L.voc]}${L.vocN > 1 ? ', the ' + ['', '', 'second', 'third', 'fourth', 'fifth'][Math.min(5, L.vocN)] + ' such decision' : ''}.`;
  }
  ps.push(p);

  const sec = L.sectors.map((s, i) => ({ s, n: L.bump[i] })).filter((x) => x.n).sort((x, y) => y.n - x.n);
  const posts = L.bump[0] + L.bump[1] + L.bump[2];
  p = '';
  if (!sec.length) p += `${S} turned down every offer of employment, on principle.`;
  else {
    p += `A career in ${sec[0].s} had been the intention from the start`;
    if (sec.length > 1) p += `, and spells in ${list(sec.slice(1).map((x) => x.s))} were arranged to round it out`;
    p += ` (${num(posts)} post${posts > 1 ? 's' : ''} in all, none of them accidental).`;
  }
  if (L.level) p += ` ${S} rose, exactly on schedule, to ${TITLES[L.level]}${sec.length ? ' of ' + sec[0].s : ''} at ${L.promoAt}${L.peer ? ', and declined a peerage ' + times(L.peer) : ''}.`;
  if (L.slings) p += ` ${L.slings === 1 ? 'One strategic pivot' : L.slings > 12 ? 'Some ' + L.slings + ' strategic pivots' : num(L.slings).replace(/^./, (c) => c.toUpperCase()) + ' strategic pivots'} followed, ${L.slings === 1 ? '' : 'each '}at a moment of ${S}'s own choosing.`;
  if (L.sabb) p += ` There ${L.sabb === 1 ? 'was a sabbatical' : 'were ' + num(L.sabb) + ' sabbaticals'}, long planned.`;
  ps.push(p);

  p = '';
  if (L.abroad) p += `At ${L.abroadAt} ${S} selected ${L.city}, entirely on its merits${L.abroad > 1 ? ', and went back ' + times(L.abroad - 1) + ' to be sure' : ''}. `;
  if (L.spins >= 3) p += `A tireless networker, ${S} went round ${fmt(L.spins)} times. `;
  const got = 'PLAN'.split('').filter((c, i) => L.plan[i]);
  if (L.planDone) p += `At ${L.planAt} ${S} drew up a five-year plan and kept to it for the full twenty seconds${L.planDone > 1 ? '; there were ' + num(L.planDone) + ' such plans' : ''}. `;
  else if (got.length) p += `A five-year plan, of which the letter${got.length > 1 ? 's' : ''} ${list(got)} ${got.length > 1 ? 'were' : 'was'} completed, guided everything. `;
  if (L.nudges) p += `${S} was not above leaning on the table, or, in ${S}'s phrase, using contacts. `;
  if (L.tilt) p += `An investigation followed, which ${S} always maintained was part of it. `;
  if (p) ps.push(p.trim());

  p = '';
  if (L.met) {
    p += `At ${L.metAt}, having weighed the alternatives, ${S} chose ${L.partner}, whom ${S} met at ${L.place}.`;
    if (L.kids.length) p += ` They decided on ${num(L.kids.length)} ${L.kids.length > 1 ? 'children' : 'child'}, ${list(L.kids)}${L.kids.length > 1 ? ', spaced with care' : ''}.`;
    if (L.vows) p += ` They renewed their vows ${times(L.vows)}.`;
  }
  if (a >= 100) p += ' The telegram was expected.';
  p += ` ${S} leaves ${fmt(L.score)} points`;
  if (L.met) {
    p += `, and is survived by ${L.partner}`;
    if (L.kids.length) p += ` and by ${list(L.kids)}, whose scores are included above`;
  }
  p += '.';
  ps.push(p.trim());
  const sec2 = Math.round(L.t), mm = Math.floor(sec2 / 60), ss = sec2 % 60;
  const dur = (mm ? mm + ' min ' : '') + ss + ' s';
  return { ps, ball: `The ball was in play for ${dur} and touched ${fmt(L.touched)} things. Asked what it would have done differently, it said nothing.` };
}
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
function showClip() {
  const o = obituary();
  clip.textContent = '';
  clip.append(el('div', 'kick', 'Obituaries'), el('h1', '', L.first + ' ' + L.sur), el('p', 'dek', `${age() < 30 ? 'Planner' : L.level >= 4 ? 'Leader and planner' : 'Strategist'}, ${fmt(L.score)} points`));
  o.ps.forEach((t, i) => clip.append(el('p', i ? '' : 'first', t)));
  clip.append(el('p', 'ball', o.ball));
  const prev = store.lives.slice(-5, -1).reverse();
  if (prev.length) {
    const also = el('p', 'also'); also.append(el('b', '', 'Also from this table'));
    also.append(document.createTextNode(prev.map((x) => `${x.name}, ${x.age}, ${fmt(x.score)}`).join('; ') + '.'));
    clip.append(also);
  }
  const btn = el('button', '', 'Births: a ball, to the plunger lane');
  btn.type = 'button';
  btn.addEventListener('click', () => { audio(); if (L.dead) newLife(); });
  clip.append(btn);
  clip.hidden = false; clip.classList.remove('old'); clip.scrollTop = 0;
  placeSide();
  requestAnimationFrame(() => clip.classList.add('in'));
  live.textContent = o.ps.join(' ');
}
function hideClip() { clip.classList.remove('in'); clip.hidden = true; }
function die(cause) {
  L.dead = true; L.deadAt = now; L.cause = cause;
  for (const f of flips) f.on = false;
  held.clear(); charging = false; charge = 0;
  msg = null;
  if (cause === 'c') say('WENT DOWN THE MIDDLE', 'DIED PEACEFULLY', 5);
  else say('WENT DOWN THE SIDE', cause === 'l' ? 'A RESTRUCTURING' : 'OVERWORK', 5);
  sfx.drain();
  store.n++;
  store.lives.push({ name: L.first + ' ' + L.sur, age: age(), score: L.score });
  if (store.lives.length > 8) store.lives.shift();
  if (!store.best || L.score > store.best.score) store.best = { name: L.sur, score: L.score };
  save();
  const mine = L;
  setTimeout(() => { if (L === mine) { showClip(); hintAt = now; } }, 1300);
}

// ---------------------------------------------------------------- drawing
let K = 1, staticCv = document.createElement('canvas'), sideRoom = 0;
const LABEL = (px) => `italic 800 ${px}px "Arial Rounded MT Bold", "Trebuchet MS", "Segoe UI", sans-serif`;
function fieldPath(c) { c.beginPath(); c.moveTo(4, 762); c.lineTo(4, 200); c.arc(200, 200, 196, Math.PI, 0); c.lineTo(396, 762); c.closePath(); }
function prng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function txt(c, s, x, y, px, col, rot, sp) {
  c.save(); c.translate(x, y); if (rot) c.rotate(rot);
  c.font = LABEL(px); c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle';
  if (sp) { try { c.letterSpacing = sp + 'px'; } catch (e) {} }
  c.fillText(s, 0, 0); c.restore();
}
function paintStatic() {
  staticCv.width = tbl.width; staticCv.height = tbl.height;
  const c = staticCv.getContext('2d');
  c.setTransform(K, 0, 0, K, 0, 0);
  c.fillStyle = '#0b0812'; c.fillRect(0, 0, W, H);
  c.save(); fieldPath(c); c.clip();
  c.fillStyle = '#2338c9'; c.fillRect(0, 0, W, H);
  // rays from between the flippers
  for (let i = 0; i < 26; i += 2) {
    const a0 = Math.PI + i * Math.PI / 26, a1 = a0 + Math.PI / 26;
    c.beginPath(); c.moveTo(186, 735); c.lineTo(186 + Math.cos(a0) * 900, 735 + Math.sin(a0) * 900); c.lineTo(186 + Math.cos(a1) * 900, 735 + Math.sin(a1) * 900); c.closePath();
    c.fillStyle = '#2f49e6'; c.fill();
  }
  // the sun the rays come from, and a pink moon behind the bumpers
  c.fillStyle = '#ff7a1a'; c.beginPath(); c.arc(186, 735, 118, 0, 7); c.fill();
  c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(186, 735, 84, 0, 7); c.fill();
  c.fillStyle = '#ff3d7f'; c.beginPath(); c.arc(186, 236, 92, 0, 7); c.fill();
  c.fillStyle = '#e0245e'; c.beginPath(); c.arc(186, 236, 70, 0, 7); c.fill();
  // stars
  const r = prng(48);
  c.fillStyle = '#fff6d6';
  for (let i = 0; i < 46; i++) {
    const x = 12 + r() * 350, y = 30 + r() * 520, s = 1.2 + r() * 2.6;
    c.beginPath();
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, q = k % 2 ? s * 0.38 : s; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    c.closePath(); c.fill();
  }
  // plunger lane
  c.fillStyle = '#131b5e'; c.fillRect(368, 150, 30, 620);
  // aprons
  c.fillStyle = '#e0245e';
  c.beginPath(); c.moveTo(4, 690); c.lineTo(130, 762); c.lineTo(4, 762); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(368, 690); c.lineTo(242, 762); c.lineTo(368, 762); c.closePath(); c.fill();
  // slingshot bodies
  c.fillStyle = '#ffd23f';
  c.beginPath(); c.moveTo(64, 555); c.lineTo(64, 622); c.lineTo(104, 650); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(308, 555); c.lineTo(308, 622); c.lineTo(268, 650); c.closePath(); c.fill();
  // the hole
  c.fillStyle = '#131b5e'; c.beginPath(); c.moveTo(368, 236); c.lineTo(316, 250); c.lineTo(324, 292); c.lineTo(368, 284); c.closePath(); c.fill();
  c.fillStyle = '#05030a'; c.beginPath(); c.arc(HOLE.x, HOLE.y + 1, 10, 0, 7); c.fill();
  // lettering painted on the field
  for (let i = 0; i < 3; i++) txt(c, L.vocs[i].toUpperCase(), 150 + 36 * i, 151, 7.5, '#fff6d6');
  txt(c, 'ABROAD', 20.5, 345, 8, '#fff6d6', -Math.PI / 2, 1.5);
  txt(c, 'REDUNDANCY', 19, 618, 6.5, '#fff6d6', -Math.PI / 2, 0.5);
  txt(c, 'BURNOUT', 353, 612, 6.5, '#fff6d6', Math.PI / 2, 0.5);
  txt(c, 'SOMEONE', 285, 262, 7.5, '#fff6d6', -0.26);
  txt(c, 'PROMOTION', 300, 440, 7.5, '#fff6d6', -0.78);
  // the name of the table, across the middle of it
  for (const [dx, dy, col] of [[2.5, 2.5, '#15102a'], [0, 0, '#fff6d6']]) {
    txt(c, 'It was always', 166 + dx, 404 + dy, 19, col, -0.1);
    txt(c, 'THE PLAN', 170 + dx, 437 + dy, 33, col === '#fff6d6' ? '#ffd23f' : col, -0.1);
  }
  for (let i = 0; i < 9; i++) { const p = decade(i); txt(c, String(20 + i * 10), p.x, p.y + 10, 6, '#15102a'); }
  // walls
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const pass of [0, 1]) {
    for (const s of segs) {
      if (s.gate || s.kind === 'promo') continue;
      c.beginPath(); c.moveTo(s.x1, s.y1); c.lineTo(s.x2, s.y2);
      if (pass === 0) { c.strokeStyle = '#15102a'; c.lineWidth = 6.5; }
      else { c.strokeStyle = s.kind === 'sling' ? '#ff4b3a' : '#fff6d6'; c.lineWidth = s.kind === 'sling' ? 4 : 3.5; }
      c.stroke();
    }
  }
  c.restore();
  // the arch rail
  c.strokeStyle = '#15102a'; c.lineWidth = 8; fieldPath(c); c.stroke();
  c.strokeStyle = '#c9cfdd'; c.lineWidth = 4; c.beginPath(); c.moveTo(4, 762); c.lineTo(4, 200); c.arc(200, 200, 196, Math.PI, 0); c.lineTo(396, 762); c.stroke();
  staticDirty = false;
}
const decade = (i) => { const u = i / 8; return { x: 104 + u * 164, y: 538 - Math.sin(u * Math.PI) * 26 }; };
function lamp(c, x, y, r, col, on, shape) {
  c.beginPath();
  if (shape === 'tri') { c.moveTo(x + r * 1.2, y - r * 1.2); c.lineTo(x - r * 0.9, y - r * 0.5); c.lineTo(x + r * 0.5, y + r * 0.9); c.closePath(); }
  else c.arc(x, y, r, 0, 7);
  c.fillStyle = '#15102a'; c.fill();
  c.globalAlpha = on ? 1 : 0.36; c.fillStyle = col;
  c.beginPath();
  if (shape === 'tri') { c.moveTo(x + r * 0.9, y - r * 0.9); c.lineTo(x - r * 0.55, y - r * 0.3); c.lineTo(x + r * 0.3, y + r * 0.55); c.closePath(); }
  else c.arc(x, y, r - 1.2, 0, 7);
  c.fill(); c.globalAlpha = 1;
  if (on > 0) { c.globalAlpha = 0.28 * Math.min(1, on); c.beginPath(); c.arc(x, y, r * 2.1, 0, 7); c.fill(); c.globalAlpha = 1; }
}
function drawTable() {
  if (staticDirty) paintStatic();
  const c = tc, a = 18 + L.t / 2.4, slow = 0.5 + 0.5 * Math.sin(now * 2.2);
  c.setTransform(1, 0, 0, 1, 0, 0);
  const sx = shove * shove * shoveX * 3 * K, sy = -shove * shove * 4 * K;
  if (shove > 0) { c.fillStyle = '#0b0812'; c.fillRect(0, 0, tbl.width, tbl.height); }
  c.drawImage(staticCv, sx, sy);
  c.setTransform(K, 0, 0, K, sx, sy);
  // lamps
  for (let i = 0; i < 3; i++) lamp(c, 150 + 36 * i, 120, 6, '#ffd23f', L.voc === i ? 1 : flash.lane[i]);
  for (let i = 0; i < 9; i++) { const p = decade(i); lamp(c, p.x, p.y, 5, i < 5 ? '#19d3c5' : i < 8 ? '#ffd23f' : '#ff4b3a', L.started && a >= 20 + i * 10 ? 1 : 0); }
  for (let i = 0; i < 5; i++) lamp(c, 252 + i * 20, 468 - i * 20, 6, '#ff7a1a', L.level > i ? 1 : 0, 'tri');
  lamp(c, 306, 284, 6, '#ff3d7f', flash.hole > 0 ? 1 : (L.met ? slow * 0.8 : 0.5), 'tri');
  lamp(c, 20.5, 280, 6, '#19d3c5', L.abroad ? 1 : 0);
  lamp(c, 186, 486, 11, '#ff3d7f', L.planT > 0 ? 0.6 + slow * 0.4 : 0);
  txt(c, 'x2', 186, 486, 10, '#15102a');
  lamp(c, 186, 742, 7, '#19d3c5', L.started && !L.gap && L.t < 7 ? 1 : 0);
  // P L A N
  for (let i = 0; i < 4; i++) {
    const on = L.planT > 0 ? slow : L.plan[i];
    c.fillStyle = '#15102a'; c.fillRect(38, PLAN_Y[i] - 12, 7, 24);
    c.fillStyle = on ? '#ffd23f' : '#8a7a3a'; c.fillRect(39.5, PLAN_Y[i] - 10.5, 4, 21);
    lamp(c, 58, PLAN_Y[i], 7.5, '#ffd23f', on ? Math.max(0.5, on) : 0);
    txt(c, 'PLAN'[i], 58, PLAN_Y[i] + 0.5, 8.5, '#15102a');
  }
  // promotion target
  c.fillStyle = '#15102a'; c.fillRect(359, 338, 8, 50);
  c.fillStyle = flash.promo > 0 ? '#fff6d6' : '#ff7a1a'; c.fillRect(360.5, 340, 4, 46);
  // gate
  c.strokeStyle = '#c9cfdd'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(GATE.x1, GATE.y1); c.lineTo(GATE.x2, GATE.y2); c.stroke();
  // spinner
  { const hgt = Math.abs(Math.cos(spinA)) * 11 + 1.5; c.fillStyle = '#15102a'; c.fillRect(5, 425 - hgt / 2 - 1, 31, hgt + 2); c.fillStyle = Math.cos(spinA) > 0 ? '#ff3d7f' : '#fff6d6'; c.fillRect(6, 425 - hgt / 2, 29, hgt); }
  // sling flashes
  for (let i = 0; i < 2; i++) if (flash.sling[i] > 0) { const s = SLING[i]; c.globalAlpha = flash.sling[i]; c.strokeStyle = '#fff6d6'; c.lineWidth = 5; c.beginPath(); c.moveTo(s.x1, s.y1); c.lineTo(s.x2, s.y2); c.stroke(); c.globalAlpha = 1; }
  // peg
  c.fillStyle = '#15102a'; c.beginPath(); c.arc(PEG.x, PEG.y, PEG.r + 1.5, 0, 7); c.fill();
  c.fillStyle = flash.peg > 0 ? '#fff6d6' : '#ff4b3a'; c.beginPath(); c.arc(PEG.x, PEG.y, PEG.r - 0.5, 0, 7); c.fill();
  // bumpers
  for (let i = 0; i < 3; i++) {
    const b = BUMP[i], f = flash.bump[i], rr = b.r + f * 2.5;
    c.fillStyle = '#15102a'; c.beginPath(); c.arc(b.x, b.y, rr + 2, 0, 7); c.fill();
    c.fillStyle = '#fff6d6'; c.beginPath(); c.arc(b.x, b.y, rr, 0, 7); c.fill();
    c.fillStyle = f > 0.05 ? '#ffe98a' : ['#ffd23f', '#19d3c5', '#ff7a1a'][i]; c.beginPath(); c.arc(b.x, b.y, rr - 4, 0, 7); c.fill();
    txt(c, L.sectors[i].toUpperCase(), b.x, b.y + 0.5, 6.6, '#15102a');
  }
  // plunger
  { const y = 750 + charge * 16; c.fillStyle = '#c9cfdd'; c.fillRect(379, y, 6, 30); c.fillStyle = '#ff4b3a'; c.fillRect(375, y - 3, 14, 5); }
  // flippers
  const pw = power();
  for (const f of flips) {
    const tx = f.px + Math.cos(f.a) * f.L, ty = f.py + Math.sin(f.a) * f.L;
    c.lineCap = 'round';
    c.strokeStyle = '#15102a'; c.lineWidth = FR * 2 + 3.5; c.beginPath(); c.moveTo(f.px, f.py); c.lineTo(tx, ty); c.stroke();
    c.strokeStyle = '#ff4b3a'; c.lineWidth = FR * 2; c.beginPath(); c.moveTo(f.px, f.py); c.lineTo(tx, ty); c.stroke();
    c.strokeStyle = pw < 1 ? `rgb(${255 - (1 - pw) * 120 | 0},${246 - (1 - pw) * 120 | 0},${214 - (1 - pw) * 60 | 0})` : '#fff6d6';
    c.lineWidth = FR * 2 - 5; c.beginPath(); c.moveTo(f.px, f.py); c.lineTo(tx, ty); c.stroke();
    c.fillStyle = '#15102a'; c.beginPath(); c.arc(f.px, f.py, 2.6, 0, 7); c.fill();
  }
  // balls
  for (const b of balls) {
    if (b.held > 0 && b.main) continue;
    if (b.held > 0.5) continue;
    c.fillStyle = 'rgba(10,6,30,.35)'; c.beginPath(); c.arc(b.x + 2, b.y + 3, b.r, 0, 7); c.fill();
    const g = c.createRadialGradient(b.x - b.r * 0.4, b.y - b.r * 0.45, 0.5, b.x, b.y, b.r);
    if (b.main) { g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#c9cfdd'); g.addColorStop(1, '#4a4f66'); }
    else { g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, `hsl(${b.hue} 95% 62%)`); g.addColorStop(1, `hsl(${b.hue} 80% 30%)`); }
    c.fillStyle = g; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fill();
  }
  // the lights go down a little, late on
  if (a > 70 || L.dead) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = `rgba(11,8,18,${L.dead ? Math.min(0.55, 0.15 + (now - L.deadAt) * 0.3) : Math.min(0.3, (a - 70) * 0.01)})`;
    c.fillRect(0, 0, tbl.width, tbl.height);
  }
  if (L.tilt && !L.dead) { c.setTransform(K, 0, 0, K, 0, 0); txt(c, 'TILT', 186, 610, 30, '#fff6d6'); }
}

// ---------------------------------------------------------------- layout
let cabW = 400;
function resize() {
  const vw = innerWidth, vh = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
  const dH = W * (DR + 2) / (DC + 2);
  const s = Math.min(vw / W, vh / (H + dH));
  cabW = Math.floor(W * s);
  const pitchCss = cabW / (DC + 2);
  dmdPitch = Math.max(1, Math.round(pitchCss * dpr));
  dmd.width = dmdPitch * (DC + 2); dmd.height = dmdPitch * (DR + 2);
  dmd.style.width = cabW + 'px'; dmd.style.height = (cabW * (DR + 2) / (DC + 2)) + 'px';
  const th = Math.floor(vh - cabW * (DR + 2) / (DC + 2));
  const tH = Math.min(th, Math.round(cabW * H / W));
  tbl.width = Math.round(cabW * dpr); tbl.height = Math.round(tH * dpr);
  tbl.style.width = cabW + 'px'; tbl.style.height = tH + 'px';
  K = tbl.width / W;
  dmdOff = null; staticDirty = dmdDirty = true;
  sideRoom = (vw - cabW) / 2;
  card.hidden = sideRoom < 250 || vh < 520;
  if (!card.hidden) card.style.left = Math.max(16, sideRoom - 250) + 'px';
  placeSide();
}
function placeSide() {
  const side = sideRoom >= 370;
  clip.classList.toggle('side', side);
  clip.style.right = side ? Math.max(16, sideRoom - 360) + 'px' : '';
  if (!side && !L.dead) hideClip();
}

// ---------------------------------------------------------------- input
function press(id, side) {
  audio();
  if (L.dead) { if (now - L.deadAt > 1.6) newLife(); return; }
  held.add(id);
  if (side === 0 || side === 1) { if (!flips[side].on && !L.tilt) sfx.flip(); flips[side].on = true; }
  if (inLane(mainBall())) charging = true;
}
function release(id, side) {
  if (!held.has(id)) return;
  held.delete(id);
  if (side === 0 || side === 1) {
    let other = false;
    for (const h of held) if (sideOf.get(h) === side) other = true;
    if (!other) { if (flips[side].on) sfx.flop(); flips[side].on = false; }
  }
  if (charging && held.size === 0) { charging = false; launch(); }
}
const sideOf = new Map(), ptr = new Map();
addEventListener('pointerdown', (e) => {
  if (e.target.closest && e.target.closest('prev-iteration, #clip, #card')) return;
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  inputKind = e.pointerType === 'mouse' ? 'key' : 'touch';
  const side = e.clientX < innerWidth / 2 ? 0 : 1, id = 'p' + e.pointerId;
  sideOf.set(id, side); ptr.set(id, { x: e.clientX, y: e.clientY, t: performance.now(), done: false });
  press(id, side);
  e.preventDefault();
}, { passive: false });
addEventListener('pointermove', (e) => {
  const id = 'p' + e.pointerId, p = ptr.get(id);
  if (!p || p.done) return;
  const dt = performance.now() - p.t;
  if (dt < 300 && p.y - e.clientY > 56) { p.done = true; nudge(e.clientX - p.x > 0 ? 1 : -1); }
  else if (dt >= 300) { p.x = e.clientX; p.y = e.clientY; p.t = performance.now(); }
});
const up = (e) => { const id = 'p' + e.pointerId; if (sideOf.has(id)) { release(id, sideOf.get(id)); sideOf.delete(id); ptr.delete(id); } };
addEventListener('pointerup', up); addEventListener('pointercancel', up);
addEventListener('contextmenu', (e) => e.preventDefault());
const KEYS = { KeyZ: 0, ArrowLeft: 0, ShiftLeft: 0, Slash: 1, ArrowRight: 1, ShiftRight: 1, Space: 2, ArrowDown: 2, Enter: 2 };
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.target && e.target.tagName === 'BUTTON' && (e.code === 'Enter' || e.code === 'Space')) return;
  if (e.code === 'KeyM') { muted = !muted; return; }
  if (e.code === 'ArrowUp' || e.code === 'KeyN') { e.preventDefault(); if (!e.repeat) { inputKind = 'key'; audio(); nudge(Math.random() < 0.5 ? -1 : 1); } return; }
  const s = KEYS[e.code]; if (s === undefined) return;
  e.preventDefault(); if (e.repeat) return;
  inputKind = 'key';
  const id = 'k' + e.code; sideOf.set(id, s); press(id, s);
});
addEventListener('keyup', (e) => { const id = 'k' + e.code; if (sideOf.has(id)) { release(id, sideOf.get(id)); sideOf.delete(id); } });
addEventListener('blur', () => { for (const id of Array.from(held)) release(id, sideOf.get(id)); sideOf.clear(); ptr.clear(); charging = false; charge = 0; });
addEventListener('resize', resize);

// ---------------------------------------------------------------- go
let last = performance.now(), acc = 0;
function frame(t) {
  const dt = Math.min(0.05, Math.max(0, (t - last) / 1000)); last = t; now += dt;
  acc += dt; const h = 1 / 600; let n = 0;
  while (acc >= h && n < 36) { step(h); acc -= h; n++; }
  if (n === 36) acc = 0;
  update(dt);
  drawTable();
  renderDMD();
  requestAnimationFrame(frame);
}
newLife();
resize();
requestAnimationFrame(frame);
})();
