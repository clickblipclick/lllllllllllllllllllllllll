'use strict';
// I don't mind, you choose.
// Nothing here is data: the service, every film, every actor and the person
// on the sofa are invented. Posters are drawn by code.

const $ = (s) => document.querySelector(s);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];
const hm = (m) => { m = Math.floor(m) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const ord = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const dur = (m) => { m = Math.round(m); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min'; };

// ---------- memory ----------
const KEY = 'l39-sofa';
let mem = { eve: 1, list: [], cont: [], rewatch: 11, without: null };
try { const m = JSON.parse(localStorage.getItem(KEY)); if (m && m.eve) mem = Object.assign(mem, m); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} };

// ---------- the catalogue ----------
const HIM = 'Brace Hollander';
const FIRST = ['Odile', 'Corin', 'Maren', 'Teodor', 'Ines', 'Kasper', 'Liv', 'Anselm', 'Petra', 'Dov', 'Sunniva', 'Rafe', 'Imre', 'Noor', 'Callum', 'Bea'];
const LAST = ['Vasko', 'Thornbury', 'Ekwueme', 'Lindqvist', 'Marchetti', 'Okafor-Hale', 'Drummond', 'Szabo', 'Pell', 'Arkwright', 'Nakamura-Reyes', 'Finch', 'Oyelaran', 'Brandt'];
const OBJ = [['chair', 'La Chaise', 'The Chair'], ['lemon', 'Il Limone', 'The Lemon'], ['bicycle', 'Das Fahrrad', 'The Bicycle'], ['boat', 'B\u00e5ten', 'The Boat'], ['lighthouse', 'Le Phare', 'The Lighthouse'], ['dog', 'El Perro', 'The Dog'], ['kettle', 'La Bouilloire', 'The Kettle'], ['ladder', 'La Scala', 'The Ladder'], ['egg', "L'\u0152uf", 'The Egg'], ['key', 'Der Schl\u00fcssel', 'The Key']];
const G = {
  drama: { run: [102, 158], font: 'Didot,"Bodoni MT","Playfair Display",Georgia,serif', tags: { sad: .8 },
    t: ['The Weight of Water in August', 'What the Orchard Knew', 'A Lesser Mercy', 'Saltings', 'Mothers, Mostly', 'The Long Field', 'Everything After Margaret', 'The Year of Leaving', 'Small Rains', 'His Father\u2019s Boat', 'Still, the Light', 'An Inheritance of Winters', 'Later, at the Hospital', 'The Quiet Daughters'],
    s: ['A widowed lighthouse inspector returns to the town that raised her. Nothing is said. Everything is felt.', 'Three siblings, one house, and the summer nobody mentions.', 'A marriage, told backwards, in real time.', 'He has six months, a shed and a son who will not ring.'],
    line: '\u2014 You never asked.  \u2014 You never said.', ask: 'is she the one from the thing.' },
  thriller: { run: [96, 138], font: 'Impact,"Arial Narrow","Helvetica Neue Condensed Bold",sans-serif', tags: { violent: .6, him: .25 },
    t: ['The Halvorsen Ledger', 'No Exit Wound', 'Cold Harbour Road', 'The Ninth Witness', 'Margin of Terror', 'The Quiet Accountant', 'Alibi for a Tuesday', 'Blind Corner', 'The Kessler Variation', 'What the Lake Gave Back', 'Signal Loss', 'A Clean Room', 'Thirteen Floors Down', 'The Second Passport'],
    s: ['An auditor finds a number that should not exist. Now someone wants it back.', 'She has one night to prove she was never there.', 'He retired. They did not.', 'Everyone on the ferry is lying, including the ferry.'],
    line: '\u2014 Who else has seen this file?', ask: 'wait, who\u2019s he. is he the brother.' },
  romcom: { run: [88, 112], font: '"Snell Roundhand","Brush Script MT","Segoe Script",cursive', tags: { silly: .85, him: .08 },
    t: ['Love, Eventually', 'The Plus One Clause', 'Maybe Thursday', 'Accidentally Engaged in Lisbon', 'Table for Ex', 'Save the Dates', 'My Best Friend\u2019s Florist', 'Swipe Right, Turn Left', 'The Mistletoe Protocol', 'Seating Plan', 'Fake Dating My Landlord', 'You Again, Again', 'Two Vans, One Heart', 'Notice Period'],
    s: ['She hates weddings. He is one, sort of.', 'Two rival florists. One van.', 'They agreed it meant nothing, in writing.', 'A big-city lawyer inherits a small-town problem with nice arms.'],
    line: '\u2014 I\u2019m not looking for anything right now.  \u2014 Me neither. Obviously.', ask: 'they end up together. you can tell.' },
  horror: { run: [84, 118], font: 'Georgia,"Times New Roman",serif', tags: { scary: 1, violent: .4 },
    t: ['The Lodger Below', 'It Lives in the Airing Cupboard', 'Don\u2019t Answer It', 'Hollow House', 'The Thinning', 'What Nana Saw', 'Night Feed', 'The Guest Room', 'Marrow', 'Under the Stairs Again', 'The Babysitter Is Already Here', 'Damp', 'Number 13b', 'The Long Hallway'],
    s: ['The family were told about the noises. They were not told about the quiet.', 'It only wants to come in.', 'The previous owners left everything. Everything.', 'Based on something somebody\u2019s cousin swears happened.'],
    line: '\u2014 Did you leave the landing light on?', ask: 'no. no no no.' },
  scifi: { run: [112, 171], font: '"Eurostile","Century Gothic",Futura,"Avenir Next",sans-serif', tags: { sequel: 0, sad: .2 },
    t: ['Kepler Station: Part II', 'The Last Signal', 'Beyond Aphelion', 'Orbit of Sorrows', 'Epsilon Protocol', 'The Long Sleep to Tau', 'Gravity Debt', 'Colony Ship Perseverance: Part III', 'Null Horizon', 'The Memory Tax', 'After Earthrise', 'Slow Light', 'Station Nine: Part II', 'We Were the Aliens'],
    s: ['Four hundred years from home, the crew receives a message from themselves.', 'Humanity\u2019s last hope is behind schedule.', 'The ship has been awake the whole time.', 'Space is big. This film is about how big.'],
    line: '\u2014 Wake the others.', ask: 'is this the future or the past.' },
  doc: { run: [94, 187], font: '"Courier New",Courier,monospace', tags: { worthy: 1, sad: .5 },
    t: ['Topsoil: A Reckoning', 'The Asbestos Years', 'Inside the Pension Gap', 'What We Lost: The Herring', 'Concrete (in nine parts)', 'The Last Typesetter', 'Glacier, Receding', 'Who Killed the High Street?', 'Thirty Years of Rain', 'The Men Who Counted Eels', 'Landfill', 'A History of Waiting Rooms', 'Silt', 'The Committee'],
    s: ['An unflinching look.', 'No narration. No music. No mercy.', 'The film that made a festival audience sit in the car park afterwards.', 'You will never look at it the same way again, whatever it is.'],
    line: '[wind]', ask: 'is this the whole thing or an episode.' },
  action: { run: [98, 146], font: 'Impact,"Arial Black","Helvetica Neue Condensed Black",sans-serif', tags: { violent: 1, him: 1, silly: .2 },
    t: ['Maximum Jeopardy 3', 'Brace for Impact', 'Hard Landing 2: Harder Landing', 'Fist of Reckoning', 'The Extraction Clause', 'Bullet Season', 'Kill Switch Protocol 4', 'Overtorque', 'Tactical Dad', 'Lethal Mandate', 'Sudden Vengeance 2', 'The Heli-Job', 'Burn Rate', 'Reload: Final Reload'],
    s: ['They took his parking space. He is taking it back.', 'One man. One building. Several helicopters.', 'This time it is the same, but more.', 'They took his daughter\u2019s bike. Big mistake.'],
    line: '\u2014 We\u2019ve got company.', ask: 'why is he always in a vest.' },
  animation: { run: [79, 101], font: '"Chalkboard SE","Comic Sans MS","Arial Rounded MT Bold",sans-serif', tags: { animated: 1, silly: .6 },
    t: ['Blorp!', 'The Brave Little Sandwich', 'Pudding Pals: The Movie', 'Captain Wobble', 'Moon Hamsters', 'Oodle & Friends Save Tuesday', 'The Jelly Kingdom', 'Sock and Other Sock', 'Gribble\u2019s Big Day', 'Fuzzwick 2: The Fuzzening', 'Princess Parsnip', 'Snail Mail', 'The Littlest Bin Lorry', 'Bongo the Uncertain'],
    s: ['Colourful friends learn a lesson, loudly.', 'Contains one joke for adults, at minute 71.', 'Songs.', 'Somebody small learns the true meaning of something.'],
    line: '\u2014 Wheeeeee!', ask: 'which one\u2019s the famous one doing the voice.' },
  arthouse: { run: [121, 204], font: '"Helvetica Neue",Helvetica,Arial,sans-serif', tags: { subtitles: 1, worthy: .6 },
    t: [], s: ['Nothing happens, magnificently.', 'Winner of the big prize somewhere you have not been.', 'A village. A silence. A very long take.'],
    line: '[a long silence, subtitled]', ask: 'what did he say. I looked away.' },
  sitcom: { run: [22, 22], font: '"Arial Rounded MT Bold","Helvetica Rounded","Trebuchet MS",sans-serif', tags: {},
    t: ['The Shed', 'The One-Way System', 'Quiz Night', 'Brenda\u2019s Leaving Do', 'The Wrong Urn', 'Bin Day', 'The Caravan', 'Two Christmases'],
    s: ['The one where Malcolm puts up a shed.', 'The one with the one-way system.', 'The one where they come second.', 'The one with the cake.', 'The one with the urn.', 'The one where nobody put the bins out.', 'The one where it rains.', 'The one with both Christmases.'],
    line: '', ask: 'oh I love this one.' },
};
const SHOW = 'Kettle\u2019s On';
const TITLES = [];
const byId = {};
const used = new Set();
function mk(g, title, seed, extra) {
  const r = rng(seed * 7919 + 13), d = G[g];
  const T = { id: TITLES.length, g, title, seed, tags: new Set(), year: 2026 - Math.floor(r() * r() * 28), match: 86 + Math.floor(r() * 14) };
  T.run = Math.round(d.run[0] + r() * (d.run[1] - d.run[0]));
  T.lead = pick(r, FIRST) + ' ' + pick(r, LAST); T.lead2 = pick(r, FIRST) + ' ' + pick(r, LAST);
  for (const k in d.tags) if (r() < d.tags[k]) T.tags.add(k);
  if (T.tags.has('him')) T.lead = HIM;
  if (/\d|Part I|Again$/.test(title) && g !== 'sitcom') T.tags.add('sequel');
  T.syn = pick(r, d.s);
  if (g === 'drama' && /Boat/.test(title)) T.motif = 'boat';
  if (g === 'doc') T.motif = pick(r, ['tree', 'pylon', 'tree', 'pylon', 'boat', 'lighthouse', 'dog']);
  T.seen = g !== 'sitcom' && r() < .1;
  Object.assign(T, extra || {});
  if (T.run > 135) T.tags.add('long');
  TITLES.push(T); byId[T.id] = T; used.add(title);
  return T;
}
(function build() {
  let s = 1;
  for (const g of ['drama', 'thriller', 'romcom', 'horror', 'scifi', 'doc', 'action', 'animation']) for (const t of G[g].t) mk(g, t, s++);
  for (const o of OBJ) mk('arthouse', o[1], s++, { motif: o[0], sub: o[2], syn: null });
  for (const T of TITLES) if (T.g === 'arthouse') { const r = rng(T.seed); T.syn = r() < .5 ? 'A ' + T.motif + '. A village. ' + T.run + ' minutes.' : pick(r, G.arthouse.s); }
  G.sitcom.t.forEach((t, i) => mk('sitcom', t, s++, { show: SHOW, ep: 'S' + (1 + (i * 3) % 5) + ' E' + (2 + (i * 5) % 7), syn: G.sitcom.s[i], seen: false, year: 2009 + i % 5, match: 99 }));
})();
const SPIN = [['$ 2', 'sequel'], ['Return to $', 'sequel'], ['$: The Director\u2019s Cut', 'long'], ['The Making of $', 'worthy'], ['$: The Musical', 'silly'], ['$ (Remake)', null], ['$: The Animated Series', 'animated'], ['$: Origins', 'sequel'], ['Not $', 'silly']];
function spinoff(r) {
  for (let i = 0; i < 30; i++) {
    const b = TITLES[Math.floor(r() * 122)], sp = pick(r, SPIN);
    const t = sp[0].replace('$', b.title.replace(/[:(].*$/, '').replace(/ \d+$/, '').trim());
    if (used.has(t) || b.g === 'sitcom') continue;
    const T = mk(b.g, t, 5000 + TITLES.length, b.motif ? { motif: b.motif, sub: b.sub } : null);
    if (sp[1]) T.tags.add(sp[1]);
    if (sp[1] === 'long') { T.run += 48; }
    return T;
  }
  return TITLES[Math.floor(r() * 122)];
}

// ---------- drawing: motifs ----------
function motif(c, name, x, y, s, col, col2) {
  c.save(); c.translate(x, y); c.fillStyle = col; c.strokeStyle = col; c.lineWidth = Math.max(1, s * .05); c.lineCap = 'round'; c.lineJoin = 'round';
  const L = (...p) => { c.beginPath(); c.moveTo(p[0] * s, p[1] * s); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i] * s, p[i + 1] * s); };
  if (name === 'boat') { L(-.5, -.18, .5, -.18, .36, 0, -.36, 0); c.closePath(); c.fill(); L(0, -.18, 0, -1); c.stroke(); c.fillStyle = col2 || col; L(.05, -.95, .05, -.26, .45, -.26); c.closePath(); c.fill(); L(-.05, -.8, -.05, -.26, -.34, -.26); c.closePath(); c.fill(); }
  else if (name === 'lighthouse') { L(-.16, 0, -.1, -.85, .1, -.85, .16, 0); c.closePath(); c.fill(); c.fillStyle = col2 || col; for (let i = 0; i < 2; i++) { const a = -.2 - i * .34, b = a - .17; L(-.16 - a * .07, a, .16 + a * .07, a, .16 + b * .07, b, -.16 - b * .07, b); c.closePath(); c.fill(); } c.fillStyle = col; c.fillRect(-.14 * s, -.9 * s, .28 * s, .05 * s); c.fillRect(-.08 * s, -1.02 * s, .16 * s, .13 * s); L(-.11, -1.02, 0, -1.14, .11, -1.02); c.closePath(); c.fill(); }
  else if (name === 'dog') { c.beginPath(); c.ellipse(0, -.42 * s, .34 * s, .15 * s, 0, 0, 7); c.fill(); c.beginPath(); c.arc(.36 * s, -.62 * s, .13 * s, 0, 7); c.fill(); c.fillRect(.4 * s, -.62 * s, .2 * s, .08 * s); L(.28, -.72, .3, -.9, .4, -.74); c.closePath(); c.fill(); for (const lx of [-.26, -.16, .16, .26]) c.fillRect(lx * s - .03 * s, -.4 * s, .06 * s, .4 * s); c.lineWidth = s * .05; L(-.32, -.48, -.46, -.74); c.stroke(); }
  else if (name === 'chair') { c.lineWidth = s * .06; L(-.22, 0, -.22, -1); c.stroke(); L(.22, 0, .22, -.48); c.stroke(); L(-.22, -.48, .22, -.48); c.stroke(); L(-.22, -.98, .0, -.98); c.stroke(); c.fillRect(-.25 * s, -.52 * s, .5 * s, .07 * s); L(-.22, -.75, -.02, -.75); c.stroke(); }
  else if (name === 'lemon') { c.beginPath(); c.ellipse(0, -.3 * s, .42 * s, .29 * s, -.15, 0, 7); c.fill(); c.beginPath(); c.arc(.42 * s, -.37 * s, .07 * s, 0, 7); c.fill(); c.fillStyle = col2 || col; c.beginPath(); c.ellipse(-.38 * s, -.56 * s, .18 * s, .07 * s, -.6, 0, 7); c.fill(); }
  else if (name === 'bicycle') { c.lineWidth = s * .04; for (const wx of [-.36, .36]) { c.beginPath(); c.arc(wx * s, -.24 * s, .24 * s, 0, 7); c.stroke(); } L(-.36, -.24, -.12, -.6, .26, -.6, .0, -.24, -.36, -.24); c.stroke(); L(.0, -.24, -.12, -.6, -.16, -.7); c.stroke(); L(.36, -.24, .24, -.72, .12, -.74); c.stroke(); L(-.24, -.7, -.08, -.7); c.stroke(); }
  else if (name === 'kettle') { c.beginPath(); c.moveTo(-.3 * s, 0); c.lineTo(-.22 * s, -.5 * s); c.quadraticCurveTo(0, -.66 * s, .22 * s, -.5 * s); c.lineTo(.3 * s, 0); c.closePath(); c.fill(); L(.24, -.3, .5, -.46, .5, -.38, .28, -.14); c.closePath(); c.fill(); c.lineWidth = s * .05; c.beginPath(); c.arc(0, -.52 * s, .26 * s, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); c.beginPath(); c.arc(0, -.62 * s, .05 * s, 0, 7); c.fill(); }
  else if (name === 'ladder') { c.lineWidth = s * .05; L(-.2, 0, -.1, -1.1); c.stroke(); L(.2, 0, .1, -1.1); c.stroke(); for (let i = 1; i < 7; i++) { const yy = -i * .16, w = .2 - i * .0145; L(-w, yy, w, yy); c.stroke(); } }
  else if (name === 'egg') { c.beginPath(); c.moveTo(0, -.72 * s); c.bezierCurveTo(.3 * s, -.72 * s, .34 * s, 0, 0, 0); c.bezierCurveTo(-.34 * s, 0, -.3 * s, -.72 * s, 0, -.72 * s); c.fill(); }
  else if (name === 'key') { c.lineWidth = s * .07; c.beginPath(); c.arc(-.3 * s, -.3 * s, .16 * s, 0, 7); c.stroke(); L(-.14, -.3, .46, -.3); c.stroke(); L(.3, -.3, .3, -.16); c.stroke(); L(.42, -.3, .42, -.14); c.stroke(); }
  else if (name === 'tree') { c.fillRect(-.03 * s, -.5 * s, .06 * s, .5 * s); c.beginPath(); c.arc(0, -.66 * s, .28 * s, 0, 7); c.arc(.16 * s, -.52 * s, .18 * s, 0, 7); c.fill(); }
  else if (name === 'pylon') { c.lineWidth = s * .03; L(-.2, 0, -.05, -1.1, .05, -1.1, .2, 0); c.stroke(); for (let i = 0; i < 5; i++) { const a = -i * .22, b = a - .22, wa = .2 + a * .136, wb = .2 + b * .136; L(-wa, a, wb, b); c.stroke(); L(wa, a, -wb, b); c.stroke(); } L(-.4, -.8, .4, -.8); c.stroke(); L(-.3, -1, .3, -1); c.stroke(); }
  c.restore();
}
function person(c, x, y, s, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y - s * .86, s * .14, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - s * .17, y); c.lineTo(x - s * .12, y - s * .68); c.quadraticCurveTo(x, y - s * .76, x + s * .12, y - s * .68); c.lineTo(x + s * .17, y); c.closePath(); c.fill(); }
function lg(c, x0, y0, x1, y1, ...st) { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach((s, i) => g.addColorStop(i / (st.length - 1), s)); return g; }

