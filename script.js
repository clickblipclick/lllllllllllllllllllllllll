// 28. A good drying day
// A washing line is the only place a household shows its whole self to the
// street without embarrassment, because wind makes everything look glad.
// Cloth is a grid of points held together by fixed lengths (verlet), in three
// dimensions, pushed by a wind that only acts on the face it meets.
// Nothing is data; the household is invented.

(() => {
  'use strict';

  const canvas = document.getElementById('yard');
  const ctx = canvas.getContext('2d');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  // ---------- the wash, in the order it comes out of the basket ----------

  const rect = () => true;
  const teeShape = (u, v) => v < 0.34 || (u > 0.2 && u < 0.8);
  const P = {
    white: [250, 247, 238], blue: [170, 201, 224], coral: [236, 116, 94], cream: [250, 236, 214],
    red: [212, 82, 68], redDark: [168, 58, 52], shirt: [226, 236, 246], shirtLine: [190, 205, 224],
    mint: [150, 212, 182], denim: [72, 104, 150], denimDark: [54, 80, 122], yellow: [245, 198, 60],
    green: [64, 148, 108], navy: [44, 58, 98], sockBlue: [88, 168, 200], pink: [240, 148, 176],
    orange: [240, 138, 40], purple: [120, 70, 160]
  };

  const WASH = [
    { w: 15, h: 11, pegs: [0, 0.34, 0.66, 1], shape: rect, col: () => P.white },
    { w: 7, h: 5, pegs: [0.04, 0.96], shape: rect, col: (u) => (u > 0.84 ? P.white : P.blue) },
    { w: 7, h: 5, pegs: [0.04, 0.96], shape: rect, col: (u) => (u > 0.84 ? P.white : P.blue) },
    { w: 6, h: 9, pegs: [0.04, 0.96], shape: rect, col: (u, v) => (Math.floor(v * 7) % 2 ? P.cream : P.coral) },
    { w: 10, h: 9, pegs: [0.06, 0.5, 0.94], shape: teeShape,
      col: (u, v) => (v < 0.1 && Math.abs(u - 0.5) < 0.13 ? P.redDark : P.red) },
    { w: 6, h: 12, pegs: [0.05, 0.95], shape: (u, v) => v < 0.3 || Math.abs(u - 0.5) > 0.07,
      col: (u, v) => (v < 0.07 ? P.denimDark : P.denim) },
    { w: 7.5, h: 7, pegs: [0.08, 0.92], shape: teeShape,
      col: (u, v) => (Math.abs(u - 0.5) < 0.035 || (v < 0.1 && Math.abs(u - 0.5) < 0.16) ? P.shirtLine : P.shirt) },
    { w: 5, h: 7, pegs: [0.05, 0.95], shape: rect,
      col: (u, v) => ((Math.floor(u * 5) + Math.floor(v * 7)) % 2 ? P.white : P.green) },
    { w: 5.5, h: 4, pegs: [0.06, 0.94], shape: (u, v) => v < 0.6 || Math.abs(u - 0.5) > 0.1,
      col: (u) => (Math.floor(u * 11) % 2 ? P.white : P.yellow) },
    { w: 5, h: 5.5, pegs: [0.2, 0.8],
      shape: (u, v) => v < 0.3 || (u > 0.22 && u < 0.78 && (v < 0.68 || Math.abs(u - 0.5) > 0.07)),
      col: (u, v) => ((Math.floor(u * 9) + 2 * Math.floor(v * 10)) % 5 === 0 ? P.white : P.mint) }
  ];
  const sockShape = (u, v) => u < 0.6 || v > 0.72;
  const sock = (w, h, col) => ({ w, h, pegs: [0.3], shape: sockShape, col, gap: 0.7 });
  const navySock = (u, v) => (v < 0.14 || (v > 0.72 && u > 0.72) ? P.red : P.navy);
  const stripeSock = (u, v) => (Math.floor(v * 9) % 2 ? P.white : P.sockBlue);
  const pinkSock = (u, v) => (v < 0.2 ? P.white : P.pink);
  WASH.push(
    sock(3, 5, navySock), sock(3, 5, navySock),
    sock(2.3, 3.8, stripeSock), sock(2.3, 3.8, stripeSock),
    sock(1.5, 2.4, pinkSock), sock(1.5, 2.4, pinkSock),
    sock(2.6, 4.4, (u, v) => (Math.floor(v * 6) % 3 === 1 ? P.purple : P.orange))
  );
  const GAP = 1.3;
  const ALREADY_OUT = 3;

  // ---------- state ----------

  let W = 0, H = 0, DPR = 1;
  let rows = [];          // washing lines, back to front
  let items = [];         // cloth currently pegged out
  let slots = [];         // where each thing in WASH will go
  let hung = 0;
  let C = 16;             // one unit of cloth, in px, on the front line
  let grav = 900;
  let T = 0;
  let sun = 0;
  let userGust = 0;
  let basket = { x: 0, y: 0, s: 1, bump: 0 };
  let backdrop = null;
  let horizon = 0;
  const pointer = { x: -1e4, y: -1e4, has: false };

  const PX = 0.4, PY = -0.1; // how depth shows on the flat screen

  // ---------- wind ----------

  function windAt(x, row, t) {
    const lull = 0.5 + 0.5 * Math.sin(t * 0.37 + 2 * Math.sin(t * 0.13));
    let s = 0.5 + 0.28 * Math.sin(t * 0.23 + row * 1.3)
      + 0.3 * Math.sin(x * 0.0042 - t * 1.25 + row * 1.7)
      + 0.2 * Math.sin(x * 0.011 - t * 2.9 + row);
    s = Math.max(0.04, s) * (0.3 + 0.7 * lull) + userGust;
    if (calm.matches) s = 0.12 + s * 0.12;
    return s * (0.85 + 0.25 * sun);
  }
  function meanWind() { return windAt(W * 0.5, 1, T); }

  // ---------- layout ----------

  function plan(c, n, fill) {
    const out = [];
    let r = 0, used = 0;
    for (let i = 0; i < WASH.length; i++) {
      const it = WASH[i];
      let row = rowGeom(r, n);
      let wpx = (it.w + (it.gap || GAP)) * c * row.s;
      if (used + wpx > row.len * fill && used > 0) {
        r++; used = 0;
        if (r >= n) return null;
        row = rowGeom(r, n);
        wpx = (it.w + (it.gap || GAP)) * c * row.s;
        if (wpx > row.len) return null;
      }
      out.push({ row: r, off: used, wpx });
      used += wpx;
    }
    return out;
  }
  function rowGeom(i, n) {
    const f = n === 1 ? 1 : i / (n - 1);
    const s = 0.72 + 0.28 * f;
    const half = W * 0.43 * (0.82 + 0.18 * f);
    const band = H - horizon;
    const gy = horizon + band * (0.2 + 0.74 * f);
    return { s, x0: W / 2 - half, x1: W / 2 + half, len: 2 * half - 14 * s, gy };
  }

  function layout() {
    const rect = canvas.getBoundingClientRect();
    W = Math.max(200, rect.width); H = Math.max(200, rect.height);
    DPR = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    const ar = W / H;
    const n = ar > 1.25 ? 2 : ar > 0.72 ? 3 : 4;
    horizon = H * 0.36;
    const cap = (rowGeom(0, n).gy - H * 0.07) / (13.6 * 0.72);
    let lo = 2, hi = cap;
    if (!plan(hi, n, 1)) {
      for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (plan(m, n, 1)) lo = m; else hi = m; }
      C = lo;
    } else C = hi;
    // spread the wash over all the lines rather than cramming the back ones
    let flo = 0.2, fhi = 1;
    for (let k = 0; k < 20; k++) { const m = (flo + fhi) / 2; if (plan(C, n, m)) fhi = m; else flo = m; }
    const p = plan(C, n, fhi) || plan(C, n, 1);
    grav = 58 * C;

    rows = [];
    for (let i = 0; i < n; i++) {
      const g = rowGeom(i, n);
      const c = C * g.s;
      const N = 30;
      const row = { i, s: g.s, c, x0: g.x0, x1: g.x1, gy: g.gy, top: g.gy - 13.6 * c, N,
        x: new Float32Array(N), y: new Float32Array(N), z: new Float32Array(N),
        px: new Float32Array(N), py: new Float32Array(N), pz: new Float32Array(N), rest: 0 };
      row.rest = (g.x1 - g.x0) / (N - 1) * 1.003;
      for (let k = 0; k < N; k++) {
        const u = k / (N - 1);
        row.x[k] = row.px[k] = g.x0 + (g.x1 - g.x0) * u;
        row.y[k] = row.py[k] = row.top + Math.sin(u * Math.PI) * c * 0.4;
      }
      rows.push(row);
    }
    // justify each line's things across its length
    slots = [];
    for (let r = 0; r < n; r++) {
      const mine = p.map((s, i) => ({ s, i })).filter((o) => o.s.row === r);
      if (!mine.length) continue;
      const row = rows[r];
      const used = mine.reduce((a, o) => a + o.s.wpx, 0);
      const span = row.x1 - row.x0 - 14 * row.s;
      const extra = Math.max(0, span - used) / mine.length;
      let x = row.x0 + 7 * row.s + extra / 2;
      for (const o of mine) {
        const it = WASH[o.i];
        const pad = (it.gap || GAP) * row.c / 2;
        slots[o.i] = { row: r, x: x + pad };
        x += o.s.wpx + extra;
      }
    }
    items = [];
    for (let i = 0; i < hung; i++) items.push(makeCloth(i, false));
    basket.s = C;
    basket.x = Math.min(W - C * 3.4, W * 0.9);
    basket.y = H - Math.max(8, C * 0.5);
    paintBackdrop();
  }

  // ---------- cloth ----------

  function makeCloth(index, thrown) {
    const spec = WASH[index], slot = slots[index], row = rows[slot.row];
    const c = row.c;
    const d = Math.min(12, Math.max(4.5, c * 0.5));
    const cols = Math.max(2, Math.round(spec.w * c / d));
    const rws = Math.max(2, Math.round(spec.h * c / d));
    const dx = spec.w * c / cols, dy = spec.h * c / rws;
    const nx = cols + 1, n = nx * (rws + 1);
    const it = {
      spec, row, n, dx, dy,
      x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n),
      px: new Float32Array(n), py: new Float32Array(n), pz: new Float32Array(n),
      ax: new Float32Array(n), ay: new Float32Array(n), az: new Float32Array(n),
      live: new Uint8Array(n), cells: [], cons: [], pins: [],
      minX: 0, maxX: 0, minY: 0, maxY: 0, lastVz: 0, flapAt: 0, tail: 0
    };
    const seen = new Set();
    const link = (a, b, rest) => {
      const k = a < b ? a * 65536 + b : b * 65536 + a;
      if (seen.has(k)) return; seen.add(k); it.cons.push(a, b, rest);
    };
    const diag = Math.hypot(dx, dy);
    for (let j = 0; j < rws; j++) {
      for (let i = 0; i < cols; i++) {
        const u = (i + 0.5) / cols, v = (j + 0.5) / rws;
        if (!spec.shape(u, v)) continue;
        const a = j * nx + i, b = a + 1, e = a + nx, f = e + 1;
        it.live[a] = it.live[b] = it.live[e] = it.live[f] = 1;
        it.cells.push({ a, b, f, e, col: spec.col(u, v) });
        link(a, b, dx); link(e, f, dx); link(a, e, dy); link(b, f, dy);
        link(a, f, diag); link(b, e, diag);
      }
    }
    it.cons = new Float32Array(it.cons);
    it.tail = (rws) * nx + Math.floor(cols * 0.3);
    if (!it.live[it.tail]) it.tail = rws * nx;
    const ropeLen = row.x1 - row.x0;
    for (const pu of spec.pegs) {
      const i = Math.round(pu * cols);
      const x = slot.x + i * dx;
      it.pins.push({ p: i, u: Math.min(row.N - 1.001, Math.max(0, (x - row.x0) / ropeLen * (row.N - 1))) });
    }
    const y0 = ropeY(row, it.pins[0].u);
    for (let j = 0; j <= rws; j++) {
      for (let i = 0; i <= cols; i++) {
        const k = j * nx + i;
        it.x[k] = it.px[k] = slot.x + i * dx;
        it.y[k] = it.py[k] = y0 + j * dy * (thrown ? 0.93 : 1);
        const zz = thrown ? Math.sin(i * 0.9 + j * 0.6) * dy * 0.5 : 0;
        it.z[k] = zz; it.pz[k] = zz - (thrown ? j * dy * 0.035 : 0);
        if (thrown) it.py[k] += j * dy * 0.02;
      }
    }
    return it;
  }
  function ropeY(row, u) {
    const a = Math.floor(u), f = u - a;
    return row.y[a] * (1 - f) + row.y[a + 1] * f;
  }

  function stepRope(row, dt) {
    const N = row.N, g = grav * 0.5 * dt * dt;
    for (let k = 1; k < N - 1; k++) {
      const s = windAt(row.x[k], row.i, T) * grav * 0.25 * dt * dt;
      const vx = (row.x[k] - row.px[k]) * 0.97, vy = (row.y[k] - row.py[k]) * 0.97, vz = (row.z[k] - row.pz[k]) * 0.97;
      row.px[k] = row.x[k]; row.py[k] = row.y[k]; row.pz[k] = row.z[k];
      row.x[k] += vx + s * 0.3; row.y[k] += vy + g; row.z[k] += vz + s * 0.5;
    }
    solveRope(row, 14);
  }
  function solveRope(row, n) {
    const N = row.N, rest = row.rest;
    const ax = row.x0, bx = row.x1, ty = row.top;
    for (let q = 0; q < n; q++) {
      row.x[0] = ax; row.y[0] = ty; row.z[0] = 0;
      row.x[N - 1] = bx; row.y[N - 1] = ty; row.z[N - 1] = 0;
      for (let k = 0; k < N - 1; k++) {
        const dx = row.x[k + 1] - row.x[k], dy = row.y[k + 1] - row.y[k], dz = row.z[k + 1] - row.z[k];
        const l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        if (l < rest) continue; // a rope pulls, it does not push
        const m = (l - rest) / l * 0.5;
        const wa = k === 0 ? 0 : 1, wb = k === N - 2 ? 0 : 1;
        row.x[k] += dx * m * wa; row.y[k] += dy * m * wa; row.z[k] += dz * m * wa;
        row.x[k + 1] -= dx * m * wb; row.y[k + 1] -= dy * m * wb; row.z[k + 1] -= dz * m * wb;
      }
    }
  }

  function stepCloth(it, dt) {
    const { x, y, z, px, py, pz, ax, ay, az, live, cells, cons, row, n } = it;
    ax.fill(0); az.fill(0); ay.fill(grav);
    const aw = grav * 1.9;
    const rip = 14 / row.c;
    for (let q = 0; q < cells.length; q++) {
      const c = cells[q], a = c.a, b = c.b, f = c.f, e = c.e;
      const ux = x[f] - x[a], uy = y[f] - y[a], uz = z[f] - z[a];
      const vx = x[e] - x[b], vy = y[e] - y[b], vz = z[e] - z[b];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1e-6;
      nx /= l; ny /= l; nz /= l;
      c.nx = nx; c.ny = ny; c.nz = nz;
      const cx = x[a] + ux * 0.5, cy = y[a] + uy * 0.5;
      const s = windAt(cx, row.i, T);
      const flutter = Math.sin(cx * 0.045 * rip + cy * 0.06 * rip - T * 9) * 0.35
        + Math.sin(cx * 0.021 * rip - cy * 0.05 * rip - T * 5.3 + row.i) * 0.25;
      const wx = s * 0.6, wy = -s * 0.12;
      const wz = s * (0.5 + 0.3 * Math.sin(T * 0.45 + cx * 0.003) + flutter);
      const dot = (wx * nx + wy * ny + wz * nz) * aw * 0.27;
      const fx = dot * nx + wx * grav * 0.05, fy = dot * ny, fz = dot * nz;
      ax[a] += fx; ay[a] += fy; az[a] += fz;
      ax[b] += fx; ay[b] += fy; az[b] += fz;
      ax[f] += fx; ay[f] += fy; az[f] += fz;
      ax[e] += fx; ay[e] += fy; az[e] += fz;
    }
    const dt2 = dt * dt, damp = 0.986;
    for (let k = 0; k < n; k++) {
      if (!live[k]) continue;
      const vx = (x[k] - px[k]) * damp, vy = (y[k] - py[k]) * damp, vz = (z[k] - pz[k]) * damp;
      px[k] = x[k]; py[k] = y[k]; pz[k] = z[k];
      x[k] += vx + ax[k] * dt2; y[k] += vy + ay[k] * dt2; z[k] += vz + az[k] * dt2;
    }
    const pins = it.pins, R = row;
    for (let q = 0; q < 5; q++) {
      for (let k = 0; k < cons.length; k += 3) {
        const a = cons[k], b = cons[k + 1], rest = cons[k + 2];
        const dx = x[b] - x[a], dy = y[b] - y[a], dz = z[b] - z[a];
        const l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        const m = (l - rest) / l * 0.5;
        x[a] += dx * m; y[a] += dy * m; z[a] += dz * m;
        x[b] -= dx * m; y[b] -= dy * m; z[b] -= dz * m;
      }
      for (let k = 0; k < pins.length; k++) {
        const pin = pins[k], p = pin.p, i0 = Math.floor(pin.u), f = pin.u - i0, i1 = i0 + 1;
        let tx = R.x[i0] * (1 - f) + R.x[i1] * f, ty = R.y[i0] * (1 - f) + R.y[i1] * f, tz = R.z[i0] * (1 - f) + R.z[i1] * f;
        const kx = (x[p] - tx) * 0.05, ky = (y[p] - ty) * 0.05, kz = (z[p] - tz) * 0.05;
        if (i0 > 0) { R.x[i0] += kx * (1 - f); R.y[i0] += ky * (1 - f); R.z[i0] += kz * (1 - f); }
        if (i1 < R.N - 1) { R.x[i1] += kx * f; R.y[i1] += ky * f; R.z[i1] += kz * f; }
        tx = R.x[i0] * (1 - f) + R.x[i1] * f; ty = R.y[i0] * (1 - f) + R.y[i1] * f; tz = R.z[i0] * (1 - f) + R.z[i1] * f;
        x[p] = tx; y[p] = ty; z[p] = tz;
      }
    }
    // a hem that changes direction hard enough makes a noise
    const tv = (z[it.tail] - pz[it.tail]) / dt;
    if (tv * it.lastVz < 0 && Math.abs(tv - it.lastVz) > grav * 0.5 && T - it.flapAt > 0.5) {
      it.flapAt = T; flap(it);
    }
    it.lastVz = tv;
  }

  function hand(dxs, dys) {
    const R = Math.max(34, C * 3), R2 = R * R;
    const sp = Math.min(40, Math.hypot(dxs, dys));
    if (sp < 0.5) return;
    for (const it of items) {
      if (pointer.x < it.minX - R || pointer.x > it.maxX + R || pointer.y < it.minY - R || pointer.y > it.maxY + R) continue;
      const { x, y, z, px, py, pz, live, n } = it;
      for (let k = 0; k < n; k++) {
        if (!live[k]) continue;
        const sx = x[k] + z[k] * PX - pointer.x, sy = y[k] + z[k] * PY - pointer.y;
        const d2 = sx * sx + sy * sy;
        if (d2 > R2) continue;
        const f = (1 - d2 / R2) * 0.12;
        px[k] -= dxs * f; py[k] -= dys * f * 0.6; pz[k] -= sp * f * 0.9;
      }
    }
  }

  // ---------- the garden ----------

  function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

  function paintBackdrop() {
    backdrop = document.createElement('canvas');
    backdrop.width = canvas.width; backdrop.height = canvas.height;
    const g = backdrop.getContext('2d');
    g.scale(DPR, DPR);
    const r = rnd(28);
    const sky = g.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#f3dc84'); sky.addColorStop(1, '#fcf4d2');
    g.fillStyle = sky; g.fillRect(0, 0, W, horizon + 2);
    // the backs of the next street
    const u = Math.max(26, Math.min(W, H) * 0.075);
    const base = horizon - u * 0.3;
    let x = -u * 0.6;
    while (x < W + u) {
      const w = u * (1.5 + r() * 0.5), h = u * (1.15 + r() * 0.3);
      g.fillStyle = r() > 0.5 ? '#d98f6c' : '#cf8262';
      g.fillRect(x, base - h, w + 1, h + u);
      g.fillStyle = '#7d7f93';
      g.beginPath(); g.moveTo(x - 2, base - h); g.lineTo(x + w * 0.5, base - h - u * 0.62); g.lineTo(x + w + 2, base - h); g.fill();
      g.fillStyle = '#b76b52';
      g.fillRect(x + w * 0.72, base - h - u * 0.72, u * 0.2, u * 0.55);
      g.fillStyle = '#f7edc4';
      g.fillRect(x + w * 0.18, base - h + u * 0.22, u * 0.34, u * 0.4);
      g.fillRect(x + w * 0.6, base - h + u * 0.22, u * 0.34, u * 0.4);
      x += w;
    }
    // hedge
    g.fillStyle = '#2f6b45';
    g.beginPath(); g.moveTo(0, horizon + 2);
    const hh = u * 0.55;
    for (let hx = 0; hx <= W + 20; hx += 14) g.lineTo(hx, horizon - hh - r() * u * 0.14);
    g.lineTo(W, horizon + 2); g.fill();
    // lawn, mown in stripes that narrow toward the hedge
    const lawn = g.createLinearGradient(0, horizon, 0, H);
    lawn.addColorStop(0, '#9fcb62'); lawn.addColorStop(1, '#6fae45');
    g.fillStyle = lawn; g.fillRect(0, horizon, W, H - horizon);
    g.fillStyle = 'rgba(255,255,210,0.13)';
    const stripes = 9;
    for (let i = -stripes; i < stripes; i += 2) {
      const a0 = W / 2 + (i / stripes) * W * 0.5, a1 = W / 2 + ((i + 1) / stripes) * W * 0.5;
      const b0 = W / 2 + (i / stripes) * W * 1.5, b1 = W / 2 + ((i + 1) / stripes) * W * 1.5;
      g.beginPath(); g.moveTo(a0, horizon); g.lineTo(a1, horizon); g.lineTo(b1, H); g.lineTo(b0, H); g.fill();
    }
    for (let i = 0; i < 90; i++) {
      const f = Math.pow(r(), 0.7), dy = horizon + 6 + f * (H - horizon - 8), s = 0.7 + f * 1.6;
      const dxp = r() * W;
      g.fillStyle = '#fffdf2'; g.beginPath(); g.arc(dxp, dy, s * 1.5, 0, 7); g.fill();
      g.fillStyle = '#f2c230'; g.beginPath(); g.arc(dxp, dy, s * 0.6, 0, 7); g.fill();
    }
  }

  const clouds = [0, 1, 2, 3].map((i) => ({ x: i * 0.31 + 0.05, y: 0.05 + (i % 3) * 0.055, s: 0.8 + (i % 2) * 0.5, v: 0.006 + i * 0.002 }));
  function drawClouds(dt) {
    ctx.fillStyle = 'rgba(255,253,240,0.85)';
    const u = Math.max(20, Math.min(W, H) * 0.06);
    for (const c of clouds) {
      c.x += c.v * dt * (calm.matches ? 0.3 : 1) * (0.6 + meanWind());
      if (c.x > 1.25) c.x = -0.25;
      const x = c.x * W, y = c.y * H + u, s = c.s * u;
      ctx.beginPath();
      ctx.ellipse(x, y, s * 1.6, s * 0.5, 0, 0, 7);
      ctx.ellipse(x - s * 0.5, y - s * 0.3, s * 0.7, s * 0.5, 0, 0, 7);
      ctx.ellipse(x + s * 0.4, y - s * 0.42, s * 0.8, s * 0.6, 0, 0, 7);
      ctx.fill();
    }
  }

  function drawRow(row) {
    const c = row.c, mine = items.filter((it) => it.row === row);
    // shadows on the grass
    ctx.fillStyle = `rgba(28,70,36,${0.1 + 0.2 * sun})`;
    ctx.beginPath();
    const gy = row.gy;
    const sh = (x, y, z) => {
      const h = gy - y;
      ctx.lineTo(x + z * PX + h * 0.42, gy + c * 0.5 - h * 0.07 + z * 0.05);
    };
    for (const it of mine) {
      const { x, y, z, cells } = it;
      const step = cells.length > 500 ? 2 : 1;
      for (let q = 0; q < cells.length; q += step) {
        const k = cells[q];
        ctx.moveTo(x[k.a] + z[k.a] * PX + (gy - y[k.a]) * 0.42, gy + c * 0.5 - (gy - y[k.a]) * 0.07 + z[k.a] * 0.05);
        sh(x[k.b] + (step - 1) * it.dx, y[k.b], z[k.b]); sh(x[k.f] + (step - 1) * it.dx, y[k.f], z[k.f]); sh(x[k.e], y[k.e], z[k.e]);
        ctx.closePath();
      }
    }
    ctx.fill();
    // posts
    const pw = Math.max(3, c * 0.42);
    for (const px of [row.x0, row.x1]) {
      ctx.fillStyle = '#8c6a48';
      ctx.fillRect(px - pw / 2, row.top - c * 0.4, pw, gy - row.top + c * 0.4);
      ctx.fillStyle = '#6f5237';
      ctx.fillRect(px - pw / 2, row.top - c * 0.4, pw * 0.3, gy - row.top + c * 0.4);
      ctx.fillStyle = '#8c6a48';
      ctx.fillRect(px - pw * 1.6, row.top - c * 0.15, pw * 3.2, pw * 0.7);
    }
    // the line
    ctx.strokeStyle = '#3d5a80'; ctx.lineWidth = Math.max(1, c * 0.09); ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let k = 0; k < row.N; k++) {
      const sx = row.x[k] + row.z[k] * PX, sy = row.y[k] + row.z[k] * PY;
      if (k) ctx.lineTo(sx, sy); else ctx.moveTo(sx, sy);
    }
    ctx.stroke();
    // cloth
    ctx.lineWidth = 0.9;
    for (const it of mine) {
      const { x, y, z, cells } = it;
      let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
      for (let q = 0; q < cells.length; q++) {
        const k = cells[q];
        let nx = k.nx || 0, ny = k.ny || 0, nz = k.nz === undefined ? 1 : k.nz;
        if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
        let s = 0.56 + 0.5 * (nx * -0.38 + ny * -0.46 + nz * 0.8);
        s = (s < 0.5 ? 0.5 : s > 1.06 ? 1.06 : s) * (0.93 + 0.07 * sun);
        const col = k.col;
        const r = Math.min(255, col[0] * s) | 0, g = Math.min(255, col[1] * s) | 0, b = Math.min(255, col[2] * (s * 0.9 + 0.1)) | 0;
        const style = 'rgb(' + r + ',' + g + ',' + b + ')';
        const x0 = x[k.a] + z[k.a] * PX, y0 = y[k.a] + z[k.a] * PY;
        ctx.fillStyle = style; ctx.strokeStyle = style;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x[k.b] + z[k.b] * PX, y[k.b] + z[k.b] * PY);
        ctx.lineTo(x[k.f] + z[k.f] * PX, y[k.f] + z[k.f] * PY);
        ctx.lineTo(x[k.e] + z[k.e] * PX, y[k.e] + z[k.e] * PY);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        if (x0 < minX) minX = x0; if (x0 > maxX) maxX = x0;
        if (y0 < minY) minY = y0; if (y0 > maxY) maxY = y0;
      }
      it.minX = minX; it.maxX = maxX; it.minY = minY; it.maxY = maxY;
      // pegs
      for (const pin of it.pins) {
        const p = pin.p, sx = x[p] + z[p] * PX, sy = y[p] + z[p] * PY;
        const w = Math.max(2.2, c * 0.24), h = Math.max(6, c * 0.75);
        ctx.fillStyle = '#e3bf7c'; ctx.fillRect(sx - w / 2, sy - h * 0.45, w, h);
        ctx.fillStyle = '#a97f45'; ctx.fillRect(sx - w / 2, sy - h * 0.08, w, Math.max(1, h * 0.12));
      }
    }
  }

  function drawBasket(dt) {
    const s = basket.s, left = WASH.length - hung;
    basket.bump = Math.max(0, basket.bump - dt * 4);
    const bx = basket.x, by = basket.y - Math.sin(basket.bump * Math.PI) * s * 0.3;
    const w = s * 2.6, h = s * 2.1;
    ctx.fillStyle = `rgba(28,70,36,${0.14 + 0.16 * sun})`;
    ctx.beginPath(); ctx.ellipse(bx + s * 0.6, basket.y, w * 1.15, s * 0.42, 0, 0, 7); ctx.fill();
    // what is still in it, next thing on top
    const show = Math.min(4, left);
    for (let i = show - 1; i >= 0; i--) {
      const spec = WASH[hung + i];
      const col = spec.col(0.3, 0.5);
      ctx.fillStyle = 'rgb(' + col[0] + ',' + col[1] + ',' + col[2] + ')';
      const lift = (left / WASH.length) * s * 0.9;
      ctx.beginPath();
      ctx.ellipse(bx + (i - 1.3) * s * 0.55 * (i % 2 ? 1 : -0.8), by - h - lift * 0.5 + i * s * 0.2, w * (0.52 - i * 0.03), s * (0.55 + lift / s * 0.4), (i - 1) * 0.2, 0, 7);
      ctx.fill();
    }
    ctx.fillStyle = '#c9974f';
    ctx.beginPath();
    ctx.moveTo(bx - w, by - h); ctx.lineTo(bx + w, by - h);
    ctx.lineTo(bx + w * 0.78, by - s * 0.2); ctx.quadraticCurveTo(bx, by + s * 0.2, bx - w * 0.78, by - s * 0.2);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#a2743a'; ctx.lineWidth = Math.max(1, s * 0.09);
    ctx.beginPath();
    for (let i = 1; i < 5; i++) {
      const yy = by - h + (h * i) / 5, k = 1 - (i / 5) * 0.22;
      ctx.moveTo(bx - w * k, yy); ctx.lineTo(bx + w * k, yy);
    }
    for (let i = -3; i <= 3; i++) {
      ctx.moveTo(bx + (i / 3.5) * w, by - h); ctx.lineTo(bx + (i / 3.5) * w * 0.8, by - s * 0.1);
    }
    ctx.stroke();
    ctx.fillStyle = '#b5843f';
    ctx.fillRect(bx - w * 1.04, by - h - s * 0.2, w * 2.08, s * 0.36);
  }

  // ---------- sound: silent until the first tap ----------

  let ac = null, windGain = null, windFilter = null, noiseBuf = null;
  function startSound() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ac = new AC(); } catch (e) { ac = null; return; }
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    let b = 0;
    for (let i = 0; i < d.length; i++) { b = b * 0.97 + (Math.random() * 2 - 1) * 0.25; d[i] = b; }
    const src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    windFilter = ac.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 320; windFilter.Q.value = 0.6;
    windGain = ac.createGain(); windGain.gain.value = 0;
    src.connect(windFilter); windFilter.connect(windGain); windGain.connect(ac.destination);
    src.start();
  }
  function burst(freq, dur, gain, type, pan) {
    if (!ac || ac.state !== 'running') return;
    const src = ac.createBufferSource(); src.buffer = noiseBuf;
    const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = 1.2;
    const g = ac.createGain();
    const t = ac.currentTime;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let out = g;
    if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p); out = p; }
    src.connect(f); f.connect(g); out.connect(ac.destination);
    src.start(t, Math.random() * 2, dur + 0.05);
  }
  function flap(it) {
    const size = Math.min(1, (it.spec.w * it.spec.h) / 120);
    burst(900 - size * 600, 0.09 + size * 0.1, 0.5 + size * 0.9, 'lowpass', ((it.minX + it.maxX) / 2 / W) * 1.6 - 0.8);
  }
  function pegClick(x) {
    const pan = (x / W) * 1.6 - 0.8;
    burst(2600, 0.035, 2.2, 'bandpass', pan);
    setTimeout(() => burst(1900, 0.03, 1.4, 'bandpass', pan), 70);
  }

  // ---------- doing things ----------

  function hangNext() {
    if (hung >= WASH.length) { userGust = Math.min(1.1, userGust + 0.7); return; }
    const it = makeCloth(hung, true);
    items.push(it); hung++;
    basket.bump = 1;
    pegClick(slots[hung - 1].x);
  }

  let down = null;
  canvas.addEventListener('pointerdown', (e) => {
    startSound();
    down = { x: e.clientX, y: e.clientY, moved: 0 };
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.has = true;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (pointer.has) {
      const dx = e.clientX - pointer.x, dy = e.clientY - pointer.y;
      pointer.x = e.clientX; pointer.y = e.clientY;
      hand(dx, dy);
      if (down) down.moved += Math.abs(dx) + Math.abs(dy);
    } else { pointer.x = e.clientX; pointer.y = e.clientY; pointer.has = true; }
  });
  canvas.addEventListener('pointerup', (e) => {
    if (down && down.moved < 12) hangNext();
    down = null;
    if (e.pointerType !== 'mouse') pointer.has = false;
  });
  canvas.addEventListener('pointercancel', () => { down = null; pointer.has = false; });
  canvas.addEventListener('pointerleave', () => { pointer.has = false; });
  window.addEventListener('keydown', (e) => {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); startSound(); if (!e.repeat) hangNext(); }
    else if (e.key.startsWith('Arrow')) { startSound(); userGust = Math.min(1.1, userGust + 0.5); }
  });

  // ---------- the day ----------

  let last = 0, acc = 0;
  const STEP = 1 / 120;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    acc = Math.min(acc + dt, STEP * 5);
    while (acc >= STEP) {
      T += STEP;
      userGust *= 0.992;
      for (const row of rows) stepRope(row, STEP);
      for (const it of items) stepCloth(it, STEP);
      acc -= STEP;
    }
    // the day brightens as the line fills
    const want = Math.pow(hung / WASH.length, 1.5);
    sun += (want - sun) * Math.min(1, dt * 0.8);

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.drawImage(backdrop, 0, 0, W, H);
    drawClouds(dt);
    for (const row of rows) drawRow(row);
    drawBasket(dt);
    // thin cloud over everything, burnt off by the end
    const veil = 0.2 * (1 - sun);
    if (veil > 0.004) { ctx.fillStyle = `rgba(150,160,170,${veil})`; ctx.fillRect(0, 0, W, H); }
    else { ctx.fillStyle = `rgba(255,240,170,${0.06 * sun})`; ctx.fillRect(0, 0, W, H); }

    if (windGain && ac.state === 'running') {
      const s = meanWind(), t = ac.currentTime;
      windGain.gain.setTargetAtTime(0.25 + 1.5 * s * s, t, 0.3);
      windFilter.frequency.setTargetAtTime(240 + 420 * s, t, 0.4);
    }
    requestAnimationFrame(frame);
  }

  let resizeTimer = 0;
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(layout, 120); });
  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    if (document.hidden) ac.suspend(); else ac.resume();
  });

  hung = ALREADY_OUT;
  layout();
  // let the first things settle before anyone sees them
  for (let i = 0; i < 240; i++) { T += STEP; for (const row of rows) stepRope(row, STEP); for (const it of items) stepCloth(it, STEP); }
  requestAnimationFrame((t) => { last = t; frame(t); });
})();
