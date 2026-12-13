// The evenings turn first.
//
// Nothing here is data. Every time on the page is computed, for the visitor's
// own date and a latitude they choose, from the low-precision solar equations
// (equation of time and declination as short Fourier series in the day of the
// year) published by the NOAA Global Monitoring Laboratory in its "General
// Solar Position Calculations". Times are local mean solar time, so they are a
// clock's time only for someone standing on their time zone's own meridian.
(() => {
  'use strict';

  const DAY = 86400000;
  const SPAN = 101;            // days drawn
  const HALF = 50;             // the solstice sits on the middle row
  const NIGHT = '#0f3540', PALE = '#eef3ea', MARK = '#e4572e', GOLD = '#f3c44f';
  const FACE = '"Gill Sans", "Gill Sans MT", "Gill Sans Nova", Candara, Calibri, "Trebuchet MS", sans-serif';
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  const cv = document.getElementById('c');
  const ctx = cv.getContext('2d');
  const mid = document.getElementById('mid');
  const elWhen = document.getElementById('when');
  const elRep = document.getElementById('rep');
  const elSay = document.getElementById('say');
  const elDeg = document.getElementById('deg');
  const elLab = document.getElementById('deglab');
  const elHemi = document.getElementById('hemi');

  let lat = 52, south = false;
  try {
    const s = JSON.parse(localStorage.getItem('l32') || 'null');
    if (s && s.lat >= 25 && s.lat <= 62) { lat = Math.round(s.lat); south = !!s.south; }
  } catch (e) { /* no storage, no matter */ }

  // ---- the sun ----------------------------------------------------------

  // day: whole days since the epoch (UTC). Returns minutes after midnight.
  function sun(day, latDeg) {
    const d = new Date(day * DAY);
    const doy = (day * DAY - Date.UTC(d.getUTCFullYear(), 0, 1)) / DAY;
    const g = 2 * Math.PI / 365 * doy;
    const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g)
      - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g)
      - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g)
      - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    const p = latDeg * Math.PI / 180;
    const ch = Math.cos(90.833 * Math.PI / 180) / (Math.cos(p) * Math.cos(dec)) - Math.tan(p) * Math.tan(dec);
    const ha = Math.acos(Math.max(-1, Math.min(1, ch))) * 180 / Math.PI;
    return { rise: 720 - 4 * ha - eq, set: 720 + 4 * ha - eq, len: 8 * ha };
  }

  function todayDay() {
    const n = new Date();
    return Math.round(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / DAY);
  }

  // ---- the winter being drawn -------------------------------------------

  let W = null;   // { start, rows[], iDusk, iShort, iDawn, ... }

  function build() {
    const L = south ? -lat : lat;
    const t = todayDay();
    const y = new Date(t * DAY).getUTCFullYear();
    // the winter you are in, or else the next one
    let best = null;
    for (let k = -1; k <= 1 && best === null; k++) {
      const c = Math.round(Date.UTC(y + k, south ? 5 : 11, 21) / DAY);
      if (c + HALF >= t) best = c;
    }
    const start = best - HALF;
    const rows = [];
    let iDusk = 0, iShort = 0, iDawn = 0;
    for (let i = 0; i < SPAN; i++) {
      rows.push(sun(start + i, L));
      if (rows[i].set < rows[iDusk].set) iDusk = i;
      if (rows[i].len < rows[iShort].len) iShort = i;
      if (rows[i].rise > rows[iDawn].rise) iDawn = i;
    }
    let rLo = Infinity, rHi = -Infinity, sLo = Infinity, sHi = -Infinity;
    for (const r of rows) {
      rLo = Math.min(rLo, r.rise); rHi = Math.max(rHi, r.rise);
      sLo = Math.min(sLo, r.set); sHi = Math.max(sHi, r.set);
    }
    W = { L, start, rows, iDusk, iShort, iDawn, rLo, rHi, sLo, sHi, today: t };
  }

  // ---- words ------------------------------------------------------------

  const clock = m => {
    const r = Math.round(m);
    return Math.floor(r / 60) + ':' + String(r % 60).padStart(2, '0');
  };
  const dateOf = day => {
    const d = new Date(day * DAY);
    return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()];
  };
  const days = n => n === 1 ? 'one day' : n + ' days';
  function drift(min, later, earlier) {
    const s = Math.round(Math.abs(min) * 60);
    if (s < 2) return 'the same as the day before';
    let q;
    if (s < 90) q = s + ' seconds';
    else { const m = Math.floor(s / 60), r = s % 60; q = m + ' min' + (r ? ' ' + r + ' s' : ''); }
    return 'about ' + q + ' ' + (min > 0 ? later : earlier);
  }

  function say(d) {
    const E = W.start + W.iDusk, S = W.start + W.iShort, M = W.start + W.iDawn;
    if (d < W.start) {
      return 'Winter is ' + days(W.start + HALF - d) + ' off here. Its evenings will turn on ' + dateOf(E) + ', ' + days(S - E) + ' before its shortest day.';
    }
    if (d < E) {
      const n = E - d;
      return 'The evenings turn ' + (n === 1 ? 'tomorrow' : 'in ' + days(n)) + ', ' + days(S - E) + ' before the shortest day.';
    }
    if (d === E) return 'The earliest sunset of the winter. The shortest day is still ' + days(S - E) + ' off.';
    if (d < S) {
      const n = d - E;
      return 'The days are still getting shorter. The evenings have been getting longer ' + (n === 1 ? 'since yesterday.' : 'for ' + days(n) + '.');
    }
    if (d === S) return 'The shortest day. The evenings turned ' + days(S - E) + ' ago; the mornings go on getting darker for ' + days(M - S) + ' more.';
    if (d < M) return 'The days are getting longer, all of it at the evening end. The mornings go on getting darker for ' + days(M - d) + ' more.';
    if (d === M) return 'The latest sunrise of the winter. From here both ends come back.';
    return 'Both ends of the day are coming back.';
  }

  let sel = null;          // a day being read instead of today
  function words() {
    const d = sel === null ? W.today : sel;
    const a = sun(d, W.L), b = sun(d - 1, W.L);
    elWhen.textContent = (d === W.today ? 'Today, ' : '') + dateOf(d);
    elRep.innerHTML =
      '<span>Sunset <b>' + clock(a.set) + '</b>, ' + drift(a.set - b.set, 'later than the day before', 'earlier than the day before') + '.</span>' +
      '<span>Sunrise <b>' + clock(a.rise) + '</b>, ' + drift(a.rise - b.rise, 'later', 'earlier') + '.</span>' +
      '<span>Daylight <b>' + Math.floor(a.len / 60) + ' h ' + Math.round(a.len % 60) + ' min</b>, ' + drift(a.len - b.len, 'more', 'less') + '.</span>';
    elSay.textContent = say(d);
    elLab.textContent = lat + '° ' + (south ? 'south' : 'north');
    elHemi.textContent = south ? 'north' : 'south';
  }

  // ---- the drawing ------------------------------------------------------

  let vw = 0, vh = 0, dpr = 1, G = null;

  function layout() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    vw = window.innerWidth; vh = window.innerHeight;
    cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
    const zone = vw < 560 ? 0.27 : vw < 1000 ? 0.31 : 0.34;
    G = { zw: vw * zone, rh: vh / SPAN };
    mid.style.left = G.zw + 'px';
    mid.style.width = (vw - 2 * G.zw) + 'px';
  }

  function draw() {
    const { rows, iDusk, iShort, iDawn } = W;
    const { zw, rh } = G;
    const PAD = 26;                                   // minutes of margin either side
    const range = Math.max(W.rHi - W.rLo, W.sHi - W.sLo) + 2 * PAD;
    const ppm = zw / range;
    const rMid = (W.rLo + W.rHi) / 2, sMid = (W.sLo + W.sHi) / 2;
    const xr = m => zw / 2 + (m - rMid) * ppm;
    const xs = m => vw - zw / 2 + (m - sMid) * ppm;
    const tw = Math.max(10, 30 * ppm);                // half an hour of twilight
    const ti = W.today - W.start;                     // today's row, perhaps off the sheet
    const yOf = i => Math.round(i * rh);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = NIGHT;
    ctx.fillRect(0, 0, vw, vh);
    ctx.fillStyle = PALE;                             // midday, left out, is never dark
    ctx.fillRect(zw - 1, 0, vw - 2 * zw + 2, vh);

    for (let i = 0; i < SPAN; i++) {
      const r = rows[i];
      const y0 = yOf(i);
      const h = yOf(i + 1) - y0;
      const a = xr(r.rise), b = xs(r.set);
      ctx.fillStyle = PALE;
      ctx.fillRect(a, y0, b - a, h);
      // what has been given back
      ctx.fillStyle = GOLD;
      if (i > iDusk) { const m = xs(rows[iDusk].set); ctx.fillRect(m, y0, b - m, h); }
      if (i > iDawn) { const m = xr(rows[iDawn].rise); ctx.fillRect(a, y0, m - a, h); }
      // dawn
      let g = ctx.createLinearGradient(a - tw, 0, a + tw * 0.35, 0);
      g.addColorStop(0, NIGHT); g.addColorStop(0.42, '#6a4868'); g.addColorStop(0.7, '#e58a78');
      g.addColorStop(0.76, '#f4c9a4'); g.addColorStop(1, 'rgba(244,201,164,0)');
      ctx.fillStyle = g;
      ctx.fillRect(a - tw, y0, tw * 1.35, h);
      // dusk
      g = ctx.createLinearGradient(b + tw, 0, b - tw * 0.35, 0);
      g.addColorStop(0, NIGHT); g.addColorStop(0.42, '#6a4868'); g.addColorStop(0.7, '#e58a78');
      g.addColorStop(0.76, '#f4c9a4'); g.addColorStop(1, 'rgba(244,201,164,0)');
      ctx.fillStyle = g;
      ctx.fillRect(b - tw * 0.35, y0, tw * 1.35, h);
      // days not yet lived are ruled apart; the ones behind you have run together
      if (i > ti && rh > 4) {
        ctx.fillStyle = 'rgba(238,243,234,0.42)';
        ctx.fillRect(0, y0, zw, 1); ctx.fillRect(vw - zw, y0, zw, 1);
      }
    }

    // the hours, ruled faintly through each night
    const small = vw < 560;
    const fs = small ? 9.5 : 11;
    const step = [15, 30, 60, 120].find(s => s * ppm >= (small ? 40 : 46)) || 180;
    ctx.font = fs + 'px ' + FACE;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'center';
    const ticks = (mid0, xf, lo, hi) => {
      for (let m = Math.ceil((mid0 - range / 2) / step) * step; m <= mid0 + range / 2; m += step) {
        const x = xf(m);
        if (x < 16 || x > vw - 16) continue;
        ctx.fillStyle = 'rgba(238,243,234,0.13)';
        ctx.fillRect(Math.round(x), 0, 1, vh);
        ctx.fillStyle = (m > lo && m < hi) ? NIGHT : 'rgba(238,243,234,0.8)';
        ctx.fillText(clock(m), x, 7);
      }
    };
    ticks(rMid, xr, rows[0].rise + 8, Infinity);
    ticks(sMid, xs, -Infinity, rows[0].set - 8);

    // months, down the left edge
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < SPAN; i++) {
      const d = new Date((W.start + i) * DAY);
      if (d.getUTCDate() !== 1 || i < 4 || i > SPAN - 9) continue;
      ctx.fillStyle = 'rgba(238,243,234,0.8)';
      ctx.fillRect(0, yOf(i), 7, 1);
      if (small && Math.abs(i - iDawn) < 4) continue;
      ctx.fillText(spaced(MONTHS[d.getUTCMonth()].slice(0, 3).toUpperCase()), 11, yOf(i) + 1);
    }

    // the three turning points
    const yc = i => yOf(i) + rh / 2;
    const ri = (sel === null ? W.today : sel) - W.start;   // the row being read
    // a label straddles its line, unless the red line is in the way
    const lab = (txt, sub, x, y, align, col, i) => {
      const near = Math.abs(ri - i) < 3 && rh < 14;
      const o = !near ? 0 : ri <= i ? fs + 5 : -(fs + 5);
      ctx.fillStyle = col; ctx.textAlign = align;
      ctx.font = fs + 'px ' + FACE;
      ctx.textBaseline = 'bottom'; ctx.fillText(small && col === PALE ? txt.toUpperCase() : spaced(txt.toUpperCase()), x, y - 4 + o + (o > 0 ? 3 : 0));
      ctx.textBaseline = 'top'; ctx.fillText(sub, x, y + 5 + o - (o < 0 ? 3 : 0));
    };
    const monthNear = i => { for (let k = -3; k <= 3; k++) { if (new Date((W.start + i + k) * DAY).getUTCDate() === 1) return true; } return false; };
    const dot = (x, y, col) => {
      ctx.beginPath(); ctx.arc(x, y, 3.5, 0, 7); ctx.fillStyle = col; ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = NIGHT; ctx.stroke();
    };
    const paleLine = 'rgba(238,243,234,0.75)';
    // earliest dusk: out in the evening's dark
    {
      const y = yc(iDusk), x = xs(rows[iDusk].set);
      ctx.fillStyle = paleLine; ctx.fillRect(x, Math.round(y), vw - x, 1);
      lab(small ? 'earliest dusk' : 'earliest sunset', dateOf(W.start + iDusk), vw - 9, y, 'right', PALE, iDusk);
      dot(x, y, PALE);
    }
    // latest dawn: out in the morning's dark
    {
      const y = yc(iDawn), x = xr(rows[iDawn].rise);
      ctx.fillStyle = paleLine; ctx.fillRect(0, Math.round(y), x, 1);
      lab(small ? 'latest dawn' : 'latest sunrise', dateOf(W.start + iDawn), monthNear(iDawn) && !small ? 46 : 9, y, 'left', PALE, iDawn);
      dot(x, y, PALE);
    }
    // shortest day: across the light
    {
      const y = yc(iShort), a = xr(rows[iShort].rise), b = xs(rows[iShort].set);
      ctx.fillStyle = 'rgba(15,53,64,0.55)'; ctx.fillRect(a, Math.round(y), b - a, 1);
      lab('shortest day', dateOf(W.start + iShort), vw - zw - 8, y, 'right', NIGHT, iShort);
      dot(a, y, NIGHT); dot(b, y, NIGHT);
    }
    // the day being read
    const d = sel === null ? W.today : sel;
    const i = d - W.start;
    if (i >= 0 && i < SPAN) {
      const y = yc(i);
      ctx.fillStyle = MARK;
      ctx.fillRect(0, Math.round(y) - 1, vw, 2);
      ctx.font = '600 ' + (fs + 1) + 'px ' + FACE;
      ctx.textAlign = 'left';
      const t = spaced(d === W.today ? 'TODAY' : dateOf(d).toUpperCase());
      const below = i < 6;
      ctx.textBaseline = below ? 'top' : 'bottom';
      ctx.fillText(t, zw + 9, y + (below ? 6 : -5));
      dot(xr(rows[i].rise), y, MARK); dot(xs(rows[i].set), y, MARK);
    }
  }

  // canvas has no letter-spacing that is widely available; hair spaces do
  function spaced(s) { return s.split('').join(' '); }

  function all() { build(); words(); draw(); }

  // ---- reading other days ----------------------------------------------

  let back = 0;
  function read(i) {
    const d = (i === null || i < 0 || i >= SPAN) ? null : W.start + i;
    const v = d === W.today ? null : d;
    if (v === sel) return;
    sel = v; words(); draw();
  }
  const rowAt = e => Math.floor(e.clientY / G.rh);
  cv.addEventListener('pointerdown', e => { clearTimeout(back); read(rowAt(e)); });
  cv.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse' || e.buttons) { clearTimeout(back); read(rowAt(e)); }
  });
  cv.addEventListener('pointerup', e => {
    if (e.pointerType !== 'mouse') { clearTimeout(back); back = setTimeout(() => read(null), 6000); }
  });
  cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') read(null); });
  cv.addEventListener('keydown', e => {
    if (e.key === 'Escape') { read(null); return; }
    const k = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (!k) return;
    e.preventDefault();
    const cur = (sel === null ? W.today : sel) - W.start;
    read(Math.max(0, Math.min(SPAN - 1, (cur < 0 || cur >= SPAN ? HALF : cur) + k)));
  });

  // ---- latitude ---------------------------------------------------------

  function keep() {
    try { localStorage.setItem('l32', JSON.stringify({ lat, south })); } catch (e) { /* fine */ }
  }
  elDeg.value = lat;
  elDeg.addEventListener('input', () => { lat = +elDeg.value; sel = null; all(); keep(); });
  elHemi.addEventListener('click', () => { south = !south; sel = null; all(); keep(); });

  window.addEventListener('resize', () => { layout(); draw(); });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && todayDay() !== W.today) all();   // midnight passed while away
  });

  layout();
  all();
})();