// ---------- drawing: one scene per genre ----------
const SC = {
  drama(c, w, h, r, t) {
    const P = pick(r, [['#e9c9b1', '#7b4b52', '#f4e6d0', '#c96f53'], ['#b8cfc9', '#2f5560', '#f1ead6', '#e0a458'], ['#d8c38e', '#5a4632', '#f5efe0', '#a04b3a'], ['#c7b8d6', '#3d3558', '#f3e9e4', '#d98a7c']]);
    c.fillStyle = P[0]; c.fillRect(0, 0, w, h);
    const s = Math.min(w * .95, h * .78) * (.85 + r() * .2), x = w * .5 - s * .5 + (w > h ? w * .12 : 0), y = h * (.05 + r() * .06);
    c.save(); if (r() < .5) { c.translate(w + (w > h ? w * .24 : 0), 0); c.scale(-1, 1); } c.beginPath();
    c.moveTo(x + .15 * s, y + 1.4 * s); c.bezierCurveTo(x + .18 * s, y + 1.0 * s, x + .02 * s, y + .85 * s, x + .02 * s, y + .5 * s);
    c.bezierCurveTo(x + .02 * s, y + .1 * s, x + .35 * s, y - .02 * s, x + .55 * s, y + .02 * s); c.bezierCurveTo(x + .75 * s, y + .05 * s, x + .85 * s, y + .25 * s, x + .84 * s, y + .42 * s);
    c.lineTo(x + .97 * s, y + .66 * s); c.lineTo(x + .86 * s, y + .70 * s); c.lineTo(x + .89 * s, y + .78 * s); c.lineTo(x + .85 * s, y + .82 * s); c.lineTo(x + .87 * s, y + .90 * s);
    c.bezierCurveTo(x + .86 * s, y + 1.0 * s, x + .75 * s, y + 1.02 * s, x + .62 * s, y + 1.0 * s); c.bezierCurveTo(x + .58 * s, y + 1.1 * s, x + .6 * s, y + 1.25 * s, x + .72 * s, y + 1.4 * s); c.closePath(); c.clip();
    c.fillStyle = lg(c, 0, y, 0, y + s, P[1], P[3], P[2]); c.fillRect(0, 0, w, h);
    c.fillStyle = P[2]; c.beginPath(); c.arc(x + s * (.5 + .1 * Math.sin(t * .1)), y + s * .46, s * .11, 0, 7); c.fill();
    for (let k = 0; k < 3; k++) { c.fillStyle = k === 2 ? P[1] : (k ? '#00000055' : '#00000022'); c.beginPath(); c.moveTo(0, h); const ph = r() * 9 + t * .05 * (k + 1); for (let i = 0; i <= 24; i++) { const xx = x + s * i / 24; c.lineTo(xx, y + s * (.6 + k * .12) + Math.sin(i * .5 + ph) * s * .04 + Math.sin(i * 1.3 + ph * 2) * s * .015); } c.lineTo(x + s, h); c.fill(); }
    if (this._m) motif(c, this._m, x + s * .42, y + s * .86, s * .2, P[2], P[3]);
    c.strokeStyle = P[2]; c.lineWidth = Math.max(1, s * .008); for (let i = 0; i < 4; i++) { const bx = x + s * (.25 + r() * .4) + t * 1.5, by = y + s * (.2 + r() * .15); c.beginPath(); c.moveTo(bx - s * .03, by); c.quadraticCurveTo(bx - s * .015, by - s * .02, bx, by); c.quadraticCurveTo(bx + s * .015, by - s * .02, bx + s * .03, by); c.stroke(); }
    c.restore();
    return { fg: P[2], at: 'bottom', bill: P[1], shadow: 1 };
  },
  thriller(c, w, h, r, t) {
    const acc = pick(r, ['#ff3b2f', '#ffd23f', '#ff6a1a', '#e8e8e8']), bg = pick(r, ['#0e1420', '#161016', '#0b1a1a']);
    c.fillStyle = bg; c.fillRect(0, 0, w, h);
    const fx = w * (.3 + r() * .4), fy = h * .78, sw = Math.sin(t * .15) * w * .02;
    c.fillStyle = 'rgba(255,240,200,.16)'; c.beginPath(); c.moveTo(w * 1.05, -h * .1); c.lineTo(w * .8, -h * .1); c.lineTo(fx - w * .28 + sw, h); c.lineTo(fx + w * .34 + sw, h); c.fill();
    c.fillStyle = 'rgba(255,240,200,.14)'; c.beginPath(); c.moveTo(w, -h * .1); c.lineTo(w * .9, -h * .1); c.lineTo(fx - w * .1 + sw, h); c.lineTo(fx + w * .2 + sw, h); c.fill();
    c.fillStyle = '#00000088'; c.fillRect(0, fy, w, h - fy);
    const ps = h * .16; c.fillStyle = '#000000aa'; c.beginPath(); c.moveTo(fx - ps * .15, fy); c.lineTo(fx + ps * .15, fy); c.lineTo(fx - w * .3, h); c.lineTo(fx - w * .42, h); c.fill();
    person(c, fx, fy, ps, '#05070a');
    c.fillStyle = bg; const n = 9; for (let i = 0; i < n; i++) c.fillRect(0, h * (.04 + i * .052), w, h * .012);
    c.fillStyle = acc; c.fillRect(0, h * .56, w, Math.max(2, h * .008));
    return { fg: acc, at: 'top', bill: '#ddd', caps: true };
  },
  romcom(c, w, h, r, t) {
    const P = pick(r, [['#ffd1dc', '#bfe3ff', '#ff5d8f', '#2a6fdb'], ['#ffe9a8', '#ffc2b0', '#f06543', '#7a3b69'], ['#c9f2e0', '#ffd6e8', '#1f9e89', '#e0457b'], ['#fff0d6', '#d6e8ff', '#e85d75', '#3a66c4']]);
    c.fillStyle = P[0]; c.fillRect(0, 0, w / 2, h); c.fillStyle = P[1]; c.fillRect(w / 2, 0, w / 2, h);
    for (let i = 0; i < 26; i++) { const x = r() * w, y = (r() * h + t * (6 + r() * 8)) % (h * .8); c.fillStyle = pick(r, [P[2], P[3], '#fff']); c.save(); c.translate(x, y); c.rotate(r() * 6 + t * .2); c.fillRect(-w * .012, -w * .005, w * .024, w * .01); c.restore(); }
    const gy = h * .82; c.fillStyle = '#ffffffaa'; let x = 0; while (x < w) { const bw = w * (.05 + r() * .07), bh = h * (.04 + r() * .14); c.fillRect(x, gy - bh, bw - 2, bh); x += bw; }
    c.fillStyle = '#fff'; c.fillRect(0, gy, w, h - gy);
    const ps = Math.min(h * .5, w * .7); person(c, w / 2 - ps * .15, gy + ps * .08, ps, P[2]); person(c, w / 2 + ps * .15, gy + ps * .08, ps, P[3]);
    return { fg: P[3], at: 'top', bill: P[3], dark: false };
  },
  horror(c, w, h, r, t) {
    const red = pick(r, ['#5a0c10', '#3b0d24', '#12232b']);
    c.fillStyle = lg(c, 0, 0, 0, h, '#050305', red, '#0a0406'); c.fillRect(0, 0, w, h);
    const mx = w * (.3 + r() * .4), my = h * .3, mr = Math.min(w, h) * .26;
    c.fillStyle = '#e9dcc0'; c.beginPath(); c.arc(mx, my, mr, 0, 7); c.fill(); c.fillStyle = '#00000018'; c.beginPath(); c.arc(mx - mr * .3, my - mr * .2, mr * .2, 0, 7); c.arc(mx + mr * .3, my + mr * .3, mr * .12, 0, 7); c.fill();
    const hy = h * .7; c.fillStyle = '#040203'; c.beginPath(); c.moveTo(0, h); c.lineTo(0, hy + h * .08); c.quadraticCurveTo(w * .5, hy - h * .08, w, hy + h * .1); c.lineTo(w, h); c.fill();
    const hs = Math.min(w, h) * .2, hx = w * (.42 + r() * .2), by = hy + h * .005;
    c.fillRect(hx - hs * .5, by - hs * .8, hs, hs * .8); c.beginPath(); c.moveTo(hx - hs * .62, by - hs * .78); c.lineTo(hx - hs * .1, by - hs * 1.35); c.lineTo(hx + hs * .62, by - hs * .78); c.fill(); c.fillRect(hx + hs * .2, by - hs * 1.3, hs * .14, hs * .4);
    c.fillStyle = `rgba(255,214,90,${.75 + .2 * Math.sin(t * .7)})`; c.fillRect(hx - hs * .32, by - hs * .62, hs * .16, hs * .22);
    c.strokeStyle = '#040203'; c.lineWidth = Math.max(1, hs * .04); const tx = hx - hs * 1.4; const br = (x, y, a, l, d) => { if (d > 4) return; const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke(); br(x2, y2, a - .5, l * .68, d + 1); br(x2, y2, a + .45, l * .68, d + 1); }; br(tx, hy + h * .03, -1.5, hs * .55, 0);
    for (let i = 0; i < 3; i++) { c.fillStyle = 'rgba(200,190,200,.07)'; const fx = ((t * (4 + i * 3) + r() * w) % (w * 1.6)) - w * .3; c.beginPath(); c.ellipse(fx, hy + h * (.05 + i * .06), w * .5, h * .03, 0, 0, 7); c.fill(); }
    return { fg: '#d9281e', at: 'bottom', bill: '#a99', caps: true, space: .22 };
  },
  scifi(c, w, h, r, t) {
    const P = pick(r, [['#04121a', '#0f6e7a', '#7ef0e0'], ['#0a0a1e', '#6b3fa0', '#ffb86b'], ['#06140e', '#b3541e', '#ffe7a3'], ['#10101a', '#2a59c7', '#c8f0ff']]);
    c.fillStyle = P[0]; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff99'; for (let i = 0; i < 22; i++) c.fillRect(r() * w, r() * h * .6, 1.2, 1.2);
    const R = Math.max(w, h) * .75, cx = w * (.2 + r() * .3), cy = h * .62 + R;
    c.fillStyle = lg(c, 0, cy - R, 0, cy - R * .5, P[2], P[1], P[0]); c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
    c.strokeStyle = P[2]; c.globalAlpha = .55; c.lineWidth = Math.max(1, h * .004); for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(cx, cy - R * .93, R * (1.05 + k * .05), R * (.12 + k * .012), -.18 + Math.sin(t * .05) * .02, 0, 7); c.stroke(); } c.globalAlpha = 1;
    const ax = w * (.62 + r() * .15), ay = h * (.3 + r() * .1) + Math.sin(t * .5) * h * .012, as = Math.min(w, h) * .045;
    c.strokeStyle = '#ffffff88'; c.lineWidth = 1; c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(ax + as * 4, ay + as * 6, w * 1.05, h * .2); c.stroke();
    c.fillStyle = '#f2f2f2'; c.save(); c.translate(ax, ay); c.rotate(-.4 + Math.sin(t * .3) * .1); c.fillRect(-as * .5, -as * .4, as, as * 1.3); c.beginPath(); c.arc(0, -as * .7, as * .5, 0, 7); c.fill(); c.fillRect(-as * .9, -as * .2, as * .4, as * .25); c.fillRect(as * .5, -as * .2, as * .4, as * .25); c.fillRect(-as * .45, as * .9, as * .35, as * .6); c.fillRect(as * .1, as * .9, as * .35, as * .6); c.fillStyle = P[1]; c.beginPath(); c.arc(as * .08, -as * .7, as * .3, 0, 7); c.fill(); c.restore();
    return { fg: '#fff', at: 'top', bill: P[2], caps: true, space: .3, weight: '300' };
  },
  doc(c, w, h, r, t) {
    c.fillStyle = lg(c, 0, 0, 0, h, '#8f8f8a', '#c9c8c0', '#e6e4da'); c.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(255,255,255,.22)'; const x = ((r() * w + t * (2 + i)) % (w * 1.5)) - w * .25; c.beginPath(); c.ellipse(x, h * (.14 + r() * .3), w * (.2 + r() * .2), h * .025, 0, 0, 7); c.fill(); }
    const hy = h * .64; c.fillStyle = '#3c3b38'; c.fillRect(0, hy, w, h - hy); c.fillStyle = '#4a4946'; c.beginPath(); c.moveTo(0, h); c.lineTo(w * .46, hy); c.lineTo(w * .54, hy); c.lineTo(w * .9, h); c.fill();
    motif(c, this._m || 'tree', w * (.25 + r() * .5), hy + 1, Math.min(w, h) * .2, '#1e1d1c', '#55534f');
    const s = Math.min(w, h); c.strokeStyle = '#2a2927'; c.fillStyle = '#2a2927'; for (const lx of [w * .5 - s * .22, w * .5 + s * .22]) { const ly = h * .1, lr = s * .085; for (let i = 0; i < 9; i++) for (const sd of [-1, 1]) { const a = Math.PI / 2 + sd * (.3 + i * .27); c.beginPath(); c.ellipse(lx + Math.cos(a) * lr, ly + Math.sin(a) * lr, lr * .2, lr * .08, a + sd * .9, 0, 7); c.fill(); } }
    for (let i = 0; i < 500; i++) { c.fillStyle = r() < .5 ? 'rgba(0,0,0,.09)' : 'rgba(255,255,255,.09)'; c.fillRect(r() * w, r() * h, 1.5, 1.5); }
    return { fg: '#f2efe4', at: 'low', bill: '#1e1d1c', lower: true };
  },
  action(c, w, h, r, t) {
    const teal = pick(r, ['#0b4f5c', '#123a6b', '#2a2a2a']);
    c.fillStyle = lg(c, 0, 0, 0, h, teal, '#06222a'); c.fillRect(0, 0, w, h);
    const bx = w * (.35 + r() * .3), by = h * .5, R = Math.max(w, h) * .5, rot = t * .04;
    for (const [sc, col] of [[1, '#ff6a00'], [.72, '#ff9d1c'], [.45, '#ffd84a'], [.2, '#fff6c9']]) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2 + rot * (sc > .5 ? 1 : -1), rr = R * sc * (i % 2 ? .55 : (.8 + ((i * 7) % 5) * .05)); c.lineTo(bx + Math.cos(a) * rr, by + Math.sin(a) * rr * .9); } c.fill(); }
    const gy = h * .8; c.fillStyle = '#0a0a0a'; c.fillRect(0, gy, w, h - gy);
    const ps = Math.min(w, h) * .34, px = w * (.3 + r() * .3); c.strokeStyle = '#0a0a0a'; c.lineCap = 'round'; c.lineWidth = ps * .12; const ln = (...p) => { c.beginPath(); c.moveTo(px + p[0] * ps, gy + p[1] * ps); for (let i = 2; i < p.length; i += 2) c.lineTo(px + p[i] * ps, gy + p[i + 1] * ps); c.stroke(); };
    ln(0, -.5, .12, -.85); ln(0, -.5, .28, -.3, .2, 0); ln(0, -.5, -.22, -.3, -.42, -.12); ln(.1, -.8, .36, -.72, .44, -.9); ln(.1, -.8, -.16, -.7, -.22, -.5); c.fillStyle = '#0a0a0a'; c.beginPath(); c.arc(px + .17 * ps, gy - 1.0 * ps, ps * .1, 0, 7); c.fill();
    const hx = w * (.72 + .03 * Math.sin(t * .4)), hy2 = h * .2, hs = Math.min(w, h) * .13; c.beginPath(); c.ellipse(hx, hy2, hs, hs * .45, 0, 0, 7); c.fill(); c.fillRect(hx, hy2 - hs * .1, hs * 2, hs * .14); c.fillRect(hx + hs * 1.85, hy2 - hs * .5, hs * .12, hs * .6); c.fillRect(hx - hs * 1.6, hy2 - hs * .68, hs * 3.2, hs * .07); c.fillRect(hx - hs * .05, hy2 - hs * .66, hs * .1, hs * .3);
    return { fg: '#fff', at: 'bottom', bill: '#ffd84a', caps: true, slant: true };
  },
  animation(c, w, h, r, t) {
    const sky = pick(r, ['#59c8ff', '#ffb3d1', '#ffe45c', '#a5f0c5']);
    c.fillStyle = sky; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffffcc'; for (let i = 0; i < 3; i++) { const x = (r() * w + t * 3) % (w * 1.2) - w * .1, y = h * (.1 + r() * .25), s = w * .09; c.beginPath(); c.arc(x, y, s, 0, 7); c.arc(x + s, y + s * .2, s * .8, 0, 7); c.arc(x - s, y + s * .25, s * .7, 0, 7); c.fill(); }
    c.fillStyle = pick(r, ['#3cc46a', '#7bd13a', '#ff8fb8']); c.beginPath(); c.ellipse(w * .5, h * 1.05, w * .9, h * .32, 0, 0, 7); c.fill();
    const cols = ['#ff5a3c', '#8a4fff', '#ffc21a', '#16b8a6', '#ff7ad1', '#2f7bff']; const n = w > h ? 4 : 3;
    for (let i = 0; i < n; i++) { const s = Math.min(w, h) * (.14 + r() * .1), x = w * ((i + .5) / n) + (r() - .5) * w * .05, y = h * .8 - s * .6 + Math.sin(t * 1.2 + i * 2) * s * .12, col = cols[Math.floor(r() * cols.length)];
      c.fillStyle = col; c.beginPath(); c.ellipse(x, y, s, s * (.85 + r() * .4), 0, 0, 7); c.fill();
      c.fillStyle = '#fff'; const e = s * .26; c.beginPath(); c.arc(x - e, y - e * .6, e, 0, 7); c.arc(x + e, y - e * .6, e, 0, 7); c.fill(); c.fillStyle = '#111'; const lk = Math.sin(t * .6 + i) * e * .3; c.beginPath(); c.arc(x - e + lk, y - e * .5, e * .45, 0, 7); c.arc(x + e + lk, y - e * .5, e * .45, 0, 7); c.fill();
      c.strokeStyle = '#111'; c.lineWidth = s * .07; c.lineCap = 'round'; c.beginPath(); c.arc(x, y + s * .15, s * .35, .25, Math.PI - .25); c.stroke(); }
    return { fg: '#fff', at: 'top', bill: '#111', outline: '#111' };
  },
  arthouse(c, w, h, r, t) {
    const P = pick(r, [['#d9a441', '#1b1b1b', '#fff'], ['#b5533c', '#f4ead5', '#1b1b1b'], ['#9db29a', '#1b1b1b', '#f4ead5'], ['#efe6d2', '#b5271f', '#1b1b1b'], ['#8fb3c9', '#14202b', '#f5e9c8'], ['#2b2b2b', '#efe6d2', '#d9a441']]);
    c.fillStyle = P[0]; c.fillRect(0, 0, w, h);
    const s = Math.min(w, h) * .3, x = w * .5, y = h * .58;
    c.fillStyle = 'rgba(0,0,0,.16)'; c.beginPath(); c.ellipse(x + s * (.3 + .1 * Math.sin(t * .08)), y + s * .04, s * .7, s * .06, 0, 0, 7); c.fill();
    motif(c, this._m || 'chair', x, y, s, P[1], P[2]);
    return { fg: P[1], at: 'foot', bill: P[1], lower: true, tiny: true };
  },
  sitcom(c, w, h, r, t) {
    const P = pick(r, [['#ffcf4a', '#e8553b'], ['#7fd6c2', '#e86a92'], ['#ff9f7a', '#3f6fd9'], ['#b6e36b', '#8a4fd6'], ['#9fd0ff', '#f0762b']]);
    c.fillStyle = P[0]; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff33'; for (let x = 0; x < w; x += w / 9) c.fillRect(x, 0, w / 18, h);
    const fy = h * .78; c.fillStyle = '#6b4a35'; c.fillRect(0, fy, w, h - fy);
    const sw = Math.min(w * .86, h * 1.1), sx = w * .5 - sw / 2, sy = fy - sw * .28;
    const hair = ['#2b1d14', '#c9c9c9', '#b5651d', '#111', '#e8c15a'], skin = ['#f1c7a5', '#c98f6a', '#8a5a3c', '#f6d7bd', '#a8714e'];
    for (let i = 0; i < 5; i++) { const hx = sx + sw * (.14 + i * .18), hy = sy - sw * .06 + Math.sin(t * 1.5 + i * 1.7) * sw * .008, hr = sw * .065; c.fillStyle = pick(r, ['#fff', '#2d4f9e', '#3c8d5a', '#d94f4f', '#444']); c.fillRect(hx - hr * 1.2, hy + hr * .8, hr * 2.4, hr * 3); c.fillStyle = skin[i]; c.beginPath(); c.arc(hx, hy, hr, 0, 7); c.fill(); c.fillStyle = hair[i]; c.beginPath(); c.arc(hx, hy - hr * .25, hr * 1.02, Math.PI, 0); c.fill(); }
    c.fillStyle = P[1]; const rr = sw * .05; c.beginPath(); c.moveTo(sx + rr, sy); c.lineTo(sx + sw - rr, sy); c.quadraticCurveTo(sx + sw, sy, sx + sw, sy + rr); c.lineTo(sx + sw, fy + sw * .02); c.lineTo(sx, fy + sw * .02); c.lineTo(sx, sy + rr); c.quadraticCurveTo(sx, sy, sx + rr, sy); c.fill();
    c.fillStyle = '#00000022'; c.fillRect(sx, sy + sw * .16, sw, sw * .02); c.fillStyle = P[1]; c.fillRect(sx - sw * .05, sy + sw * .08, sw * .1, sw * .22); c.fillRect(sx + sw * .95, sy + sw * .08, sw * .1, sw * .22);
    return { fg: '#fff', at: 'top', bill: '#fff', outline: P[1] };
  },
};
function scene(c, w, h, T, t) { SC._m = T.motif; return SC[T.g](c, w, h, rng(T.seed * 31 + 7), t || 0); }
function fit(c, text, font, maxW, maxH, maxS, weight, lh) {
  const words = text.split(' ');
  for (let s = maxS; s >= 6; s -= 1) { c.font = `${weight || ''} ${s}px ${font}`; const lines = []; let cur = '';
    for (const wd of words) { const tt = cur ? cur + ' ' + wd : wd; if (!cur || c.measureText(tt).width <= maxW) cur = tt; else { lines.push(cur); cur = wd; } }
    lines.push(cur); if (lines.every((l) => c.measureText(l).width <= maxW) && lines.length * s * (lh || 1.02) <= maxH) return { s, lines }; }
  return { s: 6, lines: [text] };
}
function poster(cv, T) {
  const c = cv.getContext('2d'), w = cv.width, h = cv.height, d = G[T.g];
  const st = scene(c, w, h, T, 0);
  let txt = T.show ? T.show : T.title; if (st.caps) txt = txt.toUpperCase(); if (st.lower) txt = txt.toLowerCase();
  const weight = st.weight || (T.g === 'drama' ? 'italic 400' : T.g === 'action' ? 'italic 900' : T.g === 'arthouse' ? '500' : T.g === 'doc' || T.g === 'romcom' ? '700' : '700');
  const maxS = st.tiny ? h * .06 : h * .17, f = fit(c, txt, d.font, w * .86, h * (st.tiny ? .12 : .3), maxS, weight);
  const lh = f.s * 1.02, th = f.lines.length * lh;
  let y0 = st.at === 'top' ? h * .1 : st.at === 'low' ? h * .7 : st.at === 'foot' ? h * .8 : h * .9 - th;
  if (st.at === 'top' && T.g === 'thriller') y0 = h * .6;
  c.textAlign = 'center'; c.textBaseline = 'top'; c.font = `${weight} ${f.s}px ${d.font}`;
  c.save(); if (st.slant) { c.translate(w / 2, y0 + th / 2); c.rotate(-.07); c.translate(-w / 2, -(y0 + th / 2)); }
  f.lines.forEach((l, i) => { const yy = y0 + i * lh; if (st.outline) { c.lineWidth = f.s * .22; c.lineJoin = 'round'; c.strokeStyle = st.outline; c.strokeText(l, w / 2, yy); } else if (st.fg === '#fff' || st.shadow) { c.fillStyle = 'rgba(0,0,0,.55)'; c.fillText(l, w / 2 + f.s * .05, yy + f.s * .06); } c.fillStyle = st.fg; c.fillText(l, w / 2, yy); });
  c.restore();
  c.fillStyle = st.bill; const bs = Math.max(6, h * .033); c.font = `600 ${bs}px "Helvetica Neue",Arial,sans-serif`;
  if (T.sub) c.fillText('(' + T.sub + ')', w / 2, y0 + th + bs * .5);
  else if (T.ep) { c.font = `700 ${bs * 1.3}px ${d.font}`; c.fillText(T.ep + ' \u00b7 ' + T.title, w / 2, h * .9); }
  else c.fillText((T.lead + '   ' + T.lead2).toUpperCase(), w / 2, st.at === 'top' && T.g !== 'thriller' ? h * .04 : (st.at === 'bottom' && !st.shadow ? h * .935 : h * .04), w * .92);
}

