// After you, after you, after you
// A round: whatever you play is written at the needle, carried once round the
// spiral, and played again by three followers, each copying the one before it
// in its own manner. Nothing is data; nothing played is kept.
(() => {
  'use strict';

  const REV = 8;                       // beats in one turn of the disc
  const PENT = [0, 2, 4, 7, 9];        // five notes to the octave
  const NP = 11;                       // bars
  const TEMPI = [['adagio', 66], ['andante', 84], ['allegretto', 104], ['vivace', 126]];
  const HABITS = ['the same', 'higher', 'upside down', 'twice', 'tacet'];
  const COL = ['#1d1a16', '#2443d0', '#0a8a5f', '#e22f86'];
  const CREAM = '#f8edd2', GROUND = '#f4a40f', INK = '#1d1a16', GOLD = '#f4a40f';
  const LETTERS = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'"];
  const CODES = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote'];
  const NUMERALS = ['I', 'vi', 'IV', 'V'];
  const BASS = [130.81, 110.0, 87.31, 98.0];
  const CHORDS = [[261.63, 329.63, 392.0], [220.0, 261.63, 329.63], [174.61, 220.0, 261.63], [196.0, 246.94, 293.66]];
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  // ---------- the clock: everything is kept in beats ----------
  const now = () => performance.now() / 1000;
  let tempoIx = 1, bpm = TEMPI[1][1], beatRef = 0, timeRef = now();
  const beatAt = (t) => beatRef + (t - timeRef) * bpm / 60;
  const timeOfBeat = (b) => timeRef + (b - beatRef) * 60 / bpm;
  function setTempo(n) { const t = now(); beatRef = beatAt(t); timeRef = t; bpm = n; }

  // ---------- state ----------
  const voices = [[], [], [], []];     // 0 is you; 1 to 3 follow
  const habits = [0, 0, 0];
  const held = new Map();
  const ripples = [];
  let started = false, groundOn = false, nextG = 1;
  const GHOSTS = [[[0, 1], [2, 0.5], [4, 0.5], [7, 2]], [[9, 0.5], [7, 0.5], [5, 1], [4, 1.5]], [[2, 1], [4, 1], [5, 0.5], [7, 0.5], [5, 2]]];
  let nextGhost = 2, ghostIx = 0;
  let lit = 0, lastHit = -99, tuttiUntil = -1, everPlayed = false, lastSound = -99;

  // ---------- sound ----------
  let ctx = null, bus = null, wet = null;
  function wake() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.2;
    const out = ctx.createGain(); out.gain.value = 0.9;
    bus = ctx.createGain(); bus.gain.value = 1;
    bus.connect(comp); comp.connect(out); out.connect(ctx.destination);
    // a small room, made of noise
    const len = Math.floor(ctx.sampleRate * 1.7), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    const conv = ctx.createConvolver(); conv.buffer = ir;
    wet = ctx.createGain(); wet.gain.value = 0.22;
    wet.connect(conv); conv.connect(comp);
    started = true;
    nextG = Math.ceil(beatAt(now()));
  }
  const at = (t) => ctx.currentTime + (t - now());
  const freq = (p, k) => {
    const o = Math.floor(p / 5), s = PENT[((p % 5) + 5) % 5] + 12 * o + [0, 0, -12, 12][k];
    return 261.63 * Math.pow(2, s / 12);
  };
  function chain(pan) {
    const g = ctx.createGain(), p = ctx.createStereoPanner();
    p.pan.value = pan; g.gain.value = 0;
    g.connect(p); p.connect(bus); p.connect(wet);
    return g;
  }
  // your own bar: struck, then held as long as you hold it
  function strike(p) {
    const f = freq(p, 0), t = ctx.currentTime, g = chain(0);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; lp.connect(g);
    const o1 = ctx.createOscillator(); o1.type = 'triangle'; o1.frequency.value = f;
    const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 4;
    const g2 = ctx.createGain(); g2.gain.setValueAtTime(0.25, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    o1.connect(lp); o2.connect(g2); g2.connect(lp);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.3, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.13, t + 0.35);
    o1.start(t); o2.start(t);
    return {
      stop() {
        const e = ctx.currentTime;
        if (g.gain.cancelAndHoldAtTime) g.gain.cancelAndHoldAtTime(e);
        else { const v = g.gain.value; g.gain.cancelScheduledValues(e); g.gain.setValueAtTime(v, e); }
        g.gain.setTargetAtTime(0, e + 0.005, 0.07);
        o1.stop(e + 0.6); o2.stop(e + 0.6);
      }
    };
  }
  // the followers, each on its own instrument
  function follow(k, p, t0, dur) {
    const f = freq(p, k);
    if (t0 < ctx.currentTime) { if (t0 < ctx.currentTime - 0.08) return; t0 = ctx.currentTime; }
    dur = Math.max(dur, 0.09);
    if (k === 1) {            // breathy pipe, to the left
      const g = chain(-0.6), o = ctx.createOscillator(), o2 = ctx.createOscillator(), g2 = ctx.createGain();
      const lfo = ctx.createOscillator(), lg = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2; g2.gain.value = 0.18;
      lfo.frequency.value = 5.2; lg.gain.value = 7; lfo.connect(lg); lg.connect(o.detune);
      o.connect(g); o2.connect(g2); g2.connect(g);
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.24, t0 + 0.035);
      g.gain.setValueAtTime(0.24, t0 + dur); g.gain.setTargetAtTime(0, t0 + dur, 0.08);
      for (const x of [o, o2, lfo]) { x.start(t0); x.stop(t0 + dur + 0.6); }
    } else if (k === 2) {     // reed, an octave down, to the right
      const g = chain(0.6), o = ctx.createOscillator(), lp = ctx.createBiquadFilter();
      o.type = 'square'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = 950; lp.Q.value = 0.8;
      o.connect(lp); lp.connect(g);
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.13, t0 + 0.02);
      g.gain.setValueAtTime(0.13, t0 + dur); g.gain.setTargetAtTime(0, t0 + dur, 0.06);
      o.start(t0); o.stop(t0 + dur + 0.5);
    } else {                  // glass, an octave up
      const g = chain(0.2), o = ctx.createOscillator(), o2 = ctx.createOscillator(), g2 = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 3.01; g2.gain.value = 0.16;
      o.connect(g); o2.connect(g2); g2.connect(g);
      const tail = Math.max(dur, 0.35) + 0.9;
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.13, t0 + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + tail);
      for (const x of [o, o2]) { x.start(t0); x.stop(t0 + tail + 0.05); }
    }
  }
  function bass(i, t0, beatLen) {
    if (t0 < ctx.currentTime - 0.05) return;
    t0 = Math.max(t0, ctx.currentTime);
    const c = Math.floor((((i % REV) + REV) % REV) / 2), odd = i % 2 !== 0;
    const g = chain(0), o = ctx.createOscillator(), lp = ctx.createBiquadFilter();
    o.type = 'triangle'; o.frequency.value = BASS[c] * (odd ? 2 : 1);
    lp.type = 'lowpass'; lp.frequency.value = 700; o.connect(lp); lp.connect(g);
    const d = beatLen * (odd ? 0.5 : 1.05), pk = odd ? 0.1 : 0.3;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(pk, t0 + 0.015);
    g.gain.setTargetAtTime(pk * 0.55, t0 + 0.02, 0.2);
    g.gain.setTargetAtTime(0, t0 + d, 0.09);
    o.start(t0); o.stop(t0 + d + 0.7);
  }
  function pad(i, t0, beatLen) {
    if (t0 < ctx.currentTime - 0.05) return;
    t0 = Math.max(t0, ctx.currentTime);
    const c = Math.floor((((i % REV) + REV) % REV) / 2), d = beatLen * 2;
    CHORDS[c].forEach((f, n) => {
      const g = chain([-0.4, 0.4, 0][n]), o = ctx.createOscillator(), o2 = ctx.createOscillator();
      o.type = 'sine'; o.frequency.value = f; o2.type = 'triangle'; o2.frequency.value = f * 2.003;
      const g2 = ctx.createGain(); g2.gain.value = 0.2;
      o.connect(g); o2.connect(g2); g2.connect(g);
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.075, t0 + 0.12);
      g.gain.setTargetAtTime(0, t0 + d - 0.1, 0.18);
      o.start(t0); o2.start(t0); o.stop(t0 + d + 1); o2.stop(t0 + d + 1);
    });
  }
  function chime(p) {
    const t = ctx.currentTime, g = chain(-0.1), o = ctx.createOscillator();
    o.type = 'sine'; o.frequency.value = freq(p, 0) * 4;
    o.connect(g);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.9);
    o.start(t); o.stop(t + 1);
  }

  // ---------- playing ----------
  function press(id, p, el) {
    if (held.has(id)) release(id);
    wake();
    if (!everPlayed) for (const v of voices) v.length = 0;      // the silent example steps aside
    const b = beatAt(now());
    const note = { p, b0: b, b1: null, mute: false, ghost: false, passed: false, rung: true };
    voices[0].push(note);
    everPlayed = true; lastSound = b;
    held.set(id, { note, synth: ctx ? strike(p) : null, el });
    if (el) el.classList.add('down');
    ripples.push({ k: 0, p, t: now(), gold: false });
    // did you land with one of them?
    let hit = false;
    for (let k = 1; k < 4 && !hit; k++) {
      for (const n of voices[k]) if (!n.mute && Math.abs(n.b0 - b) < 0.14) { hit = true; break; }
    }
    if (hit) {
      lastHit = b;
      if (b > tuttiUntil) {
        lit = Math.min(REV, lit + 1);
        if (lit === REV) { tuttiUntil = Math.ceil(b / 2) * 2 + 16; }
      }
      if (ctx) chime(p);
      ripples.push({ k: 0, p, t: now(), gold: true });
    }
  }
  function release(id) {
    const h = held.get(id);
    if (!h) return;
    held.delete(id);
    h.note.b1 = Math.max(beatAt(now()), h.note.b0 + 0.12);
    if (h.synth) h.synth.stop();
    if (h.el && ![...held.values()].some((o) => o.el === h.el)) h.el.classList.remove('down');
  }
  // one follower hears the voice before it and plays it in its own manner
  function spawn(k, src) {
    const habit = HABITS[habits[k - 1]];
    let p = src.p;
    if (habit === 'higher') { p += 2; if (p > NP - 1) p -= 5; }
    if (habit === 'upside down') p = NP - 1 - p;
    const b0 = src.b0 + REV, b1 = src.b1 + REV, d = b1 - b0;
    const out = [];
    if (habit === 'twice') {
      if (d < 0.6) { const l = Math.min(d, 0.3); out.push([b0, b0 + l], [b0 + 0.5, b0 + 0.5 + l]); }
      else out.push([b0, b0 + d / 2 - 0.08], [b0 + d / 2, b1]);
    } else out.push([b0, b1]);
    for (const [s, e] of out) {
      const mute = habit === 'tacet' || src.ghost;
      voices[k].push({ p, b0: s, b1: e, mute, ghost: src.ghost, passed: false, rung: false });
      if (!mute && ctx) follow(k, p, at(timeOfBeat(s)), (e - s) * 60 / bpm);
    }
  }
  function tick() {
    const t = now(), b = beatAt(t), ahead = b + 0.3 * bpm / 60;
    for (const [id, h] of held) if (b - h.note.b0 > REV - 1) release(id);
    // until somebody plays, a silent hand shows how it goes
    if (!everPlayed && b >= nextGhost) {
      const ph = GHOSTS[ghostIx++ % GHOSTS.length];
      let x = Math.ceil(b);
      for (const [p, d] of ph) { voices[0].push({ p, b0: x, b1: x + d * 0.8, mute: true, ghost: true, passed: false, rung: true }); x += d; }
      nextGhost = Math.ceil(b) + REV;
    }
    for (let k = 0; k < 3; k++) {
      for (const n of voices[k]) {
        if (!n.passed && n.b1 !== null && n.b0 + REV <= ahead) { n.passed = true; spawn(k + 1, n); }
      }
    }
    for (let k = 0; k < 4; k++) {
      const v = voices[k];
      for (let i = v.length - 1; i >= 0; i--) {
        const n = v[i];
        if (n.b1 !== null && n.b1 + REV < b && (n.passed || k === 3)) v.splice(i, 1);
      }
    }
    if (nextG < Math.floor(b)) nextG = Math.floor(b);
    const ga = b + 0.15 * bpm / 60;
    while (nextG <= ga) {
      if (ctx) {
        const tt = at(timeOfBeat(nextG)), bl = 60 / bpm;
        if (groundOn) bass(nextG, tt, bl);
        if (nextG < tuttiUntil && nextG % 2 === 0) { pad(nextG, tt, bl); if (!groundOn) bass(nextG, tt, bl); }
      }
      nextG++;
    }
    if (tuttiUntil > 0 && b >= tuttiUntil) { tuttiUntil = -1; lit = 0; lastHit = b; }
    if (lit > 0 && b > tuttiUntil && b - lastHit > REV) { lit--; lastHit = b; }
  }
  setInterval(tick, 30);

  // ---------- the bars ----------
  const keys = document.getElementById('keys');
  const bars = [];
  for (let p = 0; p < NP; p++) {
    const el = document.createElement('button');
    el.type = 'button'; el.className = 'bar' + (p % 5 === 0 ? ' home' : '');
    el.dataset.p = p; el.textContent = LETTERS[p];
    el.style.height = (100 - p * 3.6) + '%';
    el.setAttribute('aria-label', 'bar ' + (p + 1) + ' of ' + NP);
    keys.appendChild(el); bars.push(el);
  }
  // a follower's note shows on the bar it is played on, in the follower's colour
  const sung = new Map();
  function sing(k, n) {
    const el = bars[n.p]; if (!el) return;
    clearTimeout(sung.get(el));
    el.style.setProperty('--peg', COL[k]);
    el.classList.add('sung');
    const ms = Math.max(200, (n.b1 - n.b0) * 60000 / bpm);
    sung.set(el, setTimeout(() => el.classList.remove('sung'), ms));
  }
  const barAt = (e) => {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    return el && el.classList && el.classList.contains('bar') ? el : null;
  };
  keys.addEventListener('pointerdown', (e) => {
    const el = barAt(e); if (!el) return;
    e.preventDefault();
    try { keys.setPointerCapture(e.pointerId); } catch (_) {}
    press('p' + e.pointerId, +el.dataset.p, el);
  });
  keys.addEventListener('pointermove', (e) => {
    const h = held.get('p' + e.pointerId); if (!h) return;
    const el = barAt(e);
    if (el && el !== h.el) press('p' + e.pointerId, +el.dataset.p, el);   // run a finger along them
  });
  const up = (e) => release('p' + e.pointerId);
  keys.addEventListener('pointerup', up);
  keys.addEventListener('pointercancel', up);
  keys.addEventListener('lostpointercapture', up);
  keys.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---------- the six small controls ----------
  const chipEls = [...document.querySelectorAll('.chip[data-v]')];
  const groundEl = document.getElementById('ground'), tempoEl = document.getElementById('tempo'), hushEl = document.getElementById('hush');
  function showHabit(i) {
    const el = chipEls[i], h = HABITS[habits[i]];
    el.lastElementChild.textContent = h;
    el.classList.toggle('mute', h === 'tacet');
    el.setAttribute('aria-label', ['first', 'second', 'third'][i] + ' follower plays ' + h);
  }
  function turnHabit(i) { habits[i] = (habits[i] + 1) % HABITS.length; showHabit(i); }
  chipEls.forEach((el, i) => { showHabit(i); el.addEventListener('click', () => { wake(); turnHabit(i); }); });
  function toggleGround() {
    wake(); groundOn = !groundOn;
    groundEl.setAttribute('aria-pressed', String(groundOn));
  }
  function turnTempo(d) {
    tempoIx = (tempoIx + d + TEMPI.length) % TEMPI.length;
    setTempo(TEMPI[tempoIx][1]);
    tempoEl.lastElementChild.textContent = TEMPI[tempoIx][0];
  }
  function hush() {
    for (const id of [...held.keys()]) release(id);
    for (const v of voices) v.length = 0;
    lit = 0; tuttiUntil = -1; hushAt = now();
  }
  let hushAt = -9;
  groundEl.addEventListener('click', toggleGround);
  tempoEl.addEventListener('click', () => { wake(); turnTempo(1); });
  hushEl.addEventListener('click', hush);
  if (still.matches) { tempoIx = 0; setTempo(TEMPI[0][1]); tempoEl.lastElementChild.textContent = TEMPI[0][0]; }

  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const p = CODES.indexOf(e.code);
    if (p >= 0) { e.preventDefault(); if (!e.repeat) press('k' + e.code, p, bars[p]); return; }
    if (e.repeat) return;
    if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') { wake(); turnHabit(+e.code.slice(5) - 1); }
    else if (e.code === 'Space' && !(document.activeElement && document.activeElement.classList.contains('chip'))) { e.preventDefault(); toggleGround(); }
    else if (e.code === 'ArrowUp' || e.code === 'ArrowRight') { e.preventDefault(); turnTempo(1); }
    else if (e.code === 'ArrowDown' || e.code === 'ArrowLeft') { e.preventDefault(); turnTempo(-1); }
    else if (e.code === 'Escape' || e.code === 'Backspace') hush();
  });
  addEventListener('keyup', (e) => release('k' + e.code));
  addEventListener('blur', () => { for (const id of [...held.keys()]) release(id); });

  // ---------- the disc ----------
  const cv = document.getElementById('disc'), g = cv.getContext('2d');
  const stat = document.createElement('canvas'), sg = stat.getContext('2d');
  let W = 0, H = 0, dpr = 1, cx = 0, cy = 0, R = 100;
  const R0 = 0.32;                                  // the label, as a share of the disc
  const NEEDLE = -Math.PI / 2;
  // the groove winds inward, one turn a voice; your own turn is the widest
  const TURN = [0.32, 0.26, 0.22, 0.20, 0.20], EDGE = [0, 0.32, 0.58, 0.80, 1];
  const turnW = (s) => { const k = Math.min(3, Math.max(0, Math.floor(s))), f = s - k; return R * (1 - R0) * (TURN[k] * (1 - f) + TURN[k + 1] * f); };
  const rad = (s) => { const k = Math.min(3, Math.max(0, Math.floor(s))), f = s - k; return R * (1 - (1 - R0) * (EDGE[k] + (EDGE[k + 1] - EDGE[k]) * f)); };
  const laneR = (s, p) => rad(s) - turnW(s) * (0.15 + 0.7 * (1 - p / (NP - 1)));
  const serif = 'Baskerville, "Baskerville Old Face", "Hoefler Text", "Palatino Linotype", Palatino, "Book Antiqua", serif';

  function size() {
    const r = cv.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(50, r.width); H = Math.max(50, r.height);
    cv.width = stat.width = Math.round(W * dpr); cv.height = stat.height = Math.round(H * dpr);
    cx = W / 2; cy = H / 2 + 4;
    R = Math.max(40, Math.min(W / 2 - 16, H / 2 - 26));
    paintStatic();
  }
  function spiralPath(c, s0, s1, fn) {
    const n = Math.ceil((s1 - s0) * 72) + 1;
    c.beginPath();
    for (let i = 0; i <= n; i++) {
      const s = s0 + (s1 - s0) * i / n, a = NEEDLE + s * Math.PI * 2, r = fn(s);
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      if (i) c.lineTo(x, y); else c.moveTo(x, y);
    }
  }
  function paintStatic() {
    const c = sg;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = GROUND; c.fillRect(0, 0, W, H);
    // the disc and its shadow
    c.fillStyle = 'rgba(150, 78, 0, .38)';
    c.beginPath(); c.arc(cx + R * 0.025, cy + R * 0.045, R * 1.012, 0, 7); c.fill();
    c.fillStyle = CREAM;
    c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
    c.strokeStyle = INK; c.lineWidth = 2;
    c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke();
    // each turn of the groove takes the colour of whoever plays it
    for (let k = 0; k < 4; k++) {
      c.globalAlpha = k ? 0.1 : 0.045;
      c.fillStyle = COL[k];
      spiralPath(c, k, k + 1, (s) => rad(s) - turnW(s) * 0.08);
      for (let i = 72; i >= 0; i--) {
        const s = k + i / 72, a = NEEDLE + s * Math.PI * 2, r = rad(s) - turnW(s) * 0.92;
        c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      c.closePath(); c.fill();
    }
    c.globalAlpha = 0.5; c.strokeStyle = '#c8b68a'; c.lineWidth = 1;
    spiralPath(c, 0.02, 4, rad); c.stroke();
    c.globalAlpha = 1;
    // the label
    c.fillStyle = INK;
    c.beginPath(); c.arc(cx, cy, R * R0, 0, 7); c.fill();
  }

  function drawNote(n, k, b) {
    const a0 = Math.min(1, (b - n.b0) / REV);
    const a1 = Math.max(0, (b - (n.b1 === null ? b : n.b1)) / REV);
    if (a0 <= 0 || a1 >= 1) return;
    const steps = Math.max(1, Math.ceil((a0 - a1) * 60));
    g.beginPath();
    for (let i = 0; i <= steps; i++) {
      const a = a1 + (a0 - a1) * i / steps, ang = NEEDLE + a * Math.PI * 2, r = laneR(k + a, n.p);
      const x = cx + Math.cos(ang) * r, y = cy + Math.sin(ang) * r;
      if (i) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.globalAlpha = n.mute ? 0.26 : 1;
    g.stroke();
  }

  function frame() {
    requestAnimationFrame(frame);
    if (!W) return;
    const t = now(), b = beatAt(t), calm = still.matches;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(stat, 0, 0);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const lws = [0, 1, 2, 3].map((k) => Math.max(2.3, turnW(k + 0.5) * 0.7 / (NP - 1) * 1.05));
    const tutti = b < tuttiUntil;

    // beats round the rim: eight marks that ride the disc, lit one by one
    for (let i = 0; i < REV; i++) {
      const a = NEEDLE + ((((b - i) % REV) + REV) % REV) / REV * Math.PI * 2;
      const on = i < lit || tutti;
      const r = R + 11, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      g.beginPath(); g.arc(x, y, on ? 5 : (i % 2 ? 1.6 : 2.6), 0, 7);
      if (on) { g.fillStyle = CREAM; g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); }
      else { g.fillStyle = INK; g.fill(); }
    }

    // the notes
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (let k = 0; k < 4; k++) {
      g.strokeStyle = COL[k]; g.lineWidth = lws[k];
      for (const n of voices[k]) {
        drawNote(n, k, b);
        if (!n.rung && b >= n.b0) { n.rung = true; if (!n.mute) { ripples.push({ k, p: n.p, t, gold: false }); lastSound = b; if (k) sing(k, n); } }
      }
    }
    g.globalAlpha = 1;

    // the label: the ground's four chords ride round it
    const lr = R * R0, fs = Math.max(9, lr * 0.2);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let c = 0; c < 4; c++) {
      const age = ((((b - c * 2) % REV) + REV) % REV) / REV, a = NEEDLE + (age - 0.125) * Math.PI * 2;
      const here = age < 0.25, x = cx + Math.cos(a) * lr * 0.8, y = cy + Math.sin(a) * lr * 0.8;
      g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2);
      g.font = 'italic 600 ' + fs + 'px ' + serif;
      g.fillStyle = groundOn || tutti ? (here ? GOLD : CREAM) : CREAM;
      g.globalAlpha = groundOn || tutti ? (here ? 1 : 0.55) : 0.2;
      g.fillText(NUMERALS[c], 0, 0);
      g.restore();
    }
    g.globalAlpha = 1;
    for (let c = 0; c < 4; c++) {
      const a = NEEDLE + ((((b - c * 2) % REV) + REV) % REV) / REV * Math.PI * 2;
      g.strokeStyle = CREAM; g.globalAlpha = 0.3; g.lineWidth = 1;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * lr * 0.66, cy + Math.sin(a) * lr * 0.66);
      g.lineTo(cx + Math.cos(a) * lr * 0.95, cy + Math.sin(a) * lr * 0.95); g.stroke();
    }
    g.globalAlpha = 1;
    // what the label says
    let word = '';
    const empty = !voices[0].length && !voices[1].length && !voices[2].length && !voices[3].length;
    if (!everPlayed) word = 'play';
    else if (tutti) word = 'tutti';
    else if (b - lastHit < 3) word = 'together';
    else if (t - hushAt < 2.5) word = 'hush';
    else if (empty) word = 'tacet';
    else if (!voices[0].length && b - lastSound < REV) word = 'after you';
    g.fillStyle = word === 'tutti' || word === 'together' ? GOLD : CREAM;
    g.font = 'italic 600 ' + Math.max(12, lr * 0.3) + 'px ' + serif;
    g.fillText(word || TEMPI[tempoIx][0], cx, cy - lr * 0.05);
    g.fillStyle = CREAM; g.globalAlpha = 0.6;
    g.font = 'italic ' + Math.max(9, lr * 0.17) + 'px ' + serif;
    g.fillText(word ? TEMPI[tempoIx][0] : bpm + ' to the minute', cx, cy + lr * 0.27);
    g.globalAlpha = 1;
    // the pulse, as a dot that breathes on the beat
    const ph = b - Math.floor(b), pr = calm ? 2.5 : 2 + 2.2 * Math.exp(-ph * 5);
    g.fillStyle = CREAM; g.beginPath(); g.arc(cx, cy - lr * 0.4, pr, 0, 7); g.fill();

    // rings where a note has just sounded
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i], age = (t - rp.t) / (rp.gold ? 0.8 : 0.45);
      if (age >= 1) { ripples.splice(i, 1); continue; }
      if (calm) continue;
      const y = cy - laneR(rp.k, rp.p);
      g.strokeStyle = rp.gold ? INK : COL[rp.k]; g.globalAlpha = (1 - age) * (rp.gold ? 0.9 : 0.75);
      g.lineWidth = rp.gold ? 2.5 : 2;
      g.beginPath(); g.arc(cx, y, 4 + age * (rp.gold ? 26 : 13), 0, 7); g.stroke();
    }
    g.globalAlpha = 1;

    // the needle
    g.strokeStyle = INK; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(cx, cy - R - 20); g.lineTo(cx, cy - lr); g.stroke();
    g.fillStyle = INK;
    g.beginPath(); g.moveTo(cx - 6, cy - R - 22); g.lineTo(cx + 6, cy - R - 22); g.lineTo(cx, cy - R - 9); g.closePath(); g.fill();
  }

  new ResizeObserver(size).observe(cv);
  size();
  requestAnimationFrame(frame);
})();
