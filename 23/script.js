// You were gone for ever
// A dog's welcome does not scale with your absence. Leave the tab for two
// seconds or two months and come back: the greeting is the same size.
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.getElementById('hall');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const WHITE = '#fbf6ea', FAR = '#d8d0bd', INK = '#2a2226', RED = '#d8362b';

  svg.innerHTML = `
    <defs>
      <clipPath id="bodyclip"><rect x="-78" y="-128" width="156" height="70" rx="35"/></clipPath>
    </defs>
    <g id="scene"></g>
    <g id="bedback"></g>
    <ellipse id="shadow" fill="#1d4447" opacity=".55"/>
    <g id="ball">
      <circle r="13" fill="${RED}"/>
      <path d="M-13,0 Q0,-9 13,0 Q0,9 -13,0Z" fill="#fff3d6"/>
      <circle r="22" fill="transparent"/>
    </g>
    <g id="dog"><g id="flip"><g id="lift">
      <g id="legBF"><rect x="-9" y="-6" width="18" height="70" rx="9" fill="${FAR}"/><ellipse cx="4" cy="60" rx="13" ry="7" fill="${FAR}"/></g>
      <g id="legFF"><rect x="-9" y="-6" width="18" height="70" rx="9" fill="${FAR}"/><ellipse cx="4" cy="60" rx="13" ry="7" fill="${FAR}"/></g>
      <g id="tail"><path d="M-9,4 Q-34,-38 -20,-80 Q-12,-92 -5,-78 Q-12,-40 10,-2 Z" fill="${WHITE}"/><path d="M-20,-80 Q-12,-92 -5,-78 Q-8,-62 -9,-56 Q-18,-60 -23,-64 Z" fill="${INK}"/></g>
      <rect x="-78" y="-128" width="156" height="70" rx="35" fill="${WHITE}"/>
      <g clip-path="url(#bodyclip)"><ellipse cx="-30" cy="-124" rx="40" ry="26" fill="${INK}"/><ellipse cx="38" cy="-58" rx="20" ry="9" fill="#efe6d2"/></g>
      <g id="legBN"><rect x="-10" y="-8" width="20" height="72" rx="10" fill="${WHITE}"/><ellipse cx="4" cy="60" rx="14" ry="7.5" fill="${WHITE}"/></g>
      <g id="legFN"><rect x="-10" y="-8" width="20" height="72" rx="10" fill="${WHITE}"/><ellipse cx="4" cy="60" rx="14" ry="7.5" fill="${WHITE}"/></g>
      <g id="head">
        <path d="M-6,6 L30,-40" stroke="${WHITE}" stroke-width="44" stroke-linecap="round"/>
        <path d="M-12,-22 L26,-2" stroke="${RED}" stroke-width="9" stroke-linecap="round"/>
        <circle cx="12" cy="1" r="6" fill="#f6c21c"/>
        <rect id="tongue" x="62" y="-24" width="15" height="10" rx="7" fill="#f2798f"/>
        <circle cx="34" cy="-48" r="34" fill="${WHITE}"/>
        <rect x="40" y="-48" width="56" height="29" rx="14" fill="${WHITE}"/>
        <ellipse cx="92" cy="-40" rx="8.5" ry="7.5" fill="${INK}"/>
        <path d="M58,-21 Q72,-17 86,-24" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
        <circle id="eyeO" cx="47" cy="-58" r="4.8" fill="${INK}"/>
        <path id="eyeC" d="M41,-57 Q47,-52 53,-57" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>
        <path id="brow" d="M40,-70 Q47,-75 54,-70" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" opacity="0"/>
        <g id="ear"><path d="M-12,-4 Q-26,30 -8,52 Q8,60 14,40 Q18,14 10,-6 Z" fill="${INK}"/></g>
      </g>
    </g></g></g>
    <g id="bedfront"></g>`;

  const $ = id => document.getElementById(id);
  const el = {};
  ['scene', 'bedback', 'bedfront', 'shadow', 'ball', 'dog', 'flip', 'lift', 'legBF', 'legFF', 'legBN', 'legFN',
    'tail', 'head', 'ear', 'tongue', 'eyeO', 'eyeC', 'brow'].forEach(k => el[k] = $(k));

  // ---------- layout ----------
  let W = 0, H = 0, S = 1, floorY = 0, wallY = 0, bedX = 0;
  function layout() {
    W = innerWidth; H = innerHeight;
    S = Math.max(0.42, Math.min(1.35, Math.min(W / 720, H / 640)));
    floorY = Math.round(H * 0.74);
    wallY = floorY - 34 * S;
    bedX = W - Math.max(142 * S, Math.min(190 * S, W * 0.2));
    const s = S, hx = Math.max(96 * s, W * 0.2), hy = Math.max(60 * s, floorY - 400 * s);
    const px = Math.min(W - 80 * s, bedX + 10 * s), py = Math.max(84 * s, floorY - 330 * s);
    let tiles = '';
    const tw = 86 * s;
    for (let i = -1; i * tw < W + tw; i++) {
      tiles += `<path d="M${i * tw},${wallY} L${i * tw - (H - wallY) * 0.5},${H}" stroke="#255459" stroke-width="${2 * s}"/>`;
    }
    el.scene.innerHTML = `
      <rect width="${W}" height="${wallY}" fill="#eeb22a"/>
      <rect y="${wallY - 150 * s}" width="${W}" height="${150 * s}" fill="#e3a21d"/>
      <rect y="${wallY - 156 * s}" width="${W}" height="${8 * s}" fill="#fff3d6"/>
      <rect y="${wallY}" width="${W}" height="${H - wallY}" fill="#2f666b"/>
      ${tiles}
      <path d="M0,${wallY + (H - wallY) * 0.42} H${W}" stroke="#255459" stroke-width="${2 * s}"/>
      <rect y="${wallY - 20 * s}" width="${W}" height="${20 * s}" fill="#fff3d6"/>
      <rect y="${wallY - 2 * s}" width="${W}" height="${3 * s}" fill="#1d4447" opacity=".5"/>
      <g transform="translate(${hx},${hy}) scale(${s})">
        <rect x="-80" y="-9" width="160" height="18" rx="5" fill="#8a4b2c"/>
        <path d="M-50,0 v14 M0,0 v14 M50,0 v14" stroke="#3b2218" stroke-width="7" stroke-linecap="round"/>
        <path d="M-50,14 C-70,60 -74,150 -62,196 C-40,206 -22,200 -14,190 C-18,120 -30,60 -50,14Z" fill="#3559c7"/>
        <path d="M-50,14 C-56,60 -52,130 -44,198" fill="none" stroke="#28449c" stroke-width="3"/>
        <path d="M50,14 C24,70 34,150 52,150 C70,150 76,70 50,14" fill="none" stroke="${RED}" stroke-width="6" stroke-linecap="round"/>
        <rect x="46" y="146" width="12" height="22" rx="5" fill="#c9c9c9"/>
      </g>
      <g transform="translate(${px},${py}) scale(${s})">
        <rect x="-44" y="-52" width="88" height="104" fill="#3b2218"/>
        <rect x="-35" y="-43" width="70" height="86" fill="#f58f7c"/>
        <circle cx="0" cy="6" r="24" fill="${WHITE}"/>
        <rect x="-11" y="8" width="22" height="26" rx="11" fill="${WHITE}"/>
        <path d="M-24,-6 Q-34,22 -22,30 Q-12,18 -16,-12Z M24,-6 Q34,22 22,30 Q12,18 16,-12Z" fill="${INK}"/>
        <ellipse cx="0" cy="12" rx="6" ry="5" fill="${INK}"/>
        <circle cx="-9" cy="-1" r="3" fill="${INK}"/><circle cx="9" cy="-1" r="3" fill="${INK}"/>
      </g>
      <path d="M${W * 0.08},${floorY + 46 * s} L${W * 0.08 + 40 * s},${floorY - 16 * s} L${bedX - 150 * s},${floorY - 16 * s} L${bedX - 190 * s},${floorY + 46 * s}Z" fill="#c9433a"/>
      <path d="M${W * 0.08 + 9 * s},${floorY + 32 * s} L${bedX - 181 * s},${floorY + 32 * s} M${W * 0.08 + 31 * s},${floorY - 2 * s} L${bedX - 159 * s},${floorY - 2 * s}" stroke="#fff3d6" stroke-width="${5 * s}"/>`;
    el.bedback.setAttribute('transform', `translate(${bedX},${floorY}) scale(${s})`);
    el.bedfront.setAttribute('transform', `translate(${bedX},${floorY}) scale(${s})`);
    el.bedback.innerHTML = `<ellipse cx="0" cy="14" rx="140" ry="20" fill="#1d4447" opacity=".5"/>
      <rect x="-132" y="-52" width="264" height="66" rx="30" fill="#6b3f8f"/>
      <rect x="-112" y="-34" width="224" height="40" rx="20" fill="#8a5bb3"/>`;
    el.bedfront.innerHTML = `<rect x="-132" y="-20" width="264" height="36" rx="18" fill="#7a49a3"/>
      <path d="M-104,-4 H104" stroke="#8a5bb3" stroke-width="5" stroke-linecap="round"/>`;
    x = Math.max(60 * S, Math.min(W - 60 * S, x));
  }

  // ---------- the dog's state ----------
  let x = 0, facing = -1, facingT = -1, jumpY = 0, phase = 0;
  let e = 0, eT = 0;                 // excitement
  let gait = 0, gaitT = 0, runBob = 0;
  const P = { drop: 50, tilt: 0, head: 36, ear: 0, fl: -80, bl: -78, tongue: 0, tailBase: -62 };
  const T = Object.assign({}, P);
  let eyeOpen = false, alertBrow = 0, wiggle = 0, thump = 0, twitch = 0;
  let dt = 0.016, now = 0, script = null, mode = 'sleep', speedNow = 0;
  let pats = 0, lastPat = -10;

  // ---------- the ball ----------
  const ball = { x: 0, y: 0, vx: 0, vy: 0, rot: 0 };

  // ---------- sound (silent until the first tap) ----------
  let ac = null, noiseBuf = null;
  function audio() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.4, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function pan() {
    const p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain();
    if (p.pan) p.pan.value = Math.max(-1, Math.min(1, (x / W) * 1.6 - 0.8));
    p.connect(ac.destination);
    return p;
  }
  function bark(small) {
    if (!ac || ac.state !== 'running' || document.hidden) return;
    const t = ac.currentTime + 0.01, out = pan(), len = small ? 0.09 : 0.15;
    const f0 = (small ? 520 : 430) * (0.92 + Math.random() * 0.2);
    const o = ac.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f0 * 1.25, t + 0.025);
    o.frequency.exponentialRampToValueAtTime(f0 * 0.45, t + len);
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1050; bp.Q.value = 1.6;
    const bp2 = ac.createBiquadFilter(); bp2.type = 'peaking'; bp2.frequency.value = 2300; bp2.gain.value = 8;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(small ? 0.16 : 0.3, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.03);
    o.connect(bp); bp.connect(bp2); bp2.connect(g); g.connect(out);
    const n = ac.createBufferSource(); n.buffer = noiseBuf;
    const ng = ac.createGain(); ng.gain.setValueAtTime(small ? 0.03 : 0.07, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + len);
    const nf = ac.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 1500; nf.Q.value = 0.8;
    n.connect(nf); nf.connect(ng); ng.connect(out);
    o.start(t); o.stop(t + len + 0.05); n.start(t); n.stop(t + len + 0.05);
  }
  function tick(vol, freq) {
    if (!ac || ac.state !== 'running' || document.hidden) return;
    const t = ac.currentTime, n = ac.createBufferSource(); n.buffer = noiseBuf;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2;
    const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
    n.connect(f); f.connect(g); g.connect(pan());
    n.start(t, Math.random() * 0.3); n.stop(t + 0.05);
  }
  function thud(vol) {
    if (!ac || ac.state !== 'running' || document.hidden) return;
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.09);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
    o.connect(g); g.connect(pan()); o.start(t); o.stop(t + 0.15);
  }

  // ---------- actions, written as generators that yield once a frame ----------
  function upright() { T.drop = 0; T.tilt = 0; T.fl = 0; T.bl = 0; T.head = -6; T.tailBase = -4; eyeOpen = true; }
  function* wait(d) { let t = 0; while (t < d) { t += dt; yield; } }
  function* moveTo(getX, speed, run, near, limit) {
    upright(); if (run) T.head = -14;
    let t = 0, stride = 0;
    for (;;) {
      const gx = typeof getX === 'function' ? getX() : getX;
      const d = gx - x;
      t += dt;
      if (Math.abs(d) < (near || 5) || (limit && t > limit)) break;
      facingT = Math.sign(d);
      const step = Math.min(speed * S * dt, Math.abs(d));
      x += Math.sign(d) * step;
      speedNow = speed;
      phase += (step / S) * (run ? 0.062 : 0.1);
      gaitT = run ? 44 : 22; runBob = run ? 1 : 0;
      if (phase - stride > Math.PI) { stride = phase; tick(run ? 0.09 : 0.03, 3200); }
      yield;
    }
    gaitT = 0; runBob = 0; speedNow = 0;
  }
  function* jump(n, h) {
    for (let i = 0; i < n; i++) {
      if (i % 2 === 0 || Math.random() < 0.4) bark();
      const dur = 0.38 + Math.random() * 0.06;
      T.tilt = -17; T.fl = -58; T.bl = 22; T.head = -20;
      let t = 0;
      while (t < dur) { t += dt; const u = Math.min(1, t / dur); jumpY = (h || 92) * 4 * u * (1 - u); yield; }
      jumpY = 0; thud(0.12);
      T.tilt = 4; T.fl = 0; T.bl = 0;
      yield* wait(0.07);
    }
    upright();
  }
  function* spin(n) {
    upright(); T.head = -12;
    for (let i = 0; i < n * 2; i++) {
      facingT = -facingT;
      let t = 0;
      while (t < 0.23) { t += dt; jumpY = 16 * Math.sin(Math.PI * Math.min(1, t / 0.23)); gaitT = 26; phase += dt * 22; yield; }
      tick(0.08, 3000);
    }
    jumpY = 0; gaitT = 0;
  }
  function* bow(d) {
    T.tilt = 21; T.fl = -64; T.bl = 6; T.head = -34; T.drop = 13; T.tailBase = 6;
    bark(true);
    let t = 0;
    while (t < d) { t += dt; wiggle = Math.sin(t * 24) * 3.5; yield; }
    wiggle = 0; upright();
  }
  function* zoom() {
    const a = 70 * S, b = W - 70 * S;
    const far = Math.abs(x - a) > Math.abs(x - b) ? a : b, near = far === a ? b : a;
    yield* moveTo(far, 690, true);
    yield* moveTo(near, 720, true);
    if (W / S > 900 || Math.random() < 0.5) yield* moveTo(far, 720, true);
  }
  function* settle() {
    mode = 'settle'; eT = 0.3; T.tongue = 0.6;
    yield* wait(0.5);
    yield* moveTo(bedX, 175, false);
    eT = 0.15;
    for (let i = 0; i < 3; i++) {          // every dog turns round before it lies down
      facingT = -facingT;
      let t = 0;
      while (t < 0.55) { t += dt; gaitT = 14; phase += dt * 9; yield; }
    }
    gaitT = 0; facingT = -1; T.tongue = 0;
    yield* wait(0.35);
    T.drop = 50; T.fl = -80; T.bl = -78; T.tilt = 0; T.head = 8; T.tailBase = -62;
    yield* wait(0.9);
    thud(0.05);
    eT = 0; T.head = 36;
    yield* wait(2.2);
    eyeOpen = false; mode = 'sleep';
    for (;;) {                             // asleep: sometimes it dreams of running
      yield* wait(14 + Math.random() * 16);
      let t = 0;
      while (t < 1.3) { t += dt; twitch = Math.sin(t * 30) * 5 * Math.sin(Math.PI * t / 1.3); yield; }
      twitch = 0;
    }
  }
  function* greet() {
    mode = 'greet'; eT = 1; eyeOpen = true; T.tongue = 1; alertBrow = 0;
    T.head = -24; T.ear = -30;
    yield* wait(0.22);
    T.ear = 0;
    const cx = Math.min(W * 0.5, bedX - 150 * S);
    if (calm.matches) {
      bark(true);
      yield* moveTo(cx, 170, false);
      eT = 0.55; yield* wait(4.5);
      yield* settle(); return;
    }
    yield* moveTo(cx, 700, true);
    yield* jump(3);
    const middle = [() => spin(2), zoom, () => bow(1.1)];
    if (Math.random() < 0.5) middle.reverse();
    if (Math.random() < 0.5) middle.push(middle.shift());
    for (const m of middle) {
      yield* m();
      if (Math.abs(x - cx) > 150 * S) yield* moveTo(cx + (Math.random() - 0.5) * 120 * S, 640, true);
      yield* jump(1 + (Math.random() * 2 | 0), 70 + Math.random() * 30);
    }
    yield* spin(1);
    yield* jump(2);
    eT = 0.6;
    yield* wait(1.3);
    yield* settle();
  }
  function* chase() {
    mode = 'chase'; eT = 0.85; eyeOpen = true; T.tongue = 1;
    bark(true);
    let n = 0;
    while (n++ < 4) {
      yield* moveTo(() => ball.x - facingT * 96 * S, calm.matches ? 200 : 640, !calm.matches, 10 * S, 3.5);
      if (Math.abs(ball.vx) < 40 * S) break;
      yield* wait(0.1);
    }
    facingT = Math.sign(ball.x - x) || 1;
    if (!calm.matches) yield* bow(0.9); else yield* wait(1);
    eT = 0.5; yield* wait(0.8);
    yield* settle();
  }
  function* patted() {
    mode = 'pat'; eyeOpen = true; eT = 0.55; T.head = 14; T.ear = -14;
    thump = 1;
    yield* wait(1.9);
    thump = 0; T.ear = 0; eT = 0; T.head = 36;
    yield* wait(1.6);
    eyeOpen = false; mode = 'sleep';
    yield* settle_sleep();
  }
  function* settle_sleep() {
    for (;;) {
      yield* wait(14 + Math.random() * 16);
      let t = 0;
      while (t < 1.3) { t += dt; twitch = Math.sin(t * 30) * 5 * Math.sin(Math.PI * t / 1.3); yield; }
      twitch = 0;
    }
  }
  function* watch() {                       // you have gone as far as the edge of the window
    mode = 'watch'; eyeOpen = true; T.head = -4; T.ear = -22; alertBrow = 1; eT = 0.08;
    for (;;) yield;
  }
  function start(gen) { wiggle = 0; thump = 0; twitch = 0; jumpY = 0; gaitT = 0; runBob = 0; speedNow = 0; alertBrow = 0; script = gen(); }

  // ---------- leaving and coming back ----------
  let pointerGone = 0;
  function back() { if (!document.hidden) start(greet); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) back(); });
  addEventListener('pageshow', ev => { if (ev.persisted) back(); });
  let blurred = false;
  addEventListener('blur', () => { blurred = true; if (mode === 'sleep' || mode === 'pat') start(watch); });
  addEventListener('focus', () => { if (blurred) { blurred = false; back(); } });
  document.documentElement.addEventListener('mouseleave', () => {
    pointerGone = now;
    if (mode === 'sleep' || mode === 'pat') start(watch);
  });
  document.documentElement.addEventListener('mouseenter', () => {
    if (mode !== 'watch' || blurred) return;
    if (now - pointerGone > 2.5) start(greet);
    else start(function* () { T.ear = 0; alertBrow = 0; T.head = 36; yield* wait(1.5); eyeOpen = false; mode = 'sleep'; yield* settle_sleep(); });
  });

  // ---------- touch ----------
  el.dog.addEventListener('pointerdown', ev => {
    ev.stopPropagation(); audio();
    if (mode === 'greet' || mode === 'chase') { bark(true); return; }
    if (now - lastPat > 4) pats = 0;
    lastPat = now; pats++;
    if (pats >= 3 || mode === 'settle') {
      pats = 0;
      start(function* () {
        mode = 'greet'; eT = 0.9; eyeOpen = true; T.tongue = 1; upright();
        yield* wait(0.25);
        if (!calm.matches) { yield* jump(2, 70); yield* spin(1); } else yield* wait(2);
        yield* settle();
      });
    } else { start(patted); setTimeout(() => bark(true), 60); }
  });
  el.ball.addEventListener('pointerdown', ev => {
    ev.stopPropagation(); audio();
    const dir = ball.x > W * 0.5 ? -1 : 1;
    ball.vx = dir * (520 + Math.random() * 300) * S; ball.vy = -330 * S;
    tick(0.2, 900);
    if (mode !== 'greet') start(chase);
  });
  svg.addEventListener('pointerdown', () => {
    audio();
    if (mode === 'sleep') start(function* () {
      mode = 'pat'; T.ear = -26; yield* wait(0.7); T.ear = 0; mode = 'sleep'; yield* settle_sleep();
    });
  });
  addEventListener('keydown', ev => {
    if (ev.key === ' ' || ev.key === 'Enter') { audio(); el.dog.dispatchEvent(new Event('pointerdown')); }
  });

  // ---------- frame ----------
  const rot = (node, px, py, a) => node.setAttribute('transform', `translate(${px},${py}) rotate(${a.toFixed(2)})`);
  let last = 0, thumpPh = 0, thumpSide = 1, blink = 3;
  function frame(ms) {
    requestAnimationFrame(frame);
    dt = Math.min(0.05, (ms - last) / 1000 || 0.016); last = ms; now += dt;
    if (script) script.next();

    const k = 1 - Math.exp(-dt * 13), ks = 1 - Math.exp(-dt * 6);
    for (const key in P) P[key] += (T[key] - P[key]) * (key === 'drop' || key === 'fl' || key === 'bl' ? ks : k);
    e += (eT - e) * (1 - Math.exp(-dt * 3));
    gait += (gaitT - gait) * k;
    facing += (facingT - facing) * (1 - Math.exp(-dt * 20));
    const fx = Math.abs(facing) < 0.12 ? 0.12 * (facing < 0 ? -1 : 1) : facing;

    // tail: the faster, the happier; when lying down and patted it thumps the bed
    const slow = calm.matches ? 0.45 : 1;
    let tailA = P.tailBase + Math.sin(now * (9 + e * 19) * slow) * (e * 44);
    if (thump) {
      thumpPh += dt * 15 * slow;
      const s = Math.sin(thumpPh);
      tailA = -62 + Math.max(0, s) * 46;
      if (Math.sign(s) !== thumpSide) { thumpSide = Math.sign(s); if (thumpSide < 0) thud(0.1); }
    }
    const bob = runBob * Math.abs(Math.sin(phase)) * 12;
    const tilt = P.tilt + wiggle + runBob * Math.sin(phase * 2) * 5 + (e > 0.7 && !runBob ? Math.sin(now * 26 * slow) * 1.6 : 0);
    const breath = mode === 'sleep' ? Math.sin(now * 1.5) * 1.6 : 0;

    el.dog.setAttribute('transform', `translate(${x.toFixed(1)},${floorY}) scale(${S})`);
    el.flip.setAttribute('transform', `scale(${fx.toFixed(3)},1)`);
    el.lift.setAttribute('transform', `translate(0,${(P.drop - jumpY - bob + breath).toFixed(2)}) rotate(${tilt.toFixed(2)},0,-93)`);
    const sw = Math.sin(phase) * gait, sw2 = Math.sin(phase + (runBob ? 0.9 : Math.PI)) * gait;
    rot(el.legFN, 50, -64, P.fl + sw + twitch);
    rot(el.legFF, 40, -64, P.fl - (runBob ? -sw2 : sw) * 1 + twitch * 0.6);
    rot(el.legBN, -50, -64, P.bl + (runBob ? -sw2 : -sw));
    rot(el.legBF, -40, -64, P.bl + (runBob ? -sw : sw) - twitch);
    rot(el.tail, -68, -112, tailA);
    rot(el.head, 60, -108, P.head + (e > 0.5 ? Math.sin(now * 9 * slow) * 3 * e : 0) + breath * 0.5);
    rot(el.ear, 20, -72, P.ear + Math.min(30, jumpY * 0.5 + bob * 2) * -1 + gait * 0.2 * Math.sin(phase * 2));
    P.tongue += 0;
    const tl = P.tongue * (17 + Math.sin(now * 13 * slow) * 5 * Math.min(1, e + 0.3));
    el.tongue.setAttribute('height', Math.max(0, tl + 8).toFixed(1));
    el.tongue.setAttribute('opacity', P.tongue > 0.08 ? 1 : 0);
    blink -= dt;
    const shut = !eyeOpen || (blink < 0 && blink > -0.13);
    if (blink < -0.13) blink = 2 + Math.random() * 4;
    el.eyeO.setAttribute('opacity', shut ? 0 : 1);
    el.eyeC.setAttribute('opacity', shut ? 1 : 0);
    el.brow.setAttribute('opacity', alertBrow);
    el.bedfront.setAttribute('opacity', P.drop > 18 && Math.abs(x - bedX) < 60 * S ? 1 : 0);

    const lift = (jumpY + bob) / 100;
    el.shadow.setAttribute('cx', x); el.shadow.setAttribute('cy', floorY + 3 * S);
    el.shadow.setAttribute('rx', Math.max(8, (92 - lift * 30) * S * Math.max(0.5, Math.abs(fx))));
    el.shadow.setAttribute('ry', Math.max(2, (11 - lift * 4) * S));
    el.shadow.setAttribute('opacity', P.drop > 18 ? 0 : 0.5 - lift * 0.2);

    // ball
    const r = 13 * S, g = floorY - r + 4 * S;
    ball.vy += 1900 * S * dt;
    ball.x += ball.vx * dt; ball.y += ball.vy * dt;
    if (ball.y > g) { ball.y = g; if (ball.vy > 140 * S) { ball.vy *= -0.5; tick(0.08, 700); } else ball.vy = 0; ball.vx *= Math.exp(-dt * 1.5); }
    if (ball.x < r) { ball.x = r; ball.vx = Math.abs(ball.vx) * 0.7; }
    const br = bedX - 150 * S; if (ball.x > br) { ball.x = br; ball.vx = -Math.abs(ball.vx) * 0.7; }
    if (Math.abs(ball.vx) < 4) ball.vx = 0;
    const nose = x + facingT * 100 * S;
    if (speedNow > 300 && Math.abs(nose - ball.x) < 26 * S && ball.y > g - 40 * S && ball.vx * facingT < speedNow * S * 0.9) {
      ball.vx = facingT * (speedNow * S * 1.15 + 120 * S); ball.vy = -(180 + Math.random() * 160) * S; tick(0.14, 900);
    }
    ball.rot += (ball.vx * dt / r) * 57.3;
    el.ball.setAttribute('transform', `translate(${ball.x.toFixed(1)},${ball.y.toFixed(1)}) scale(${S}) rotate(${ball.rot.toFixed(1)})`);
  }

  layout();
  x = bedX; ball.x = W * 0.3; ball.y = floorY;
  addEventListener('resize', () => { layout(); if (mode === 'sleep' || mode === 'pat' || mode === 'watch') x = bedX; });
  // arriving counts as coming back
  script = (function* () { yield* wait(0.9); if (!document.hidden) yield* greet(); else for (;;) yield; })();
  requestAnimationFrame(frame);
})();
