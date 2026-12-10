// Where your thumb lives
// A feed of nothing, a lock screen, and the grease you leave on both.
// Every contact is recorded on a hidden layer that is only shown when the
// screen goes dark. Nothing is data and nothing is kept: the notes on the
// dark glass are counted from what you did on this visit.
(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const el = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };

  const body = document.body;
  const feed = $('#feed'), inner = $('#inner'), stories = $('#stories'), srow = $('#srow');
  const pad = $('#pad'), dots = [...document.querySelectorAll('#dots i')];
  const tagsEl = $('#tags');
  const glass = $('#glass'), gx = glass.getContext('2d');
  const grease = document.createElement('canvas'), gr = grease.getContext('2d');
  const tmp = document.createElement('canvas'), tx = tmp.getContext('2d');

  let W = innerWidth, H = innerHeight;
  let state = 'feed';
  let lastTouch = performance.now();
  let idleLimit = 7000;

  // ---------- what was done to the glass ----------
  const S = {
    touched: false, contactMs: 0,
    swipes: 0, up: 0, xs: [], ys: [], mouse: false,
    likes: 0, likeAt: null,
    side: 0, sideAt: null,
    code: null,
    wakes: [],
    rest: null,
    offAt: null,
  };

  // ---------- the feed ----------
  const HEART = 'M12 20.5s-7.3-4.6-9.3-9C1.2 8.2 3.1 4.8 6.6 4.8c2 0 3.6 1 5.4 3.1 1.8-2.1 3.4-3.1 5.4-3.1 3.5 0 5.4 3.4 3.9 6.7-2 4.4-9.3 9-9.3 9z';
  const TALK = 'M4 5.5h16v10.5H10l-4.5 3.5V16H4z';
  const SEND = 'M3.5 11.5 20.5 4l-6 16.5-3-7z';
  const HUES = ['#ff6b4a', '#ffc53d', '#2fbf9f', '#3d8bff', '#b46bff', '#ff5fa2', '#14b8d4', '#9bd13a', '#f2542d', '#6d5efc'];

  function svg(d, cls) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    if (cls) s.setAttribute('class', cls);
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d);
    s.appendChild(p);
    return s;
  }

  function picture() {
    const a = pick(HUES), b = pick(HUES), c = pick(HUES), d = pick(HUES);
    const kinds = [
      () => `radial-gradient(circle at ${rand(25, 75)}% ${rand(25, 55)}%, ${a} 0 ${rand(12, 24)}%, transparent 0), linear-gradient(${b} 0 62%, ${c} 62%)`,
      () => `radial-gradient(ellipse 80% 45% at ${rand(10, 90)}% 100%, ${a} 0 99%, transparent 0), radial-gradient(ellipse 70% 38% at ${rand(10, 90)}% 100%, ${b} 0 99%, transparent 0), ${c}`,
      () => `repeating-linear-gradient(${Math.round(rand(0, 180))}deg, ${a} 0 ${rand(8, 16)}%, ${b} 0 ${rand(18, 34)}%)`,
      () => `conic-gradient(from ${Math.round(rand(0, 360))}deg at ${rand(30, 70)}% ${rand(30, 70)}%, ${a}, ${b}, ${c}, ${d}, ${a})`,
      () => `radial-gradient(circle at 30% 40%, ${a} 0 18%, transparent 0), radial-gradient(circle at 68% 58%, ${b} 0 26%, transparent 0), ${d}`,
    ];
    return pick(kinds)();
  }

  function bar(w, dark) {
    const b = el('div', 'bar' + (dark ? ' dark' : ''));
    b.style.width = w;
    return b;
  }

  function addPost() {
    const p = el('article', 'post');
    const who = el('div', 'who');
    const av = el('div', 'av'); av.style.setProperty('--c', pick(HUES));
    who.append(av, bar(rand(70, 130) + 'px', true));
    const pic = el('div', 'pic');
    pic.style.aspectRatio = pick(['1 / 1', '4 / 5', '5 / 4', '1 / 1']);
    pic.style.background = picture();
    pic.appendChild(svg(HEART, 'pop'));
    const acts = el('div', 'acts');
    acts.append(svg(HEART, 'heart'), svg(TALK), svg(SEND));
    const cap = el('div', 'cap');
    cap.append(bar(rand(60, 92) + '%'), bar(rand(30, 70) + '%'));
    p.append(who, pic, acts, cap);
    inner.appendChild(p);
  }

  for (let i = 0; i < 14; i++) {
    const s = el('div', 'story');
    s.style.setProperty('--c', pick(HUES));
    s.style.setProperty('--ring', pick(HUES));
    srow.appendChild(s);
  }
  for (let i = 0; i < 6; i++) addPost();

  let pos = 0, vel = 0, maxPos = 0, sx = 0, posts = 6;
  function measure() { maxPos = Math.max(0, inner.offsetHeight - H); }
  function applyScroll() {
    pos = clamp(pos, 0, maxPos);
    inner.style.transform = `translate3d(0,${-pos}px,0)`;
    if (pos > maxPos - H * 1.5 && posts < 240) {
      for (let i = 0; i < 4; i++) addPost();
      posts += 4;
      measure();
    }
  }
  function applySide() {
    const max = Math.max(0, srow.offsetWidth - stories.offsetWidth);
    sx = clamp(sx, 0, max);
    srow.style.transform = `translate3d(${-sx}px,0,0)`;
  }

  // ---------- the lock screen ----------
  for (const d of '1234567890') {
    const k = el('div', 'key');
    k.textContent = d;
    k.dataset.d = d;
    pad.appendChild(k);
  }
  let entry = [];
  function clock() {
    const now = new Date();
    $('#time').textContent = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M/i, '');
    $('#day').textContent = now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' });
  }
  clock();
  setInterval(clock, 20000);

  function press(key, x, y) {
    if (entry.length >= 4) return;
    key.classList.add('hit');
    setTimeout(() => key.classList.remove('hit'), 90);
    entry.push({ d: key.dataset.d, x, y });
    dots.forEach((dot, i) => dot.classList.toggle('on', i < entry.length));
    if (entry.length === 4) {
      if (entry.every((e) => e.x !== null)) S.code = entry.slice();
      setTimeout(() => setState('feed'), 280);
    }
  }

  // ---------- states ----------
  function setState(s) {
    if (s === 'off') {
      body.dataset.from = state;
      S.offAt = new Date();
      tagsEl.classList.remove('show');
      setTimeout(() => { if (state === 'off') { placeTags(); tagsEl.classList.add('show'); } }, reduce ? 300 : 1500);
    } else {
      tagsEl.classList.remove('show');
      idleLimit = 5000;
    }
    if (s === 'lock') {
      entry = [];
      dots.forEach((d) => d.classList.remove('on'));
      clock();
    }
    state = s;
    body.dataset.state = s;
    body.classList.remove('dim');
    lastTouch = performance.now();
  }

  // ---------- grease ----------
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  function makePrint(seed) {
    const n = Math.round(76 * dpr), c = canvas(n, n), x = c.getContext('2d');
    x.translate(n / 2, n / 2);
    x.scale(dpr, dpr);
    let g = x.createRadialGradient(0, 0, 2, 0, 0, 32);
    g.addColorStop(0, 'rgba(255,255,255,.34)');
    g.addColorStop(.7, 'rgba(255,255,255,.2)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.save(); x.scale(.76, 1); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 32, 0, 7); x.fill(); x.restore();
    // ridges: a loop pattern, a little different for each sprite
    x.strokeStyle = 'rgba(255,255,255,.6)';
    x.lineWidth = 1.05;
    const cx = Math.sin(seed * 7.1) * 4, cy = 5 + Math.cos(seed * 3.3) * 4;
    for (let r = 1.6; r < 44; r += 2.8) {
      x.beginPath();
      for (let a = 0; a <= 6.31; a += .1) {
        const wob = 1 + .07 * Math.sin(a * 3 + r * .6 + seed * 2);
        const px = cx + Math.cos(a) * r * .8 * wob;
        const py = cy + Math.sin(a) * r * 1.08 * wob - r * r * .007;
        if (a === 0) x.moveTo(px, py); else x.lineTo(px, py);
      }
      x.stroke();
    }
    // pores and breaks
    x.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 90; i++) {
      x.globalAlpha = rand(.4, .9);
      x.beginPath();
      x.arc(rand(-26, 26), rand(-32, 32), rand(.5, 1.6), 0, 7);
      x.fill();
    }
    // the edge of the fingertip
    x.globalAlpha = 1;
    x.globalCompositeOperation = 'destination-in';
    g = x.createRadialGradient(0, 0, 0, 0, 0, 32);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(.72, 'rgba(0,0,0,.95)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.save(); x.scale(.76, 1); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 32, 0, 7); x.fill(); x.restore();
    return c;
  }

  function makeStreak() {
    const w = Math.round(48 * dpr), h = Math.round(40 * dpr), c = canvas(w, h), x = c.getContext('2d');
    x.scale(dpr, dpr);
    x.translate(24, 20);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, 20);
    g.addColorStop(0, 'rgba(255,255,255,.5)');
    g.addColorStop(.6, 'rgba(255,255,255,.3)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.save(); x.scale(1.2, 1); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 20, 0, 7); x.fill(); x.restore();
    x.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 7; i++) {
      x.globalAlpha = rand(.25, .7);
      x.fillRect(-24, rand(-17, 17), 48, rand(.6, 1.6));
    }
    return c;
  }

  const prints = [makePrint(1), makePrint(2), makePrint(3), makePrint(4)];
  const streakSprite = makeStreak();

  function lean(x, type) {
    if (type === 'mouse') return rand(-.6, .6);
    return (x > W / 2 ? -.5 : .5) + rand(-.25, .25);
  }

  function stampPrint(x, y, scale, alpha, rot) {
    gr.setTransform(dpr, 0, 0, dpr, 0, 0);
    gr.translate(x, y);
    gr.rotate(rot);
    gr.scale(scale, scale);
    gr.globalAlpha = alpha;
    gr.drawImage(pick(prints), -38, -38, 76, 76);
    gr.globalAlpha = 1;
  }

  function stampStreak(x0, y0, x1, y1, scale) {
    const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy);
    if (d < .5) return;
    const a = Math.atan2(dy, dx), n = Math.ceil(d / 6);
    const wd = 34 * scale;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      gr.setTransform(dpr, 0, 0, dpr, 0, 0);
      gr.translate(x0 + dx * t, y0 + dy * t);
      gr.rotate(a);
      gr.globalAlpha = .09;
      gr.drawImage(streakSprite, -24, -wd / 2, 48, wd);
    }
    gr.globalAlpha = 1;
  }

  // ---------- the dark glass ----------
  function paint(now) {
    const w = glass.width, h = glass.height;
    const c = reduce ? .46 : .46 + .2 * Math.sin(now / 4200);
    const film = (ctx, base, hot) => {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, base);
      g.addColorStop(c - .22, base);
      g.addColorStop(c - .1, hot[0]);
      g.addColorStop(c, hot[1]);
      g.addColorStop(c + .1, hot[2]);
      g.addColorStop(c + .2, hot[3]);
      g.addColorStop(c + .3, base);
      g.addColorStop(1, base);
      return g;
    };
    tx.globalCompositeOperation = 'copy';
    tx.drawImage(grease, 0, 0);
    tx.globalCompositeOperation = 'source-in';
    tx.fillStyle = film(tx, 'rgba(132,150,170,.5)',
      ['rgba(80,225,210,.62)', 'rgba(238,242,255,.95)', 'rgba(236,120,205,.6)', 'rgba(232,180,92,.42)']);
    tx.fillRect(0, 0, w, h);

    gx.globalCompositeOperation = 'source-over';
    gx.fillStyle = '#040506';
    gx.fillRect(0, 0, w, h);
    gx.fillStyle = film(gx, 'rgba(255,255,255,0)',
      ['rgba(150,190,210,.025)', 'rgba(210,220,235,.07)', 'rgba(190,160,200,.03)', 'rgba(255,255,255,0)']);
    gx.fillRect(0, 0, w, h);
    gx.drawImage(tmp, 0, 0);
  }

  // ---------- evidence ----------
  function orders(code) {
    const counts = {};
    for (const e of code) counts[e.d] = (counts[e.d] || 0) + 1;
    const k = Object.keys(counts).length;
    return [0, 1, 14, 36, 24][k];
  }

  function buildTags() {
    const t = [];
    if (!S.touched) {
      t.push({ x: W / 2 - 108, y: H / 2 - 20, text: 'no marks. clean glass, never handled.' });
      return t;
    }
    if (S.swipes) {
      const mx = median(S.xs), my = median(S.ys);
      const who = S.mouse ? 'a cursor, held down' : mx > W * .58 ? 'right thumb' : mx < W * .42 ? 'left thumb' : 'one finger, mid-glass';
      const n = S.swipes === 1
        ? `one pass, ${S.up ? 'upward' : 'downward'}.`
        : `${S.swipes} passes, ${S.up === S.swipes ? 'all' : S.up} of them upward.`;
      t.push({ x: mx, y: my, text: `${who}. ${n} what it was passing is not recorded.` });
    }
    if (S.likes) {
      t.push({ x: S.likeAt.x, y: S.likeAt.y, text: `approved of ${S.likes === 1 ? 'one thing' : S.likes + ' things'}. cannot say what.` });
    }
    if (S.side) {
      t.push({ x: S.sideAt.x, y: S.sideAt.y, text: `went sideways ${S.side === 1 ? 'once' : S.side + ' times'}, looking for something else.` });
    }
    if (S.code) {
      const ds = [...new Set(S.code.map((e) => e.d))].sort();
      const o = orders(S.code);
      const top = S.code.reduce((a, b) => (b.y < a.y || (b.y === a.y && b.x < a.x) ? b : a));
      t.push({ x: top.x, y: top.y, text: `passcode. key${ds.length > 1 ? 's' : ''} ${ds.join(' ')}. ${o === 1 ? 'one order' : o + ' orders'} to try.` });
    }
    if (S.wakes.length) {
      const w = S.wakes[S.wakes.length - 1];
      t.push({ x: w.x, y: w.y, text: `woke it here${S.wakes.length > 1 ? ', ' + S.wakes.length + ' times' : ''}. nothing had happened.` });
    }
    if (S.rest && S.rest.ms > 1500) {
      t.push({ x: S.rest.x, y: S.rest.y, text: `rested here ${(S.rest.ms / 1000).toFixed(1)} s without moving.` });
    }
    return t;
  }

  function placeTags() {
    tagsEl.textContent = '';
    const ex = el('div');
    ex.id = 'exhibit';
    const s = Math.round(S.contactMs / 1000);
    const handled = S.touched ? `handled ${s >= 60 ? Math.floor(s / 60) + ' min ' : ''}${s % 60} s` : 'not handled';
    const lit = S.offAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    ex.textContent = `exhibit 29 · glass, ${W} × ${H} · ${handled} · last lit ${lit}`;
    tagsEl.appendChild(ex);

    const tw = 216, th = 58, top = 44;
    const list = buildTags().map((t) => ({
      text: t.text,
      x: clamp(t.x + 22, 10, W - tw - 8),
      y: clamp(t.y - 9, top, H - th - 8),
    })).sort((a, b) => a.y - b.y);
    // keep them off each other, and out of the corner that is not mine
    for (let pass = 0; pass < 4; pass++) {
      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        if (a.x < 70 && a.y > H - th - 70) a.y = H - th - 70;
        for (let j = 0; j < i; j++) {
          const b = list[j];
          if (Math.abs(a.x - b.x) < tw && Math.abs(a.y - b.y) < th) a.y = b.y + th;
        }
        if (a.y > H - th - 8) { a.y = H - th - 8; a.x = a.x > W / 2 ? a.x - tw - 12 : a.x + tw + 12; a.x = clamp(a.x, 10, W - tw - 8); }
      }
    }
    list.forEach((t, i) => {
      const d = el('div', 'tag');
      d.style.left = t.x + 'px';
      d.style.top = t.y + 'px';
      const b = el('b'); b.textContent = 'ABCDEFGH'[i];
      const sp = el('span'); sp.textContent = t.text;
      d.append(b, sp);
      tagsEl.appendChild(d);
    });
  }

  // ---------- fingers ----------
  const P = new Map();
  let lastTap = null;

  function tapAt(p) {
    const t = document.elementFromPoint(p.x, p.y);
    if (!t) return;
    if (state === 'lock') {
      const k = t.closest('.key');
      if (k) press(k, p.x, p.y);
      return;
    }
    if (state !== 'feed') return;
    const like = (post, on) => {
      const h = post.querySelector('.heart');
      const was = h.classList.contains('on');
      h.classList.toggle('on', on === undefined ? !was : on);
      if (!was && h.classList.contains('on')) { S.likes++; S.likeAt = { x: p.x, y: p.y }; }
    };
    const heart = t.closest('.heart');
    if (heart) { like(heart.closest('.post')); return; }
    const pic = t.closest('.pic');
    const now = performance.now();
    if (pic && lastTap && lastTap.pic === pic && now - lastTap.t < 340 && Math.hypot(p.x - lastTap.x, p.y - lastTap.y) < 40) {
      like(pic.closest('.post'), true);
      const pop = pic.querySelector('.pop');
      pop.classList.remove('go');
      void pop.getBoundingClientRect();
      pop.classList.add('go');
      lastTap = null;
      return;
    }
    lastTap = pic ? { pic, t: now, x: p.x, y: p.y } : null;
  }

  addEventListener('pointerdown', (e) => {
    if (e.target.closest && e.target.closest('prev-iteration')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const now = performance.now();
    const scale = e.pointerType === 'touch' && e.width > 1 ? clamp(e.width / 42, .8, 1.35) : e.pointerType === 'mouse' ? .85 : 1;
    const p = {
      x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: now,
      mode: null, type: e.pointerType, scale, primary: e.isPrimary,
      restAt: now, rx: e.clientX, ry: e.clientY, woke: false,
      inStories: state === 'feed' && !!e.target.closest('#stories'),
      vy: 0, lt: now,
    };
    P.set(e.pointerId, p);
    S.touched = true;
    lastTouch = now;
    body.classList.remove('dim');
    vel = 0;
    stampPrint(p.x, p.y, scale, .85, lean(p.x, p.type));
    if (state === 'off') {
      p.woke = true;
      S.wakes.push({ x: p.x, y: p.y });
      setState('lock');
    }
  });

  function rested(p, now) {
    const ms = now - p.restAt;
    if (!S.rest || ms > S.rest.ms) S.rest = { x: p.rx, y: p.ry, ms };
  }

  addEventListener('pointermove', (e) => {
    const p = P.get(e.pointerId);
    if (!p) return;
    const now = performance.now();
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (Math.hypot(e.clientX - p.rx, e.clientY - p.ry) > 4) {
      rested(p, now);
      p.restAt = now; p.rx = e.clientX; p.ry = e.clientY;
    }
    if (!p.mode && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > 8) {
      p.mode = p.inStories && Math.abs(e.clientX - p.x0) > Math.abs(e.clientY - p.y0) ? 'side' : 'drag';
    }
    if (p.mode) stampStreak(p.x, p.y, e.clientX, e.clientY, p.scale);
    if (state === 'feed' && p.primary) {
      if (p.mode === 'drag') {
        pos -= dy;
        applyScroll();
        const dt = Math.max(1, now - p.lt);
        p.vy = p.vy * .6 + (-dy / dt) * .4;
      } else if (p.mode === 'side') {
        sx -= dx;
        applySide();
      }
    }
    p.x = e.clientX; p.y = e.clientY; p.lt = now;
    lastTouch = now;
  });

  function lift(e) {
    const p = P.get(e.pointerId);
    if (!p) return;
    P.delete(e.pointerId);
    const now = performance.now();
    rested(p, now);
    S.contactMs += now - p.t0;
    lastTouch = now;
    if (p.mode) {
      stampPrint(p.x, p.y, p.scale * .8, .22, lean(p.x, p.type));
      if (p.mode === 'side') {
        S.side++;
        S.sideAt = { x: (p.x0 + p.x) / 2, y: p.y0 };
      } else if (Math.abs(p.y - p.y0) > 24) {
        S.swipes++;
        if (p.y < p.y0) S.up++;
        S.xs.push((p.x0 + p.x) / 2);
        S.ys.push((p.y0 + p.y) / 2);
        if (p.type === 'mouse') S.mouse = true;
      }
      if (state === 'feed' && p.primary && p.mode === 'drag' && now - p.lt < 80) vel = clamp(p.vy, -4, 4);
    } else if (!p.woke && e.type === 'pointerup') {
      tapAt(p);
    }
  }
  addEventListener('pointerup', lift);
  addEventListener('pointercancel', lift);

  addEventListener('wheel', (e) => {
    lastTouch = performance.now();
    body.classList.remove('dim');
    if (state === 'feed') { pos += e.deltaY; vel = 0; applyScroll(); }
  }, { passive: true });

  // Keys work the page but touch nothing, so they leave no marks.
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    lastTouch = performance.now();
    body.classList.remove('dim');
    if (state === 'off') {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setState('lock'); }
    } else if (state === 'lock') {
      if (/^\d$/.test(e.key)) press(pad.querySelector(`[data-d="${e.key}"]`), null, null);
    } else {
      const step = { ArrowDown: 90, ArrowUp: -90, PageDown: H * .8, PageUp: -H * .8, ' ': H * .8 }[e.key];
      if (step) { e.preventDefault(); pos += step; applyScroll(); }
    }
  });

  // ---------- size ----------
  function size() {
    W = innerWidth; H = innerHeight;
    const w = Math.round(W * dpr), h = Math.round(H * dpr);
    if (grease.width !== w || grease.height !== h) {
      const keep = canvas(grease.width, grease.height);
      keep.getContext('2d').drawImage(grease, 0, 0);
      grease.width = w; grease.height = h;
      gr.setTransform(1, 0, 0, 1, 0, 0);
      gr.drawImage(keep, 0, 0);
    }
    glass.width = tmp.width = w;
    glass.height = tmp.height = h;
    measure(); applyScroll(); applySide();
    if (state === 'off') placeTags();
  }
  addEventListener('resize', size);
  size();

  // ---------- time ----------
  let prev = performance.now();
  function frame(now) {
    const dt = Math.min(50, now - prev);
    prev = now;
    if (state === 'feed' && Math.abs(vel) > .01 && P.size === 0) {
      pos += vel * dt;
      vel *= Math.pow(.997, dt);
      if (pos <= 0 || pos >= maxPos) vel = 0;
      applyScroll();
    }
    if (state !== 'off' && P.size === 0 && !document.hidden) {
      const idle = now - lastTouch;
      if (idle > idleLimit + 2200) setState('off');
      else if (idle > idleLimit) body.classList.add('dim');
    }
    if (state === 'off') paint(now);
    requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', () => { lastTouch = performance.now(); });
  requestAnimationFrame(frame);
})();
