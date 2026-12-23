// 42. And no letting me
// A game of pairs against a six-year-old. The aim is to lose, and she is
// watching for exactly that. Nothing is data: the child and all she says
// are invented.

const L42 = {
  cards: [], phase: 'idle', turnNo: 0, her: 0, you: 0, S: 0,
  first: null, t1: 0, gifts: [], gen: 0, cheats: 0, nextBase: 0
};

(function () {
  'use strict';
  const G = L42;
  const $ = id => document.getElementById(id);
  const room = $('room'), herEl = $('her'), table = $('table'), deck = $('deck');
  const pad = $('pad'), arms = $('arms'), sayEl = $('say');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const STOP = {};

  // ---------- the record, in her handwriting ----------
  let rec = { her: 0, you: 0, off: 0, streak: 0 };
  try {
    const r = JSON.parse(localStorage.getItem('l42') || 'null');
    if (r && typeof r.her === 'number') rec = Object.assign(rec, r);
  } catch (e) { /* no storage, no record */ }
  const save = () => { try { localStorage.setItem('l42', JSON.stringify(rec)); } catch (e) { /* fine */ } };

  // ---------- pictures ----------
  const C = { r: '#e2412d', b: '#2f6fd0', g: '#2f9e5b', y: '#f2b824', o: '#f08a24', p: '#ef7fa6', n: '#8a5a33', k: '#1f2a5c', v: '#7a4fc0', w: '#ffffff' };
  const PICS = {
    sun: () => {
      let s = '';
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        s += `<line x1="${50 + Math.cos(a) * 29}" y1="${50 + Math.sin(a) * 29}" x2="${50 + Math.cos(a) * 42}" y2="${50 + Math.sin(a) * 42}" stroke="${C.o}" stroke-width="7" stroke-linecap="round"/>`;
      }
      return s + `<circle cx="50" cy="50" r="21" fill="${C.y}"/>`;
    },
    moon: () => `<path d="M64 14 A37 37 0 1 0 64 86 A29 29 0 1 1 64 14Z" fill="${C.b}"/>`,
    star: () => {
      let p = '';
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 17 : 40;
        p += `${50 + Math.cos(a) * r},${52 + Math.sin(a) * r} `;
      }
      return `<polygon points="${p}" fill="${C.p}" stroke="${C.p}" stroke-width="5" stroke-linejoin="round"/>`;
    },
    fish: () => `<polygon points="64,50 90,30 90,70" fill="${C.o}"/><ellipse cx="44" cy="50" rx="30" ry="19" fill="${C.o}"/><circle cx="30" cy="45" r="4.5" fill="${C.k}"/><path d="M48 38 Q56 50 48 62" fill="none" stroke="${C.w}" stroke-width="4" stroke-linecap="round"/>`,
    apple: () => `<circle cx="40" cy="58" r="23" fill="${C.r}"/><circle cx="60" cy="58" r="23" fill="${C.r}"/><path d="M50 38 Q50 26 56 20" fill="none" stroke="${C.n}" stroke-width="5" stroke-linecap="round"/><ellipse cx="66" cy="26" rx="11" ry="6" fill="${C.g}" transform="rotate(-25 66 26)"/>`,
    boat: () => `<polygon points="12,62 88,62 72,82 28,82" fill="${C.b}"/><line x1="48" y1="62" x2="48" y2="14" stroke="${C.n}" stroke-width="5" stroke-linecap="round"/><polygon points="54,18 54,54 84,54" fill="${C.o}"/><polygon points="42,26 42,54 22,54" fill="${C.r}"/>`,
    house: () => `<rect x="26" y="46" width="48" height="38" fill="${C.p}"/><polygon points="16,50 50,18 84,50" fill="${C.k}"/><rect x="43" y="60" width="14" height="24" fill="${C.n}"/><rect x="62" y="24" width="9" height="16" fill="${C.k}"/>`,
    tree: () => `<rect x="43" y="56" width="14" height="32" rx="2" fill="${C.n}"/><circle cx="50" cy="40" r="28" fill="${C.g}"/><circle cx="40" cy="34" r="4" fill="${C.r}"/><circle cx="60" cy="44" r="4" fill="${C.r}"/><circle cx="52" cy="24" r="4" fill="${C.r}"/>`,
    cat: () => `<polygon points="26,44 28,14 48,34" fill="${C.k}"/><polygon points="74,44 72,14 52,34" fill="${C.k}"/><circle cx="50" cy="54" r="27" fill="${C.k}"/><ellipse cx="40" cy="50" rx="5" ry="7" fill="${C.y}"/><ellipse cx="60" cy="50" rx="5" ry="7" fill="${C.y}"/><polygon points="46,61 54,61 50,66" fill="${C.p}"/><path d="M30 62 L14 58 M30 66 L14 70 M70 62 L86 58 M70 66 L86 70" stroke="${C.k}" stroke-width="2.5" stroke-linecap="round"/>`,
    duck: () => `<ellipse cx="44" cy="64" rx="30" ry="19" fill="${C.y}"/><circle cx="68" cy="38" r="15" fill="${C.y}"/><polygon points="80,34 96,40 80,45" fill="${C.o}"/><circle cx="71" cy="34" r="3.2" fill="${C.k}"/><path d="M30 62 Q44 74 56 62" fill="none" stroke="${C.o}" stroke-width="4" stroke-linecap="round"/>`,
    flower: () => {
      let s = `<path d="M50 50 Q46 72 50 92" fill="none" stroke="${C.g}" stroke-width="6" stroke-linecap="round"/><ellipse cx="62" cy="78" rx="11" ry="5" fill="${C.g}" transform="rotate(-30 62 78)"/>`;
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        s += `<circle cx="${50 + Math.cos(a) * 17}" cy="${38 + Math.sin(a) * 17}" r="12" fill="${C.v}"/>`;
      }
      return s + `<circle cx="50" cy="38" r="10" fill="${C.y}"/>`;
    },
    car: () => `<path d="M26 50 L34 30 H64 L74 50Z" fill="${C.g}"/><rect x="10" y="48" width="80" height="22" rx="8" fill="${C.g}"/><polygon points="38,35 48,35 48,48 33,48" fill="${C.w}"/><polygon points="52,35 62,35 68,48 52,48" fill="${C.w}"/><circle cx="30" cy="72" r="10" fill="${C.k}"/><circle cx="70" cy="72" r="10" fill="${C.k}"/><circle cx="30" cy="72" r="4" fill="${C.w}"/><circle cx="70" cy="72" r="4" fill="${C.w}"/>`
  };
  const KINDS = Object.keys(PICS);

  // ---------- her ----------
  const SKIN = '#b8743c', HAIR = '#2b1a12', PJ = '#d8372a', PJ2 = '#2c3a7c';
  herEl.innerHTML = `<svg viewBox="0 0 300 210" aria-hidden="true">
    <ellipse cx="98" cy="198" rx="50" ry="14" fill="${PJ2}"/><ellipse cx="202" cy="198" rx="50" ry="14" fill="${PJ2}"/>
    <path d="M66 204 Q64 150 112 144 H188 Q236 150 234 204Z" fill="${PJ}"/>
    <g fill="#fff6dc"><circle cx="96" cy="170" r="4"/><circle cx="130" cy="186" r="4"/><circle cx="168" cy="172" r="4"/><circle cx="204" cy="188" r="4"/><circle cx="150" cy="158" r="4"/><circle cx="112" cy="196" r="4"/><circle cx="188" cy="156" r="4"/></g>
    <g id="h-head">
      <circle cx="80" cy="66" r="25" fill="${HAIR}"/><circle cx="220" cy="66" r="25" fill="${HAIR}"/>
      <circle cx="101" cy="72" r="7" fill="${C.y}"/><circle cx="199" cy="72" r="7" fill="${C.y}"/>
      <circle cx="150" cy="88" r="66" fill="${HAIR}"/>
      <g id="h-front">
        <circle cx="150" cy="96" r="58" fill="${SKIN}"/>
        <path d="M92 92 Q96 40 150 38 Q204 40 208 92 Q190 62 150 70 Q112 60 92 92Z" fill="${HAIR}"/>
        <circle id="h-ck1" cx="112" cy="116" r="11" fill="#e0573f" opacity=".25"/><circle id="h-ck2" cx="188" cy="116" r="11" fill="#e0573f" opacity=".25"/>
        <clipPath id="h-c1"><ellipse cx="126" cy="96" rx="13" ry="14"/></clipPath>
        <clipPath id="h-c2"><ellipse cx="174" cy="96" rx="13" ry="14"/></clipPath>
        <g clip-path="url(#h-c1)"><rect x="110" y="80" width="32" height="32" fill="#fff"/><circle id="h-p1" cx="126" cy="96" r="6.5" fill="#1a0f0a"/><rect id="h-l1" x="110" y="80" width="32" height="0" fill="#9c5f2e"/><rect id="h-u1" x="110" y="112" width="32" height="0" fill="#9c5f2e"/></g>
        <g clip-path="url(#h-c2)"><rect x="158" y="80" width="32" height="32" fill="#fff"/><circle id="h-p2" cx="174" cy="96" r="6.5" fill="#1a0f0a"/><rect id="h-l2" x="158" y="80" width="32" height="0" fill="#9c5f2e"/><rect id="h-u2" x="158" y="112" width="32" height="0" fill="#9c5f2e"/></g>
        <line id="h-b1" x1="112" y1="76" x2="138" y2="76" stroke="${HAIR}" stroke-width="5" stroke-linecap="round"/>
        <line id="h-b2" x1="162" y1="76" x2="188" y2="76" stroke="${HAIR}" stroke-width="5" stroke-linecap="round"/>
        <path id="h-m" d="" fill="none" stroke="#5a1f16" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
        <g id="h-tears" opacity="0" fill="#bfe3ff"><path d="M118 112 q-6 12 0 16 q6 -4 0 -16Z"/><path d="M182 112 q-6 12 0 16 q6 -4 0 -16Z"/></g>
      </g>
      <g id="h-back" opacity="0"><circle cx="150" cy="92" r="60" fill="${HAIR}"/><path d="M150 30 V96" stroke="#4a3022" stroke-width="3"/></g>
    </g></svg>`;
  const hq = id => herEl.querySelector('#' + id);
  const hP = [hq('h-p1'), hq('h-p2')], hL = [hq('h-l1'), hq('h-l2')], hU = [hq('h-u1'), hq('h-u2')];
  const hB = [hq('h-b1'), hq('h-b2')], hM = hq('h-m'), hTears = hq('h-tears');
  const hFront = hq('h-front'), hBack = hq('h-back'), hCk = [hq('h-ck1'), hq('h-ck2')];

  const MOUTH = {
    smile: ['M132 122 Q150 138 168 122', 'none'],
    grin: ['M126 118 Q150 150 174 118 Z', '#5a1f16'],
    flat: ['M137 127 L163 127', 'none'],
    oh: ['M150 118 a7 9 0 1 0 0.1 0 Z', '#5a1f16'],
    wobble: ['M132 128 Q138 121 144 128 Q150 135 156 128 Q162 121 168 128', 'none'],
    frown: ['M134 133 Q150 119 166 133', 'none'],
    wail: ['M132 136 Q150 108 168 136 Q150 128 132 136Z', '#5a1f16'],
    smug: ['M134 124 Q156 134 168 118', 'none'],
    side: ['M138 128 Q150 124 164 130', 'none']
  };
  // expression: mouth, lid (0..1 from above), under (0..1 from below, a squint), brow (-1 sad .. 1 cross), look
  const face = { mouth: 'smile', lid: 0.08, under: 0, brow: 0, tears: 0, lookYou: false, away: false, bounce: 0 };
  let expr = null, exprUntil = 0, blinkAt = performance.now() + 2000, blinkEnd = 0;
  function setExpr(e, ms) { expr = e; exprUntil = performance.now() + (ms || 1800); }
  function baseExpr() {
    const S = G.S, lead = G.you - G.her;
    if (G.phase === 'idle' || G.phase === 'over') return { mouth: 'smile', lid: 0.08, brow: 0 };
    if (S > 0.72) return { mouth: 'flat', lid: 0.5, under: 0.3, brow: 1, lookYou: true };
    if (S > 0.4) return { mouth: 'side', lid: 0.36, under: 0.15, brow: 0.55 };
    if (lead >= 3) return { mouth: 'wobble', lid: 0.1, brow: -0.8 };
    if (lead <= -3) return { mouth: 'smug', lid: 0.2, brow: 0.1 };
    return { mouth: 'smile', lid: 0.08, brow: 0 };
  }

  // ---------- layout ----------
  let W = 0, H = 0, hh = 0, bh = 0, hw = 0, hcx = 0, cw = 60, ch = 80, cols = 6, rows = 4, gx = 0, gy = 0, gap = 8;
  let herBox = { x: 0, y: 0, k: 1 };
  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  const hands = [{ x: 0, y: 0, tx: 0, ty: 0 }, { x: 0, y: 0, tx: 0, ty: 0 }];
  let pointer = { x: 0, y: 0, t: 0 };

  function hpt(vx, vy) { return { x: herBox.x + vx * herBox.k, y: herBox.y + vy * herBox.k }; }
  function restHand(i) { return hpt(i ? 232 : 68, 203); }

  function layout() {
    W = room.clientWidth; H = room.clientHeight;
    hh = clamp(H * 0.27, 118, 270);
    bh = clamp(H * 0.12, 60, 120);
    hw = Math.min(W * 0.62, (hh - 4) * 300 / 210);
    hcx = W < 720 ? Math.max(hw / 2 + 6, W * 0.33) : W * 0.5;
    const hhh = hw * 210 / 300;
    herBox = { x: hcx - hw / 2, y: hh - hhh, k: hw / 300 };
    herEl.style.width = hw + 'px'; herEl.style.height = hhh + 'px';
    herEl.style.left = herBox.x + 'px'; herEl.style.top = herBox.y + 'px';
    // the grid: whichever arrangement gives the largest card
    const aw = W - 24, ah = H - hh - bh - 26;
    let best = 0;
    for (const c of [8, 6, 4, 3]) {
      const r = 24 / c;
      const g = Math.max(5, Math.min(aw, ah) * 0.016);
      const w = Math.min((aw - g * (c - 1)) / c, ((ah - g * (r - 1)) / r) * 0.76);
      if (w > best) { best = w; cols = c; rows = r; gap = g; }
    }
    cw = Math.floor(Math.min(best, 150)); ch = Math.floor(cw / 0.76);
    gx = (W - (cols * cw + (cols - 1) * gap)) / 2;
    gy = hh + 16 + (ah - (rows * ch + (rows - 1) * gap)) / 2;
    room.style.setProperty('--cw', cw + 'px'); room.style.setProperty('--ch', ch + 'px');
    deck.style.transform = `translate(${W / 2 - cw / 2}px,${gy + (rows * ch + (rows - 1) * gap) / 2 - ch / 2}px)`;
    // the pad
    const pw = clamp(bh * 1.25, 84, 170), ph = pw * 0.74;
    pad.style.width = pw + 'px'; pad.style.height = ph + 'px';
    pad.style.transform = `translate(${Math.max(64, W * 0.06)}px,${H - ph - 8}px) rotate(-3deg)`;
    // the bubble
    const bx = hcx + hw * 0.34;
    sayEl.style.left = Math.min(bx, W - 150) + 'px';
    sayEl.style.maxWidth = Math.max(140, Math.min(340, W - bx - 10)) + 'px';
    sayEl.style.top = 'auto';
    sayEl.style.bottom = (H - herBox.y - 96 * herBox.k) + 'px';
    for (const c of G.cards) place(c, true);
    for (let i = 0; i < 2; i++) if (!hands[i].busy) { const r = restHand(i); hands[i].tx = r.x; hands[i].ty = r.y; if (!hands[i].x) { hands[i].x = r.x; hands[i].y = r.y; } }
    arms.setAttribute('viewBox', `0 0 ${W} ${H}`);
    drawPad();
  }

  function slotXY(s) { return { x: gx + (s % cols) * (cw + gap), y: gy + Math.floor(s / cols) * (ch + gap) }; }
  function deckXY() { return { x: W / 2 - cw / 2, y: gy + (rows * ch + (rows - 1) * gap) / 2 - ch / 2 }; }
  function pileXY(owner, k, j) {
    const sc = 0.5;
    if (owner === 'her') {
      const x0 = hcx + hw * 0.4, room_ = W - x0 - cw * 0.8 - 8;
      const step = Math.max(3, Math.min(cw * 0.3, room_ / 11));
      return { x: x0 + k * step + j * 3 - cw * 0.25, y: hh - ch * 0.72 - j * 3, r: -6 + k * 1.3 + j * 5, s: sc };
    }
    const x0 = W - cw * 0.8 - 12, room_ = x0 - Math.max(64, W * 0.06) - clamp(bh * 1.25, 84, 170) - 20;
    const step = Math.max(3, Math.min(cw * 0.3, room_ / 11));
    return { x: x0 - k * step - j * 3, y: H - ch * 0.78 - 6 - j * 3, r: 5 - k * 1.2 + j * 5, s: sc };
  }
  function setT(c, x, y, r, s) { c.el.style.transform = `translate(${x}px,${y}px) rotate(${r}deg) scale(${s})`; c.cx = x + cw / 2; c.cy = y + ch / 2; }
  function place(c) {
    if (c.st === 'deck') { const d = deckXY(); setT(c, d.x, d.y, c.jr * 3, 1); }
    else if (c.st === 'gone') { const p = pileXY(c.owner, c.pk, c.pj); setT(c, p.x, p.y, p.r, p.s); }
    else { const p = slotXY(c.slot); setT(c, p.x + c.jx * gap, p.y + c.jy * gap, c.jr, 1); }
  }

  // ---------- the pad ----------
  function tally(n, x0, y0, seed) {
    let s = '', r = seed;
    const j = () => { r = (r * 16807 + 11) % 2147483647; return (r % 1000) / 1000 - 0.5; };
    n = Math.min(n, 20);
    for (let i = 0; i < n; i++) {
      const g = Math.floor(i / 5), k = i % 5, row = Math.floor(g / 2), gc = g % 2;
      const bx = x0 + gc * 24, by = y0 + row * 24;
      if (k < 4) s += `<path d="M${bx + k * 5 + j() * 2} ${by + j() * 2} Q${bx + k * 5 + j() * 3} ${by + 9} ${bx + k * 5 + j() * 2} ${by + 17 + j() * 3}"/>`;
      else s += `<path d="M${bx - 3 + j() * 2} ${by + 13 + j() * 3} L${bx + 19 + j() * 2} ${by + 3 + j() * 3}"/>`;
    }
    return s;
  }
  function drawPad() {
    let sc = '';
    for (let i = 0; i < Math.min(rec.off, 9); i++) {
      const x = 12 + i * 11;
      sc += `<path d="M${x} 82 q3 -7 6 0 q-5 4 -5 -3 q4 -6 8 2" />`;
    }
    pad.innerHTML = `<svg viewBox="0 0 120 89"><g fill="none" stroke="#1d8a55" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
      <path d="M10 22 L11 8 L17 17 L23 7 L24 22 M40 8 H31 L32 22 H41 M32 15 H38"/>
      <path d="M68 7 L73 14 L79 7 M73 14 L73 23 M90 8 q-7 7 0 14 q7 -7 0 -14 M100 8 q-2 15 5 14 q6 0 4 -14"/>
      <path d="M58 4 Q60 40 59 74" stroke-width="2"/>
      ${tally(rec.her, 8, 30, 7)}${tally(rec.you, 68, 30, 99)}</g>
      <g fill="none" stroke="#c23b2a" stroke-width="1.6" stroke-linecap="round">${sc}</g></svg>`;
  }

  // ---------- sound ----------
  let ac = null, noiseBuf = null;
  function wake() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function burst(f, q, vol, dur, when) {
    if (!ac) return;
    const t = ac.currentTime + (when || 0);
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q;
    const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(b); b.connect(g); g.connect(ac.destination);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  function thump(when) {
    if (!ac) return;
    const t = ac.currentTime + (when || 0);
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.09);
    g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.14);
  }
  const sFlip = () => burst(2600, 1.2, 0.16, 0.06);
  const sTake = () => { burst(1800, 1, 0.14, 0.07); burst(1800, 1, 0.14, 0.07, 0.09); thump(0.1); };
  const sScribble = () => { for (let i = 0; i < 4; i++) burst(4200, 3, 0.07, 0.11, i * 0.13); };
  // a small voice: sawtooth through two formants
  function voice(notes) {
    if (!ac) return;
    const t0 = ac.currentTime + 0.05;
    for (const [at, f, dur, slide] of notes) {
      const t = t0 + at;
      const o = ac.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(f, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + dur);
      const f1 = ac.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 1000; f1.Q.value = 4;
      const f2 = ac.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 2900; f2.Q.value = 6;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.22, t + 0.03);
      g.gain.setValueAtTime(0.22, t + dur * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + dur);
      o.connect(f1); o.connect(f2); f1.connect(g); f2.connect(g); g.connect(ac.destination);
      o.start(t); o.stop(t + dur + 0.02);
    }
  }
  const sTaunt = () => voice([[0, 784, 0.27], [0.3, 784, 0.27], [0.6, 659, 0.27], [0.9, 880, 0.14], [1.05, 784, 0.27], [1.35, 659, 0.45]]);
  const sHa = () => voice([[0, 700, 0.12, 1.25]]);
  const sHmm = () => voice([[0, 520, 0.3, 0.8]]);
  const sWail = () => voice([[0, 620, 0.5, 0.8], [0.6, 600, 0.7, 0.7]]);

  // ---------- speech ----------
  let sayT = 0;
  function say(t, ms) {
    clearTimeout(sayT);
    sayEl.textContent = t;
    sayEl.classList.add('on');
    sayT = setTimeout(() => sayEl.classList.remove('on'), ms || 2400 + t.length * 45);
  }
  const LINES = {
    herYes: ['YES.', 'I knew it. I KNEW it.', 'that\u2019s mine.', 'I\u2019m really good at this.', 'ha!', 'another one for me.'],
    herNo: ['hmm.', 'not that one.', 'oh.', 'bum.', 'I nearly knew that.'],
    slip: ['it MOVED.', 'no! it was THERE before.', 'somebody moved it.'],
    youYes: ['\u2026lucky.', 'ok. ok.', 'you\u2019re not allowed to be good.', 'that was a fluke.', 'fine.'],
    youLead: ['you\u2019re winning. stop winning.', 'this isn\u2019t fair, you\u2019re old.', 'I\u2019m not losing. I\u2019m just behind.'],
    youNo: ['ha.', 'nope!', 'my go.', 'wrong!', 'my turn my turn.'],
    near: ['SO close. I know where it is!', 'nearly! it\u2019s the one next to it!', 'ooh. not quite. MY go.'],
    there1: ['it was RIGHT there!', 'you forgot! I didn\u2019t forget.', 'ha! I know where that one is.'],
    there2: ['you SAW that one.', 'hang on. you turned that one over before.', 'you did know that one.'],
    there3: ['\u2026are you letting me?', 'you did that on PURPOSE.', 'you\u2019re not trying. I can tell.'],
    gift1: ['you didn\u2019t see it!! ha!', 'you missed one. I\u2019m not saying where.'],
    gift2: ['you saw that. I KNOW you saw that.', 'why didn\u2019t you take it?'],
    looked1: ['you already looked at that one.', 'that one AGAIN?', 'we know what that one is.'],
    looked2: ['you keep turning over the same ones.', 'why do you keep picking that one?', 'pick a NEW one. you\u2019re being weird.'],
    behind: ['you haven\u2019t got hardly ANY.', 'you\u2019re not very good today.', 'are you even playing?', 'you\u2019re being rubbish on purpose.'],
    fast: ['you\u2019re not even LOOKING.', 'you have to LOOK at them.'],
    slow: ['you took AGES and still got it wrong.', 'all that thinking!'],
    cheat: ['wait. that one didn\u2019t count. my hand slipped.', 'that wasn\u2019t my real go. this is my real go.', 'I wasn\u2019t ready. I get another one.'],
    caught: ['FINE. it counted.', 'I was only checking it.', 'you\u2019re so STRICT.'],
    quit: ['you\u2019re LETTING me. I\u2019m not playing.', 'you\u2019re doing it on purpose. I\u2019m NOT playing.']
  };
  const lastLine = {};
  function line(k) {
    let l, n = 0;
    do { l = pick(LINES[k]); } while (l === lastLine[k] && ++n < 6);
    lastLine[k] = l; return l;
  }

  // ---------- timing ----------
  function sleep(ms) {
    const g = G.gen;
    return new Promise((res, rej) => setTimeout(() => (g === G.gen ? res() : rej(STOP)), still.matches ? ms * 0.8 : ms));
  }
  function run(fn) { fn().catch(e => { if (e !== STOP) throw e; }); }

  // ---------- cards ----------
  function build() {
    table.textContent = '';
    G.cards = [];
    for (let i = 0; i < 24; i++) {
      const el = document.createElement('button');
      el.type = 'button'; el.className = 'card';
      el.innerHTML = '<span class="in"><span class="back"></span><span class="face"></span></span>';
      const c = { el, face: el.querySelector('.face'), i };
      el.addEventListener('click', () => onCard(c));
      el.addEventListener('pointerenter', () => { pointer.card = c; });
      el.addEventListener('focus', () => { pointer.x = c.cx; pointer.y = c.cy; pointer.t = performance.now(); });
      table.appendChild(el);
      G.cards.push(c);
    }
  }
  function label(c) {
    const r = Math.floor(c.slot / cols) + 1, k = (c.slot % cols) + 1;
    c.el.setAttribute('aria-label', c.st === 'up' ? `${c.kind}, row ${r}, column ${k}` : `face down, row ${r}, column ${k}`);
  }
  function reset() {
    const kinds = [];
    for (const k of KINDS) kinds.push(k, k);
    for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
    G.cards.forEach((c, i) => {
      c.kind = kinds[i]; c.slot = i; c.st = 'deck'; c.owner = null;
      c.mem = 0; c.seenTurn = -99; c.seen = 0; c.seenBefore = 0;
      c.jx = rnd(-0.35, 0.35); c.jy = rnd(-0.35, 0.35); c.jr = rnd(-3.2, 3.2);
      c.face.innerHTML = `<svg viewBox="0 0 100 100">${PICS[c.kind]()}</svg>`;
      c.el.className = 'card'; c.el.disabled = true; c.el.style.zIndex = 1;
      c.el.setAttribute('aria-hidden', 'true');
      place(c);
    });
  }
  const mate = c => G.cards.find(o => o !== c && o.kind === c.kind);
  const knows = c => c.mem > 0.45;
  const downs = () => G.cards.filter(c => c.st === 'down');
  function adjacent(a, b) {
    return Math.abs(a.slot % cols - b.slot % cols) <= 1 && Math.abs(Math.floor(a.slot / cols) - Math.floor(b.slot / cols)) <= 1;
  }
  function reveal(c) {
    c.seenBefore = c.seen; c.prevTurn = c.seenTurn;
    c.st = 'up'; c.el.classList.add('up'); c.el.style.zIndex = 5;
    c.seen++; c.seenTurn = G.turnNo;
    c.mem = Math.random() < 0.15 ? 0.6 : 1;
    label(c); sFlip();
  }
  function hide(c) { c.st = 'down'; c.el.classList.remove('up'); c.el.style.zIndex = 1; label(c); sFlip(); }
  function take(a, b, owner) {
    const k = owner === 'her' ? G.her++ : G.you++;
    [a, b].forEach((c, j) => {
      c.st = 'gone'; c.owner = owner; c.pk = k; c.pj = j;
      c.el.disabled = true; c.el.setAttribute('aria-hidden', 'true');
      c.el.classList.add(owner === 'her' ? 'hers' : 'mine');
      c.el.style.zIndex = 10 + k * 2 + j;
      place(c);
    });
    sTake();
  }
  function endTurn() {
    for (const c of G.cards) if (c.st === 'down') c.mem *= 0.85;
    G.S = Math.max(0, G.S - 0.03);
    G.turnNo++;
  }
  // how plainly a card's whereabouts should be known to anyone who was looking
  function obvious(c, turn) {
    return clamp(1 - (G.turnNo - turn - 1) / 6, 0.15, 1) * (c.seenBefore >= 2 ? 1.25 : 1);
  }
  function giftPairs() {
    const out = [];
    for (const c of G.cards) {
      if (c.st !== 'down' || !c.seen) continue;
      const m = mate(c);
      if (m.i > c.i && m.st === 'down' && m.seen && knows(c) && knows(m)) out.push([c, m]);
    }
    return out;
  }

  // ---------- her hands ----------
  function reach(i, x, y) {
    const h = hands[i]; h.busy = true; h.tx = x; h.ty = y;
    return sleep(still.matches ? 120 : 420);
  }
  function rest(i) { const h = hands[i], r = restHand(i); h.busy = false; h.tx = r.x; h.ty = r.y; }
  function handFor(c) { return c.cx < hcx ? 0 : 1; }
  async function herFlip(c) {
    const i = handFor(c);
    look.card = c;
    await reach(i, c.cx, c.cy - ch * 0.1);
    reveal(c);
    await sleep(160);
    hands[i].tx = c.cx + (i ? 1 : -1) * cw * 0.3; hands[i].ty = c.cy - ch * 0.75;
    return i;
  }

  // ---------- the deal ----------
  async function deal() {
    G.gen++;
    G.phase = 'deal'; G.her = 0; G.you = 0; G.turnNo = 0; G.cheats = 0; G.first = null;
    G.S = Math.min(0.6, 0.14 * rec.streak) + G.nextBase; G.nextBase = 0;
    hands.forEach((h, i) => rest(i));
    face.away = false; expr = null;
    reset();
    deck.hidden = true;
    await sleep(60);
    for (const c of G.cards) {
      c.st = 'down'; place(c); label(c);
      c.el.removeAttribute('aria-hidden');
      burst(2200, 1, 0.07, 0.05);
      await sleep(42);
    }
    await sleep(350);
    for (const c of G.cards) c.el.disabled = false;
    if (rec.streak >= 4) say('I\u2019ve won ' + rec.streak + ' in a row. nobody wins ' + rec.streak + ' in a row.');
    else if (rec.streak >= 2) say('I\u2019ve won ' + rec.streak + ' in a row. you\u2019d better be REALLY trying.');
    else say('I\u2019m going first because I\u2019m the littlest.');
    await sleep(1500);
    await herTurn();
  }

  // ---------- her turn ----------
  function pickFor(excl, preferUnknown) {
    let pool = downs().filter(c => c !== excl);
    const un = pool.filter(c => !knows(c));
    if (preferUnknown && un.length) pool = un;
    const fresh = pool.filter(c => !c.seen);
    return pick(fresh.length ? fresh : pool);
  }
  async function herTurn() {
    G.phase = 'her';
    await sleep(450);
    let again = true;
    while (again) {
      again = false;
      let a = null, b = null;
      const kp = giftPairs();
      if (kp.length) { [a, b] = pick(kp); }
      else a = pickFor(null, true);
      await sleep(rnd(250, 700));
      const i1 = await herFlip(a);
      if (!b) {
        const m = mate(a);
        b = (m.st === 'down' && knows(m)) ? m : pickFor(a, true);
      }
      let slipped = false;
      if (b.kind === a.kind && Math.random() < 0.11) {
        const nb = downs().filter(c => c !== a && c !== b && adjacent(c, b));
        if (nb.length) { b = pick(nb); slipped = true; }
      }
      await sleep(b.kind === a.kind ? rnd(300, 600) : rnd(700, 1300));
      const i2 = await herFlip(b);
      await sleep(450);
      if (a.kind !== b.kind && G.cheats < 2 && G.you >= G.her && G.turnNo > 3 && Math.random() < 0.4 && downs().length > 0) {
        // she cheats, and looks to see whether you are going to say anything
        G.cheats++;
        say(line('cheat'), 3200);
        setExpr({ mouth: 'side', lid: 0.1, brow: -0.3, lookYou: true }, 2600);
        G.phase = 'cheat'; G.objected = false;
        const m = mate(a);
        const c3 = (m.st === 'down' && knows(m)) ? m : pickFor(null, true);
        hide(b);
        await reach(i2, c3.cx, c3.cy - ch * 0.5);
        await sleep(1700);
        if (G.objected) {
          say(line('caught'));
          setExpr({ mouth: 'frown', lid: 0.3, brow: 0.8 }, 2000);
          G.S = Math.max(0, G.S - 0.3);
          G.phase = 'her';
          await sleep(900);
          hide(a); rest(0); rest(1);
          break;
        }
        G.phase = 'her';
        b = c3;
        await herFlip(b);
        await sleep(450);
      }
      if (a.kind === b.kind) {
        take(a, b, 'her');
        say(line('herYes'), 1500); sHa();
        setExpr({ mouth: 'grin', lid: 0.05, brow: -0.2 }, 1300);
        face.bounce = 1;
        rest(0); rest(1);
        await sleep(950);
        if (!downs().length) return finish();
        // a walkover is its own evidence
        if (G.her - G.you >= 5) {
          G.S += 0.11;
          if (G.S >= 1) return quit();
          say(line('behind'), 2200);
          setExpr({ mouth: 'side', lid: 0.4, under: 0.15, brow: 0.7, lookYou: true }, 2000);
          await sleep(1600);
        }
        again = true;
      } else {
        if (slipped) { say(line('slip'), 1700); setExpr({ mouth: 'oh', lid: 0, brow: 0.6 }, 1300); }
        else if (Math.random() < 0.6) { say(line('herNo'), 1300); setExpr({ mouth: 'flat', lid: 0.15, brow: 0.2 }, 1000); }
        await sleep(950);
        hide(a); hide(b); rest(0); rest(1);
      }
    }
    look.card = null;
    endTurn();
    yourGo();
  }
  function yourGo() {
    G.phase = 'you1'; G.first = null; G.gifts = giftPairs();
  }

  // ---------- your turn, and what she makes of it ----------
  function onCard(c) {
    wake();
    if (G.phase === 'you1' && c.st === 'down') {
      reveal(c); G.first = c; G.t1 = performance.now(); G.phase = 'you2';
    } else if (G.phase === 'you2' && c.st === 'down') {
      reveal(c); G.phase = 'busy';
      run(() => judge(G.first, c, performance.now() - G.t1));
    }
  }
  async function judge(X, Y, dt) {
    await sleep(520);
    if (X.kind === Y.kind) {
      take(X, Y, 'you');
      G.S = Math.max(0, G.S - 0.12);
      const lead = G.you - G.her;
      if (lead >= 3) { say(line('youLead')); setExpr({ mouth: 'wobble', lid: 0.1, brow: -1 }, 1800); }
      else if (Math.random() < 0.75) { say(line('youYes'), 1500); setExpr({ mouth: 'flat', lid: 0.3, brow: 0.5 }, 1300); }
      await sleep(600);
      if (!downs().length) return finish();
      yourGo();
      return;
    }
    const M = mate(X);
    const hes = dt > 1400 && dt < 9000, fast = dt < 350;
    let g = 0, why = 'plain';
    if (M.seen > 0 && M.st === 'down') {
      g = 0.46 * obvious(M, M.seenTurn); why = 'there';
      if (adjacent(Y, M)) { g *= 0.25; why = 'near'; }
      else if (Y.seenBefore > 0) g *= 1.4;
      if (hes) g *= 0.6;
      if (!knows(M)) { g *= 0.3; why = 'plain'; }
    } else if (G.gifts.length && !G.gifts.some(p => p.includes(X))) {
      g = 0.22 * Math.max(...G.gifts.map(p => Math.min(obvious(p[0], p[0].seenTurn), obvious(p[1], p[1].seenTurn))));
      why = 'gift';
    }
    if (why !== 'there' && why !== 'near' && downs().some(c => !c.seen)) {
      // nothing to be known yet, but there are ways of looking that are not looking
      let w = 0;
      if (Y.seenBefore > 0) w += 0.15 * obvious(Y, Y.prevTurn);
      if (X.seenBefore >= 2) w += 0.08;
      if (w > 0.1 && why === 'plain') why = 'looked';
      g += w;
    }
    if (fast) { g += 0.07; if (why === 'plain' || G.S + g > 0.4) why = 'fast'; }
    G.S += g;
    const S = G.S;
    if (S >= 1) return quit();
    if (why === 'near') { say(line('near')); setExpr({ mouth: 'grin', lid: 0.05, brow: -0.2 }, 1500); sHa(); }
    else if (why === 'there') {
      if (S < 0.4) { say(line(hes && Math.random() < 0.5 ? 'slow' : 'there1')); setExpr({ mouth: 'grin', lid: 0.05, brow: -0.2 }, 1500); sHa(); }
      else if (S < 0.72) { say(line('there2')); setExpr({ mouth: 'side', lid: 0.42, under: 0.2, brow: 0.8, lookYou: true }, 2400); sHmm(); }
      else { say(line('there3'), 3200); setExpr({ mouth: 'flat', lid: 0.55, under: 0.35, brow: 1, lookYou: true }, 3000); sHmm(); }
    } else if (why === 'gift') {
      if (S < 0.5) { say(line('gift1')); setExpr({ mouth: 'smug', lid: 0.2, brow: 0 }, 1500); }
      else { say(line('gift2')); setExpr({ mouth: 'side', lid: 0.45, under: 0.2, brow: 0.9, lookYou: true }, 2400); sHmm(); }
    } else if (why === 'fast') { say(line('fast')); setExpr({ mouth: 'flat', lid: 0.4, brow: 0.9, lookYou: true }, 2000); }
    else if (why === 'looked') {
      if (S < 0.5) say(line('looked1'));
      else { say(line('looked2')); setExpr({ mouth: 'side', lid: 0.42, under: 0.2, brow: 0.8, lookYou: true }, 2400); sHmm(); }
    }
    else if (Math.random() < 0.45) say(line('youNo'), 1200);
    await sleep(why === 'plain' ? 1000 : 1500);
    hide(X); hide(Y);
    endTurn();
    await herTurn();
  }

  // ---------- endings ----------
  async function gather() {
    for (const c of G.cards) { c.el.disabled = true; if (c.st === 'up') hide(c); c.st = 'deck'; c.el.className = 'card'; place(c); c.el.setAttribute('aria-hidden', 'true'); }
    await sleep(650);
    deck.hidden = false;
    for (const c of G.cards) c.el.style.visibility = 'hidden';
  }
  async function quit() {
    G.phase = 'sulk';
    say(line('quit'), 3600);
    setExpr({ mouth: 'frown', lid: 0.5, under: 0.3, brow: 1, lookYou: true }, 1500);
    sHmm();
    await sleep(1500);
    face.away = true; rest(0); rest(1);
    rec.off++; G.nextBase = 0.2; save(); drawPad(); sScribble();
    await sleep(3800);
    await gather();
    face.away = false;
    setExpr({ mouth: 'flat', lid: 0.4, brow: 0.7, lookYou: true }, 3000);
    say('\u2026again. and PROPERLY this time. you deal.', 5000);
    G.phase = 'over';
  }
  async function finish() {
    G.phase = 'busy';
    look.card = null;
    const d = G.her - G.you;
    await sleep(500);
    if (d > 0) {
      rec.her++; rec.streak++;
      if (d >= 6) {
        say('I won by LOADS.', 2200); setExpr({ mouth: 'grin', lid: 0.05, brow: -0.2 }, 2000); face.bounce = 1;
        await sleep(2300);
        say('\u2026that was easy. were you even trying?', 3500);
        setExpr({ mouth: 'side', lid: 0.45, under: 0.2, brow: 0.9, lookYou: true }, 3500); sHmm();
        G.nextBase = 0.25;
        await sleep(3300);
      } else if (G.S >= 0.5) {
        say('I won.', 1800); setExpr({ mouth: 'smile', lid: 0.2, brow: 0.3, lookYou: true }, 1800);
        await sleep(1900);
        say('you WERE trying. weren\u2019t you.', 3200);
        setExpr({ mouth: 'side', lid: 0.42, under: 0.2, brow: 0.8, lookYou: true }, 3200);
        G.nextBase = 0.1;
        await sleep(3000);
      } else {
        say('I WON. I beat you. and you were REALLY trying!', 3800);
        face.triumph = performance.now() + 3600; sTaunt();
        setExpr({ mouth: 'grin', lid: 0, brow: -0.3 }, 3600);
        await sleep(3700);
      }
      say('write it down. I\u2019m writing it down.', 2600);
    } else if (d < 0) {
      rec.you++; rec.streak = 0;
      setExpr({ mouth: 'wobble', lid: 0.1, brow: -1, lookYou: true }, 1900);
      say('\u2026', 1500);
      await sleep(1800);
      face.tears = 1; sWail();
      setExpr({ mouth: 'wail', lid: 0.85, brow: -1 }, 3200);
      say(d <= -6 ? 'you ALWAYS win. it\u2019s not FAIR. I HATE this game.' : 'you ALWAYS win. it\u2019s not FAIR.', 3200);
      await sleep(3300);
      setExpr({ mouth: 'frown', lid: 0.25, brow: -0.6 }, 2600);
      say('\u2026I nearly won though. I did nearly.', 2600);
      await sleep(2600);
      face.tears = 0;
    } else {
      rec.streak = 0;
      say('a draw is when nobody wins. that\u2019s rubbish.', 3200);
      setExpr({ mouth: 'flat', lid: 0.2, brow: 0.3 }, 3000);
      await sleep(3000);
    }
    save(); drawPad(); if (d) sScribble();
    await sleep(900);
    await gather();
    say(d > 0 ? 'again! again! you deal.' : d < 0 ? 'again. I\u2019m going to beat you this time. deal.' : 'again. you deal.', 6000);
    G.phase = 'over';
  }

  // ---------- frame ----------
  const armEls = [];
  arms.innerHTML = [0, 1].map(i => `<path id="a${i}" fill="none" stroke="${PJ}" stroke-linecap="round"/><path id="c${i}" fill="none" stroke="#fff6dc" stroke-linecap="round"/><circle id="k${i}" fill="${SKIN}"/>`).join('');
  for (let i = 0; i < 2; i++) armEls.push({ a: arms.querySelector('#a' + i), c: arms.querySelector('#c' + i), k: arms.querySelector('#k' + i) });
  const cur = { lid: 0.08, under: 0, brow: 0 };
  let prevT = performance.now(), by = 0, bv = 0;
  function frame(t) {
    const dt = Math.min(50, t - prevT); prevT = t;
    const e = (expr && t < exprUntil) ? expr : baseExpr();
    // body: a jump for a pair, a dance for a win
    if (face.bounce && !still.matches) { bv = -0.55; face.bounce = 0; }
    if (face.triumph && t < face.triumph && !still.matches && by >= 0) bv = -0.5;
    bv += 0.0032 * dt; by += bv * dt; if (by > 0) { by = 0; bv = 0; }
    const sway = (face.triumph && t < face.triumph && !still.matches) ? Math.sin(t / 110) * 5 : 0;
    herEl.style.transform = `translateY(${by * herBox.k}px) rotate(${sway}deg)`;
    // hands
    const k = 1 - Math.pow(0.985, dt);
    for (let i = 0; i < 2; i++) {
      const h = hands[i];
      h.x += (h.tx - h.x) * k; h.y += (h.ty - h.y) * k;
      const s = hpt(i ? 218 : 82, 166), sw = hw * 0.1;
      s.y += by * herBox.k;
      const mx = (s.x + h.x) / 2 + (i ? 1 : -1) * Math.min(40, Math.abs(h.y - s.y) * 0.18), my = (s.y + h.y) / 2;
      const d = `M${s.x.toFixed(1)} ${s.y.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${h.x.toFixed(1)} ${h.y.toFixed(1)}`;
      armEls[i].a.setAttribute('d', d); armEls[i].a.setAttribute('stroke-width', sw);
      armEls[i].k.setAttribute('cx', h.x); armEls[i].k.setAttribute('cy', h.y); armEls[i].k.setAttribute('r', sw * 0.62);
      const far = Math.hypot(h.x - s.x, h.y - s.y) > sw * 1.6;
      armEls[i].a.style.visibility = far ? 'visible' : 'hidden';
      armEls[i].c.style.visibility = 'hidden';
    }
    // eyes: on what she is doing, or on what you are doing, or on you
    const hc = hpt(150, 96);
    let lx = 0, ly = 2.5;
    let target = null;
    if (!e.lookYou) {
      if ((G.phase === 'her' || G.phase === 'cheat') && look.card) target = { x: look.card.cx, y: look.card.cy };
      else if (G.phase === 'you1' || G.phase === 'you2' || G.phase === 'busy') {
        if (t - pointer.t < 2500) target = pointer; else if (G.first) target = { x: G.first.cx, y: G.first.cy };
      } else if (G.phase === 'over' || G.phase === 'idle') target = { x: W / 2, y: gy + rows * ch / 2 };
    }
    if (target) {
      const dx = target.x - hc.x, dy = target.y - hc.y, dl = Math.hypot(dx, dy) || 1;
      lx = dx / dl * 6; ly = dy / dl * 6;
    }
    look.x += (lx - look.x) * k * 1.4; look.y += (ly - look.y) * k * 1.4;
    hP[0].setAttribute('cx', 126 + look.x); hP[0].setAttribute('cy', 96 + look.y);
    hP[1].setAttribute('cx', 174 + look.x); hP[1].setAttribute('cy', 96 + look.y);
    if (t > blinkAt) { blinkEnd = t + 130; blinkAt = t + rnd(1800, 5200); }
    cur.lid += ((e.lid || 0) - cur.lid) * k; cur.under += ((e.under || 0) - cur.under) * k; cur.brow += ((e.brow || 0) - cur.brow) * k;
    const lid = t < blinkEnd ? 1 : cur.lid;
    for (let i = 0; i < 2; i++) {
      hL[i].setAttribute('height', (lid * 30).toFixed(1));
      hU[i].setAttribute('y', (112 - cur.under * 14).toFixed(1)); hU[i].setAttribute('height', (cur.under * 14).toFixed(1));
    }
    // brows: cross pulls the inner ends down, sad pulls the outer ends down
    const b = cur.brow, lift = lid > 0.3 ? 3 : 0;
    hB[0].setAttribute('y1', 74 + lift + (b < 0 ? -b * 7 : -b * 2)); hB[0].setAttribute('y2', 74 + lift + (b > 0 ? b * 9 : b * 3));
    hB[1].setAttribute('y2', 74 + lift + (b < 0 ? -b * 7 : -b * 2)); hB[1].setAttribute('y1', 74 + lift + (b > 0 ? b * 9 : b * 3));
    const m = MOUTH[e.mouth || 'smile'];
    if (hM.getAttribute('d') !== m[0]) { hM.setAttribute('d', m[0]); hM.setAttribute('fill', m[1]); }
    hTears.setAttribute('opacity', face.tears ? 1 : 0);
    hFront.setAttribute('opacity', face.away ? 0 : 1); hBack.setAttribute('opacity', face.away ? 1 : 0);
    const blush = clamp(0.25 + (e.mouth === 'wail' || e.mouth === 'wobble' ? 0.4 : 0) + (e.mouth === 'grin' ? 0.2 : 0), 0, 1);
    hCk[0].setAttribute('opacity', blush); hCk[1].setAttribute('opacity', blush);
    requestAnimationFrame(frame);
  }

  // ---------- input ----------
  addEventListener('pointermove', ev => { pointer.x = ev.clientX; pointer.y = ev.clientY; pointer.t = performance.now(); }, { passive: true });
  addEventListener('pointerdown', ev => {
    wake();
    pointer.x = ev.clientX; pointer.y = ev.clientY; pointer.t = performance.now();
    if (G.phase === 'cheat') G.objected = true;
  });
  addEventListener('keydown', ev => {
    wake();
    if (G.phase === 'cheat' && (ev.key === ' ' || ev.key === 'Enter' || ev.key === 'Escape')) G.objected = true;
    const el = document.activeElement;
    const c = G.cards.find(o => o.el === el);
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key];
    if (!dir) return;
    ev.preventDefault();
    if (!c) { const f = G.cards.find(o => o.st === 'down' || o.st === 'up'); if (f) f.el.focus(); else if (!deck.hidden) deck.focus(); return; }
    let x = c.slot % cols, y = Math.floor(c.slot / cols);
    for (let n = 0; n < 8; n++) {
      x += dir[0]; y += dir[1];
      if (x < 0 || y < 0 || x >= cols || y >= rows) break;
      const o = G.cards.find(q => q.slot === y * cols + x && (q.st === 'down' || q.st === 'up'));
      if (o) { o.el.focus(); break; }
    }
  });
  deck.addEventListener('click', () => {
    wake();
    if (G.phase !== 'idle' && G.phase !== 'over') return;
    for (const c of G.cards) c.el.style.visibility = '';
    run(deal);
  });
  addEventListener('resize', layout);

  // ---------- begin ----------
  build();
  layout();
  reset();
  for (const c of G.cards) c.el.style.visibility = 'hidden';
  G.phase = 'idle';
  requestAnimationFrame(frame);
  setTimeout(() => {
    if (G.phase !== 'idle') return;
    say(rec.her + rec.you + rec.off > 0 ? 'you came back! you deal. and NO letting me.' : 'you deal. and NO letting me. you have to REALLY try.', 9000);
  }, 700);
})();
