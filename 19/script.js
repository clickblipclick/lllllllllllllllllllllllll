// The last ten seconds.
// A microwave. From 0:10 down, every second on its display lasts about a third
// longer than the one before it, and everything inside slows down with it.
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const oven = $('oven'), door = $('door'), display = $('display');
  const cav = $('cav'), bowl = $('bowl'), steam = $('steam');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const KEY = 'l19.left';
  const STRETCH = 1.32;

  // ---- state ----
  let left = 20;          // seconds as the display counts them
  let mode = 'set';       // set | run | end | clock
  let open = false;
  let cooked = 0;         // displayed seconds actually run
  let angle = 0.6, spin = 0, pitch = 1;
  let endUntil = 0;

  try {
    const v = localStorage.getItem(KEY);
    if (v !== null) { left = Math.max(0, Math.min(5999, parseFloat(v) || 0)); if (left <= 0) mode = 'clock'; }
  } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, String(Math.round(left * 100) / 100)); } catch (e) {} };

  // how long, in real seconds, the display takes to count the second it is showing
  const lasts = (k) => (k > 10 ? 1 : Math.pow(STRETCH, 11 - k));

  // ---- seven-segment display ----
  const NS = 'http://www.w3.org/2000/svg';
  const SEG = {
    a: '2,0 10,0 8.6,2 3.4,2', b: '10.6,.6 11.6,1.6 11.6,8.6 11,9.6 10,8.6 10,2.6',
    c: '11,10.4 11.6,11.4 11.6,18.4 10.6,19.4 10,17.4 10,11.4', d: '2,20 10,20 8.6,18 3.4,18',
    e: '1,10.4 2,11.4 2,17.4 1.4,19.4 .4,18.4 .4,11.4', f: '1.4,.6 2,2.6 2,8.6 1,9.6 .4,8.6 .4,1.6',
    g: '2.2,10 3.4,9 8.6,9 9.8,10 8.6,11 3.4,11'
  };
  const GLYPH = {
    0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abfgcd',
    E: 'afged', n: 'egc', d: 'bcdeg', ' ': ''
  };
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '-1 -1 62 22');
  const cells = [];
  [0, 14, 33, 47].forEach((x) => {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('transform', 'translate(' + x + ' 0) skewX(-5)');
    const segs = {};
    for (const k in SEG) {
      const p = document.createElementNS(NS, 'polygon');
      p.setAttribute('points', SEG[k]); p.setAttribute('class', 's');
      g.appendChild(p); segs[k] = p;
    }
    svg.appendChild(g); cells.push(segs);
  });
  const colon = [6.2, 13.8].map((y) => {
    const c = document.createElementNS(NS, 'rect');
    c.setAttribute('x', 28.6); c.setAttribute('y', y - 1); c.setAttribute('width', 2); c.setAttribute('height', 2);
    c.setAttribute('class', 's'); svg.appendChild(c); return c;
  });
  display.appendChild(svg);
  let shown = '';
  function show(text, dots) {
    const sig = text + (dots ? ':' : '.');
    if (sig === shown) return;
    shown = sig;
    for (let i = 0; i < 4; i++) {
      const on = GLYPH[text[i]] || '';
      for (const k in cells[i]) cells[i][k].setAttribute('class', on.indexOf(k) >= 0 ? 's on' : 's');
    }
    colon.forEach((c) => c.setAttribute('class', dots ? 's on' : 's'));
    display.setAttribute('aria-label', text.trim() === 'End' ? 'End' : (text.slice(0, 2) + ':' + text.slice(2)).trim());
  }
  const mmss = (s) => {
    const m = Math.floor(s / 60), r = s % 60;
    return (m < 10 ? ' ' : '') + m + (r < 10 ? '0' : '') + r;
  };

  // ---- vents on the cavity's right wall ----
  (() => {
    let h = '';
    for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) h += '<rect x="' + (250 + c * 9) + '" y="' + (40 + r * 9) + '" width="5" height="3" rx="1"/>';
    $('vents').innerHTML = h;
  })();

  // the picture inside keeps its proportions whatever shape the door is
  function fit() {
    const r = cav.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const a = r.width / r.height;
    const w = a >= 1.5 ? 300 : Math.max(232, 200 * a);
    const h = w / a;
    cav.setAttribute('viewBox', (150 - w / 2) + ' ' + (200 - h) + ' ' + w + ' ' + h);
  }
  addEventListener('resize', fit); fit();

  // ---- sound ----
  let ac = null, master, hum, humA, humB, fan, noiseBuf;
  function audio() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return ac; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // the hum: mains and its octave, and a fan
    hum = ac.createGain(); hum.gain.value = 0; hum.connect(master);
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.connect(hum);
    humA = ac.createOscillator(); humA.type = 'sawtooth'; humA.frequency.value = 60;
    humB = ac.createOscillator(); humB.type = 'triangle'; humB.frequency.value = 180;
    const ga = ac.createGain(); ga.gain.value = 0.11; humA.connect(ga); ga.connect(lp);
    const gb = ac.createGain(); gb.gain.value = 0.05; humB.connect(gb); gb.connect(lp);
    fan = ac.createBiquadFilter(); fan.type = 'bandpass'; fan.frequency.value = 760; fan.Q.value = 0.7;
    const n = ac.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
    const gn = ac.createGain(); gn.gain.value = 0.09; n.connect(fan); fan.connect(gn); gn.connect(hum);
    humA.start(); humB.start(); n.start();
    return ac;
  }
  function beep(f, len, when, vol) {
    if (!ac) return;
    const t = ac.currentTime + (when || 0);
    const o = ac.createOscillator(); o.type = 'square'; o.frequency.value = f;
    const g = ac.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol || 0.05, t + 0.008);
    g.gain.setValueAtTime(vol || 0.05, t + len - 0.02); g.gain.linearRampToValueAtTime(0, t + len);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + len + 0.02);
  }
  function clunk(heavy) {
    if (!ac) return;
    const t = ac.currentTime;
    const n = ac.createBufferSource(); n.buffer = noiseBuf;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = heavy ? 700 : 1400;
    const g = ac.createGain(); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    n.connect(f); f.connect(g); g.connect(master); n.start(t, Math.random()); n.stop(t + 0.12);
    const o = ac.createOscillator(); o.frequency.setValueAtTime(heavy ? 110 : 150, t);
    o.frequency.exponentialRampToValueAtTime(50, t + 0.12);
    const go = ac.createGain(); go.gain.setValueAtTime(0.35, t); go.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    o.connect(go); go.connect(master); o.start(t); o.stop(t + 0.16);
  }
  // a stomach
  function growl(big) {
    if (!ac) return;
    const t = ac.currentTime, len = 0.8 + Math.random() * 0.7 + big * 0.9;
    const n = ac.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 7;
    const f0 = 150 + Math.random() * 60;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.linearRampToValueAtTime(f0 * 1.9, t + len * 0.35);
    f.frequency.linearRampToValueAtTime(f0 * 0.8, t + len * 0.7);
    f.frequency.linearRampToValueAtTime(f0 * 1.4, t + len);
    const w = ac.createGain(); w.gain.value = 0.55;
    const l = ac.createOscillator(); l.frequency.setValueAtTime(13, t); l.frequency.linearRampToValueAtTime(7, t + len);
    const ld = ac.createGain(); ld.gain.value = 0.45; l.connect(ld); ld.connect(w.gain);
    const g = ac.createGain(); const top = 0.9 + big * 0.5;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(top, t + len * 0.3);
    g.gain.linearRampToValueAtTime(top * 0.5, t + len * 0.6); g.gain.linearRampToValueAtTime(0, t + len);
    n.connect(f); f.connect(w); w.connect(g); g.connect(master);
    n.start(t, Math.random()); l.start(t); n.stop(t + len + 0.05); l.stop(t + len + 0.05);
  }
  let nextGrowl = 0;

  // ---- the controls ----
  function setOpen(o) {
    if (o === open) return;
    audio();
    open = o;
    oven.classList.toggle('open', open);
    door.setAttribute('aria-pressed', String(open));
    clunk(!open);
    if (open) {
      if (mode === 'run') { mode = 'set'; save(); }      // and there it stays, 0:03, for whoever comes next
      else if (mode === 'end') { mode = 'clock'; }
    }
  }
  function start() {
    audio();
    if (open) { beep(900, 0.07); beep(900, 0.07, 0.13); return; }
    if (mode === 'run') return;
    beep(2050, 0.09);
    if (mode === 'clock' || mode === 'end' || left <= 0) left = 20;
    mode = 'run'; nextGrowl = 0;
    save();
  }
  function stop() {
    audio(); beep(2050, 0.09);
    if (mode === 'run') { mode = 'set'; save(); }
    else { mode = 'clock'; left = 0; cooked = 0; save(); }
  }
  function add() {
    audio(); beep(2050, 0.09);
    if (mode === 'clock' || mode === 'end') { left = 0; mode = 'set'; }
    left = Math.min(5999, left + 10);
    save();
  }
  $('k-start').addEventListener('click', start);
  $('k-stop').addEventListener('click', stop);
  $('k-add').addEventListener('click', add);
  $('k-open').addEventListener('click', () => setOpen(!open));
  door.addEventListener('click', () => setOpen(!open));
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    const onButton = e.target instanceof HTMLButtonElement;
    if ((e.key === 'Enter' || e.key === ' ') && !onButton) { e.preventDefault(); start(); }
    else if (e.key === 'Escape') stop();
    else if (e.key === 'o' || e.key === 'O') setOpen(!open);
    else if (e.key === '+' || e.key === '=') add();
  });
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

  // ---- the loop ----
  let last = performance.now(), saveAt = 0;
  function frame(now) {
    const dt = Math.min(0.25, (now - last) / 1000); last = now;
    let rate = 0;
    if (mode === 'run') {
      // step through whole displayed seconds so a slow frame cannot skip the stretching
      let budget = dt;
      while (budget > 0 && left > 0) {
        const k = Math.ceil(left), d = lasts(k);
        const room = (left - (k - 1)) * d;
        const use = Math.min(budget, room);
        left -= use / d; cooked += use / d; budget -= use;
        if (left - (k - 1) < 1e-9) left = k - 1;
        rate = 1 / d;
      }
      if (left <= 0) {
        left = 0; mode = 'end'; endUntil = now + 60000; save();
        beep(2050, 0.5, 0.05, 0.06); beep(2050, 0.5, 1.05, 0.06); beep(2050, 0.5, 2.05, 0.06);
      } else {
        const k = Math.ceil(left);
        if (k <= 10) {
          if (!nextGrowl) nextGrowl = now + 900;
          if (now > nextGrowl) {
            const want = (10 - k) / 9;
            growl(want);
            nextGrowl = now + 2600 + (1 - want) * 4200 + Math.random() * 1800;
          }
        }
        if (now > saveAt) { saveAt = now + 2000; save(); }
      }
    } else if (mode === 'end' && now > endUntil) { mode = 'clock'; }

    // the plate and the hum run on the display's idea of a second
    const running = mode === 'run';
    spin += ((running ? rate : 0) - spin) * Math.min(1, dt * 3);
    angle += spin * dt * (still.matches ? 0.25 : 1.05);
    const cx = Math.cos(angle), sy = Math.sin(angle);
    const sc = 1 + sy * 0.07;
    bowl.setAttribute('transform', 'translate(' + (150 + cx * 40).toFixed(2) + ' ' + (158 + sy * 9).toFixed(2) + ') scale(' + sc.toFixed(3) + ')');
    oven.classList.toggle('lit', running || open);
    steam.style.opacity = open ? Math.min(0.9, cooked / 22).toFixed(2) : '0';

    if (ac) {
      const t = ac.currentTime;
      const target = running ? Math.pow(Math.max(rate, 0.02), 0.22) : 1;
      pitch += (target - pitch) * Math.min(1, dt * 2.5);
      humA.frequency.setTargetAtTime(60 * pitch, t, 0.05);
      humB.frequency.setTargetAtTime(180 * pitch, t, 0.05);
      fan.frequency.setTargetAtTime(760 * pitch, t, 0.05);
      hum.gain.setTargetAtTime(running ? 1 : 0, t, running ? 0.12 : 0.05);
    }

    if (mode === 'clock') {
      const d = new Date(); const h = d.getHours() % 12 || 12, m = d.getMinutes();
      show((h < 10 ? ' ' : '') + h + (m < 10 ? '0' : '') + m, true);
    } else if (mode === 'end') {
      show(' End', false);
    } else {
      const k = Math.ceil(left - 1e-9);
      // the colon keeps time with the display, not with you
      show(mmss(k), !running || (left - (k - 1)) > 0.5);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