// ---------- sound (silent until the first tap) ----------
let AC = null, out = null, sndOn = true, snoreT = 0;
function wake() { if (AC || !sndOn) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); out = AC.createGain(); out.gain.value = .5; out.connect(AC.destination); } catch (e) { AC = null; } }
function tone(f0, f1, d, g, type) { if (!AC || !sndOn) return; const o = AC.createOscillator(), a = AC.createGain(), n = AC.currentTime; o.type = type || 'sine'; o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(f1, n + d); a.gain.setValueAtTime(0, n); a.gain.linearRampToValueAtTime(g, n + .008); a.gain.exponentialRampToValueAtTime(.0001, n + d); o.connect(a).connect(out); o.start(n); o.stop(n + d + .05); }
let nbuf = null;
function noise(freq, q, d, g, shape) { if (!AC || !sndOn) return; if (!nbuf) { nbuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const dd = nbuf.getChannelData(0); for (let i = 0; i < dd.length; i++) dd[i] = Math.random() * 2 - 1; }
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), a = AC.createGain(), n = AC.currentTime; s.buffer = nbuf; s.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; a.gain.setValueAtTime(0, n); shape(a.gain, n, g); s.connect(f).connect(a).connect(out); s.start(n, Math.random()); s.stop(n + d + .1); }
const tick = () => tone(1250, 900, .05, .05);
const thunk = () => { tone(180, 90, .18, .22); tone(520, 500, .12, .05, 'triangle'); };
const swell = () => { tone(55, 110, 1.8, .2, 'sawtooth'); tone(82, 165, 1.8, .12, 'triangle'); };
const laugh = () => noise(1100, .8, 1.6, .16, (p, n, g) => { for (let i = 0; i < 9; i++) { p.linearRampToValueAtTime(g * (1 - i / 11), n + .05 + i * .16); p.linearRampToValueAtTime(g * .3 * (1 - i / 9), n + .13 + i * .16); } p.linearRampToValueAtTime(0, n + 1.6); });
const snore = () => { noise(190, 2.2, 3.2, .3, (p, n, g) => { p.linearRampToValueAtTime(g, n + 1.2); p.linearRampToValueAtTime(0, n + 1.5); p.linearRampToValueAtTime(g * .25, n + 2.1); p.linearRampToValueAtTime(0, n + 3.1); }); };

