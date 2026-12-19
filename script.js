// It worked last year
// A string of lights wired in series: one fault anywhere and all of it is
// dark, and the dark tells you nothing about where. Nothing here is data.

(() => {
  'use strict';

  const cv = document.getElementById('c');
  const ctx = cv.getContext('2d');
  const live = document.getElementById('live');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const NB = 20;            // bulbs
  const LEAD = 14;          // segments of plain flex before the first bulb
  const GAP = 4;            // segments between bulbs
  const NN = LEAD + NB * GAP + 1;
  const bulbNode = (k) => LEAD + k * GAP + 2;

  const COLS = [
    { n: 'red',   g: [216, 52, 40],  l: [255, 150, 120] },
    { n: 'amber', g: [240, 160, 24], l: [255, 226, 140] },
    { n: 'green', g: [38, 150, 84],  l: [150, 255, 180] },
    { n: 'blue',  g: [40, 96, 206],  l: [150, 190, 255] },
    { n: 'pink',  g: [226, 84, 150], l: [255, 170, 210] },
    { n: 'clear', g: [226, 222, 204], l: [255, 246, 214] },
  ];

  // ---- memory -------------------------------------------------------------
  const KEY = 'l25-38-lights';
  let notes = [];
  try { notes = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { notes = []; }
  if (!Array.isArray(notes)) notes = [];
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(notes.slice(-4))); } catch (e) {} };
  const year = new Date().getFullYear();

  // ---- state --------------------------------------------------------------
  let W = 0, H = 0, D = 1, s = 12, floorTop = 60;
  const px = new Float32Array(NN), py = new Float32Array(NN);
  const ox = new Float32Array(NN), oy = new Float32Array(NN);
  const ang = new Float32Array(NB);
  const pop = new Float32Array(NB);
  const str = [];           // bulbs in the string
  const loose = new Array(NB).fill(false);
  const tray = [];
  const trayPop = [0, 0, 0];
  let sel = 0;
  let plugged = false, switchOn = false;
  let tries = 0, won = false, wonAt = 0;
  let B = 0, blip = 0, blipCool = 0, looseCool = 4;
  let grace = 0, flashT = 0, gapT = 0, litFor = 0, nextFail = 1e9, spent = false;
  const flare = new Float32Array(NB);
  let kf = -1;
  let t = 0;
  let sock = { x: 0, y: 0 }, lid = {}, trayBox = {};
  let floorImg = null;
  const drags = new Map();

  function setup() {
    for (let k = 0; k < NB; k++) str.push({ c: k % 5, dead: false, fl: false });
    const nDead = notes.length ? 2 : 1;
    const a = Math.floor(Math.random() * NB);
    str[a].dead = true;
    if (nDead > 1) {
      let b = a;
      while (b === a) b = Math.floor(Math.random() * NB);
      str[b].dead = true;
    }
    if (notes.length) {
      let l = Math.floor(Math.random() * NB);
      loose[l] = true;
    }
    tray.push({ c: 1 + Math.floor(Math.random() * 4), dead: false, fl: false });
    tray.push({ c: 5, dead: false, fl: true });
    tray.push({ c: 0, dead: false, fl: false });
  }

  // ---- layout -------------------------------------------------------------
  function layout(first) {
    const w0 = W, h0 = H;
    W = innerWidth; H = innerHeight;
    D = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * D); cv.height = Math.round(H * D);
    const m = Math.min(W, H);
    s = Math.max(7.5, Math.min(15, Math.sqrt(W * H) * 0.0155));
    floorTop = Math.max(52, Math.round(H * 0.085));
    sock = { x: Math.round(W * (W < 600 ? 0.72 : 0.66)), y: Math.round(floorTop * 0.5) };
    const lw = Math.min(280, W * 0.6, m * 0.62);
    lid = { x: 14 + lw / 2, y: floorTop + 20 + lw * 0.4, w: lw, h: lw * 0.8, r: -0.05 };
    const tu = Math.max(15, Math.min(21, m * 0.045));
    trayBox = { u: tu, w: tu * 9.6, h: tu * 5.4 };
    trayBox.x = W - trayBox.w - 12; trayBox.y = H - trayBox.h - 12;
    paintFloor();
    if (first) heap();
    else {
      for (let i = 0; i < NN; i++) {
        px[i] *= W / w0; py[i] *= H / h0; ox[i] = px[i]; oy[i] = py[i];
      }
    }
  }

  function heap() {
    const cx = W * 0.5, cy = floorTop + (H - floorTop) * (W < 600 ? 0.5 : 0.55);
    const R = Math.min(W * 0.36, (H - floorTop) * 0.2, 240);
    let x = cx - R * 0.5, y = cy - R * 1.25, th = 1.2, cur = 0;
    for (let i = 0; i < NN; i++) {
      px[i] = x; py[i] = y;
      cur += (Math.random() - 0.5) * 0.5; cur *= 0.9;
      th += cur + (Math.random() - 0.5) * 0.5;
      const dx = cx - x, dy = cy - y, d = Math.hypot(dx, dy);
      if (i > 6 && d > R) {
        const want = Math.atan2(dy, dx);
        let df = want - th;
        while (df > Math.PI) df -= 2 * Math.PI;
        while (df < -Math.PI) df += 2 * Math.PI;
        th += df * 0.55;
      }
      x += Math.cos(th) * s * 0.95; y += Math.sin(th) * s * 0.95;
    }
    for (let i = 0; i < NN; i++) { ox[i] = px[i]; oy[i] = py[i]; }
    for (let i = 0; i < 90; i++) step();
    for (let i = 0; i < NN; i++) { ox[i] = px[i]; oy[i] = py[i]; }
    for (let k = 0; k < NB; k++) ang[k] = bulbAngle(k);
  }

  function rnd(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let q = Math.imul(a ^ (a >>> 15), 1 | a); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; }; }

  function paintFloor() {
    floorImg = document.createElement('canvas');
    floorImg.width = cv.width; floorImg.height = cv.height;
    const g = floorImg.getContext('2d');
    g.scale(D, D);
    const r = rnd(38);
    const pw = Math.max(46, Math.min(78, W / 9));
    g.fillStyle = '#6b4526'; g.fillRect(0, 0, W, H);
    for (let x = -pw * r(); x < W; x += pw) {
      let y = floorTop - r() * 300;
      while (y < H) {
        const len = 220 + r() * 420;
        const v = r();
        g.fillStyle = `rgb(${118 + v * 34 | 0},${74 + v * 24 | 0},${40 + v * 14 | 0})`;
        g.fillRect(x, y, pw, len);
        g.globalAlpha = 0.16;
        for (let q = 0; q < 7; q++) {
          const gx = x + 3 + r() * (pw - 6);
          g.strokeStyle = r() < 0.5 ? '#3d2412' : '#c89562';
          g.lineWidth = 0.6 + r();
          g.beginPath(); g.moveTo(gx, y + r() * len * 0.3);
          g.bezierCurveTo(gx + (r() - 0.5) * 7, y + len * 0.4, gx + (r() - 0.5) * 7, y + len * 0.7, gx + (r() - 0.5) * 4, y + len * (0.7 + r() * 0.3));
          g.stroke();
        }
        g.globalAlpha = 1;
        if (r() < 0.25) {
          const kx = x + pw * (0.3 + r() * 0.4), ky = y + len * (0.2 + r() * 0.6);
          g.fillStyle = 'rgba(52,28,12,.55)';
          g.beginPath(); g.ellipse(kx, ky, 3 + r() * 3, 5 + r() * 5, 0, 0, 7); g.fill();
        }
        g.fillStyle = 'rgba(30,16,8,.75)'; g.fillRect(x, y + len - 1.2, pw, 1.6);
        y += len;
      }
      g.fillStyle = 'rgba(30,16,8,.8)'; g.fillRect(x - 0.8, floorTop, 1.6, H);
      g.fillStyle = 'rgba(255,220,170,.10)'; g.fillRect(x + 1, floorTop, 1, H);
    }
    // skirting board
    const sg = g.createLinearGradient(0, 0, 0, floorTop);
    sg.addColorStop(0, '#cfc6ad'); sg.addColorStop(0.18, '#efe7d2'); sg.addColorStop(0.24, '#d9d0b8');
    sg.addColorStop(0.3, '#ece4ce'); sg.addColorStop(0.93, '#e6ddc6'); sg.addColorStop(1, '#b9af96');
    g.fillStyle = sg; g.fillRect(0, 0, W, floorTop);
    const sh = g.createLinearGradient(0, floorTop, 0, floorTop + 26);
    sh.addColorStop(0, 'rgba(20,10,4,.6)'); sh.addColorStop(1, 'rgba(20,10,4,0)');
    g.fillStyle = sh; g.fillRect(0, floorTop, W, 26);
    // vignette of an unlit room
    const vg = g.createRadialGradient(W / 2, H * 0.52, Math.min(W, H) * 0.25, W / 2, H * 0.52, Math.hypot(W, H) * 0.62);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(8,4,14,.5)');
    g.fillStyle = vg; g.fillRect(0, floorTop, W, H - floorTop);
  }

  // ---- physics ------------------------------------------------------------
  const pinned = new Uint8Array(NN);
  function plugPos() { return { x: sock.x - floorTop * 0.16, y: sock.y + floorTop * 0.08 }; }

  function step() {
    pinned.fill(0);
    if (plugged) { const p = plugPos(); px[0] = p.x; py[0] = p.y; pinned[0] = 1; }
    for (const d of drags.values()) if (d.node >= 0) { px[d.node] = d.x; py[d.node] = d.y; pinned[d.node] = 1; }
    for (let i = 0; i < NN; i++) {
      if (pinned[i]) { ox[i] = px[i]; oy[i] = py[i]; continue; }
      const vx = (px[i] - ox[i]) * 0.8, vy = (py[i] - oy[i]) * 0.8;
      ox[i] = px[i]; oy[i] = py[i];
      px[i] += vx; py[i] += vy;
    }
    const rr = s * 0.95, rr2 = rr * rr;
    for (let it = 0; it < 10; it++) {
      for (let i = 0; i < NN - 1; i++) {
        const j = i + 1;
        let dx = px[j] - px[i], dy = py[j] - py[i];
        const d = Math.hypot(dx, dy) || 0.001;
        const f = (d - s) / d;
        const a = pinned[i], b = pinned[j];
        if (a && b) continue;
        const wa = a ? 0 : b ? 1 : 0.5, wb = b ? 0 : a ? 1 : 0.5;
        px[i] += dx * f * wa; py[i] += dy * f * wa;
        px[j] -= dx * f * wb; py[j] -= dy * f * wb;
      }
      if (it % 3 === 0) {
        // the flex does not like sharp kinks
        for (let i = 0; i < NN - 2; i++) {
          const j = i + 2;
          let dx = px[j] - px[i], dy = py[j] - py[i];
          const d = Math.hypot(dx, dy) || 0.001;
          if (d < s * 1.55) {
            const f = (d - s * 1.55) / d * 0.25;
            if (!pinned[i]) { px[i] += dx * f; py[i] += dy * f; }
            if (!pinned[j]) { px[j] -= dx * f; py[j] -= dy * f; }
          }
        }
        // and it has thickness: it shoves the rest of itself about
        for (let i = 0; i < NN; i++) {
          for (let j = i + 4; j < NN; j++) {
            const dx = px[j] - px[i];
            if (dx > rr || dx < -rr) continue;
            const dy = py[j] - py[i];
            const d2 = dx * dx + dy * dy;
            if (d2 < rr2 && d2 > 0.0001) {
              const d = Math.sqrt(d2), f = (d - rr) / d * 0.22;
              if (!pinned[i]) { px[i] += dx * f; py[i] += dy * f; }
              if (!pinned[j]) { px[j] -= dx * f; py[j] -= dy * f; }
            }
          }
        }
      }
      const m = s * 0.8;
      for (let i = 0; i < NN; i++) {
        if (pinned[i]) continue;
        if (px[i] < m) px[i] = m; else if (px[i] > W - m) px[i] = W - m;
        const top = (i < 5) ? floorTop * 0.6 : floorTop + m;
        if (py[i] < top) py[i] = top; else if (py[i] > H - m) py[i] = H - m;
      }
    }
    // pull hard enough and the plug comes out of the wall
    grace -= 1 / 60;
    if (plugged && grace <= 0) {
      let L = 0;
      for (let i = 0; i < 6; i++) L += Math.hypot(px[i + 1] - px[i], py[i + 1] - py[i]);
      if (L > 6 * s * 1.45) unplug(true);
    }
  }

  function bulbAngle(k) {
    const i = bulbNode(k);
    const tx = px[i + 1] - px[i - 1], ty = py[i + 1] - py[i - 1];
    return Math.atan2(ty, tx) + (k % 2 ? 1 : -1) * Math.PI / 2;
  }

  // ---- circuit ------------------------------------------------------------
  const powered = () => plugged && switchOn;
  function faults() {
    let dead = 0, lo = 0;
    for (let k = 0; k < NB; k++) { if (str[k].dead) dead++; if (loose[k]) lo++; }
    return { dead, lo };
  }
  const complete = () => { const f = faults(); return powered() && !f.dead && !f.lo && gapT <= 0; };
  const hasFlasher = () => str.some((b) => b.fl);

  function say(m) { live.textContent = ''; setTimeout(() => { live.textContent = m; }, 30); }

  function unplug(yanked) {
    if (!plugged) return;
    plugged = false; snd('pop');
    const p = plugPos();
    px[0] = p.x; py[0] = p.y + s; ox[0] = px[0]; oy[0] = py[0] - (yanked ? s * 0.8 : 0);
    say(yanked ? 'You pulled the plug out of the wall.' : 'Unplugged.');
  }
  function plugIn() {
    plugged = true; grace = 1.5; snd('thunk');
    after('Plugged in.');
  }
  function after(lead) {
    setTimeout(() => {
      if (complete()) say(lead + ' All twenty are lit.');
      else if (!plugged) say(lead + ' It is not plugged in.');
      else if (!switchOn) say(lead + ' Nothing. The socket is switched off.');
      else say(lead + ' Nothing.');
    }, 60);
  }
  function tapSwitch() { switchOn = !switchOn; snd('click'); after(switchOn ? 'Switched on.' : 'Switched off.'); }

  function tapBulb(k) {
    if (loose[k]) {
      loose[k] = false; pop[k] = 1; snd('seat');
      after('That one was loose. Pushed home.');
      return;
    }
    const out = str[k];
    str[k] = tray[sel]; tray[sel] = out;
    pop[k] = 1; trayPop[sel] = 1; tries++;
    if (powered()) gapT = 0.38;
    snd('clink');
    setTimeout(() => after(`Bulb ${k + 1} changed. The one that came out is ${COLS[out.c].n} and its filament is ${out.dead ? 'broken' : 'whole'}.`), 420);
  }

  // ---- input --------------------------------------------------------------
  function hit(x, y) {
    const sw = switchRect();
    if (x > sw.x - 8 && x < sw.x + sw.w + 8 && y > sw.y - 10 && y < sw.y + sw.h + 12) return { what: 'switch' };
    for (let i = 0; i < 3; i++) {
      const c = traySlot(i);
      if (Math.abs(x - c.x) < trayBox.u * 1.5 && y > trayBox.y && y < trayBox.y + trayBox.h) return { what: 'tray', i };
    }
    const pd = Math.hypot(x - px[0], y - py[0]);
    if (pd < Math.max(26, s * 2.4)) return { what: 'rope', node: 0 };
    let best = -1, bd = Math.max(20, s * 1.9);
    for (let k = 0; k < NB; k++) {
      const c = bulbCentre(k);
      const d = Math.hypot(x - c.x, y - c.y);
      if (d < bd) { bd = d; best = k; }
    }
    if (best >= 0) return { what: 'bulb', k: best, node: bulbNode(best) };
    let bn = -1; bd = Math.max(24, s * 2);
    for (let i = 0; i < NN; i++) {
      const d = Math.hypot(x - px[i], y - py[i]);
      if (d < bd) { bd = d; bn = i; }
    }
    if (bn >= 0) return { what: 'rope', node: bn };
    return null;
  }

  cv.addEventListener('pointerdown', (e) => {
    audio();
    const h = hit(e.clientX, e.clientY);
    kf = -1;
    if (!h) return;
    e.preventDefault();
    try { cv.setPointerCapture(e.pointerId); } catch (er) {}
    const d = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now(), h, node: -1, moved: false };
    if (h.what === 'rope') {
      if (h.node === 0 && plugged) d.node = -1; else d.node = h.node;
      d.offx = 0; d.offy = 0;
    } else if (h.what === 'bulb') {
      d.node = h.node;
    }
    if (d.node >= 0) { d.x = px[d.node]; d.y = py[d.node]; d.offx = d.x - e.clientX; d.offy = d.y - e.clientY; }
    drags.set(e.pointerId, d);
  });
  cv.addEventListener('pointermove', (e) => {
    const d = drags.get(e.pointerId);
    if (!d) {
      if (e.pointerType === 'mouse') {
        const h = hit(e.clientX, e.clientY);
        cv.style.cursor = !h ? 'default' : (h.what === 'rope' ? 'grab' : 'pointer');
      }
      return;
    }
    const mx = e.clientX - d.x0, my = e.clientY - d.y0;
    if (!d.moved && Math.hypot(mx, my) > 7) { d.moved = true; cv.style.cursor = 'grabbing'; }
    if (d.h.what === 'rope' && d.h.node === 0 && plugged && d.moved && Math.hypot(mx, my) > 22) {
      unplug(false); d.node = 0; d.offx = 0; d.offy = 0;
    }
    if (d.node >= 0 && d.moved) { d.x = e.clientX + d.offx; d.y = e.clientY + d.offy; d.offx *= 0.8; d.offy *= 0.8; }
  });
  const up = (e) => {
    const d = drags.get(e.pointerId);
    if (!d) return;
    drags.delete(e.pointerId);
    cv.style.cursor = 'default';
    const quick = !d.moved;
    if (d.h.what === 'switch' && quick) tapSwitch();
    else if (d.h.what === 'tray' && quick) { sel = d.h.i; trayPop[sel] = 0.6; snd('seat'); }
    else if (d.h.what === 'bulb' && quick) tapBulb(d.h.k);
    else if (d.h.what === 'rope' && d.h.node === 0) {
      if (quick && plugged) { /* leave it */ }
      else if (!plugged) {
        const p = plugPos();
        if (Math.hypot(px[0] - p.x, py[0] - p.y) < Math.max(40, s * 3.4)) plugIn();
      }
    }
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);

  cv.addEventListener('keydown', (e) => {
    const k = e.key;
    if (k === 'ArrowRight' || k === 'ArrowDown') { kf = (kf + 1) % NB; e.preventDefault(); say(`Bulb ${kf + 1}, ${COLS[str[kf].c].n}${loose[kf] ? ', sitting crooked' : ''}.`); }
    else if (k === 'ArrowLeft' || k === 'ArrowUp') { kf = (kf + NB - 1 + (kf < 0 ? 1 : 0)) % NB; e.preventDefault(); say(`Bulb ${kf + 1}, ${COLS[str[kf].c].n}${loose[kf] ? ', sitting crooked' : ''}.`); }
    else if ((k === 'Enter' || k === ' ') && kf >= 0) { audio(); tapBulb(kf); e.preventDefault(); }
    else if (k === 'p' || k === 'P') { audio(); if (plugged) unplug(false); else plugIn(); }
    else if (k === 's' || k === 'S') { audio(); tapSwitch(); }
    else if (k === '1' || k === '2' || k === '3') { sel = +k - 1; trayPop[sel] = 0.6; const b = tray[sel]; say(`Spare ${k}: ${b.fl ? 'the flasher' : COLS[b.c].n}, filament ${b.dead ? 'broken' : 'whole'}.`); }
  });

  // ---- sound --------------------------------------------------------------
  let ac = null, humG = null, noiseBuf = null;
  function audio() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.4, ac.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    humG = ac.createGain(); humG.gain.value = 0;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    for (const [f, g, ty] of [[50, 0.5, 'sine'], [100, 0.9, 'triangle'], [150, 0.25, 'sine'], [200, 0.12, 'sawtooth']]) {
      const o = ac.createOscillator(); o.type = ty; o.frequency.value = f;
      const og = ac.createGain(); og.gain.value = g;
      o.connect(og); og.connect(lp); o.start();
    }
    lp.connect(humG); humG.connect(ac.destination);
  }
  function noise(dur, type, freq, q, gain, when = 0) {
    const src = ac.createBufferSource(); src.buffer = noiseBuf;
    const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ac.createGain(); const t0 = ac.currentTime + when;
    g.gain.setValueAtTime(gain, t0); g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    src.connect(f); f.connect(g); g.connect(ac.destination); src.start(t0, Math.random() * 0.2, dur + 0.02);
  }
  function ping(freq, dur, gain, when = 0) {
    const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = freq;
    const g = ac.createGain(); const t0 = ac.currentTime + when;
    g.gain.setValueAtTime(gain, t0); g.gain.exponentialRampToValueAtTime(0.0006, t0 + dur);
    o.connect(g); g.connect(ac.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function snd(w) {
    if (!ac) return;
    if (w === 'click') { noise(0.03, 'highpass', 2400, 0.7, 0.3); noise(0.05, 'bandpass', 700, 2, 0.25, 0.012); }
    else if (w === 'clink') { const f = 2300 + Math.random() * 900; ping(f, 0.22, 0.06); ping(f * 1.52, 0.14, 0.035, 0.004); ping(f * 0.71, 0.1, 0.03, 0.09); noise(0.03, 'highpass', 4000, 0.7, 0.07, 0.09); }
    else if (w === 'seat') { noise(0.035, 'bandpass', 1800, 3, 0.22); }
    else if (w === 'thunk') { noise(0.09, 'lowpass', 300, 1, 0.6); noise(0.02, 'highpass', 2500, 1, 0.12); }
    else if (w === 'pop') { noise(0.06, 'bandpass', 500, 2, 0.5); }
    else if (w === 'tink') { ping(3100 + Math.random() * 500, 0.07, 0.018); }
  }

  // ---- drawing ------------------------------------------------------------
  const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const mix = (a, b, q) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q];

  const glows = COLS.map((c) => {
    const g = document.createElement('canvas'); g.width = g.height = 128;
    const x = g.getContext('2d');
    const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, rgb(mix(c.g, c.l, 0.3), 0.5)); gr.addColorStop(0.16, rgb(mix(c.g, c.l, 0.1), 0.3));
    gr.addColorStop(0.5, rgb(c.g, 0.1)); gr.addColorStop(1, rgb(c.g, 0));
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    return g;
  });

  function bulbCentre(k) {
    const i = bulbNode(k), a = ang[k], r = s * (loose[k] ? 2.3 : 1.95);
    return { x: px[i] + Math.cos(a) * r, y: py[i] + Math.sin(a) * r };
  }

  // a bulb in its own coordinates: base at 0, tip along +x; u is the unit
  function glassPath(g, u) {
    g.beginPath();
    g.moveTo(u * 0.75, -u * 0.36);
    g.bezierCurveTo(u * 1.5, -u * 1.0, u * 2.55, -u * 0.62, u * 3.05, 0);
    g.bezierCurveTo(u * 2.55, u * 0.62, u * 1.5, u * 1.0, u * 0.75, u * 0.36);
    g.closePath();
  }
  function drawBulb(g, b, u, lit, detail, holder) {
    if (holder) {
      g.fillStyle = '#143d22'; g.fillRect(-u * 0.1, -u * 0.5, u * 1.0, u * 1.0);
      g.fillStyle = '#2b6b3f'; g.fillRect(-u * 0.1, -u * 0.5, u * 1.0, u * 0.3);
      g.fillStyle = '#0b2413'; g.fillRect(u * 0.72, -u * 0.5, u * 0.18, u * 1.0);
    } else {
      // brass cap, as seen out of the holder
      g.fillStyle = '#a8842f'; g.fillRect(0, -u * 0.34, u * 0.85, u * 0.68);
      g.strokeStyle = '#6d5216'; g.lineWidth = Math.max(0.6, u * 0.06);
      for (let q = 1; q < 4; q++) { g.beginPath(); g.moveTo(u * 0.2 * q, -u * 0.34); g.lineTo(u * 0.2 * q + u * 0.08, u * 0.34); g.stroke(); }
      g.fillStyle = '#e2c66a'; g.fillRect(0, -u * 0.34, u * 0.85, u * 0.14);
    }
    const c = COLS[b.c];
    glassPath(g, u);
    const body = lit > 0.02 ? mix(c.g, c.l, lit) : c.g;
    g.fillStyle = rgb(body, detail ? 0.62 : 0.92); g.fill();
    g.lineWidth = Math.max(0.8, u * 0.09);
    g.strokeStyle = rgb(mix(c.g, [20, 10, 10], 0.55), 0.9); g.stroke();
    if (b.dead) {
      // smoked from the inside
      g.save(); glassPath(g, u); g.clip();
      g.fillStyle = detail ? 'rgba(40,34,30,.55)' : 'rgba(40,34,30,.26)';
      g.beginPath(); g.ellipse(u * 1.55, u * 0.1, u * 0.75, u * 0.6, 0.3, 0, 7); g.fill();
      g.restore();
    }
    if (detail) {
      g.strokeStyle = 'rgba(40,30,20,.85)'; g.lineWidth = Math.max(0.8, u * 0.045); g.lineCap = 'round';
      g.beginPath(); g.moveTo(u * 0.85, -u * 0.16); g.lineTo(u * 1.75, -u * 0.3);
      g.moveTo(u * 0.85, u * 0.16); g.lineTo(u * 1.75, u * 0.3); g.stroke();
      g.strokeStyle = b.dead ? 'rgba(30,24,20,.9)' : 'rgba(255,236,190,.95)';
      g.lineWidth = Math.max(0.7, u * 0.04);
      g.beginPath();
      if (b.dead) {
        g.moveTo(u * 1.75, -u * 0.3); g.quadraticCurveTo(u * 2.1, -u * 0.34, u * 2.05, -u * 0.02);
        g.moveTo(u * 1.75, u * 0.3); g.lineTo(u * 1.86, u * 0.2);
      } else {
        const n = 7;
        g.moveTo(u * 1.75, -u * 0.3);
        for (let q = 1; q <= n; q++) g.lineTo(u * (1.9 + (q % 2) * 0.16), -u * 0.3 + u * 0.6 * q / n);
        g.lineTo(u * 1.75, u * 0.3);
      }
      g.stroke();
    }
    if (b.fl) {
      g.save(); glassPath(g, u); g.clip();
      g.fillStyle = '#c8281e'; g.fillRect(u * 2.5, -u, u, u * 2);
      g.restore();
    }
    g.strokeStyle = `rgba(255,255,255,${detail ? 0.6 : 0.45})`; g.lineWidth = Math.max(0.7, u * 0.11); g.lineCap = 'round';
    g.beginPath(); g.moveTo(u * 1.35, -u * 0.48); g.quadraticCurveTo(u * 1.9, -u * 0.62, u * 2.45, -u * 0.36); g.stroke();
  }

  function switchRect() {
    const ph = floorTop * 0.74, pw = ph * 1.55;
    return { px: sock.x - pw / 2, py: sock.y - ph / 2, pw, ph, x: sock.x + pw * 0.16, y: sock.y - ph * 0.3, w: pw * 0.2, h: ph * 0.6 };
  }
  function drawSocket() {
    const r = switchRect();
    ctx.fillStyle = 'rgba(60,50,30,.35)'; rr(r.px + 1, r.py + 2, r.pw, r.ph, 4); ctx.fill();
    ctx.fillStyle = '#fbf8ef'; rr(r.px, r.py, r.pw, r.ph, 4); ctx.fill();
    ctx.strokeStyle = '#bdb6a2'; ctx.lineWidth = 1; ctx.stroke();
    const p = plugPos();
    if (!plugged) {
      ctx.fillStyle = '#2a2622';
      const q = r.ph * 0.09;
      ctx.fillRect(p.x - q * 0.6, p.y - r.ph * 0.36, q * 1.2, q * 2.2);
      ctx.fillRect(p.x - r.ph * 0.26, p.y - q * 0.2, q * 2, q * 1.2);
      ctx.fillRect(p.x + r.ph * 0.26 - q * 2, p.y - q * 0.2, q * 2, q * 1.2);
    }
    // rocker
    ctx.fillStyle = '#d9d4c4'; rr(r.x - 1.5, r.y - 1.5, r.w + 3, r.h + 3, 2.5); ctx.fill();
    const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
    if (switchOn) { g.addColorStop(0, '#d0cab8'); g.addColorStop(0.5, '#f4f0e4'); g.addColorStop(1, '#ffffff'); }
    else { g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#f4f0e4'); g.addColorStop(1, '#cfc9b7'); }
    ctx.fillStyle = g; rr(r.x, r.y, r.w, r.h, 2); ctx.fill();
    if (switchOn) { ctx.fillStyle = '#d6281c'; ctx.fillRect(r.x + 1, r.y + 1, r.w - 2, Math.max(2.5, r.h * 0.16)); }
  }
  function rr(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  const SCRIPT = '"Snell Roundhand","Brush Script MT","Lucida Handwriting","Apple Chancery",cursive';
  const CAPS = 'Copperplate,"Copperplate Gothic Bold","Copperplate Gothic Light","Engravers MT","Bookman Old Style",Georgia,serif';
  const HAND = '"Bradley Hand","Segoe Print","Ink Free","Comic Sans MS",cursive';

  function fitText(txt, font, size, maxW) {
    ctx.font = `${size}px ${font}`;
    const w = ctx.measureText(txt).width;
    if (w > maxW) ctx.font = `${size * maxW / w}px ${font}`;
  }

  function drawLid() {
    const L = lid, w = L.w, h = L.h;
    ctx.save(); ctx.translate(L.x, L.y); ctx.rotate(L.r);
    ctx.fillStyle = 'rgba(15,8,4,.45)'; ctx.fillRect(-w / 2 + 4, -h / 2 + 6, w, h);
    ctx.fillStyle = '#c9a26a'; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = 'rgba(120,84,40,.25)';
    for (let i = 0; i < 26; i++) ctx.fillRect(-w / 2, -h / 2 + (i * 37 % 97) / 97 * h, w, 0.7);
    // printed label
    const lx = -w / 2 + w * 0.05, ly = -h / 2 + h * 0.06, lw = w * 0.9, lh = h * 0.62;
    ctx.fillStyle = '#f1e6c4'; ctx.fillRect(lx, ly, lw, lh);
    ctx.strokeStyle = '#1f6b4a'; ctx.lineWidth = Math.max(1.5, w * 0.012); ctx.strokeRect(lx + 4, ly + 4, lw - 8, lh - 8);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#c2281c';
    fitText('Merrylite', SCRIPT, h * 0.17, lw * 0.6); ctx.fillText('Merrylite', 0, ly + lh * 0.3);
    for (const sx of [-1, 1]) star(sx * lw * 0.38, ly + lh * 0.2, h * 0.04);
    const line = (txt, size, yy, col) => { ctx.fillStyle = col; fitText(txt, CAPS, h * size, lw * 0.84); ctx.fillText(txt, 0, ly + lh * yy); };
    line('20 FAIRY LIGHTS · WIRED IN SERIES', 0.052, 0.45, '#1f6b4a');
    line('IF ONE GOES OUT, THEY ALL GO OUT.', 0.056, 0.6, '#2a2018');
    line('TO FIND IT, CHANGE EACH LAMP', 0.046, 0.75, '#2a2018');
    line('IN TURN FOR THE SPARE.', 0.046, 0.87, '#2a2018');
    // pencil, on the bare card underneath
    ctx.textAlign = 'left';
    const pxl = h * 0.07;
    ctx.font = `${pxl}px ${HAND}`;
    ctx.fillStyle = 'rgba(52,44,40,.82)'; ctx.strokeStyle = 'rgba(52,44,40,.82)';
    let y = ly + lh + h * 0.1;
    const x0 = lx + 2;
    const old = notes.filter((n) => !(won && n === notes[notes.length - 1])).slice(-2);
    let x = x0;
    for (const n of old) {
      const tx = `’${String(n.y).slice(-2)} worked (${n.n})   `;
      ctx.fillText(tx, x, y); x += ctx.measureText(tx).width;
    }
    if (old.length) y += h * 0.095;
    ctx.fillText(`’${String(year).slice(-2)}`, x0, y);
    let tx2 = x0 + ctx.measureText(`’${String(year).slice(-2)}  `).width;
    ctx.lineWidth = Math.max(1, h * 0.011); ctx.lineCap = 'round';
    const th = pxl * 0.8, gap = pxl * 0.26;
    const shown = Math.min(tries, 45);
    for (let i = 0; i < shown; i++) {
      const j = i % 5, wob = ((i * 7919) % 13 - 6) / 6;
      if (j < 4) {
        ctx.beginPath(); ctx.moveTo(tx2 + wob * 0.8, y - th + wob); ctx.lineTo(tx2 + wob * 0.3 + 1, y + wob * 0.6); ctx.stroke();
        tx2 += gap;
      } else {
        ctx.beginPath(); ctx.moveTo(tx2 - gap * 4.6, y - th * 0.2 + wob); ctx.lineTo(tx2 - gap * 0.4, y - th * 0.85 - wob); ctx.stroke();
        tx2 += gap * 1.1;
      }
    }
    if (won) {
      const a = Math.min(1, (t - wonAt - 1.2) / 1.2);
      if (a > 0) { ctx.globalAlpha = a; ctx.fillText(tries ? ' worked!' : 'worked. (?)', tx2 + gap, y); ctx.globalAlpha = 1; }
    }
    if (spent) { ctx.fillText('BUY BULBS !!', x0, y + h * 0.095); ctx.beginPath(); ctx.moveTo(x0, y + h * 0.11); ctx.lineTo(x0 + ctx.measureText('BUY BULBS !!').width, y + h * 0.118); ctx.stroke(); }
    ctx.restore();
  }
  function star(x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.42 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    ctx.closePath(); ctx.fill();
  }

  function traySlot(i) { return { x: trayBox.x + trayBox.w * (0.19 + i * 0.31), y: trayBox.y + trayBox.h * 0.5 }; }
  function drawTray() {
    const T = trayBox, u = T.u;
    ctx.fillStyle = 'rgba(15,8,4,.45)'; rr(T.x + 3, T.y + 5, T.w, T.h, 5); ctx.fill();
    ctx.fillStyle = '#b89460'; rr(T.x, T.y, T.w, T.h, 5); ctx.fill();
    for (let i = 0; i < 3; i++) {
      const c = traySlot(i);
      ctx.fillStyle = i === sel ? '#efe4c6' : '#93744a';
      rr(c.x - u * 1.25, T.y + u * 0.45, u * 2.5, T.h - u * 0.9, u * 0.9); ctx.fill();
      ctx.strokeStyle = 'rgba(60,40,18,.5)'; ctx.lineWidth = 1; ctx.stroke();
      if (i === sel) {
        ctx.strokeStyle = '#c2281c'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
        rr(c.x - u * 1.25 + 3, T.y + u * 0.45 + 3, u * 2.5 - 6, T.h - u * 0.9 - 6, u * 0.75); ctx.stroke(); ctx.setLineDash([]);
      }
      ctx.save();
      const k = 1 + trayPop[i] * 0.18;
      ctx.translate(c.x, c.y + u * 1.75 * k); ctx.rotate(-Math.PI / 2 + (i === sel ? Math.sin(t * 2.2) * 0.03 : 0)); ctx.scale(k, k);
      drawBulb(ctx, tray[i], u * 1.15, 0, true, false);
      ctx.restore();
    }
  }

  function ropePath() {
    ctx.beginPath(); ctx.moveTo(px[0], py[0]);
    for (let i = 1; i < NN - 1; i++) {
      const mx = (px[i] + px[i + 1]) / 2, my = (py[i] + py[i + 1]) / 2;
      ctx.quadraticCurveTo(px[i], py[i], mx, my);
    }
    ctx.lineTo(px[NN - 1], py[NN - 1]);
  }

  function drawPlug() {
    const a = plugged ? Math.PI / 2 : Math.atan2(py[1] - py[0], px[1] - px[0]);
    const u = Math.max(s, 11);
    ctx.save(); ctx.translate(px[0], py[0]); ctx.rotate(a);
    if (!plugged) {
      ctx.fillStyle = '#b8962e';
      ctx.fillRect(-u * 2.3, -u * 0.75, u * 0.9, u * 0.26); ctx.fillRect(-u * 2.3, u * 0.49, u * 0.9, u * 0.26);
      ctx.fillRect(-u * 2.5, -u * 0.13, u * 1.1, u * 0.26);
    }
    ctx.fillStyle = 'rgba(15,8,4,.35)'; rr(-u * 1.5 + 2, -u * 1.15 + 3, u * 2.4, u * 2.3, u * 0.45); ctx.fill();
    ctx.fillStyle = '#ece6d4'; rr(-u * 1.5, -u * 1.15, u * 2.4, u * 2.3, u * 0.45); ctx.fill();
    ctx.strokeStyle = '#8f8872'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#cfc8b2'; rr(-u * 1.1, -u * 0.75, u * 1.3, u * 1.5, u * 0.3); ctx.fill();
    ctx.fillStyle = '#8f8872'; ctx.beginPath(); ctx.arc(-u * 0.45, 0, u * 0.2, 0, 7); ctx.fill();
    ctx.restore();
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    step(); if (dt > 0.025) step();

    // who is being shaken
    let fastest = 0;
    for (let k = 0; k < NB; k++) {
      const i = bulbNode(k);
      const v = Math.hypot(px[i] - ox[i], py[i] - oy[i]);
      if (v > fastest) fastest = v;
      // settle the bulb's angle
      let target = bulbAngle(k) + (loose[k] ? 0.42 : 0);
      let df = target - ang[k];
      while (df > Math.PI) df -= 2 * Math.PI;
      while (df < -Math.PI) df += 2 * Math.PI;
      ang[k] += df * 0.3;
      if (pop[k] > 0) pop[k] = Math.max(0, pop[k] - dt * 4);
      // a hard enough whip works one loose
      if (v > s * 3.6 && looseCool <= 0 && !loose.includes(true) && Math.random() < 0.03) {
        loose[k] = true; looseCool = 9; snd('seat');
        say('Something shifted in the flex.');
      }
    }
    for (let i = 0; i < 3; i++) if (trayPop[i] > 0) trayPop[i] = Math.max(0, trayPop[i] - dt * 4);
    looseCool -= dt; blipCool -= dt; blip -= dt;
    const f = faults();
    if (powered() && !f.dead && f.lo && fastest > s * 0.5 && blipCool <= 0) { blip = calm ? 0.5 : 0.3; blipCool = 1.6; }

    const on = complete() || blip > 0;
    const target = on ? 1 : 0;
    B += (target - B) * Math.min(1, dt * (on ? 9 : 6));
    if (B < 0.003) B = 0;
    if (complete() && !won && B > 0.8) {
      won = true; wonAt = t;
      notes.push({ y: year, n: tries }); save();
      for (let i = 0; i < 6; i++) setTimeout(() => snd('tink'), 80 + i * 90);
      nextFail = 55 + Math.random() * 50;
    }
    // and a filament only has so many hours in it
    gapT -= dt;
    if (complete() && won) {
      litFor += dt;
      if (litFor > nextFail) {
        let k = Math.floor(Math.random() * NB);
        str[k].dead = true; flare[k] = 1; snd('pop'); snd('tink');
        nextFail = litFor + 80 + Math.random() * 110;
        say('One of them has gone, and so have the rest.');
        if (tray.every((b) => b.dead)) spent = true;
      }
    }
    for (let k = 0; k < NB; k++) if (flare[k] > 0) flare[k] = Math.max(0, flare[k] - dt * (calm ? 1.2 : 2.2));
    // the flasher: a warm strip that breaks the circuit, cools, and makes it again
    let F = 1;
    if (hasFlasher() && complete()) {
      flashT += dt;
      const P = 4.2, q = (flashT % P) / P;
      const lo = calm ? 0.55 : 0.04;
      if (q < 0.55) F = 1; else if (q < 0.68) F = 1 - (1 - lo) * (q - 0.55) / 0.13; else if (q < 0.87) F = lo; else F = lo + (1 - lo) * (q - 0.87) / 0.13;
    } else flashT = 0;
    const Lg = B * F;
    if (humG) humG.gain.setTargetAtTime(powered() ? 0.006 + Lg * 0.03 : 0, ac.currentTime, 0.05);

    // ---- paint
    ctx.setTransform(D, 0, 0, D, 0, 0);
    ctx.drawImage(floorImg, 0, 0, W, H);
    drawSocket();
    drawLid();
    drawTray();

    // flex: shadow, then a twisted pair
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.save(); ctx.translate(2, 3.5); ropePath(); ctx.strokeStyle = 'rgba(12,6,2,.42)'; ctx.lineWidth = s * 0.5; ctx.stroke(); ctx.restore();
    ropePath(); ctx.strokeStyle = '#0f3a22'; ctx.lineWidth = s * 0.44; ctx.stroke();
    ctx.strokeStyle = '#3f8d58'; ctx.lineWidth = s * 0.2; ctx.setLineDash([s * 0.42, s * 0.5]); ctx.stroke(); ctx.setLineDash([]);

    for (let k = 0; k < NB; k++) {
      const i = bulbNode(k);
      const out = loose[k] ? s * 0.38 : 0;
      ctx.save();
      ctx.translate(px[i] + 2, py[i] + 3.5); ctx.rotate(ang[k]);
      ctx.fillStyle = 'rgba(12,6,2,.32)'; glassPath(ctx, s); ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.translate(px[i], py[i]); ctx.rotate(ang[k]);
      const sc = 1 + pop[k] * 0.3; ctx.scale(sc, sc);
      ctx.translate(out, 0);
      if (out) { ctx.fillStyle = '#a8842f'; ctx.fillRect(s * 0.3 - out, -s * 0.3, out + s * 0.4, s * 0.6); }
      drawBulb(ctx, str[k], s, 0, false, true);
      ctx.restore();
    }
    drawPlug();

    // the room
    ctx.globalCompositeOperation = 'multiply';
    const amb = mix([108, 98, 128], [168, 146, 138], Lg);
    ctx.fillStyle = rgb(amb); ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    {
      const R = Math.max(70, s * 9.5);
      for (let k = 0; k < NB; k++) {
        const here = Math.max(Lg, flare[k]);
        if (here < 0.01) continue;
        const c = bulbCentre(k);
        const fl = 0.94 + 0.06 * Math.sin(t * 7 + k * 2.1);
        ctx.globalAlpha = Math.min(1, here * fl * 0.95);
        ctx.drawImage(glows[str[k].c], c.x - R, c.y - R, R * 2, R * 2);
      }
      ctx.globalAlpha = 1;
    }
    ctx.globalCompositeOperation = 'source-over';
    {
      for (let k = 0; k < NB; k++) {
        const Lk = Math.max(Lg, flare[k]);
        if (Lk < 0.01) continue;
        const i = bulbNode(k);
        ctx.save(); ctx.translate(px[i], py[i]); ctx.rotate(ang[k]);
        const col = COLS[str[k].c];
        glassPath(ctx, s);
        ctx.fillStyle = rgb(mix(col.g, col.l, 0.75), Lk * 0.9); ctx.fill();
        ctx.fillStyle = `rgba(255,250,230,${Lk * 0.85})`;
        ctx.beginPath(); ctx.ellipse(s * 1.75, 0, s * 0.55, s * 0.3, 0, 0, 7); ctx.fill();
        ctx.restore();
      }
    }
    if (kf >= 0) {
      const c = bulbCentre(kf);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.arc(c.x, c.y, s * 2.2, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    }
    requestAnimationFrame(frame);
  }

  setup();
  layout(true);
  addEventListener('resize', () => layout(false));
  let last = performance.now();
  requestAnimationFrame(frame);

})();
