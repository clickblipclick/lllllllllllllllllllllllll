'use strict';
// 36. Lovely, what is it?
// A child's drawing is finished the moment a grown-up asks what it is, and gets
// it wrong. Nothing here is data: the grown-up, the guesses and the fridge are
// invented, and the only drawings are the visitor's own, kept in this browser.
(() => {
  const $ = id => document.getElementById(id);
  const room = $('room'), marks = $('marks'), sheet = $('sheet'), paper = $('paper');
  const box = $('box'), lookB = $('look'), fridge = $('fridge'), pins = $('pins'), mags = $('mags');
  const say = $('say'), line = $('line'), chips = $('chips'), its = $('its'), tell = $('tell');
  const shade = $('shade'), againB = $('again'), cal = $('cal');
  const pctx = paper.getContext('2d'), mctx = marks.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const COLS = [
    { n: 'red', c: [212, 46, 40] }, { n: 'orange', c: [240, 128, 34] },
    { n: 'yellow', c: [245, 203, 38] }, { n: 'green', c: [50, 146, 68] },
    { n: 'blue', c: [38, 90, 196] }, { n: 'pink', c: [238, 118, 164] },
    { n: 'brown', c: [116, 70, 40] }, { n: 'black', c: [36, 32, 30] }
  ];
  const PAPERS = ['#dccdab', '#bcc8d0', '#e3c0b8', '#c0cfae', '#ebe3cd'];
  const MAGS = ['#d8262f', '#2a62c8', '#f2c21c', '#2f9a52', '#f07f22', '#222'];

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const pick = a => a[Math.floor(Math.random() * a.length)];

  // ---------- what the house remembers ----------
  const KEY = 'l36';
  let S = { pics: [], gone: 0, wear: COLS.map(() => 1), table: [], mags: null, n: 0 };
  try {
    const j = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (j && Array.isArray(j.pics)) S = Object.assign(S, j);
  } catch (e) { /* a house with no memory still works */ }
  function save() {
    for (let i = 0; i < 4; i++) {
      try { localStorage.setItem(KEY, JSON.stringify(S)); return; }
      catch (e) { if (S.pics.length > 1) { S.pics.pop(); S.gone++; } else if (S.table.length) S.table = []; else return; }
    }
  }
  const hadTableMarks = S.table.length > 0;

  // ---------- wax: paper tooth, and crayon that only catches the high parts ----------
  const G = 160;
  const grain = new Float32Array(G * G);
  (() => {
    const r = rng(36), C = 80, co = new Float32Array(C * C);
    for (let i = 0; i < C * C; i++) co[i] = r();
    for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
      const fx = x / 2, fy = y / 2, x0 = fx | 0, y0 = fy | 0, tx = fx - x0, ty = fy - y0;
      const x1 = (x0 + 1) % C, y1 = (y0 + 1) % C;
      const v = (co[y0 * C + x0] * (1 - tx) + co[y0 * C + x1] * tx) * (1 - ty) + (co[y1 * C + x0] * (1 - tx) + co[y1 * C + x1] * tx) * ty;
      grain[y * G + x] = v * .62 + r() * .38;
    }
  })();
  const sorted = Float32Array.from(grain).sort();
  const LEVELS = [.4, .62, .84].map(q => sorted[Math.floor((1 - q) * (G * G - 1))]);
  const tiles = COLS.map((col, ci) => LEVELS.map((thr, li) => {
    const c = document.createElement('canvas'); c.width = c.height = G;
    const x = c.getContext('2d'), im = x.createImageData(G, G), d = im.data, r = rng(ci * 7 + li + 1);
    for (let i = 0; i < G * G; i++) {
      const a = Math.max(0, Math.min(1, (grain[i] - thr) / .05 + .5)), k = (r() - .5) * 16;
      d[i * 4] = col.c[0] + k; d[i * 4 + 1] = col.c[1] + k; d[i * 4 + 2] = col.c[2] + k; d[i * 4 + 3] = a * 242;
    }
    x.putImageData(im, 0, 0);
    return c;
  }));
  const pats = new WeakMap();
  function pat(ctx, c, l) {
    let m = pats.get(ctx); if (!m) { m = {}; pats.set(ctx, m); }
    const k = c * 3 + l;
    return m[k] || (m[k] = ctx.createPattern(tiles[c][l], 'repeat'));
  }
  // one piece of line, a to b, bending through ctl if given
  function wax(ctx, a, ctl, b, c, l, w, ox, oy) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = w;
    ctx.strokeStyle = pat(ctx, c, l);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]);
    if (ctl) ctx.quadraticCurveTo(ctl[0], ctl[1], b[0], b[1]); else ctx.lineTo(b[0], b[1]);
    ctx.stroke();
    // a thin smear with the grain shifted, so going over and over does fill in
    ctx.save(); ctx.globalAlpha = .3; ctx.translate(ox, oy);
    ctx.strokeStyle = pat(ctx, c, 0);
    ctx.beginPath(); ctx.moveTo(a[0] - ox, a[1] - oy);
    if (ctl) ctx.quadraticCurveTo(ctl[0] - ox, ctl[1] - oy, b[0] - ox, b[1] - oy); else ctx.lineTo(b[0] - ox, b[1] - oy);
    ctx.stroke(); ctx.restore();
  }

  // ---------- a five-year-old's capitals ----------
  const FONT = {};
  ('A:062046 1333|B:0006 003041423303 033344453606|C:4130100105163645|D:0006 002042442606|E:40000646 0333|F:400006 0333|' +
    'G:41301001051636454323|H:0006 4046 0343|I:1030 2026 1636|J:1040 3035261605|K:0006 400346|L:000646|M:0600234046|N:06004640|' +
    'O:103041453616050110|P:06003041423303|Q:103041453616050110 2446|R:06003041423303 2346|S:413010010213334445361605|' +
    'T:0040 2026|U:000516364540|V:002640|W:0016233640|X:0046 4006|Y:002340 2326|Z:00400646|0:103041453616050110|1:112026 1636|' +
    '2:01103041420646|3:01103041423323 334445361605|4:300444 3036|5:400003334445361605|6:30100205163645443303|7:004016|' +
    '8:103041423313020110 1304051636454433|9:43130201103041443616|!:2024 2526|?:01103041422324 2526|\':2021|-:1333|.:2526|,:2516')
    .split('|').forEach(g => { FONT[g[0]] = g.slice(2).replace(/[^\d ]/g, '').split(' ').map(s => s.length % 2 ? s.slice(0, -1) : s); });
  FONT['’'] = FONT["'"];

  function wordLines(text, x, y, size, o) {
    o = o || {};
    const r = rng(o.seed || 7), out = [];
    let cx = x, s = size;
    for (const ch of text) {
      const g = FONT[ch];
      if (ch === ' ' || !g) { cx += s * .46; s *= o.shrink || 1; continue; }
      const flip = o.kid && 'SNZJ37'.includes(ch) && r() < .42;
      const rot = (r() - .5) * (o.kid ? .24 : .1), dy = (r() - .5) * s * (o.kid ? .16 : .05), jit = s * (o.kid ? .035 : .018);
      const cs = Math.cos(rot), sn = Math.sin(rot), by = y + dy + (o.slope || 0) * (cx - x);
      for (const st of g) {
        const pts = [];
        for (let i = 0; i < st.length; i += 2) {
          let gx = +st[i]; if (flip) gx = 4 - gx;
          const lx = (gx - 2) * s / 6.4 + (r() - .5) * 2 * jit, ly = (+st[i + 1] - 3) * s / 6 + (r() - .5) * 2 * jit;
          pts.push([cx + s * .31 + lx * cs - ly * sn, by + s * .5 + lx * sn + ly * cs]);
        }
        if (pts.length === 2 && Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]) < s * .01) pts[1][0] += .5;
        out.push(pts);
      }
      cx += s * .82; s *= o.shrink || 1;
    }
    return { lines: out, w: cx - x };
  }
  function cut(lines, step) { // into short pieces, so it can be written rather than appear
    const segs = [];
    for (const pts of lines) for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
      for (let k = 0; k < n; k++) segs.push([[a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], [a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n]]);
    }
    return segs;
  }
  // a scrap of paper with crayon on it: everything the child says
  function scrap(btn, text, ci, h) {
    h = h || 26;
    const pad = 12, w0 = wordLines(text, 0, 0, h, { seed: text.length * 13 + ci }).w - h * .2;
    const c = document.createElement('canvas'), W = Math.ceil(w0 + pad * 2), H = h + pad * 2;
    c.width = W * 2; c.height = H * 2; c.style.width = W + 'px'; c.style.height = H + 'px';
    const x = c.getContext('2d'); x.scale(2, 2);
    for (const s of cut(wordLines(text, pad, pad, h, { seed: text.length * 13 + ci }).lines, 99)) wax(x, s[0], null, s[1], ci, 2, h * .16, 31, 17);
    btn.textContent = ''; btn.appendChild(c);
    return btn;
  }

  // ---------- sound: only after the first touch ----------
  let AC = null, scrapeG = null, lastMove = 0;
  function audio() {
    if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      const b = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = AC.createBufferSource(); src.buffer = b; src.loop = true;
      const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = .6;
      scrapeG = AC.createGain(); scrapeG.gain.value = 0;
      src.connect(f); f.connect(scrapeG); scrapeG.connect(AC.destination); src.start();
    } catch (e) { AC = null; }
  }
  function scrape(v) { if (scrapeG) scrapeG.gain.setTargetAtTime(Math.min(.07, v * .035), AC.currentTime, .03); }
  function clack(f, vol) {
    if (!AC) return;
    const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .45, t + .07);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + .09);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + .1);
  }
  setInterval(() => { if (scrapeG && performance.now() - lastMove > 70) scrape(0); }, 60);

  // ---------- the sheet on the table ----------
  let PW = 900, PH = 1200, px = 0, py = 0, sc = 1, cur = 4;
  let F; // what can be said about the drawing without understanding it
  let mode = 'idle'; // idle | ask | done | away
  function newSheet() {
    const land = innerWidth > (innerHeight - 110) * 1.15;
    PW = land ? 1200 : 900; PH = land ? 900 : 1200;
    paper.width = PW; paper.height = PH;
    const col = PAPERS[S.n % PAPERS.length];
    pctx.fillStyle = col; pctx.fillRect(0, 0, PW, PH);
    const r = rng(S.n * 31 + 5);
    for (let i = 0; i < 2600; i++) {
      pctx.fillStyle = r() < .5 ? 'rgba(255,255,255,.09)' : 'rgba(40,30,10,.07)';
      const l = 2 + r() * 7, a = r() * 6.3;
      pctx.save(); pctx.translate(r() * PW, r() * PH); pctx.rotate(a); pctx.fillRect(0, 0, l, 1.3); pctx.restore();
    }
    F = { land, col, ink: COLS.map(() => 0), total: 0, strokes: 0, loops: 0, cells: new Set(), x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9, said: 0, onTable: 0 };
    mode = 'idle'; lookB.hidden = false;
    layout();
  }
  function layout() {
    const vw = innerWidth, vh = innerHeight, tray = 104, pad = vw < 600 ? 14 : 34, top = vw < 600 ? 14 : 30;
    sc = Math.min((vw - pad * 2) / PW, (vh - tray - top - pad) / PH);
    const w = PW * sc, h = PH * sc;
    px = Math.round((vw - w) / 2); py = Math.round(top + (vh - tray - top - pad - h) / 2);
    sheet.style.left = px + 'px'; sheet.style.top = py + 'px'; sheet.style.width = w + 'px'; sheet.style.height = h + 'px';
    const dpr = Math.min(2, devicePixelRatio || 1);
    marks.width = Math.round(vw * dpr); marks.height = Math.round(vh * dpr);
    tableTransform(dpr);
    for (const st of S.table) drawStroke(mctx, st.p, st.c, 1, 13, st.o, st.o * 1.4);
    mctx.restore();
    if (!fridge.hidden) layoutFridge();
  }
  function tableTransform(dpr) { // crayon on the cloth shows only where the paper is not
    dpr = dpr || Math.min(2, devicePixelRatio || 1);
    mctx.save();
    mctx.setTransform(sc * dpr, 0, 0, sc * dpr, px * dpr, py * dpr);
    mctx.beginPath(); mctx.rect(-9000, -9000, 18000, 18000); mctx.rect(0, 0, PW, PH); mctx.clip('evenodd');
  }
  function drawStroke(ctx, p, c, l, w, ox, oy) {
    if (p.length === 1) { wax(ctx, p[0], null, [p[0][0] + .5, p[0][1]], c, l, w, ox, oy); return; }
    let m0 = p[0];
    for (let i = 1; i < p.length; i++) {
      const m1 = i === p.length - 1 ? p[i] : [(p[i - 1][0] + p[i][0]) / 2, (p[i - 1][1] + p[i][1]) / 2];
      wax(ctx, m0, i === 1 ? null : p[i - 1], m1, c, l, w, ox, oy);
      if (i === 1 && p.length > 2) { m0 = m1; continue; }
      m0 = m1;
    }
  }

  const live = new Map();
  const logical = e => [(e.clientX - px) / sc, (e.clientY - py) / sc];
  const inside = p => p[0] >= 0 && p[1] >= 0 && p[0] <= PW && p[1] <= PH;
  function feat(a, b) {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!inside(b)) return d;
    F.ink[cur] += d; F.total += d;
    F.x0 = Math.min(F.x0, b[0]); F.x1 = Math.max(F.x1, b[0]); F.y0 = Math.min(F.y0, b[1]); F.y1 = Math.max(F.y1, b[1]);
    F.cells.add((b[0] / PW * 12 | 0) + (b[1] / PH * 12 | 0) * 12);
    return d;
  }
  room.addEventListener('pointerdown', e => {
    if (e.target.closest('button') || mode === 'away' || (e.pointerType === 'mouse' && e.button !== 0)) return;
    audio();
    if (document.activeElement === its && mode !== 'ask') its.blur();
    const p = logical(e);
    const st = { p: [p], mid: p, c: cur, t: e.timeStamp, len: 0, out: !inside(p), ins: inside(p), ox: 20 + Math.random() * 60 | 0, lvl: 1 };
    live.set(e.pointerId, st);
    try { room.setPointerCapture(e.pointerId); } catch (x) { /* fine */ }
    feat(p, p);
    wax(pctx, p, null, [p[0] + .5, p[1]], cur, 2, 13, st.ox, st.ox * 1.4);
    tableTransform(); wax(mctx, p, null, [p[0] + .5, p[1]], cur, 2, 13, st.ox, st.ox * 1.4); mctx.restore();
    e.preventDefault();
  });
  room.addEventListener('pointermove', e => {
    const st = live.get(e.pointerId); if (!st) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    let clipped = false;
    for (const ev of (evs.length ? evs : [e])) {
      const p = logical(ev), q = st.p[st.p.length - 1], d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (d < 2.5) continue;
      const dt = Math.max(1, ev.timeStamp - st.t), v = d / dt; st.t = ev.timeStamp;
      const lvl = v < .45 ? 2 : v < 1.7 ? 1 : 0;
      st.lvl = lvl > st.lvl ? st.lvl + 1 : lvl < st.lvl ? st.lvl - 1 : lvl;
      const w = 13.5 - Math.min(3, v);
      const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      wax(pctx, st.mid, q, mid, st.c, st.lvl, w, st.ox, st.ox * 1.4);
      if (!inside(p) || !inside(q)) {
        if (!clipped) { tableTransform(); clipped = true; }
        wax(mctx, st.mid, q, mid, st.c, st.lvl, w, st.ox, st.ox * 1.4);
      }
      st.mid = mid; st.p.push(p); st.len += feat(q, p);
      if (inside(p)) st.ins = true; else if (p[0] < -6 || p[1] < -6 || p[0] > PW + 6 || p[1] > PH + 6) st.out = true;
      S.wear[st.c] = Math.max(.12, S.wear[st.c] - d / 260000);
      lastMove = performance.now(); scrape(.4 + v);
    }
    if (clipped) mctx.restore();
  });
  function up(e) {
    const st = live.get(e.pointerId); if (!st) return;
    live.delete(e.pointerId);
    const a = st.p[0], b = st.p[st.p.length - 1];
    if (st.ins) { F.strokes++; if (st.len > 320 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 70) F.loops++; }
    box.children[st.c].style.setProperty('--len', S.wear[st.c].toFixed(3));
    if (st.out) {
      const keep = st.p.length > 240 ? st.p.filter((_, i) => i % Math.ceil(st.p.length / 240) === 0) : st.p;
      S.table.push({ c: st.c, o: st.ox, p: keep.map(q => [Math.round(q[0]), Math.round(q[1])]) });
      if (S.table.length > 70) S.table.shift();
      F.onTable++; tableSaid++;
      if (tableSaid === 1) murmur(hadTableMarks ? 'That doesn’t come off, you know.' : 'On the PAPER, please.');
      else if (tableSaid === 2) murmur('What did I just say?');
      else if (tableSaid === 4) murmur('I’m not looking. I am not looking.');
    } else {
      const M = [[1800, 'Mm-hm.'], [6500, 'Lovely, darling.'], [14000, 'Gosh. Busy.'], [26000, 'Is there any paper left under there?']];
      if (F.said < M.length && F.total > M[F.said][0]) murmur(M[F.said++][1], 2400);
    }
    save();
  }
  let tableSaid = 0;
  room.addEventListener('pointerup', up);
  room.addEventListener('pointercancel', up);

  // crayons
  COLS.forEach((col, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'cr'; b.setAttribute('aria-label', col.n + ' crayon');
    b.setAttribute('aria-pressed', i === cur ? 'true' : 'false');
    b.style.setProperty('--c', `rgb(${col.c})`); b.style.setProperty('--len', S.wear[i]);
    b.appendChild(document.createElement('i'));
    b.addEventListener('click', () => {
      audio(); clack(900 + i * 60, .05);
      cur = i; [...box.children].forEach((x, k) => x.setAttribute('aria-pressed', k === i ? 'true' : 'false'));
    });
    box.appendChild(b);
  });

  // ---------- the grown-up ----------
  let sayT = 0;
  function show(text, replies, input) {
    clearTimeout(sayT);
    line.textContent = text;
    chips.textContent = '';
    (replies || []).forEach(r => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'scrap'; b.setAttribute('aria-label', r[0]);
      scrap(b, r[0], r[1]); b.addEventListener('click', () => { audio(); clack(520, .06); r[2](); });
      chips.appendChild(b);
    });
    say.classList.toggle('asks', !!(replies && replies.length) || !!input);
    say.classList.toggle('noinput', !input);
    say.classList.add('on');
  }
  function hush() { say.classList.remove('on'); }
  function murmur(text, ms) {
    if (mode === 'ask' || mode === 'done') return;
    show(text); sayT = setTimeout(hush, ms || 3200);
  }

  const SHAPES = {
    tiny: ['an ant', 'a crumb', 'a pea', 'a full stop'],
    full: ['a storm', 'a carpet', 'the weather', 'porridge'],
    wide: ['a sausage dog', 'a snake', 'a bus', 'a very long cat'],
    tall: ['a giraffe', 'a lamp post', 'a very tall man', 'a leek'],
    loop: ['a potato', 'a balloon', 'an egg', 'a plate'],
    busy: ['spaghetti', 'a hedge', 'a bird’s nest', 'a crowd'],
    else: ['a dog', 'a horse', 'a boat', 'a tree', 'a tractor']
  };
  const BYCOL = [
    ['a fire engine', 'a tomato', 'somebody very cross'], ['a carrot', 'a tiger', 'a goldfish'],
    ['a banana', 'a fried egg', 'some cheese'], ['a crocodile', 'a cabbage', 'a frog'],
    ['a whale', 'a puddle', 'a policeman'], ['a pig', 'a prawn', 'some ham'],
    ['a bear', 'a sausage', 'some mud'], ['a spider', 'a crow', 'a hole']
  ];
  let guesses = [], step = 0, firstLine = '';
  function look() {
    audio();
    if (mode === 'ask') {
      const was = line.textContent; if (was === 'I AM looking.') return;
      line.textContent = 'I AM looking.'; setTimeout(() => { if (line.textContent === 'I AM looking.') line.textContent = was; }, 1500);
      return;
    }
    if (mode !== 'idle') return;
    clack(640, .07);
    const dom = F.ink.indexOf(Math.max(...F.ink));
    if (F.total < 12) { guesses = ['snow', 'a polar bear, in the snow']; firstLine = 'Oh! It’s very… calm. Is it snow?'; }
    else {
      const bw = F.x1 - F.x0 + 14, bh = F.y1 - F.y0 + 14, asp = bw / bh, fill = F.cells.size / 144;
      const k = bw * bh < PW * PH * .03 ? 'tiny' : fill > .62 ? 'full' : asp > 2.2 ? 'wide' : asp < .45 ? 'tall'
        : (F.loops && F.strokes <= 4) ? 'loop' : F.strokes > 26 ? 'busy' : 'else';
      guesses = [pick(SHAPES[k]), pick(BYCOL[dom])];
      firstLine = `Oh, that’s lovely! Is it… ${guesses[0]}?`;
    }
    step = 0; mode = 'ask'; nextAsk();
  }
  function nextAsk() {
    const L = [firstLine, `No. No, of course not. Is it ${guesses[1]}?`, 'Hm. Is it… is it me?', 'I give up. You tell me.'];
    if (step > 3) return finish(null);
    show(L[step], [['NO!', 0, () => { step++; nextAsk(); }]], true);
    its.value = '';
  }
  function answer() {
    if (mode !== 'ask') return;
    audio();
    let x = its.value.replace(/\s+/g, ' ').trim().replace(/^(no+\b[,!. ]*)+/i, '').replace(/^(it[’']?s|it is|that[’']?s|its)\s+/i, '').replace(/[.!]+$/, '').slice(0, 24).trim();
    if (!x) { step++; return nextAsk(); }
    const g = step === 0 ? guesses[0] : step === 1 ? guesses[1] : 'you';
    const noun = s => s.toLowerCase().replace(/^(a|an|the|some)\s+/, '');
    let said;
    if (/^(yes|yeah|yep|yup)\b/i.test(x)) { x = step > 2 ? 'a secret' : g; said = step > 2 ? 'A secret. Fine.' : 'I KNEW it.'; }
    else if (step < 3 && noun(x) === noun(g)) said = 'That’s what I SAID.';
    else said = `${x[0].toUpperCase() + x.slice(1)}! Of COURSE it is. I can see it now.`;
    finish(x, said);
  }
  lookB.addEventListener('click', look);
  tell.addEventListener('click', answer);
  its.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); answer(); } e.stopPropagation(); });

  let title = null;
  function finish(x, said) {
    mode = 'done'; title = x; lookB.hidden = true; its.blur();
    const dom = F.ink.indexOf(Math.max(...F.ink)), fill = F.cells.size / 144;
    if (!x) { show('Well. It’s very good, whatever it is.'); sayT = setTimeout(askFridge, still ? 1600 : 2300); return; }
    const praise = F.onTable ? ' And some of the table.' : F.total < 12 ? '' : fill > .62 ? ' You’ve used the whole page.' : fill < .05 ? ' Very neat.' : ` I love the ${COLS[dom].n}.`;
    show(said + praise);
    writeTitle(x.toUpperCase(), () => { sayT = setTimeout(askFridge, 1500); });
  }
  function askFridge() { show('Shall we put it on the fridge?', [['YES!', 3, toFridge]], false); }

  function writeTitle(text, done) {
    // big if it fits; otherwise smaller, on two lines, and smaller still toward the edge
    const words = text.split(' ');
    let s0, rows;
    for (s0 = PH * .09; s0 >= PH * .042; s0 -= PH * .004) {
      const per = Math.floor(PW * .86 / (s0 * .8));
      rows = []; let ln = '';
      for (const w of words) { if (!ln) ln = w; else if ((ln + ' ' + w).length <= per) ln += ' ' + w; else { rows.push(ln); ln = w; } }
      rows.push(ln);
      if (rows.length <= 2 && rows.every(r => r.length <= per)) break;
    }
    const L = { lines: [] };
    rows.forEach((r, k) => {
      const one = wordLines(r, PW * (.06 + k * .03), PH - s0 * 1.5 - (rows.length - 1 - k) * s0 * 1.22, s0,
        { kid: true, seed: S.n * 17 + text.length + k * 5, shrink: r.length > 7 ? .986 : 1, slope: -.015 - Math.random() * .04 });
      L.lines.push(...one.lines);
    });
    const segs = cut(L.lines, s0 * .22), w = Math.max(7, s0 * .13);
    let i = 0;
    (function go() {
      if (mode !== 'done') return;
      const k = still ? segs.length : 3;
      for (let j = 0; j < k && i < segs.length; j++, i++) wax(pctx, segs[i][0], null, segs[i][1], cur, 2, w, 23, 41);
      if (i < segs.length) { lastMove = performance.now(); scrape(.9); requestAnimationFrame(go); } else done();
    })();
  }

  // ---------- the fridge ----------
  const SLOTS = {
    wide: [[45, 58, 1, -2], [20, 62, .7, 3], [70, 64, .7, -4], [30, 24, .58, 5], [60, 23, .58, -3], [9, 27, .46, -6]],
    tall: [[48, 55, 1, -2], [27, 28, .6, 4], [70, 30, .6, -3], [25, 81, .52, -5], [72, 80, .52, 3], [26, 8, .36, 6]]
  };
  function toFridge() {
    if (mode !== 'done') return;
    mode = 'away'; hush();
    const t = document.createElement('canvas'), k = 440 / Math.max(PW, PH);
    t.width = Math.round(PW * k); t.height = Math.round(PH * k);
    t.getContext('2d').drawImage(paper, 0, 0, t.width, t.height);
    const d = new Date();
    S.pics.unshift({
      img: t.toDataURL('image/jpeg', .8), land: F.land, title,
      note: (title ? `“${title}”` : `${guesses[0]} (?)`) + `  ${d.getDate()}.${d.getMonth() + 1}.${String(d.getFullYear()).slice(2)}`
    });
    let made = false;
    if (S.pics.length > 6) { S.pics.length = 6; S.gone++; made = true; }
    S.n++; save();
    sheet.classList.add('lift');
    setTimeout(() => showFridge(true, made), still ? 60 : 620);
  }
  function showFridge(isNew, madeRoom) {
    fridge.hidden = false; room.setAttribute('aria-hidden', 'true');
    layoutFridge(isNew);
    if (isNew) {
      setTimeout(() => clack(210, .25), still ? 0 : 430);
      const n = S.pics.length;
      setTimeout(() => {
        mode = 'idle';
        murmur(madeRoom ? (S.gone > 1 ? 'The old ones are safe. They’re in a drawer.' : 'We’ll just make a bit of room.')
          : n === 1 ? 'There. Pride of place.' : pick(['There. Next to the others.', 'There. Where everyone can see it.', 'There. Granny will love that.']), 3600);
        mode = 'away';
      }, 900);
    }
  }
  function layoutFridge(isNew) {
    const tall = innerHeight > innerWidth * 1.05;
    fridge.classList.toggle('tall', tall);
    const slots = tall ? SLOTS.tall : SLOTS.wide;
    pins.textContent = ''; shade.hidden = true;
    S.pics.forEach((p, i) => {
      const s = slots[i], b = document.createElement('button');
      b.type = 'button'; b.className = 'pic' + (p.land ? ' land' : '') + (i === 0 && isNew ? ' new' : '');
      b.style.cssText = `--x:${s[0]}%;--y:${s[1]}%;--k:${s[2]};--r:${s[3]}deg;z-index:${10 - i}`;
      const im = new Image(); im.src = p.img; im.draggable = false;
      im.alt = p.title ? `A crayon drawing. It is ${p.title}.` : 'A crayon drawing. Nobody was told what it is.';
      const m = document.createElement('span'); m.className = 'mag'; m.style.setProperty('--m', MAGS[(S.n - i + 60) % MAGS.length]);
      const nt = document.createElement('span'); nt.className = 'note'; nt.textContent = p.note;
      b.append(im, m, nt);
      b.addEventListener('click', () => zoom(b));
      pins.appendChild(b);
    });
  }
  function zoom(b) {
    const was = b.classList.contains('big');
    pins.querySelectorAll('.big').forEach(x => x.classList.remove('big'));
    if (!was) b.classList.add('big');
    shade.hidden = was; audio(); clack(was ? 210 : 320, .12);
  }
  shade.addEventListener('click', () => { const b = pins.querySelector('.big'); if (b) zoom(b); });
  addEventListener('keydown', e => { if (e.key === 'Escape') { const b = pins.querySelector('.big'); if (b) zoom(b); } });

  // a set of letters with one vowel in it, as they all are by now
  const LET = 'BKRTWXQ7E', LC = ['#d8262f', '#2a62c8', '#f2c21c', '#2f9a52', '#f07f22'];
  if (!Array.isArray(S.mags) || S.mags.length !== LET.length) {
    const r = rng(1936);
    S.mags = [...LET].map((_, i) => [7 + i * 10 + r() * 4, 79 + r() * 6 - (i % 3) * 2]);
    S.mags[4] = [10, 43]; S.mags[8] = [82, 70];
  }
  [...LET].forEach((ch, i) => {
    const d = document.createElement('div'), r = rng(i + 3);
    d.className = 'letter'; d.textContent = ch; d.tabIndex = 0; d.setAttribute('role', 'button');
    d.setAttribute('aria-label', `Magnetic letter ${ch}. Drag it, or move it with the arrow keys.`);
    d.style.setProperty('--c', LC[i % LC.length]); d.style.setProperty('--r', ((r() - .5) * 30).toFixed(1) + 'deg');
    const place = () => { d.style.setProperty('--x', S.mags[i][0] + '%'); d.style.setProperty('--y', S.mags[i][1] + '%'); };
    place();
    let grab = null;
    d.addEventListener('pointerdown', e => { audio(); grab = [e.clientX, e.clientY, S.mags[i][0], S.mags[i][1]]; d.setPointerCapture(e.pointerId); d.style.zIndex = 31; e.preventDefault(); });
    d.addEventListener('pointermove', e => {
      if (!grab) return;
      S.mags[i] = [Math.max(3, Math.min(93, grab[2] + (e.clientX - grab[0]) / innerWidth * 100)), Math.max(3, Math.min(96, grab[3] + (e.clientY - grab[1]) / innerHeight * 100))];
      place();
    });
    const drop = () => { if (!grab) return; grab = null; d.style.zIndex = ''; clack(260, .16); save(); };
    d.addEventListener('pointerup', drop); d.addEventListener('pointercancel', drop);
    d.addEventListener('keydown', e => {
      const k = { ArrowLeft: [-1.5, 0], ArrowRight: [1.5, 0], ArrowUp: [0, -1.5], ArrowDown: [0, 1.5] }[e.key];
      if (!k) return;
      e.preventDefault();
      S.mags[i] = [Math.max(3, Math.min(93, S.mags[i][0] + k[0])), Math.max(3, Math.min(96, S.mags[i][1] + k[1]))]; place(); save();
    });
    mags.appendChild(d);
  });

  // the calendar is this month, with today ringed in biro
  (() => {
    const now = new Date(), y = now.getFullYear(), m = now.getMonth();
    const b = document.createElement('b'); b.textContent = now.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    const g = document.createElement('div');
    const lead = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
    for (let i = 0; i < lead; i++) g.appendChild(document.createElement('span'));
    for (let dd = 1; dd <= days; dd++) { const s = document.createElement('span'); s.textContent = dd; if (dd === now.getDate()) s.className = 'today'; g.appendChild(s); }
    cal.append(b, g);
  })();

  againB.addEventListener('click', () => {
    audio(); clack(640, .07); hush();
    pins.querySelectorAll('.big').forEach(x => x.classList.remove('big')); shade.hidden = true;
    fridge.hidden = true; room.removeAttribute('aria-hidden');
    sheet.classList.remove('lift'); sheet.classList.add('under');
    newSheet();
    void sheet.offsetWidth; sheet.classList.remove('under');
  });

  // ---------- begin ----------
  scrap(lookB, 'LOOK!', 4, innerWidth < 500 ? 22 : 30);
  scrap(againB, 'ANOTHER ONE!', 0, innerWidth < 500 ? 22 : 30);
  newSheet();
  addEventListener('resize', layout);
  if (S.pics.length) { mode = 'away'; sheet.classList.add('lift'); showFridge(false); }
  else setTimeout(() => { if (mode === 'idle' && !F.total) murmur('Here you are. Paper. I’m just on the phone.', 3600); }, 900);
})();