// ---------- the evening ----------
const ALLV = ['sad', 'violent', 'silly', 'scary', 'worthy', 'subtitles', 'animated', 'long', 'him', 'sequel'];
const VETO = {
  sad: ['not a sad one. not tonight.', 'nothing sad', 'Nothing sad'],
  violent: ['is it violent? it looks violent.', 'nothing violent', 'Nobody gets hurt'],
  silly: ['mm. nothing too silly.', 'nothing silly', 'Proper films'],
  scary: ['absolutely not. I have to sleep in this house.', 'nothing scary', 'Lights-on viewing'],
  worthy: ['I\u2019m sure it\u2019s very good.', 'nothing good for us', 'No homework'],
  subtitles: ['I can\u2019t do reading tonight.', 'no reading', 'No reading required'],
  animated: ['a cartoon?', 'no cartoons', 'For grown-ups'],
  long: ['how long is it? \u2026no.', 'nothing long', 'Over by a sensible hour'],
  him: ['not him. I can\u2019t look at him since the yoghurt advert.', 'not him', HIM + '-free'],
  sequel: ['we haven\u2019t seen the first one.', 'no sequels', 'Start here'],
};
const ev = rng(mem.eve * 977 + 5);
const hidden = new Set(); while (hidden.size < 5) hidden.add(pick(ev, ALLV));
const S = { t: 20 * 60 + 52, t0: 20 * 60 + 52, known: [], late: false, tooLate: false, asleep: false, sleptAt: 0, ok: 0, seen: new Set(), considered: new Set(), proposed: 0, refused: 0, added: 0, hunt: 0, mode: 'browse', said: 0, lingerRows: 0, nextCard: 24 * 60 + 15 };
const BED = 23 * 60 + 45;
const blocked = (T) => {
  if (S.asleep) return null;
  for (const k of S.known) if (T.tags.has(k)) return VETO[k][1];
  if (S.seen.has(T.id)) return 'seen it';
  if (T.g !== 'sitcom' && S.tooLate) return 'too late to start a film';
  if (S.late && S.t + T.run > BED) return 'finishes at ' + hm(S.t + T.run);
  return null;
};

