// Just damp enough
// A beach in section. Sand is a grid of grains, each with its own moisture:
// dry sand runs, damp sand stands, soaked sand slumps. The sea is a level that
// floods whatever it can reach; water wicks up from it and the sun takes it
// back. Nothing is data: the beach, the tides and the crab are invented.
(() => {
  'use strict';

  const cv = document.getElementById('beach');
  const ctx = cv.getContext('2d');
  const say = document.getElementById('say');
  const btns = [0, 1, 2].map((i) => document.getElementById('t' + i));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const AIR = 0, SAND = 1, WATER = 2, ROCK = 3;
  const DRY = 0.2, SOAK = 0.86, HOLD = 0.52;
  const RISE = 150, FALL = 85, CYC = RISE + FALL;
  const TIDES = [0.74, 0.88, 1.09, 0.8, 0.96, 1.14, 0.68, 0.9, 1.05];

  let W = 0, H = 0, cell = 6, oy = 0, VW = 0, VH = 0, dpr = 1;
  let type, m, tint, seaA, seaB, queue;
  let hb = 0, lowL = 0, grav = 0.04, base = 0, hbRel = 0;
  let level = 0, tideS = 0, tideT = 0, tideIdx = 0, steps = 0, frame = 0;
  let flood = true, wrackDone = false, saidHigh = false;
  let mouldW = 11, mouldH = 13, digR = 3;
  let tool = 1;
  let sandN = 0, sandM = 0, sandCap = 0, pailN = 0, pailCap = 0;
  let flags = [];
  let crab = null, crabWait = 20;
  let clouds = [];
  let hover = null;
  const ptrs = new Map();
  const key = { x: 0, y: 0, on: false, shown: false };

  const gcv = document.createElement('canvas');
  const gctx = gcv.getContext('2d');
  const ocv = document.createElement('canvas');
  const octx = ocv.getContext('2d');
  let img, px;

  try { tideIdx = (parseInt(localStorage.getItem('l41.tide'), 10) || 0) % 900; } catch (e) { tideIdx = 0; }

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rnd = Math.random;
  const lerp = (a, b, t) => a + (b - a) * t;
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const css = (c, a) => 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (a === undefined ? 1 : a) + ')';

  // ---------------------------------------------------------------- palette
  const SANDRAMP = [
    [0.0, hex('#f6ead0')], [0.14, hex('#f1e0b9')], [0.24, hex('#e2bf7c')],
    [0.5, hex('#d0a05a')], [0.8, hex('#b98546')], [0.95, hex('#96683a')], [1.3, hex('#74502f')],
  ];
  const LUTN = 66;
  const sandLUT = new Uint8Array(LUTN * 4 * 3);
  for (let k = 0; k < LUTN; k++) {
    const v = (k / (LUTN - 1)) * 1.3;
    let c = SANDRAMP[SANDRAMP.length - 1][1];
    for (let j = 1; j < SANDRAMP.length; j++) {
      if (v <= SANDRAMP[j][0]) {
        c = mix(SANDRAMP[j - 1][1], SANDRAMP[j][1], (v - SANDRAMP[j - 1][0]) / (SANDRAMP[j][0] - SANDRAMP[j - 1][0]));
        break;
      }
    }
    for (let t = 0; t < 4; t++) {
      const f = 0.94 + t * 0.035;
      const o = (k * 4 + t) * 3;
      sandLUT[o] = clamp(c[0] * f, 0, 255); sandLUT[o + 1] = clamp(c[1] * f, 0, 255); sandLUT[o + 2] = clamp(c[2] * f, 0, 255);
    }
  }
  const SEA_TOP = hex('#5fd0b6'), SEA_DEEP = hex('#0f6f72'), LOOSE = hex('#8fe0d2');
  const DAY = ['#41b4dc', '#5fc3e2', '#84d3e6', '#aee2e8', '#d2f0e8', '#ecf8e6'].map(hex);
  const DUSK = ['#5a5c9e', '#8e6aa6', '#cf7590', '#f08a6b', '#fbb26a', '#ffdc8e'].map(hex);

  // ------------------------------------------------------------------ world
  function profile(x) {
    const xb = 0.22 * W;
    if (x < xb) return Math.round(hb + 1.2 + 1.2 * Math.sin(x * 0.31) + 0.8 * Math.sin(x * 0.13 + 2));
    const u = (x - xb) / (W - xb);
    return Math.round(base + 4 + (hbRel - 4) * Math.pow(1 - u, 1.1));
  }

  function build() {
    VW = window.innerWidth; VH = window.innerHeight;
    cell = clamp(Math.round(VW / 200), 5, 10);
    W = Math.ceil(VW / cell);
    H = Math.min(260, Math.ceil(Math.max(VH, Math.min(screen.height || 0, VH * 1.4)) / cell));
    const tall = VH > VW;
    hbRel = Math.round((tall ? 0.22 : 0.15) * W) + 6;
    const rowsSeen = Math.floor(VH / cell);
    if (hbRel > rowsSeen * 0.45) hbRel = Math.floor(rowsSeen * 0.45);
    base = Math.max(2, Math.round(rowsSeen * (tall ? 0.34 : 0.3)) - hbRel);
    hb = base + hbRel;
    lowL = base + 4 + 0.2 * (hbRel - 4);
    grav = 0.8 / (0.85 * (hb - lowL));
    mouldW = Math.max(7, Math.round(W / 19) | 1);
    mouldH = Math.max(7, Math.round(W / 17));
    digR = W < 130 ? 2.5 : 3.2;
    const n = W * H;
    type = new Uint8Array(n); m = new Float32Array(n); tint = new Uint8Array(n);
    seaA = new Uint8Array(n); seaB = new Uint8Array(n); queue = new Int32Array(n);
    for (let x = 0; x < W; x++) {
      const h = profile(x);
      type[(H - 1) * W + x] = ROCK;
      const rock = base * 0.5 + 1.5 * Math.sin(x * 0.21) + 1.2 * Math.sin(x * 0.057 + 1);
      for (let k = 1; k <= h; k++) {
        const i = (H - 1 - k) * W + x;
        if (k < rock) { type[i] = ROCK; tint[i] = (rnd() * 4) | 0; continue; }
        type[i] = SAND;
        m[i] = clamp(1 - grav * (k - lowL), k > h - 2 ? 0.03 : 0.05, 1.4);
        tint[i] = rnd() < 0.003 ? 5 : (rnd() * 4) | 0;
      }
    }
    gcv.width = ocv.width = W; gcv.height = ocv.height = H;
    img = gctx.createImageData(W, H); px = img.data;
    let mc = 0;
    for (let r = 0; r < mouldH; r++) mc += mouldRow(r).length;
    sandCap = mc * 5; pailCap = Math.round(mc * 1.1);
    sandN = mc * 2; sandM = sandN * 0.55; pailN = pailCap >> 1;
    flags = []; crab = null; crabWait = 25; flood = true;
    clouds = [];
    for (let k = 0; k < 4; k++) clouds.push({ x: rnd() * W, y: 6 + rnd() * Math.max(6, (H - hb) * 0.35), w: 12 + rnd() * 14, v: 0.25 + rnd() * 0.3 });
    tideT = 0; tideLevel(); seaStep();
    // one tower already standing, to show what the bucket makes
    let ex = Math.round(W * 0.5);
    for (let x = Math.round(0.25 * W); x < W; x++) if (profile(x) <= lowL + 0.42 * (hb - lowL)) { ex = x; break; }
    const keepN = sandN, keepM = sandM;
    mould(ex, true);
    sandN = keepN; sandM = keepM;
    key.x = Math.round(W * 0.42); key.y = H - 1 - hb - mouldH;
    size(); icons();
  }

  function size() {
    VW = window.innerWidth; VH = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(VW * dpr); cv.height = Math.round(VH * dpr);
    oy = VH - H * cell;
  }

  // ------------------------------------------------------------------- tide
  function tideLevel() {
    const F = TIDES[tideIdx % TIDES.length];
    tideS = tideT < RISE ? 0.5 - 0.5 * Math.cos(Math.PI * tideT / RISE) : 0.5 + 0.5 * Math.cos(Math.PI * (tideT - RISE) / FALL);
    const t = steps / 60;
    const A = Math.max(1.1, W / 120) * (calm ? 0.4 : 1) * (1 + 0.55 * Math.sin(t * 2 * Math.PI / 37));
    const wave = A * (0.6 * Math.sin(t * 2 * Math.PI / 5.3) + 0.4 * Math.sin(t * 2 * Math.PI / 8.9 + 1));
    level = lowL + tideS * F * (hb - lowL) + wave;
  }

  function seaStep() {
    const yl = clamp(H - 1 - Math.floor(level), 1, H - 2);
    seaB.fill(0);
    let qh = 0, qt = 0, budget = 2 + ((W / 30) | 0);
    for (let y = yl; y < H - 1; y++) {
      const i = y * W + W - 1, t = type[i];
      if (t !== SAND && t !== ROCK) { seaB[i] = 1; type[i] = WATER; queue[qt++] = i; }
    }
    while (qh < qt) {
      const i = queue[qh++], x = i % W, y = (i / W) | 0;
      for (let k = 0; k < 4; k++) {
        let j;
        if (k === 0) { if (x === 0) continue; j = i - 1; }
        else if (k === 1) { if (x === W - 1) continue; j = i + 1; }
        else if (k === 2) { if (y >= H - 2) continue; j = i + W; }
        else { if (y <= yl) continue; j = i - W; }
        if (seaB[j]) continue;
        const t = type[j];
        if (t === WATER) { seaB[j] = 1; queue[qt++] = j; }
        else if (t === AIR) {
          if (flood || seaA[j + W]) { type[j] = WATER; seaB[j] = 1; queue[qt++] = j; }
          else if (budget > 0) { budget--; type[j] = WATER; }
        }
      }
    }
    const n = W * H;
    for (let i = 0; i < n; i++) {
      if (seaA[i] && !seaB[i] && type[i] === WATER) {
        const y = (i / W) | 0;
        if (y < yl && seaB[yl * W + (i % W)]) type[i] = AIR;
      }
    }
    const s = seaA; seaA = seaB; seaB = s;
    flood = false;
    return yl;
  }

  // --------------------------------------------------------------- moisture
  function moistStep(sun) {
    const evap = 0.00017 * sun;
    const kh = 0.12, kv = 0.07;
    for (let y = 1; y < H - 1; y++) {
      const row = y * W;
      for (let x = 0; x < W; x++) {
        const i = row + x;
        if (type[i] !== SAND) continue;
        let mi = m[i];
        const u = type[i - W], d = type[i + W];
        const l = x > 0 ? type[i - 1] : ROCK, r = x < W - 1 ? type[i + 1] : ROCK;
        if (u === WATER || l === WATER || r === WATER || d === WATER) {
          if (mi < 1) mi += (1 - mi) * 0.12; else mi += (1 - mi) * 0.3;
        } else if (u === AIR || l === AIR || r === AIR) {
          mi -= evap; if (mi < 0) mi = 0;
        }
        if (r === SAND) { const f = kh * (mi - m[i + 1]); mi -= f; m[i + 1] += f; }
        if (d === SAND) {
          // water above what the grains can hold drains down; the rest stays
          // put until the sun has it. Upward, it only climbs so far.
          let f = kv * (mi - m[i + W] + grav);
          if (f > 0) {
            const free = (mi - HOLD) * 0.5;
            if (free <= 0) f = 0; else if (f > free) f = free;
            if (mi > SOAK) f += 0.1 * (mi - SOAK);
          }
          mi -= f; let mb = m[i + W] + f; if (mb > 1.5) mb = 1.5; m[i + W] = mb;
        }
        m[i] = mi;
      }
    }
  }

  // ------------------------------------------------------------------- sand
  function swap(i, j) {
    const t = type[i]; type[i] = type[j]; type[j] = t;
    const a = m[i]; m[i] = m[j]; m[j] = a;
    const c = tint[i]; tint[i] = tint[j]; tint[j] = c;
    const s = seaA[i]; seaA[i] = seaA[j]; seaA[j] = s;
  }
  const solid = (t) => t === SAND || t === ROCK;

  function sandStep() {
    const ltr = (steps & 1) === 0;
    const agit = calm ? 0.03 : 0.07;
    for (let y = H - 2; y >= 0; y--) {
      const row = y * W;
      for (let k = 0; k < W; k++) {
        const x = ltr ? k : W - 1 - k;
        const i = row + x;
        if (type[i] !== SAND) continue;
        const b = i + W, tb = type[b], mi = m[i];
        if (tb === AIR || tb === WATER) {
          if (tb === AIR && mi >= DRY && mi <= SOAK) {
            if ((x > 0 && type[i - 1] === SAND && solid(type[b - 1])) ||
                (x < W - 1 && type[i + 1] === SAND && solid(type[b + 1]))) continue;
          }
          if (tb === WATER && rnd() < 0.45) continue;
          swap(i, b);
          continue;
        }
        if (mi < DRY) {
          const d = rnd() < 0.5 ? -1 : 1;
          let moved = false;
          for (let q = 0; q < 2 && !moved; q++) {
            const dd = q ? -d : d, nx = x + dd;
            if (nx < 0 || nx >= W) continue;
            if (!solid(type[i + dd]) && !solid(type[b + dd])) { swap(i, b + dd); moved = true; }
          }
          if (!moved && rnd() < 0.5) {
            const nx2 = x + 2 * d;
            if (nx2 >= 0 && nx2 < W && !solid(type[i + d]) && !solid(type[i + 2 * d]) && !solid(type[b + 2 * d])) swap(i, i + d);
          }
        } else if (mi > SOAK) {
          const d = rnd() < 0.5 ? -1 : 1;
          const p = Math.min(0.5, (mi - SOAK) * 2) + 0.004;
          if (rnd() < p) {
            for (let q = 0; q < 2; q++) {
              const dd = q ? -d : d, nx = x + dd;
              if (nx < 0 || nx >= W) continue;
              if (!solid(type[i + dd]) && !solid(type[b + dd])) { swap(i, b + dd); break; }
            }
          } else if (rnd() < agit) {
            const nx4 = x + 4 * d;
            if (nx4 >= 0 && nx4 < W && type[i + d] === WATER && seaA[i + d] && !solid(type[i + 2 * d]) &&
                !solid(type[i + 3 * d]) && !solid(type[i + 4 * d]) && !solid(type[b + 4 * d])) swap(i, i + d);
          }
        }
      }
    }
  }

  // ------------------------------------------------------------ loose water
  function waterStep() {
    const ltr = (steps & 1) === 1;
    for (let y = H - 2; y >= 0; y--) {
      const row = y * W;
      for (let k = 0; k < W; k++) {
        const x = ltr ? k : W - 1 - k;
        const i = row + x;
        if (type[i] !== WATER || seaA[i]) continue;
        const b = i + W, tb = type[b];
        if (tb === AIR) { swap(i, b); continue; }
        if (tb === WATER && seaA[b]) { type[i] = AIR; continue; }
        const d = rnd() < 0.5 ? -1 : 1;
        let moved = false;
        for (let q = 0; q < 2 && !moved; q++) {
          const dd = q ? -d : d, nx = x + dd;
          if (nx < 0 || nx >= W) continue;
          if (type[i + dd] === AIR && type[b + dd] === AIR) { swap(i, b + dd); moved = true; }
        }
        if (moved) continue;
        if (tb === SAND && m[b] < 0.97 && rnd() < 0.1) { type[i] = AIR; m[b] += 0.35; continue; }
        const nx = x + d;
        if (nx >= 0 && nx < W && type[i + d] === AIR) { swap(i, i + d); continue; }
        if (rnd() < 0.0004) type[i] = AIR;
      }
    }
  }

  // seepage into anything dug below the water table, and the strand line
  function seepStep(yl) {
    for (let k = 0; k < 14; k++) {
      const x = 1 + ((rnd() * (W - 2)) | 0), y = yl + 1 + ((rnd() * (H - 3 - yl)) | 0);
      if (y >= H - 1) continue;
      const i = y * W + x;
      if (type[i] !== AIR) continue;
      const b = type[i + W] === SAND && m[i + W] > 0.97;
      const s = (type[i - 1] === SAND && m[i - 1] > 0.97) || (type[i + 1] === SAND && m[i + 1] > 0.97);
      if (b && (s || rnd() < 0.3)) type[i] = WATER;
    }
    // strand line: weed left where the highest water reached
    if (tideT > RISE - 14 && tideT < RISE + 6 && rnd() < 0.05) {
      for (let x = W - 1; x >= 1; x--) {
        const i = yl * W + x;
        if (type[i] === SAND) { if (rnd() < 0.7) tint[i - (type[i - W] === SAND ? W : 0)] = 6; break; }
        if (type[i] !== WATER) break;
      }
    }
    // weed and loose things under water wash clean
    for (let k = 0; k < 30; k++) {
      const i = (rnd() * W * (H - 1)) | 0;
      if (tint[i] === 6 && type[i] === SAND && i >= W && type[i - W] === WATER && tideT < RISE - 20) tint[i] = (rnd() * 4) | 0;
    }
  }

  // ------------------------------------------------------------------ tools
  function surfY(x, from) {
    x = clamp(x, 0, W - 1);
    for (let y = from || 0; y < H; y++) { const t = type[y * W + x]; if (t === SAND || t === ROCK) return y; }
    return H - 1;
  }

  // one row of the bucket's shape: list of column offsets (r = 0 is the top)
  function mouldRow(r) {
    const hw = (mouldW - 1) >> 1;
    const cren = mouldH >= 11 ? 2 : 1;
    const top = hw - 1;
    const half = r < cren ? top : Math.round(top + (hw - top) * (r - cren) / Math.max(1, mouldH - 1 - cren));
    const out = [];
    for (let c = -half; c <= half; c++) {
      if (r < cren) {
        const a = c + half;
        if (mouldW >= 11 ? (a % 3 === 2) : (a % 2 === 1)) continue;
      }
      out.push(c);
    }
    return out;
  }

  function mould(cx, quiet) {
    const hw = (mouldW - 1) >> 1;
    cx = clamp(cx, hw + 1, W - hw - 2);
    if (sandN < mouldW) { nope(1); return false; }
    let top = H;
    for (let c = -hw; c <= hw; c++) top = Math.min(top, surfY(cx + c));
    if (top - mouldH < 2) { nope(1); return false; }
    const mm = clamp(sandM / sandN, 0, 1.25);
    let built = 0;
    for (let r = mouldH - 1; r >= 0; r--) {
      const cols = mouldRow(r);
      if (sandN < cols.length) break;
      const y = top - mouldH + r;
      for (const c of cols) {
        const i = y * W + cx + c;
        type[i] = SAND; m[i] = Math.max(0, mm + (rnd() - 0.5) * 0.05); tint[i] = (rnd() * 4) | 0; seaA[i] = 0;
      }
      sandN -= cols.length; sandM -= mm * cols.length; built++;
      if (r === mouldH - 1) {
        // bed it in: no daylight under the rim on a slope
        for (const c of cols) for (let yy = y + 1; yy < y + 9 && yy < H - 1; yy++) {
          const j = yy * W + cx + c;
          if (type[j] === SAND || type[j] === ROCK) break;
          type[j] = SAND; m[j] = mm; tint[j] = (rnd() * 4) | 0; seaA[j] = 0;
        }
      }
    }
    if (sandN <= 0) { sandN = 0; sandM = 0; }
    if (built === mouldH) {
      if (flags.length > 13) flags.splice(flags.findIndex((f) => !f.att) < 0 ? 0 : flags.findIndex((f) => !f.att), 1);
      flags.push({ x: cx, y: top - mouldH + (mouldH >= 11 ? 2 : 1), att: true, col: flags.length % 5, ph: rnd() * 6 });
    }
    if (!quiet) {
      thump();
      tell(mm < DRY ? 'Too dry. It runs.' : mm > SOAK ? 'Too wet. It slumps.' : 'It stands.');
    }
    icons();
    return true;
  }

  function dig(cx, cy) {
    const r = digR, r2 = r * r;
    let got = 0;
    for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++) {
      for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx++) {
        if (dx * dx + dy * dy > r2) continue;
        const x = cx + dx, y = cy + dy;
        if (x < 0 || x >= W || y < 1 || y >= H - 1) continue;
        const i = y * W + x;
        if (type[i] !== SAND) continue;
        type[i] = AIR; tint[i] = 0;
        if (sandN < sandCap) { sandN++; sandM += Math.min(m[i], 1.25); }
        m[i] = 0; got++;
      }
    }
    if (got) { scrape(got); if ((frame & 7) === 0) icons(); }
    return got;
  }

  function pourSand(cx, cy) {
    if (sandN <= 0) return;
    const mm = clamp(sandM / sandN, 0, 1.25);
    for (let k = 0; k < 3 && sandN > 0; k++) {
      const x = cx + ((rnd() * 3) | 0) - 1, y = cy + ((rnd() * 2) | 0);
      if (x < 0 || x >= W || y < 1 || y >= H - 1) continue;
      const i = y * W + x;
      if (type[i] !== AIR && type[i] !== WATER) continue;
      type[i] = SAND; m[i] = mm; tint[i] = (rnd() * 4) | 0; seaA[i] = 0;
      sandN--; sandM -= mm;
    }
    if (sandN <= 0) { sandN = 0; sandM = 0; }
    hiss(0.5);
  }

  function pail(cx, cy) {
    if (cx < 0 || cx >= W || cy < 1 || cy >= H - 1) return;
    let wet = false;
    for (let dy = -1; dy <= 1 && !wet; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = cx + dx, y = cy + dy;
      if (x < 0 || x >= W || y < 1 || y >= H - 1) continue;
      const i = y * W + x;
      if (type[i] === WATER) {
        wet = true;
        if (pailN < pailCap) { pailN = Math.min(pailCap, pailN + 3); if (!seaA[i]) type[i] = AIR; glug(); }
        break;
      }
    }
    if (!wet && pailN > 0 && (frame & 1) === 0) {
      const i = cy * W + clamp(cx + ((rnd() * 3) | 0) - 1, 0, W - 1);
      if (type[i] === AIR) { type[i] = WATER; seaA[i] = 0; pailN--; trickle(1); }
    }
  }

  let nopeT = 0;
  function nope(i) { nopeT = 18; btns[i].style.transform = 'translateX(3px)'; setTimeout(() => { btns[i].style.transform = ''; }, 120); }
  let lastSaid = '';
  function tell(s) { if (s !== lastSaid) { lastSaid = s; say.textContent = s; } }

  // ------------------------------------------------------------------ flags
  function flagStep() {
    for (const f of flags) {
      if (f.att) {
        if (f.y < 1 || type[f.y * W + f.x] !== SAND || type[(f.y - 1) * W + f.x] === SAND) f.att = false;
        continue;
      }
      if (f.y >= H - 2) continue;
      const here = type[f.y * W + f.x], below = type[(f.y + 1) * W + f.x];
      if (here === SAND && f.y > 1) f.y--;
      else if (here === WATER) {
        if (type[(f.y - 1) * W + f.x] === WATER) f.y--;
        else if (rnd() < 0.04) { const nx = f.x + (rnd() < 0.7 ? -1 : 1); if (nx > 0 && nx < W - 1 && !solid(type[f.y * W + nx])) f.x = nx; }
      } else if (below === AIR) f.y++;
      else if (below === WATER && rnd() < 0.5) f.y++;
    }
  }

  // ------------------------------------------------------------------- crab
  function crabStep() {
    if (!crab) {
      crabWait -= 1 / 60;
      if (crabWait <= 0) crab = { x: 0, y: surfY(0), dir: 1, v: 0.11, pause: 0, flee: 0, leg: 0 };
      return;
    }
    const c = crab;
    if (c.pause > 0) { c.pause -= 1 / 60; if (c.flee <= 0) return; }
    const col = clamp(Math.round(c.x), 0, W - 1);
    const cur = surfY(col);
    c.y = cur;
    const wetHere = cur > 2 && type[(cur - 1) * W + col] === WATER && type[(cur - 2) * W + col] === WATER;
    if (wetHere) { c.dir = -1; c.flee = Math.max(c.flee, 1); }
    const v = c.flee > 0 ? 0.42 : c.v;
    if (c.flee > 0) c.flee -= 1 / 60;
    const nx = c.x + c.dir * v, ncol = Math.round(nx);
    if (ncol < -3) { crab = null; crabWait = 30 + rnd() * 40; return; }
    if (ncol >= W - 2) { c.dir = -1; return; }
    if (ncol !== col && ncol >= 0) {
      const ns = surfY(ncol);
      if (cur - ns > 3) {
        if (c.flee <= 0 && rnd() < 0.45) {
          // it goes through, not round
          for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) {
            const x = ncol + dx * c.dir, y = cur - 1 - dy;
            if (x < 1 || x >= W - 1 || y < 1) continue;
            const i = y * W + x;
            if (type[i] === SAND) { type[i] = AIR; const bx = clamp(col - c.dir * (2 + dx), 1, W - 2), by = surfY(bx) - 1; if (by > 1) { const j = by * W + bx; type[j] = SAND; m[j] = m[i]; tint[j] = tint[i] & 3; } m[i] = 0; }
          }
          c.pause = 0.5; click();
        } else c.dir = -c.dir;
        return;
      }
      if (ns > 2 && type[(ns - 1) * W + ncol] === WATER && type[(ns - 2) * W + ncol] === WATER && c.dir > 0) {
        c.dir = -1; c.pause = 1 + rnd() * 2; return;
      }
    }
    c.x = nx; c.leg += v * 3;
    if (c.flee <= 0 && rnd() < 0.006) { c.pause = 0.6 + rnd() * 2.5; if (rnd() < 0.3) c.dir = -c.dir; }
  }

  // ------------------------------------------------------------------ sound
  let ac = null, master, surfG, surfF, pourG, hissG, noiseBuf, lastScrape = 0, lastGlug = 0, gullAt = 0;
  function audio() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = 0.6; master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (filterType, freq, q) => {
      const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
      const f = ac.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q;
      const g = ac.createGain(); g.gain.value = 0;
      s.connect(f); f.connect(g); g.connect(master); s.start();
      return [g, f];
    };
    [surfG, surfF] = loop('lowpass', 500, 0.4);
    [pourG] = loop('bandpass', 2400, 2.5);
    [hissG] = loop('highpass', 5200, 0.5);
    gullAt = ac.currentTime + 14 + Math.random() * 20;
  }
  function burst(freq, q, vol, dur, kind) {
    if (!ac) return;
    const s = ac.createBufferSource(); s.buffer = noiseBuf;
    const f = ac.createBiquadFilter(); f.type = kind || 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = ac.createGain(); const t = ac.currentTime;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * 1.5, dur + 0.05);
  }
  function scrape(n) { if (!ac || ac.currentTime - lastScrape < 0.07) return; lastScrape = ac.currentTime; burst(1500 + Math.random() * 900, 1.2, Math.min(0.3, 0.06 + n * 0.012), 0.12); }
  function thump() {
    if (!ac) return;
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.16);
    g.gain.setValueAtTime(0.7, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.25);
    burst(700, 0.7, 0.3, 0.14);
  }
  function hiss(v) { if (hissG) hissG.gain.setTargetAtTime(0.05 * v, ac.currentTime, 0.02); }
  function trickle(v) { if (pourG) pourG.gain.setTargetAtTime(0.09 * v, ac.currentTime, 0.02); }
  function glug() {
    if (!ac || ac.currentTime - lastGlug < 0.13) return; lastGlug = ac.currentTime;
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.frequency.setValueAtTime(240 + Math.random() * 120, t); o.frequency.exponentialRampToValueAtTime(620, t + 0.08);
    g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.12);
  }
  function click() {
    if (!ac) return;
    for (let k = 0; k < 2; k++) burst(3200, 6, 0.18, 0.03 + k * 0.01);
  }
  function gull() {
    if (!ac) return;
    const t0 = ac.currentTime, n = 2 + ((Math.random() * 3) | 0);
    for (let k = 0; k < n; k++) {
      const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), t = t0 + k * 0.34;
      o.type = 'sawtooth'; o.frequency.setValueAtTime(1250, t); o.frequency.linearRampToValueAtTime(1500, t + 0.06); o.frequency.exponentialRampToValueAtTime(880, t + 0.26);
      f.type = 'bandpass'; f.frequency.value = 2100; f.Q.value = 3;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.035, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.28);
      o.connect(f); f.connect(g); g.connect(master); o.start(t); o.stop(t + 0.3);
    }
  }
  let prevLevel = 0;
  function soundFrame() {
    if (!ac) return;
    const vel = Math.abs(level - prevLevel) * 60; prevLevel = level;
    const t = ac.currentTime;
    surfG.gain.setTargetAtTime(0.035 + Math.min(0.22, vel * 0.12) * (0.6 + 0.4 * tideS), t, 0.25);
    surfF.frequency.setTargetAtTime(380 + Math.min(1900, vel * 900), t, 0.3);
    pourG.gain.setTargetAtTime(0, t, 0.08); hissG.gain.setTargetAtTime(0, t, 0.08);
    if (t > gullAt) { gull(); gullAt = t + 22 + Math.random() * 45; }
  }

  // ----------------------------------------------------------------- render
  const SHELL = hex('#fff4ea'), WEED = hex('#4a5a2c');
  function paintGrid(yl) {
    const t3 = (steps / 9) | 0;
    let o = 0;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++, o += 4) {
        const i = y * W + x, t = type[i];
        if (t === AIR) { px[o + 3] = 0; continue; }
        if (t === SAND) {
          const tn = tint[i];
          if (tn === 5) { px[o] = SHELL[0]; px[o + 1] = SHELL[1]; px[o + 2] = SHELL[2]; }
          else if (tn === 6) { px[o] = WEED[0]; px[o + 1] = WEED[1]; px[o + 2] = WEED[2]; }
          else {
            let k = (m[i] * (LUTN - 1) / 1.3) | 0; if (k > LUTN - 1) k = LUTN - 1; if (k < 0) k = 0;
            const q = (k * 4 + (tn & 3)) * 3;
            px[o] = sandLUT[q]; px[o + 1] = sandLUT[q + 1]; px[o + 2] = sandLUT[q + 2];
          }
          px[o + 3] = 255;
        } else if (t === WATER) {
          const up = y > 0 ? type[i - W] : AIR;
          if (!seaA[i]) {
            px[o] = LOOSE[0]; px[o + 1] = LOOSE[1]; px[o + 2] = LOOSE[2]; px[o + 3] = 215;
          } else if (up === AIR) {
            const foam = (x > 0 && type[i - 1] === SAND) || type[i + W] === SAND || ((x * 7 + t3 + ((x / 5) | 0) * 3) % 11) < 3;
            if (foam) { px[o] = 255; px[o + 1] = 255; px[o + 2] = 250; px[o + 3] = 245; }
            else { px[o] = 150; px[o + 1] = 232; px[o + 2] = 214; px[o + 3] = 235; }
          } else {
            const d = clamp((y - yl) / (hbRel * 0.8), 0, 1);
            px[o] = lerp(SEA_TOP[0], SEA_DEEP[0], d); px[o + 1] = lerp(SEA_TOP[1], SEA_DEEP[1], d); px[o + 2] = lerp(SEA_TOP[2], SEA_DEEP[2], d);
            px[o + 3] = 222;
          }
        } else {
          const band = ((y + ((x / 9) | 0)) % 5 === 0) ? 10 : 0, tn = tint[i] * 3;
          px[o] = 78 - band + tn; px[o + 1] = 70 - band + tn; px[o + 2] = 84 - band + tn; px[o + 3] = 255;
        }
      }
    }
    gctx.putImageData(img, 0, 0);
  }

  const CRAB = ['k.......k', '.c.....c.', 'cc.ccc.cc', '.ccccccc.', '..ccccc..'];
  const FLAGCOL = ['#e8412c', '#ffd23c', '#2f6fd6', '#ff8fb3', '#ffffff'];

  function render(yl) {
    const w = clamp((tideS - 0.35) / 0.65, 0, 1), dusk = w * w * (3 - 2 * w);
    // sky, in flat bands
    const skyRows = Math.max(8, H - 1 - Math.round(lowL) - 1);
    const bands = DAY.map((c, k) => mix(c, DUSK[k], dusk));
    document.body.style.background = css(bands[0]);
    octx.clearRect(0, 0, W, H);
    for (let k = 0; k < 6; k++) {
      const a = Math.round(skyRows * Math.pow(k / 6, 0.8)), b = k === 5 ? H : Math.round(skyRows * Math.pow((k + 1) / 6, 0.8));
      octx.fillStyle = css(bands[k]); octx.fillRect(0, a, W, b - a);
    }
    // sun
    const sr = Math.max(5, Math.round(W / 20));
    const sx = Math.round(W * (0.74 + 0.1 * tideS)), sy = Math.round(lerp(Math.max(sr + 4, (H - hb) * 0.16), H - 1 - lowL - (hb - lowL) * 0.55, tideS));
    octx.fillStyle = css(mix(hex('#fffbe0'), hex('#ff5a3c'), dusk));
    for (let dy = -sr; dy <= sr; dy++) { const hwid = Math.round(Math.sqrt(sr * sr - dy * dy)); octx.fillRect(sx - hwid, sy + dy, hwid * 2 + 1, 1); }
    // clouds
    octx.fillStyle = css(mix(hex('#ffffff'), hex('#ffd0b8'), dusk), 0.92);
    for (const c of clouds) {
      const x = Math.round(c.x), y = Math.round(c.y), cw = Math.round(c.w);
      octx.fillRect(x, y, cw, 2); octx.fillRect(x + 2, y - 1, cw - 6, 1); octx.fillRect(x + 4, y - 2, Math.max(2, cw - 12), 1); octx.fillRect(x - 2, y + 1, cw + 2, 1);
    }
    // tide pole
    const pxl = W - 7, ptop = H - 1 - (hb + 9);
    for (let y = ptop; y < H - 1; y++) {
      octx.fillStyle = (((H - 1 - y) / 4) | 0) % 2 ? '#e8412c' : '#fff7e2';
      octx.fillRect(pxl, y, 2, 1);
    }
    octx.fillStyle = '#1d2b3a'; octx.fillRect(pxl - 1, ptop - 1, 4, 1);
    // windbreak
    const wn = Math.max(8, Math.round(W * 0.09)), wh = Math.max(5, Math.round(W / 24));
    let wg = H;
    for (let k = 0; k <= wn; k += 4) wg = Math.min(wg, surfY(3 + k));
    for (let k = 0; k <= wn; k++) {
      const x = 3 + k;
      if (k % 4 === 0) { const g = surfY(x); octx.fillStyle = '#6b4a2b'; octx.fillRect(x, wg - wh - 2, 1, g - wg + wh + 3); }
      else { octx.fillStyle = ((k / 3) | 0) % 2 ? '#e8412c' : '#fff7e2'; octx.fillRect(x, wg - wh, 1, wh - 1); }
    }
    // the beach itself
    octx.drawImage(gcv, 0, 0);
    // flags
    const tt = steps / 60;
    for (const f of flags) {
      const col = FLAGCOL[f.col];
      if (f.att) {
        const ph = calm ? 0 : Math.floor(tt * 4 + f.ph) % 2;
        octx.fillStyle = '#1d2b3a'; octx.fillRect(f.x, f.y - 5, 1, 5);
        octx.fillStyle = col; octx.fillRect(f.x + 1, f.y - 5, 2, 1); octx.fillRect(f.x + 1, f.y - 4, ph ? 3 : 2, 1); octx.fillRect(f.x + 1 + ph, f.y - 3, 1, ph);
      } else {
        octx.fillStyle = '#1d2b3a'; octx.fillRect(f.x - 2, f.y, 5, 1);
        octx.fillStyle = col; octx.fillRect(f.x + 1, f.y - 1, 2, 1);
      }
    }
    // crab
    if (crab && crab.x > -4) {
      const cx = Math.round(crab.x) - 4, cy = crab.y - 5, lg = Math.floor(crab.leg) % 2;
      for (let r = 0; r < 5; r++) for (let q = 0; q < 9; q++) {
        const ch = CRAB[r][q]; if (ch === '.') continue;
        octx.fillStyle = ch === 'k' ? '#1d2b3a' : '#e8582c'; octx.fillRect(cx + q, cy + r - (r === 0 ? 0 : 0), 1, 1);
      }
      octx.fillStyle = '#b53a1c';
      for (let q = 0; q < 4; q++) octx.fillRect(cx + (lg ? 0 : 1) + q * 2 + (q > 1 ? 1 : 0), cy + 5 - 1 + (q % 2 === lg ? 0 : 0), 1, 1);
    }
    // evening light
    if (dusk > 0.01) {
      octx.globalCompositeOperation = 'multiply';
      octx.fillStyle = css([255, 196, 160], dusk * 0.55);
      octx.fillRect(0, 0, W, H);
      octx.globalCompositeOperation = 'source-over';
    }
    // where the hand is
    const hv = key.shown ? key : hover;
    if (hv) {
      octx.fillStyle = 'rgba(29,43,58,0.55)';
      if (tool === 1 && !anyDown()) {
        const hw = (mouldW - 1) >> 1, cx = clamp(hv.x, hw + 1, W - hw - 2);
        let top = H; for (let c = -hw; c <= hw; c++) top = Math.min(top, surfY(cx + c));
        octx.fillStyle = sandN >= mouldW ? 'rgba(255,255,255,0.5)' : 'rgba(29,43,58,0.25)';
        for (let r = 0; r < mouldH; r++) { const cols = mouldRow(r); const y = top - mouldH + r; for (const c of cols) if (r < 2 || r === mouldH - 1 || c === cols[0] || c === cols[cols.length - 1]) octx.fillRect(cx + c, y, 1, 1); }
      } else {
        const r = tool === 0 ? Math.ceil(digR) : 1;
        octx.fillRect(hv.x - r, hv.y - r - 1, 1, 1); octx.fillRect(hv.x + r, hv.y - r - 1, 1, 1);
        octx.fillRect(hv.x - r, hv.y + r + 1, 1, 1); octx.fillRect(hv.x + r, hv.y + r + 1, 1, 1);
      }
      if (key.shown) { octx.fillStyle = '#e8412c'; octx.fillRect(key.x, key.y, 1, 1); }
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = css(bands[0]); ctx.fillRect(0, 0, VW, VH);
    ctx.drawImage(ocv, 0, oy, W * cell, H * cell);
  }

  // button pictures, drawn on a 12 by 12 grid
  function icons() {
    const INK = '#1d2b3a';
    btns.forEach((b, k) => {
      const c = b.firstElementChild, g = c.getContext('2d');
      g.clearRect(0, 0, 96, 96);
      const p = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x * 8, y * 8, w * 8, h * 8); };
      if (k === 0) {
        for (let q = 0; q < 6; q++) p(10 - q, 1 + q, 2, 1, '#8a5a2c');
        p(9, 0, 3, 1, INK); p(11, 0, 1, 3, INK);
        p(2, 6, 4, 1, '#c9ced6'); p(1, 7, 5, 1, '#c9ced6'); p(1, 8, 4, 1, '#aab1bc'); p(1, 9, 3, 1, '#aab1bc'); p(1, 10, 2, 1, '#8d95a3'); p(1, 11, 1, 1, '#8d95a3');
      } else {
        const body = k === 1 ? '#e8412c' : '#2f6fd6';
        const frac = k === 1 ? sandN / sandCap : pailN / pailCap;
        const mm = sandN > 0 ? clamp(sandM / sandN, 0, 1.25) : 0;
        const lk = Math.min(LUTN - 1, (mm * (LUTN - 1) / 1.3) | 0) * 12 + 3;
        const fill = k === 1 ? 'rgb(' + sandLUT[lk] + ',' + sandLUT[lk + 1] + ',' + sandLUT[lk + 2] + ')' : '#5fd0b6';
        p(3, 1, 6, 1, INK); p(2, 2, 1, 2, INK); p(9, 2, 1, 2, INK);
        const rows = 7, lit = Math.ceil(frac * rows - 0.001);
        for (let r = 0; r < rows; r++) {
          const inset = r < 3 ? 1 : r < 6 ? 2 : 3;
          p(inset, 4 + r, 12 - inset * 2, 1, body);
          if (rows - r <= lit) p(inset + 1, 4 + r, 12 - inset * 2 - 2, 1, fill);
          else p(inset + 1, 4 + r, 12 - inset * 2 - 2, 1, '#fff7e2');
        }
        p(3, 11, 6, 1, body);
        if (k === 2) { p(0, 5, 1, 1, body); p(11, 5, 1, 1, body); }
      }
    });
  }

  // ------------------------------------------------------------------ input
  const anyDown = () => ptrs.size > 0;
  function toCell(e) {
    const r = cv.getBoundingClientRect();
    return { x: Math.floor((e.clientX - r.left) / cell), y: Math.floor((e.clientY - r.top - oy) / cell) };
  }
  function setTool(k) {
    tool = k;
    btns.forEach((b, i) => b.setAttribute('aria-pressed', i === k ? 'true' : 'false'));
  }
  btns.forEach((b, k) => b.addEventListener('click', () => { audio(); setTool(k); }));

  function down(id, c) {
    audio();
    if (crab && Math.abs(c.x - crab.x) < 6 && Math.abs(c.y - (crab.y - 3)) < 6) {
      crab.dir = -1; crab.flee = 6; crab.pause = 0; click(); tell('The crab leaves.');
      return;
    }
    ptrs.set(id, { x: c.x, y: c.y, lx: c.x, ly: c.y, dx: c.x, dy: c.y, moved: false });
    if (tool === 0) dig(c.x, c.y);
  }
  function move(id, c) {
    const p = ptrs.get(id); if (!p) return;
    p.x = c.x; p.y = c.y;
    if (Math.abs(c.x - p.dx) + Math.abs(c.y - p.dy) > 3) p.moved = true;
    if (tool === 0) {
      const n = Math.max(Math.abs(p.x - p.lx), Math.abs(p.y - p.ly), 1);
      for (let k = 1; k <= n; k++) dig(Math.round(lerp(p.lx, p.x, k / n)), Math.round(lerp(p.ly, p.y, k / n)));
    }
    p.lx = c.x; p.ly = c.y;
  }
  function up(id) {
    const p = ptrs.get(id); if (!p) return;
    ptrs.delete(id);
    if (tool === 1 && !p.moved) mould(p.x);
    icons();
  }
  function held() {
    for (const p of ptrs.values()) {
      if (tool === 0) dig(p.x, p.y);
      else if (tool === 1) { if (p.moved) pourSand(p.x, p.y); }
      else pail(p.x, p.y);
    }
    if (ptrs.size && (frame % 6) === 0) icons();
  }

  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault(); key.shown = false;
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* synthetic */ }
    down(e.pointerId, toCell(e));
  });
  cv.addEventListener('pointermove', (e) => {
    const c = toCell(e);
    if (e.pointerType === 'mouse') hover = c;
    const list = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
    if (list && list.length > 1 && tool === 0) for (const q of list) move(e.pointerId, toCell(q));
    else move(e.pointerId, c);
  });
  const end = (e) => up(e.pointerId);
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', (e) => { ptrs.delete(e.pointerId); });
  cv.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hover = null; });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (k === '1' || k === '2' || k === '3') { audio(); setTool(+k - 1); return; }
    const st = e.shiftKey ? 6 : 2;
    let used = true;
    if (k === 'ArrowLeft') key.x -= st; else if (k === 'ArrowRight') key.x += st;
    else if (k === 'ArrowUp') key.y -= st; else if (k === 'ArrowDown') key.y += st;
    else if ((k === ' ' || k === 'Enter') && e.target.tagName !== 'BUTTON') { if (!e.repeat) { key.shown = true; down('k', { x: key.x, y: key.y }); key.on = true; } }
    else used = false;
    if (used) {
      e.preventDefault(); key.shown = true;
      key.x = clamp(key.x, 0, W - 1); key.y = clamp(key.y, 1, H - 2);
      if (key.on) move('k', { x: key.x, y: key.y });
    }
  });
  window.addEventListener('keyup', (e) => {
    if ((e.key === ' ' || e.key === 'Enter') && key.on) { key.on = false; up('k'); }
  });

  let rsT = 0;
  window.addEventListener('resize', () => {
    clearTimeout(rsT);
    rsT = setTimeout(() => {
      const nc = clamp(Math.round(window.innerWidth / 200), 5, 10);
      if (nc !== cell || Math.ceil(window.innerWidth / nc) !== W || window.innerHeight > H * cell + 40) { const t = tideT; build(); tideT = t; }
      else size();
    }, 120);
  });

  // ------------------------------------------------------------------- loop
  function step() {
    steps++;
    tideT += 1 / 60;
    if (tideT >= CYC) {
      tideT = 0; tideIdx++; saidHigh = false; wrackDone = false;
      try { localStorage.setItem('l41.tide', String(tideIdx)); } catch (e) { /* private mode */ }
      tell('Low water. The sand is wet and smooth.');
    }
    if (!saidHigh && tideT > RISE) { saidHigh = true; tell('High water. The tide is going out.'); }
    tideLevel();
    const yl = seaStep();
    const sun = tideT < RISE ? 1 - 0.75 * (tideT / RISE) : 0.25 + 0.75 * ((tideT - RISE) / FALL);
    moistStep(sun);
    sandStep();
    waterStep();
    seepStep(yl);
    if ((steps & 1) === 0) flagStep();
    crabStep();
    if (!calm) for (const c of clouds) { c.x += c.v / 60; if (c.x > W + 4) { c.x = -c.w - 4; } }
    return yl;
  }

  let last = 0, acc = 0, lastYl = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
    acc += dt; frame++;
    let n = 0;
    soundFrame();
    held();
    while (acc >= 1 / 60 && n < 2) { lastYl = step(); acc -= 1 / 60; n++; }
    if (acc > 0.05) acc = 0;
    paintGrid(lastYl);
    render(lastYl);
  }

  build();
  lastYl = clamp(H - 1 - Math.floor(level), 1, H - 2);
  setTool(1);
  requestAnimationFrame(loop);
})();