// captions: the person beside you, in yellow; the film, in white
const caps = $('#caps'); let capQ = [], capBusy = false;
function say(text, film, then) { capQ.push([text, film, then]); if (!capBusy) nextCap(); }
function nextCap() {
  const q = capQ.shift(); if (!q) { capBusy = false; caps.textContent = ''; return; }
  capBusy = true; caps.className = q[1] ? 'film' : ''; caps.textContent = ''; caps.appendChild(el('span', '', q[1] ? q[0] : (q[0][0] === '[' ? q[0] : '\u2013 ' + q[0])));
  if (q[2]) q[2]();
  setTimeout(nextCap, 1500 + q[0].length * 52);
}
function hush() { capQ = []; }

// ---------- rows and tiles ----------
const rowsEl = $('#rows'); const rows = []; let cur = null; const tilesOf = new Map();
const narrow = () => innerWidth <= 700;
const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { const tl = e.target; io.unobserve(tl); const cv = tl.firstChild, tw = narrow() ? 104 : 150, k = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(tw * k); cv.height = Math.round(tw * 1.5 * k); poster(cv, tl._T); } }, { root: null, rootMargin: '300px' });
function tile(T, row) {
  const b = el('button', 'tile'); b.type = 'button'; b.tabIndex = -1; b._T = T; b._row = row;
  b.setAttribute('aria-label', (T.show ? T.show + ', ' + T.ep + ', ' : '') + T.title + ', ' + T.run + ' minutes');
  b.appendChild(el('canvas'));
  if (T.g === 'sitcom') b.appendChild(el('s', '', 'seen ' + mem.rewatch + '\u00d7'));
  const cw = mem.cont.find((x) => x.id === T.id); if (cw && row.kind === 'cont') { const u = el('u'); const bb = el('b'); bb.style.width = Math.max(3, cw.min / T.run * 100) + '%'; u.appendChild(bb); b.appendChild(u); }
  b.addEventListener('click', () => { wake(); if (cur === b) propose(T); else { focusTile(b, false); tick(); } });
  b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && cur !== b) focusTile(b, false); });
  if (!tilesOf.has(T.id)) tilesOf.set(T.id, []); tilesOf.get(T.id).push(b);
  io.observe(b); return b;
}
function addRow(head, list, after, kind, note) {
  const sec = el('section', 'row'), h = el('h2', '', head); if (note) h.appendChild(el('small', '', note));
  const strip = el('div', 'strip'); const row = { sec, strip, tiles: [], kind, h };
  for (const T of list) { const b = tile(T, row); row.tiles.push(b); strip.appendChild(b); }
  sec.appendChild(h); sec.appendChild(strip);
  for (const dir of [-1, 1]) { const n = el('button', 'nav ' + (dir < 0 ? 'l' : 'r'), dir < 0 ? '\u2039' : '\u203a'); n.type = 'button'; n.tabIndex = -1; n.setAttribute('aria-hidden', 'true'); n.addEventListener('click', () => strip.scrollBy({ left: dir * strip.clientWidth * .8, behavior: RM ? 'auto' : 'smooth' })); sec.appendChild(n); }
  if (after && after.sec.parentNode) { after.sec.after(sec); rows.splice(rows.indexOf(after) + 1, 0, row); } else if (after === 0) { rowsEl.prepend(sec); rows.unshift(row); } else { rowsEl.appendChild(sec); rows.push(row); }
  refresh(); return row;
}
const ofG = (...gs) => TITLES.filter((T) => T.id < 122 && gs.includes(T.g));
function shuffled(list, r, n) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return n ? a.slice(0, n) : a; }
let listRow = null, contRow = null;
function buildRows() {
  const r = rng(mem.eve * 131 + 9);
  const base = TITLES.filter((T) => T.id < 122);
  addRow('Top picks for Us', shuffled(base, r, 13));
  addRow('Understated dramas with a strong sense of place', shuffled(ofG('drama'), r));
  addRow('Watch it again', TITLES.filter((T) => T.g === 'sitcom'), null, 'again', SHOW);
  addRow('Trending now', shuffled(ofG('action', 'thriller', 'romcom'), r, 13));
  addRow('Critically acclaimed', shuffled(ofG('arthouse', 'doc', 'drama'), r, 14));
  addRow('Scary, but classy', shuffled(ofG('horror'), r));
  addRow('90 minutes or so', shuffled(base.filter((T) => T.run < 100), r, 13));
  addRow(HIM + ' shoots people', shuffled(base.filter((T) => T.lead === HIM), r, 14));
  addRow('Subtitled films you meant to get round to', shuffled(ofG('arthouse'), r));
  addRow('Cartoons that are secretly for adults (they are not)', shuffled(ofG('animation'), r));
  addRow('Feel-good, low-stakes', shuffled(ofG('romcom'), r));
  addRow('Space, mostly', shuffled(ofG('scifi'), r));
  addRow('Important documentaries', shuffled(ofG('doc'), r));
  addRow('Tense', shuffled(ofG('thriller'), r));
  if (mem.cont.length) contRow = addRow('Continue watching', mem.cont.map((x) => byId[x.id]).filter(Boolean), 0, 'cont');
  if (mem.list.length) listRow = addRow('My List', mem.list.map((i) => byId[i]).filter(Boolean), 0, 'list', 'added, never watched');
}
const MORE = ['More', 'More like that', 'Even more', 'Things', 'Also things', 'Titles beginning with a letter', 'Films with a running time', 'Because you are still scrolling', 'Row 23', 'There is more below', 'We have loads', 'Nearly everything else'];
let moreN = 0;
function moreRows() {
  if (moreN > MORE.length) return;
  const r = rng(900 + moreN * 17);
  if (moreN === MORE.length) addRow('That is everything we have. Shall we start again from the top?', shuffled(TITLES.filter((T) => T.id < 122), r, 12));
  else { const l = []; for (let i = 0; i < 11; i++) l.push(spinoff(r)); addRow(MORE[moreN], l); }
  moreN++;
}
rowsEl.addEventListener('scroll', () => { if (rowsEl.scrollTop + rowsEl.clientHeight > rowsEl.scrollHeight - 500) moreRows(); }, { passive: true });

// ---------- hero ----------
const art = $('#art'), actx = art.getContext('2d'); let focusAt = 0, lingered = false;
function sizeArt() { const k = Math.min(1.5, devicePixelRatio || 1), b = art.getBoundingClientRect(); art.width = Math.max(50, Math.round(b.width * k)); art.height = Math.max(50, Math.round(b.height * k)); drawArt(0); }
function drawArt(t) { if (cur) scene(actx, art.width, art.height, cur._T, t); }
function showHero() {
  const T = cur._T, why = blocked(T);
  $('#match').textContent = T.match + '% match for Us';
  $('#name').textContent = T.show ? T.show : T.title; $('#name').style.fontFamily = '';
  const meta = $('#meta'); meta.textContent = '';
  const bits = [T.show ? T.ep + ' \u201c' + T.title + '\u201d' : (T.sub || null), T.year, T.g === 'sitcom' ? '22 min' : dur(T.run), 'ends ' + hm(S.t + T.run), T.g === 'sitcom' ? null : T.lead].filter(Boolean);
  meta.appendChild(document.createTextNode(bits.join('  \u00b7  ')));
  if (T.g === 'sitcom') { meta.appendChild(document.createTextNode('  \u00b7  ')); meta.appendChild(el('b', '', 'seen ' + mem.rewatch + ' times')); }
  const WORD = { sad: 'Bittersweet', violent: 'Gritty', silly: 'Goofy', scary: 'Chilling', worthy: 'Important', subtitles: 'Subtitled', animated: 'Animated', long: 'Epic', sequel: 'Sequel', him: 'Hollander' };
  const tg = $('#tags'); tg.textContent = ''; const ws = T.g === 'sitcom' ? [['Comfortable', null], ['Seen it', null]] : [...T.tags].map((k) => [WORD[k], k]);
  if (!ws.length) ws.push(['Fine', null]);
  for (const x of ws) tg.appendChild(el('span', x[1] && S.known.includes(x[1]) && !S.asleep ? 'x' : '', x[0]));
  $('#syn').textContent = T.syn;
  const p = $('#play'); p.classList.toggle('no', !!why); p.textContent = why ? 'Not tonight: ' + why : 'Play';
  $('#add').textContent = mem.list.includes(T.id) ? '\u2713 On My List' : '+ My List';
  $('#add').hidden = T.g === 'sitcom';
  drawArt(0);
}
function focusTile(b, scroll) {
  if (cur) { cur.classList.remove('on'); cur.tabIndex = -1; }
  cur = b; b.classList.add('on'); b.tabIndex = 0; focusAt = performance.now(); lingered = false;
  S.considered.add(b._T.id);
  if (scroll) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: RM ? 'auto' : 'smooth' }); const s = b._row.sec, top = s.offsetTop - rowsEl.offsetTop; if (top < rowsEl.scrollTop || top + s.offsetHeight > rowsEl.scrollTop + rowsEl.clientHeight) rowsEl.scrollTo({ top: Math.max(0, top - 6), behavior: RM ? 'auto' : 'smooth' }); }
  showHero();
}
function refresh() {
  let left = 0, tot = 0;
  for (const T of TITLES) { const ts = tilesOf.get(T.id); if (!ts) continue; tot++; const w = blocked(T); if (!w) left++; for (const b of ts) b.classList.toggle('no', !!w); }
  const pl = $('#pl'); pl.textContent = '';
  if (S.asleep) pl.appendChild(document.createTextNode('Nobody minds now.'));
  else if (!S.known.length && !S.late && !S.tooLate) pl.appendChild(document.createTextNode('Showing everything. They don\u2019t mind.'));
  else { pl.appendChild(document.createTextNode('They don\u2019t mind, except:')); for (const k of S.known) pl.appendChild(el('i', '', VETO[k][1])); if (S.tooLate) pl.appendChild(el('i', '', 'too late for a film')); else if (S.late) pl.appendChild(el('i', '', 'over by ' + hm(BED))); }
  $('#left').textContent = left + ' of ' + tot + ' still possible';
  if (cur) showHero();
}

// ---------- proposing something ----------
function learn(k, T) {
  S.known.push(k); S.refused++;
  say(VETO[k][0]);
  if (S.known.length === 2) say('otherwise I really don\u2019t mind.'); if (S.known.length === 4) say('honestly. anything.');
  const r = rng(S.known.length * 53 + mem.eve), okl = TITLES.filter((x) => x.id < 122 && !x.tags.has(k) && x.g !== 'sitcom' && x !== T);
  const anchor = cur ? cur._row : rows[0];
  addRow(VETO[k][2], shuffled(okl, r, 12), anchor, 'help', 'because of what was just said');
}
function propose(T) {
  if (S.mode !== 'browse') return;
  thunk(); S.proposed++; hush();
  if (S.asleep) return play(T);
  const why = blocked(T);
  if (why) { S.refused++; say(why === 'seen it' ? 'we have SEEN it.' : pick(Math.random, ['I said. ' + why + '.', 'we\u2019ve been through this.', 'no. ' + why + '.'])); return; }
  S.t += 4;
  if (T.g === 'sitcom') { say('oh, go on then.'); return setTimeout(() => play(T), 1400); }
  if (T.seen) { S.seen.add(T.id); S.refused++; say(pick(Math.random, ['I\u2019ve seen it.', 'we\u2019ve seen it. you fell asleep.', 'seen it. with Sam. it\u2019s fine.'])); return refresh(); }
  for (const k of ALLV) if (hidden.has(k) && T.tags.has(k) && !S.known.includes(k)) return learn(k, T);
  if (S.t + T.run > BED) { S.late = true; S.refused++; say('that finishes at ' + hm(S.t + T.run) + '.'); return refresh(); }
  if (S.hunt && T.motif === ['', 'boat', 'lighthouse', 'dog'][S.hunt]) { S.refused++; say(['', 'no, not that one. maybe it was a lighthouse.', 'no\u2026 it might have been a dog.', 'oh. no. I\u2019m thinking of an advert.'][S.hunt]); S.hunt = S.hunt === 3 ? 0 : S.hunt + 1; S.seen.add(T.id); return refresh(); }
  S.ok++;
  if (S.ok === 1) { say('mm. maybe. put it on the list.'); say('what else is there?'); toList(T, true); S.seen.add(T.id); return refresh(); }
  if (S.ok === 2) { say('ooh. maybe. or the other one.'); say('no, I don\u2019t know which other one.'); toList(T, true); S.seen.add(T.id); return refresh(); }
  say('\u2026fine. yes. that one.'); setTimeout(() => play(T), 1700);
}
function toList(T, quiet) {
  if (T.g === 'sitcom') return;
  if (mem.list.includes(T.id)) { if (!quiet) say('[it is already on the list]', true); return; }
  mem.list.unshift(T.id); S.added++; save();
  if (!listRow) listRow = addRow('My List', [T], 0, 'list', 'added, never watched');
  else { const b = tile(T, listRow); listRow.tiles.unshift(b); listRow.strip.prepend(b); }
  if (cur) showHero();
}
$('#play').addEventListener('click', () => { wake(); if (cur) propose(cur._T); });
$('#add').addEventListener('click', () => { wake(); tick(); if (cur) toList(cur._T); });
$('#snd').addEventListener('click', () => { sndOn = !sndOn; $('#snd').textContent = sndOn ? 'sound on' : 'sound off'; $('#snd').setAttribute('aria-pressed', sndOn); if (out) out.gain.value = sndOn ? .5 : 0; if (sndOn) wake(); });

// remarks that arrive with the hour
const HOURLY = [
  [20 * 60 + 53, () => { if (mem.without) say('you watched ' + mem.without + ' without me.'); say('you choose. I don\u2019t mind.'); }],
  [21 * 60 + 12, () => say('have we got any of those biscuits left.')],
  [21 * 60 + 34, () => { say('what was the one Dan said was good.'); say('it had a boat on the poster.'); S.hunt = 1; }],
  [22 * 60 + 2, () => { say('what are you in the mood for?'); say('no, I don\u2019t mind. you choose.'); }],
  [22 * 60 + 31, () => say('[yawns]')],
  [22 * 60 + 58, () => say('we could just watch one of ours.')],
  [23 * 60 + 14, () => say('or we could just go to bed.')],
  [23 * 60 + 30, () => { S.tooLate = true; say('it\u2019s too late to start a film now.'); refresh(); }],
  [23 * 60 + 52, () => fallAsleep()],
];
function fallAsleep() { if (S.asleep) return; S.asleep = true; S.sleptAt = S.t; say('[asleep]'); snore(); snoreT = performance.now(); refresh(); }

// ---------- playing something ----------
const player = $('#player'), film = $('#film'), fctx = film.getContext('2d'), cred = $('#cred');
let P = null;
function sizeFilm() { const k = Math.min(1.5, devicePixelRatio || 1), w = innerWidth, h = Math.min(innerHeight * .8, w / (narrow() ? 1.5 : 2.39)); film.style.height = h + 'px'; film.width = Math.round(w * k); film.height = Math.round(h * k); }
function credit(small, big, font) { cred.style.opacity = 0; setTimeout(() => { cred.textContent = ''; if (small) cred.appendChild(el('small', '', small)); const s = el('span', '', big); s.style.fontFamily = font || ''; cred.appendChild(s); cred.style.opacity = big ? 1 : 0; }, RM ? 0 : 500); }
function play(T) {
  if (S.mode !== 'browse') return;
  S.mode = 'play'; hush(); player.hidden = false; $('#pacts').hidden = true; sizeFilm(); swell();
  const alone = S.asleep, d = G[T.g];
  P = { T, at: performance.now(), t0: S.t, alone, ff: false, cues: [] };
  const cue = (s, fn) => P.cues.push([s, fn]);
  cue(0, () => credit('', 'heaps', ''));
  if (T.g === 'sitcom') {
    cue(2.5, () => credit(T.ep, SHOW, d.font)); cue(5.5, () => credit('', ''));
    cue(6, () => say('\u2014 You can\u2019t put a shed there, Malcolm.', true)); cue(9, () => say('\u2014 I\u2019ve put a shed there.', true, laugh));
    cue(13, () => say('\u2014 It\u2019s on the roundabout, Malcolm.', true, laugh)); cue(17, () => say('\u2014 It\u2019s a very quiet roundabout.', true, laugh));
    if (!alone) { cue(11, () => say('oh I love this one.')); cue(21, () => fallAsleepIn()); } else cue(20, () => showActs());
  } else {
    cue(2.5, () => credit('starring', T.lead)); cue(5.5, () => credit('and', T.lead2)); cue(8.5, () => credit(T.year, T.title, d.font)); cue(12, () => credit('', ''));
    cue(12.5, () => say(d.line, true));
    if (!alone) { cue(16, () => say(d.ask)); cue(21, () => fallAsleepIn()); } else cue(15, () => showActs());
  }
}
function fallAsleepIn() { fallAsleep(); showActs(); }
function showActs() { $('#pacts').hidden = false; $('#keep').textContent = 'Keep watching, alone'; $('#keep').focus(); }
function endPlay(finished) {
  const T = P.T, min = Math.max(1, Math.round(S.t - P.t0));
  S.watched = { T, min: finished ? T.run : min, finished };
  if (T.g === 'sitcom') mem.rewatch++;
  else if (finished) { mem.without = P.alone || S.asleep ? T.title : null; mem.cont = mem.cont.filter((x) => x.id !== T.id); mem.list = mem.list.filter((i) => i !== T.id); }
  else { mem.cont = mem.cont.filter((x) => x.id !== T.id); mem.cont.unshift({ id: T.id, min }); mem.cont = mem.cont.slice(0, 12); }
  P = null; hush(); caps.textContent = ''; summary();
}
$('#keep').addEventListener('click', () => { if (!P || P.ff) return; P.ff = performance.now(); P.ffFrom = S.t; $('#pacts').hidden = true; credit('', ''); tick(); });
$('#off').addEventListener('click', () => { if (P) { thunk(); endPlay(false); } });

// ---------- cards ----------
const card = $('#card'), cardin = $('#cardin');
function stillChoosing() {
  S.mode = 'card'; card.hidden = false; cardin.textContent = '';
  cardin.appendChild(el('h2', '', 'Are you still choosing?'));
  cardin.appendChild(el('p', '', 'You have been choosing for ' + dur(S.t - S.t0) + '.'));
  const a = el('button', '', 'Keep choosing'), b = el('button', 'alt', 'Go to bed');
  a.type = b.type = 'button'; a.addEventListener('click', () => { card.hidden = true; S.mode = 'browse'; S.nextCard = S.t + 75; if (cur) cur.focus(); }); b.addEventListener('click', summary);
  cardin.appendChild(a); cardin.appendChild(b); a.focus();
}
function summary() {
  S.mode = 'card'; player.hidden = true; card.hidden = false; document.body.classList.add('dark'); cardin.textContent = '';
  const W = S.watched; mem.eve++; save();
  cardin.appendChild(el('h2', '', 'This evening'));
  const dl = el('dl'); const row = (a, b) => { dl.appendChild(el('dt', '', a)); dl.appendChild(el('dd', '', b)); };
  row('Choosing', dur((W ? S.t - W.min : S.t) - S.t0));
  row('Titles considered', String(S.considered.size));
  row('Proposed', String(S.proposed));
  row('Declined', String(S.refused));
  row('Did not mind, except', S.known.length ? S.known.map((k) => VETO[k][1]).join(', ') + (S.late ? ', anything late' : '') : (S.late ? 'anything late' : 'nothing, as it turned out'));
  row('Added to My List', S.added + ' (' + mem.list.length + ' waiting)');
  row('Watched', !W ? 'nothing' : W.T.g === 'sitcom' ? SHOW + ', \u201c' + W.T.title + '\u201d, for the ' + ord(mem.rewatch) + ' time' : W.finished ? W.T.title + ', all of it, alone' : dur(W.min) + ' of ' + W.T.title);
  if (S.asleep) row('Asleep by', hm(S.sleptAt));
  cardin.appendChild(dl);
  const b = el('button', '', 'Tomorrow evening'); b.type = 'button'; b.addEventListener('click', () => location.reload()); cardin.appendChild(b); b.focus();
}

// ---------- keys ----------
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  wake();
  if (S.mode !== 'browse' || !cur) return;
  const k = e.key, row = cur._row, ri = rows.indexOf(row), ci = row.tiles.indexOf(cur);
  let nb = null;
  if (k === 'ArrowRight') nb = row.tiles[ci + 1]; else if (k === 'ArrowLeft') nb = row.tiles[ci - 1];
  else if (k === 'ArrowDown' || k === 'ArrowUp') { const nr = rows[ri + (k === 'ArrowDown' ? 1 : -1)]; if (nr) { const x = cur.getBoundingClientRect().left; nb = nr.tiles.reduce((a, b) => Math.abs(b.getBoundingClientRect().left - x) < Math.abs(a.getBoundingClientRect().left - x) ? b : a); } if (k === 'ArrowDown' && ri >= rows.length - 3) moreRows(); }
  else if (k === 'l' || k === 'L' || k === '+') { toList(cur._T); tick(); return; }
  else if (k === 'Enter' && document.activeElement === document.body) { propose(cur._T); return; }
  else return;
  e.preventDefault(); if (nb) { focusTile(nb, true); tick(); }
});

// ---------- time ----------
let last = performance.now(), artT = 0, lastArt = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.25, (now - last) / 1000); last = now;
  if (document.hidden || S.mode === 'card') return;
  S.t += dt * 25 / 60;
  $('#clock').textContent = hm(S.t);
  if (S.mode === 'browse') {
    while (S.said < HOURLY.length && S.t >= HOURLY[S.said][0]) { if (!S.asleep) HOURLY[S.said][1](); S.said++; }
    if (S.t >= S.nextCard) return stillChoosing();
    if (!lingered && cur && now - focusAt > 9000 && S.lingerRows < 3 && cur._T.g !== 'sitcom' && cur._row.kind !== 'help') { lingered = true; S.lingerRows++; const T = cur._T; addRow('Because you looked at ' + T.title + ' for a while', shuffled(ofG(T.g).filter((x) => x !== T), rng(T.id + 3), 10), cur._row); }
    if (!RM && now - lastArt > 80) { artT += (now - lastArt) / 1000; lastArt = now; drawArt(artT); } else if (RM) lastArt = now;
    if (Math.floor(S.t) !== frame.m) { frame.m = Math.floor(S.t); if (S.late) refresh(); else if (cur) showHero(); }
  } else if (S.mode === 'play' && P) {
    const s = (now - P.at) / 1000;
    while (P.cues.length && s >= P.cues[0][0]) P.cues.shift()[1]();
    fctx.globalAlpha = 1; if (s > 2.2) { scene(fctx, film.width, film.height, P.T, RM ? 0 : s); if (s < 4) { fctx.fillStyle = `rgba(0,0,0,${1 - (s - 2.2) / 1.8})`; fctx.fillRect(0, 0, film.width, film.height); } } else { fctx.fillStyle = '#000'; fctx.fillRect(0, 0, film.width, film.height); }
    if (P.ff) { const u = Math.min(1, (now - P.ff) / 7000); S.t = P.ffFrom + (P.t0 + P.T.run - P.ffFrom) * u; if (u > .9 && !P.end) { P.end = 1; credit('', 'The End', G[P.T.g].font); } if (u >= 1) { $('#pfill').style.width = '100%'; return endPlay(true); } }
    const m = S.t - P.t0; $('#pfill').style.width = Math.min(100, m / P.T.run * 100) + '%'; $('#ptime').textContent = dur(Math.max(0, m)) + ' / ' + dur(P.T.run) + '   \u00b7   ' + hm(S.t);
  }
  if (S.asleep && now - snoreT > 4300 && S.mode !== 'card') { snoreT = now; snore(); }
}
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { sizeArt(); if (P) sizeFilm(); }, 150); });
document.addEventListener('visibilitychange', () => { last = performance.now(); });
addEventListener('pointerdown', wake, { passive: true });

buildRows();
focusTile(rows[listRow ? (contRow ? 2 : 1) : (contRow ? 1 : 0)].tiles[1], false);
sizeArt();
requestAnimationFrame(frame);
