// Level 3, I think
// A multi-storey car park, five identical levels, and a key fob with a short range.
// Nothing is data: the car park, the tariff and every car in it are invented.
(() => {
'use strict';

const $ = (id) => document.getElementById(id);
const cv = $('v'), fadeEl = $('fade'), stickEl = $('stick'), memEl = $('mem');
const fobEl = $('fob'), tryEl = $('try'), sayEl = $('say');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;

function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- the building
const W = 56, D = 32, CEIL = 2.7;
const BAY0 = 8, BAYW = 2.5, NBAY = 16;
const ROWS = [
  { z: 2.6, aisle: 8 }, { z: 13.6, aisle: 8 }, { z: 18.4, aisle: 24 }, { z: 29.4, aisle: 24 },
];
const PILLAR_X = [8, 15.5, 23, 30.5, 38, 45.5];
const PILLAR_Z = [4.75, 11.25, 20.75, 27.25];
const LEVEL_COL = [null, [0.91, 0.42, 0.13], [0.93, 0.76, 0.12], [0.52, 0.78, 0.22], [0.16, 0.66, 0.60], [0.22, 0.42, 0.88]];
const TOP = 5;

const VARIANTS = [
  { name: 'hatch', L: 4.0, W: 1.74, H: 1.46, body: 0.86, cabR: 0.08, cabF: 1.0, sr: 0.42, sf: 0.8, wheel: 0.62 },
  { name: 'saloon', L: 4.5, W: 1.76, H: 1.42, body: 0.84, cabR: 0.8, cabF: 1.1, sr: 0.75, sf: 0.8, wheel: 0.62 },
  { name: 'suv', L: 4.35, W: 1.84, H: 1.70, body: 1.0, cabR: 0.08, cabF: 1.05, sr: 0.22, sf: 0.62, wheel: 0.72 },
  { name: 'van', L: 4.9, W: 1.92, H: 1.98, body: 1.98, cabR: 0, cabF: 1.2, wheel: 0.66, van: true },
];
const SILVER = [0.62, 0.64, 0.66];
const PAINTS = [[0.05, 0.05, 0.06], [0.82, 0.82, 0.80], [0.10, 0.16, 0.34], [0.55, 0.07, 0.06], [0.28, 0.29, 0.30],
  [0.05, 0.05, 0.06], [0.82, 0.82, 0.80], [0.12, 0.30, 0.22], [0.60, 0.50, 0.12], [0.30, 0.42, 0.55]];

function genCars(seed, L) {
  const r = rng(seed * 7919 + L * 104729 + 11);
  const occ = L === TOP ? 0.3 : L === 1 ? 0.8 : 0.72;
  const list = [];
  for (let row = 0; row < 4; row++) for (let i = 0; i < NBAY; i++) {
    const a = r(), b = r(), c = r(), d = r(), e = r(), f = r();
    if (a > occ) continue;
    const v = b < 0.42 ? 0 : b < 0.62 ? 1 : b < 0.84 ? 2 : 3;
    const R = ROWS[row];
    const toAisle = R.aisle > R.z ? 1 : -1;
    const noseOut = d < 0.4;
    list.push({
      bay: row * NBAY + i, row, lvl: L, v,
      col: c < 0.36 ? SILVER : PAINTS[Math.floor(c * 977) % PAINTS.length],
      x: BAY0 + BAYW * (i + 0.5) + (e - 0.5) * 0.24, z: R.z + (f - 0.5) * 0.4, y: 0,
      yaw: (noseOut ? toAisle : -toAisle) * Math.PI / 2,
      state: 'parked', t: 0, lamp: 0, ind: 0, mine: false,
    });
  }
  return list;
}
function placeMine(seed, lists) {
  const r = rng(seed * 31 + 5);
  const a = r();
  const L = a < 0.04 ? 1 : a < 0.30 ? 2 : a < 0.60 ? 3 : a < 0.86 ? 4 : 5;
  const list = lists[L];
  const car = list[Math.floor(r() * list.length)];
  car.v = 0; car.col = SILVER; car.mine = true;
  return car;
}
function buildWorld(seed) {
  const lists = [null];
  for (let L = 1; L <= TOP; L++) lists.push(genCars(seed, L));
  const mine = placeMine(seed, lists);
  return { lists, mine };
}

// ---------------------------------------------------------------- saved state
const KEY = 'l44';
let store = { n: 0, cur: null, past: [] };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.past) store = s; } catch (e) { /* first time */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* private mode */ } };
if (!store.cur) { store.cur = { seed: Math.floor(Math.random() * 1e9) + 1, t0: 0 }; }
const world = buildWorld(store.cur.seed);
const myCar = world.mine;

// ---------------------------------------------------------------- gl
const gl = cv.getContext('webgl', { antialias: true, alpha: false, preserveDrawingBuffer: false });
if (!gl) { document.body.classList.remove('pre'); return; }

const VS = `
attribute vec3 aP; attribute vec3 aN; attribute vec3 aC; attribute vec2 aUV; attribute float aK;
uniform mat4 uVP, uM;
varying vec3 vP, vN, vC; varying vec2 vUV; varying float vK;
void main(){
  vec4 w = uM * vec4(aP, 1.0);
  vP = w.xyz; vN = mat3(uM) * aN; vC = aC; vUV = aUV; vK = aK;
  gl_Position = uVP * w;
}`;
const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vP, vN, vC; varying vec2 vUV; varying float vK;
uniform sampler2D uAtlas, uZone;
uniform vec3 uCam, uLevelCol, uTint, uTube, uFog;
uniform float uLamp, uInd, uFogD, uAllOn, uMem;
uniform vec3 uPLp[4]; uniform vec3 uPLc[4];
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
}
void main(){
  vec3 n = normalize(vN);
  float k = vK;
  vec3 base = vC; vec3 emis = vec3(0.0);
  float x = vP.x, z = vP.z;
  vec2 q = abs(n.y) > 0.5 ? vP.xz : (abs(n.x) > 0.5 ? vP.zy : vP.xy);
  float n1 = noise(q*2.7)*0.5 + noise(q*9.0)*0.3 + noise(q*0.55)*0.45;
  float zone = max(texture2D(uZone, vec2(x/56.0, z/32.0)).r, uAllOn);
  if (k < 0.5) {
    base *= 0.72 + 0.34*n1;
    if (abs(n.y) < 0.5) base *= 0.9 + 0.1*step(0.08, fract(vP.y*2.2));
  } else if (k < 1.5) {
    base = uTint * vC * (n.y > 0.5 ? 1.2 : 0.86 + 0.14*smoothstep(0.3, 0.9, vP.y));
    emis = uTube * zone * 0.16 * pow(1.0 - abs(dot(normalize(uCam - vP), n)), 3.0);
  } else if (k < 2.5) {
    emis = vC * uLamp * 1.4; base = vC * 0.3;
  } else if (k < 3.5) {
    emis = vC * uInd * 1.6; base = vC * 0.35;
  } else if (k < 4.5) {
    base = uLevelCol * (0.78 + 0.26*n1);
  } else if (k < 5.5) {
    bool inX = x > 8.0 && x < 48.0;
    bool bay = inX && (z < 5.0 || (z > 11.0 && z < 21.0) || z > 27.0);
    base = bay ? vec3(0.17, 0.19, 0.18) : vec3(0.36, 0.13, 0.10);
    base *= 0.74 + 0.4*n1;
    float oil = smoothstep(0.58, 0.8, noise(vP.xz*1.3 + 7.0));
    if (bay) base *= 1.0 - 0.55*oil;
    float wear = 0.55 + 0.45*noise(vP.xz*6.0);
    if (bay || (abs(x-28.0) < 20.1 && (z < 5.0 || (z > 11.0 && z < 21.0) || z > 27.0))) {
      float lx = abs(fract((x-8.0)/2.5 + 0.5) - 0.5)*2.5;
      base = mix(base, vec3(0.82, 0.82, 0.76), step(lx, 0.06)*wear);
    }
    if (inX) {
      base = mix(base, vec3(0.82, 0.82, 0.76), step(abs(z-16.0), 0.06)*wear);
      float e = min(min(abs(z-5.0), abs(z-11.0)), min(abs(z-21.0), abs(z-27.0)));
      base = mix(base, vec3(0.9, 0.7, 0.08), step(e, 0.05)*step(0.5, fract(x*0.5))*wear);
    }
    if (((x > 0.0 && x < 8.0) || (x > 48.0 && x < 56.0)) && z > 13.0 && z < 19.0) {
      float h = step(0.72, fract((x + z)*0.9));
      base = mix(base, vec3(0.9, 0.7, 0.08), h*wear*0.8);
    }
  } else if (k < 6.5) {
    float a = texture2D(uAtlas, vUV).a * (0.72 + 0.4*noise(q*14.0));
    if (a < 0.4 || uMem > 0.5) discard;
    base = vC;
  } else if (k < 7.5) {
    emis = uTube * (0.08 + 1.5*zone); base = vec3(0.5);
  } else if (k < 8.5) {
    base = vec3(0.02, 0.03, 0.04);
    emis = uTube * zone * 0.05 * (0.5 + n.y*0.5 + 0.6*step(0.6, fract(vP.y*1.3 + vP.x*0.2 + vP.z*0.2)));
  }
  float face = n.y > 0.5 ? 1.0 : (n.y < -0.5 ? 0.5 : 0.78);
  vec3 lit = uTube * zone * face + vec3(0.030, 0.040, 0.040);
  for (int i = 0; i < 4; i++) {
    vec3 d = uPLp[i] - vP; float d2 = dot(d, d);
    lit += uPLc[i] * (0.25 + 0.75*max(dot(n, d*inversesqrt(d2 + 0.0001)), 0.0)) / (2.0 + 0.07*d2);
  }
  vec3 col = base * lit + emis;
  float dist = length(vP - uCam);
  float f = exp(-uFogD * dist);
  col = mix(uFog, col, f);
  gl_FragColor = vec4(pow(col, vec3(0.72)), 1.0);
}`;
const GVS = `
attribute vec2 aQ; uniform mat4 uVP; uniform vec3 uCtr, uR; uniform float uS; varying vec2 vQ;
void main(){ vQ = aQ; gl_Position = uVP * vec4(uCtr + (uR*aQ.x + vec3(0,1,0)*aQ.y)*uS, 1.0); }`;
const GFS = `
precision mediump float; varying vec2 vQ; uniform vec3 uCol;
void main(){ float a = max(0.0, 1.0 - length(vQ)); gl_FragColor = vec4(uCol * a*a*a, 1.0); }`;

function program(vs, fs, attribs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  attribs.forEach((a, i) => gl.bindAttribLocation(p, i, a));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); const nm = info.name.replace('[0]', ''); u[nm] = gl.getUniformLocation(p, nm); }
  return { p, u };
}
const main = program(VS, FS, ['aP', 'aN', 'aC', 'aUV', 'aK']);
const glow = program(GVS, GFS, ['aQ']);

// ---------------------------------------------------------------- mesh building
const STRIDE = 12;
class Mesh {
  constructor() { this.a = []; }
  vert(p, n, c, uv, k) { this.a.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], uv[0], uv[1], k); }
  quad(p0, p1, p2, p3, n, c, k, uv) {
    const u = uv || [0, 0, 0, 0];
    const t = [[u[0], u[3]], [u[2], u[3]], [u[2], u[1]], [u[0], u[1]]];
    this.vert(p0, n, c, t[0], k); this.vert(p1, n, c, t[1], k); this.vert(p2, n, c, t[2], k);
    this.vert(p0, n, c, t[0], k); this.vert(p2, n, c, t[2], k); this.vert(p3, n, c, t[3], k);
  }
  box(x0, y0, z0, x1, y1, z1, c, k) {
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], c, k);
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], c, k);
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], c, k);
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], c, k);
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], c, k);
    this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], c, k);
  }
  done() {
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.a), gl.STATIC_DRAW);
    const out = { buf, n: this.a.length / STRIDE };
    this.a = null;
    return out;
  }
}

// ---- painted lettering: one atlas, stencil cut
const atlasCv = document.createElement('canvas'); atlasCv.width = 1024; atlasCv.height = 1024;
const atlas = {};
(() => {
  const c = atlasCv.getContext('2d');
  const FONT = 'Impact, Haettenschweiler, "Arial Narrow Bold", "Franklin Gothic Bold", "Arial Black", sans-serif';
  let x = 8, y = 8, rowH = 0;
  const put = (name, w, h, draw) => {
    if (x + w + 8 > 1024) { x = 8; y += rowH + 8; rowH = 0; }
    c.save(); c.translate(x, y); draw(c, w, h); c.restore();
    atlas[name] = { uv: [x / 1024, y / 1024, (x + w) / 1024, (y + h) / 1024], asp: w / h };
    x += w + 8; rowH = Math.max(rowH, h);
  };
  const text = (name, str, px) => {
    c.font = `${px}px ${FONT}`;
    const w = Math.ceil(c.measureText(str).width) + 8, h = Math.ceil(px * 0.98);
    put(name, w, h, (c) => {
      c.font = `${px}px ${FONT}`; c.textBaseline = 'alphabetic'; c.fillStyle = '#fff';
      c.fillText(str, 4, px * 0.88);
      // stencil bridges: a thin gap through the middle of every character
      c.globalCompositeOperation = 'destination-out';
      let cx = 4;
      for (const ch of str) {
        const cw = c.measureText(ch).width;
        if (ch !== ' ' && ch !== 'I' && ch !== '1') c.fillRect(cx + cw * 0.5 - px * 0.022, 0, px * 0.044, h);
        cx += cw;
      }
      c.globalCompositeOperation = 'source-over';
    });
  };
  for (let i = 1; i <= 5; i++) text('n' + i, String(i), 190);
  text('level', 'LEVEL', 96);
  text('up', 'UP', 110); text('down', 'DOWN', 110); text('exit', 'EXIT', 110); text('roof', 'ROOF', 110);
  text('shops', 'SHOPS', 90); text('pay', 'PAY HERE', 64);
  text('walk', 'DRAG UP TO WALK', 70); text('turn', 'SIDEWAYS TO TURN', 70); text('keys', 'OR USE THE ARROW KEYS', 54);
  text('q1', 'HAVE YOU REMEMBERED', 60); text('q2', 'WHERE YOU PARKED?', 60);
  text('noped', 'NO PEDESTRIANS ON RAMP', 54);
  put('arrow', 220, 110, (c, w, h) => {
    c.fillStyle = '#fff'; c.beginPath();
    c.moveTo(4, h * 0.36); c.lineTo(w * 0.6, h * 0.36); c.lineTo(w * 0.6, 4); c.lineTo(w - 4, h / 2);
    c.lineTo(w * 0.6, h - 4); c.lineTo(w * 0.6, h * 0.64); c.lineTo(4, h * 0.64); c.closePath(); c.fill();
  });
})();
const atlasTex = gl.createTexture();
gl.bindTexture(gl.TEXTURE_2D, atlasTex);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlasCv);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

const WHITE = [0.86, 0.86, 0.80], YEL = [0.92, 0.72, 0.08], INK = [0.07, 0.07, 0.07];
// lettering on a wall: n is the way the wall faces (horizontal unit vector)
function wallDecal(m, name, cx, cy, cz, h, nx, nz, col) {
  const A = atlas[name], w = h * A.asp;
  const rx = nz, rz = -nx; // reader's right when facing the wall
  const ox = nx * 0.012, oz = nz * 0.012;
  const p = (sx, sy) => [cx + ox + rx * w / 2 * sx, cy + h / 2 * sy, cz + oz + rz * w / 2 * sx];
  m.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), [nx, 0, nz], col, 6, A.uv);
}
// lettering on the floor, to be read by someone walking in direction (dx, dz)
function floorDecal(m, name, cx, cz, h, dx, dz, col, yAt) {
  const A = atlas[name], w = h * A.asp;
  const rx = -dz, rz = dx;
  const p = (sx, sy) => {
    const X = cx + rx * w / 2 * sx + dx * h / 2 * sy, Z = cz + rz * w / 2 * sx + dz * h / 2 * sy;
    return [X, (yAt ? yAt(X) : 0) + 0.015, Z];
  };
  m.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), [0, 1, 0], col, 6, A.uv);
}

const CONC = [0.56, 0.57, 0.53], CONC2 = [0.42, 0.43, 0.40], PIL = [0.62, 0.62, 0.58];
const RAMP_LEN = 10, RAMP_RISE = 1.6, SLOPE = RAMP_RISE / RAMP_LEN;

function buildLevel(L) {
  const m = new Mesh();
  const roof = L === TOP;
  const wallH = roof ? 1.15 : CEIL;
  const hasE = L < TOP, hasW = true, exit = L === 1;
  m.quad([0, 0, D], [W, 0, D], [W, 0, 0], [0, 0, 0], [0, 1, 0], CONC, 5);
  if (!roof) {
    m.quad([0, CEIL, 0], [W, CEIL, 0], [W, CEIL, D], [0, CEIL, D], [0, -1, 0], CONC2, 0);
    for (const x of PILLAR_X.concat([53])) m.box(x - 0.2, CEIL - 0.38, 0, x + 0.2, CEIL, D, CONC2, 0);
  }
  // outer walls
  m.box(-0.3, 0, -0.3, W + 0.3, wallH, 0, CONC, 0);
  m.box(-0.3, 0, D, W + 0.3, wallH, D + 0.3, CONC, 0);
  const side = (x0, x1, open) => {
    if (open) {
      m.box(x0, 0, 0, x1, wallH, 13, CONC, 0); m.box(x0, 0, 19, x1, wallH, D, CONC, 0);
      if (!roof) m.box(x0, 2.3, 13, x1, wallH, 19, CONC, 0);
    } else m.box(x0, 0, 0, x1, wallH, D, CONC, 0);
  };
  side(-0.3, 0, hasW); side(W, W + 0.3, hasE);
  // the painted band
  const band = (x0, z0, x1, z1) => m.box(x0, 0.95, z0, x1, roof ? 1.15 : 1.4, z1, [1, 1, 1], 4);
  band(0, 0, W, 0.012); band(0, D - 0.012, W, D);
  band(0, 0, 0.012, 13); band(0, 19, 0.012, D);
  if (hasE) { band(W - 0.012, 0, W, 13); band(W - 0.012, 19, W, D); } else band(W - 0.012, 0, W, D);
  // pillars, each with the level on it
  if (!roof) for (const x of PILLAR_X) for (const z of PILLAR_Z) {
    m.box(x - 0.25, 0, z - 0.25, x + 0.25, CEIL, z + 0.25, PIL, 0);
    m.box(x - 0.262, 1.0, z - 0.262, x + 0.262, 1.95, z + 0.262, [1, 1, 1], 4);
    m.box(x - 0.262, 0, z - 0.262, x + 0.262, 0.5, z + 0.262, YEL, 9);
    for (const [nx, nz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) wallDecal(m, 'n' + L, x + nx * 0.262, 1.48, z + nz * 0.262, 0.8, nx, nz, INK);
  }
  // big numerals on the end walls
  for (const z of [6.5, 25.5]) {
    wallDecal(m, 'level', 0, 2.25, z, 0.5, 1, 0, WHITE); wallDecal(m, 'n' + L, 0, 1.2, z, 1.4, 1, 0, WHITE);
    wallDecal(m, 'level', W, 2.25, z, 0.5, -1, 0, WHITE); wallDecal(m, 'n' + L, W, 1.2, z, 1.4, -1, 0, WHITE);
  }
  for (const x of [12, 28, 44]) {
    wallDecal(m, 'n' + L, x, 1.5, 0, 1.1, 0, 1, WHITE); wallDecal(m, 'n' + L, x, 1.5, D, 1.1, 0, -1, WHITE);
  }
  if (roof) {
    wallDecal(m, 'roof', 0, 0.5, 10.5, 0.6, 1, 0, WHITE); wallDecal(m, 'roof', W, 0.5, 16, 0.6, -1, 0, WHITE);
  }
  // ramps
  const tunnel = (dir, rise, name) => {
    const x0 = dir > 0 ? W : 0, x1 = x0 + dir * RAMP_LEN, y1 = rise;
    const top = roof ? 2.3 : CEIL;
    const fl = [[x0, 0, 19], [x1, y1, 19], [x1, y1, 13], [x0, 0, 13]];
    m.quad(fl[0], fl[1], fl[2], fl[3], [0, 1, 0], CONC, 5);
    m.quad([x0, top, 13], [x1, y1 + top, 13], [x1, y1 + top, 19], [x0, top, 19], [0, -1, 0], CONC2, 0);
    m.quad([x0, -2, 13], [x1, -2, 13], [x1, y1 + top, 13], [x0, top, 13], [0, 0, 1], CONC, 0);
    m.quad([x1, -2, 19], [x0, -2, 19], [x0, top, 19], [x1, y1 + top, 19], [0, 0, -1], CONC, 0);
    m.quad([x1, -3, 13], [x1, -3, 19], [x1, 6, 19], [x1, 6, 13], [-dir, 0, 0], [0.01, 0.012, 0.012], 9);
    wallDecal(m, name, x0 - dir * 0.0, 1.7, dir > 0 ? 21.3 : 10.7, 0.62, -dir, 0, YEL);
    floorDecal(m, 'arrow', x0 - dir * 3.2, 16, 1.2, 0, -dir, WHITE);
    wallDecal(m, 'noped', x0 + dir * 4, 1.5 + rise * 0.4, 13, 0.3, 0, 1, YEL);
  };
  if (hasE) tunnel(1, RAMP_RISE, 'up');
  tunnel(-1, exit ? 0 : -RAMP_RISE, exit ? 'exit' : 'down');
  // tubes
  if (!roof) {
    for (const z of [8, 24]) for (let x = 4.5; x < W; x += 6.7) m.box(x - 0.75, CEIL - 0.1, z - 0.05, x + 0.75, CEIL - 0.03, z + 0.05, [1, 1, 1], 7);
    for (const z of [2.6, 16, 29.4]) for (let x = 11.75; x < 48; x += 15) m.box(x - 0.75, CEIL - 0.48, z - 0.05, x + 0.75, CEIL - 0.41, z + 0.05, [1, 1, 1], 7);
    for (const x of [4, 52]) m.box(x - 0.05, CEIL - 0.1, 15.25, x + 0.05, CEIL - 0.03, 16.75, [1, 1, 1], 7);
  } else {
    // lamp standards and the town beyond the parapet
    for (const x of [14, 28, 42]) { m.box(x - 0.07, 0, 15.93, x + 0.07, 5, 16.07, [0.2, 0.2, 0.2], 9); m.box(x - 0.5, 5, 15.8, x + 0.5, 5.12, 16.2, [1, 0.62, 0.25], 2); }
    const r = rng(77);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU + r() * 0.2, dd = 34 + r() * 44;
      const bx = 28 + Math.cos(a) * (dd + 22), bz = 16 + Math.sin(a) * (dd + 8), bw = 5 + r() * 9, bh = -4 + r() * 22;
      m.box(bx - bw, -14, bz - bw, bx + bw, bh, bz + bw, [0.05, 0.05, 0.07], 9);
      for (let j = 0; j < 9; j++) {
        const wy = bh - 1.5 - r() * 10, s = r() < 0.5 ? -1 : 1, t = (r() - 0.5) * 2 * (bw - 1), c = r() < 0.7 ? [1, 0.78, 0.4] : [0.5, 0.7, 1];
        if (wy < -3) continue;
        if (r() < 0.5) m.box(bx + s * (bw + 0.05) - 0.03, wy, bz + t - 0.6, bx + s * (bw + 0.05) + 0.03, wy + 1, bz + t + 0.6, c, 2);
        else m.box(bx + t - 0.6, wy, bz + s * (bw + 0.05) - 0.03, bx + t + 0.6, wy + 1, bz + s * (bw + 0.05) + 0.03, c, 2);
      }
    }
  }
  // traffic arrows
  for (const x of [14, 28, 42]) { floorDecal(m, 'arrow', x, 8, 1.1, 0, 1, WHITE); floorDecal(m, 'arrow', x, 24, 1.1, 0, -1, WHITE); }
  if (L === 1) {
    // where you come in from the shops
    m.box(W - 0.06, 0, 22.9, W, 2.15, 25.1, [0.10, 0.16, 0.36], 9);
    m.box(W - 0.09, 1.0, 23.05, W - 0.05, 1.9, 23.95, [0.7, 0.85, 0.9], 2);
    m.box(W - 0.09, 1.0, 24.05, W - 0.05, 1.9, 24.95, [0.7, 0.85, 0.9], 2);
    wallDecal(m, 'shops', W, 2.42, 24, 0.34, -1, 0, YEL);
    floorDecal(m, 'walk', 47.4, 24, 0.44, -1, 0, YEL);
    floorDecal(m, 'turn', 46.3, 24, 0.44, -1, 0, YEL);
    floorDecal(m, 'keys', 45.3, 24, 0.34, -1, 0, YEL);
    wallDecal(m, 'q1', 52, 1.95, D, 0.36, 0, -1, WHITE); wallDecal(m, 'q2', 52, 1.5, D, 0.36, 0, -1, WHITE);
    // pay station
    m.box(1.2, 0, 21.2, 1.9, 1.7, 22.1, [0.85, 0.66, 0.08], 9);
    m.box(1.9, 1.05, 21.35, 1.93, 1.4, 21.95, [0.5, 0.9, 0.6], 2);
    wallDecal(m, 'pay', 0, 2.1, 21.65, 0.3, 1, 0, YEL);
  }
  return m.done();
}

function buildCar(V) {
  const m = new Mesh();
  const hl = V.L / 2, hw = V.W / 2, T = [1, 1, 1];
  const cabin = (xr, xf, y0, y1, sr, sf) => {
    const hb = hw - 0.07, ht = hw - 0.2, a = xr + sr, b = xf - sf, dy = y1 - y0;
    const nrm = (x, y, z) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
    m.quad([xf, y0, hb], [xf, y0, -hb], [b, y1, -ht], [b, y1, ht], nrm(dy, sf, 0), T, 8);
    m.quad([xr, y0, -hb], [xr, y0, hb], [a, y1, ht], [a, y1, -ht], nrm(-dy, sr, 0), T, 8);
    m.quad([xr, y0, hb], [xf, y0, hb], [b, y1, ht], [a, y1, ht], nrm(0, 0.13, dy), T, 8);
    m.quad([xf, y0, -hb], [xr, y0, -hb], [a, y1, -ht], [b, y1, -ht], nrm(0, 0.13, -dy), T, 8);
    m.box(a - 0.03, y1 - 0.03, -ht - 0.02, b + 0.03, y1 + 0.03, ht + 0.02, T, 1);
    // the posts between the glass
    for (const s of [-1, 1]) {
      const mid = (a + b) / 2 + 0.1;
      m.quad([mid - 0.06, y0, s * (hb + 0.004)], [mid + 0.06, y0, s * (hb + 0.004)], [mid + 0.06, y1, s * (ht + 0.004)], [mid - 0.06, y1, s * (ht + 0.004)], [0, 0, s], T, 1);
      m.box(xf - 0.1, y0, s * hw - 0.02, xf + 0.06, y0 + 0.13, s * (hw + 0.17) + 0.02 * s, T, 1); // mirror
    }
  };
  if (V.van) {
    m.box(-hl, 0.3, -hw, hl - 1.3, V.H, hw, T, 1);
    m.box(hl - 1.3, 0.3, -hw, hl, 1.05, hw, T, 1);
    cabin(hl - 1.3, hl - 0.12, 1.05, V.H - 0.06, 0, 0.6);
  } else {
    m.box(-hl, 0.26, -hw, hl, V.body, hw, T, 1);
    cabin(-hl + V.cabR, hl - V.cabF, V.body, V.H, V.sr, V.sf);
    for (const s of [-1, 1]) for (const hx of [-0.55, 0.45]) m.box(hx, V.body - 0.17, s * hw - 0.012, hx + 0.2, V.body - 0.13, s * hw + 0.012, [0.12, 0.12, 0.12], 9);
  }
  m.box(hl, 0.44, -0.42, hl + 0.012, (V.van ? 0.72 : V.body - 0.22), 0.42, [0.04, 0.04, 0.045], 9);
  const wr = V.wheel, wx = hl - 0.78;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    m.box(sx * wx - wr / 2, 0, sz * hw - (sz > 0 ? 0.2 : -0.0) - 0.01, sx * wx + wr / 2, wr, sz * hw + (sz > 0 ? 0.0 : 0.2) + 0.01, [0.035, 0.035, 0.04], 9);
    m.box(sx * wx - wr * 0.26, wr * 0.24, sz * (hw + 0.012) - 0.004, sx * wx + wr * 0.26, wr * 0.76, sz * (hw + 0.012) + 0.004, [0.4, 0.41, 0.42], 9);
  }
  const ly = V.van ? 0.72 : V.body - 0.22;
  for (const s of [-1, 1]) {
    m.box(hl, ly, s * (hw - 0.34) - 0.2, hl + 0.02, ly + 0.15, s * (hw - 0.34) + 0.2, [1, 0.97, 0.85], 2);
    m.box(-hl - 0.02, ly, s * (hw - 0.3) - 0.2, -hl, ly + 0.15, s * (hw - 0.3) + 0.2, [0.95, 0.05, 0.04], 2);
    m.box(hl - 0.06, ly, s * hw - 0.1 * (s > 0 ? 1 : 0), hl + 0.022, ly + 0.15, s * hw + 0.1 * (s > 0 ? 0 : 1), [1, 0.55, 0.05], 3);
    m.box(-hl - 0.022, ly, s * hw - 0.1 * (s > 0 ? 1 : 0), -hl + 0.06, ly + 0.15, s * hw + 0.1 * (s > 0 ? 0 : 1), [1, 0.55, 0.05], 3);
  }
  m.box(hl, 0.36, -0.26, hl + 0.015, 0.47, 0.26, [0.8, 0.8, 0.78], 9);
  m.box(-hl - 0.015, 0.4, -0.26, -hl, 0.51, 0.26, [0.85, 0.7, 0.1], 9);
  m.box(-hl - 0.04, 0.26, -hw + 0.05, hl + 0.04, 0.4, hw - 0.05, [0.05, 0.05, 0.05], 9);
  m.quad([-hl - 0.12, 0.012, hw + 0.1], [hl + 0.12, 0.012, hw + 0.1], [hl + 0.12, 0.012, -hw - 0.1], [-hl - 0.12, 0.012, -hw - 0.1], [0, 1, 0], [0.012, 0.014, 0.014], 9);
  const out = m.done(); out.ly = ly;
  return out;
}
const levelMesh = [null];
for (let L = 1; L <= TOP; L++) levelMesh.push(buildLevel(L));
const carMesh = VARIANTS.map(buildCar);
const armMesh = (() => { const m = new Mesh(); m.box(0, -0.05, -0.05, 5.6, 0.05, 0.05, [0.92, 0.72, 0.08], 9); for (let i = 0; i < 5; i++) m.box(0.5 + i * 1.1, -0.052, -0.052, 1.0 + i * 1.1, 0.052, 0.052, [0.06, 0.06, 0.06], 9); return m.done(); })();
const postMesh = (() => { const m = new Mesh(); m.box(-0.2, 0, -0.2, 0.2, 1.1, 0.2, [0.92, 0.72, 0.08], 9); return m.done(); })();
const quadBuf = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);

// the lights come on in patches: an 8 by 4 texture, one texel to a patch of ceiling
const ZX = 8, ZZ = 4;
const zoneTex = gl.createTexture();
const zoneVal = new Float32Array(ZX * ZZ), zoneTimer = new Float32Array(ZX * ZZ), zoneDelay = new Float32Array(ZX * ZZ);
const zoneBytes = new Uint8Array(ZX * ZZ);
gl.bindTexture(gl.TEXTURE_2D, zoneTex);
gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, ZX, ZZ, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, zoneBytes);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

// ---------------------------------------------------------------- matrices
function perspective(fovy, asp, near, far) {
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
  return [f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
}
function viewMat(ex, ey, ez, yaw, pitch) {
  const c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const f = [c * cp, sp, s * cp], r = [-s, 0, c];
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const dot = (a) => a[0] * ex + a[1] * ey + a[2] * ez;
  return [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r), -dot(u), dot(f), 1];
}
function mul(a, b) {
  const o = new Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  }
  return o;
}
const IDENT = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const modelY = (x, y, z, yaw) => { const c = Math.cos(yaw), s = Math.sin(yaw); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, x, y, z, 1]; };
// rotation about the x axis then a quarter turn: the barrier arm lying across the exit
const modelArm = (x, y, z, a) => { const c = Math.cos(a), s = Math.sin(a); return [0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, 0, x, y, z, 1].map((v, i) => v) && [0, s, c, 0, 0, c, -s, 0, -1, 0, 0, 0, x, y, z, 1]; };

// ---------------------------------------------------------------- state
const P = { lvl: 1, x: 52.6, z: 24, yaw: Math.PI, y: 0, bob: 0, step: 0 };
let started = false, found = false, tNow = 0, lastT = 0;
let fobPresses = 0, wrongTries = 0, passes = 0, nearMine = false, fobTimer = 0;
const walked = [1];
const lastSeen = [0, 0, 0, 0, 0, 0];
let nextDeparture = 14;
let armAngle = 0, armWant = 0;
const input = { fwd: 0, turn: 0, kf: 0, kt: 0, pid: null, ox: 0, oy: 0 };
const keys = {};
const BATTERY = 22;
const fobRange = () => Math.max(7, 34 - fobPresses * 1.25);

function rampY(x, L) {
  if (x > W) return L < TOP ? (x - W) * SLOPE : 0;
  if (x < 0) return L > 1 ? x * SLOPE : 0;
  return 0;
}
const carHalf = (c) => { const V = VARIANTS[c.v]; return [V.W / 2 + 0.16, V.L / 2 + 0.16]; };

function collide() {
  const R = 0.36, L = P.lvl;
  const inMouth = P.z > 13 + R && P.z < 19 - R;
  // outer walls, with the ramp mouths
  let minX = R, maxX = W - R;
  if (inMouth) { minX = L === 1 ? -1.6 : -RAMP_LEN - 1; if (L < TOP) maxX = W + RAMP_LEN + 1; }
  if (P.x < 0 || P.x > W) P.z = clamp(P.z, 13 + R, 19 - R);
  P.x = clamp(P.x, minX, maxX); P.z = clamp(P.z, R, D - R);
  const push = (cx, cz, hx, hz) => {
    const dx = P.x - cx, dz = P.z - cz;
    const px = clamp(dx, -hx, hx), pz = clamp(dz, -hz, hz);
    let ex = dx - px, ez = dz - pz;
    const d2 = ex * ex + ez * ez;
    if (d2 >= R * R) return;
    if (d2 < 1e-6) { // inside: leave by the nearest face
      const ox = hx + R - Math.abs(dx), oz = hz + R - Math.abs(dz);
      if (ox < oz) P.x += Math.sign(dx || 1) * ox; else P.z += Math.sign(dz || 1) * oz;
      return;
    }
    const d = Math.sqrt(d2); P.x += ex / d * (R - d); P.z += ez / d * (R - d);
  };
  if (L !== TOP) for (const x of PILLAR_X) for (const z of PILLAR_Z) push(x, z, 0.26, 0.26);
  else for (const x of [14, 28, 42]) push(x, 16, 0.08, 0.08);
  if (L === 1) push(1.55, 21.65, 0.36, 0.46);
  for (const c of world.lists[L]) {
    if (c.state === 'gone' || c.state === 'leaving') continue;
    const h = carHalf(c); push(c.x, c.z, h[0], h[1]);
  }
}
function nearestCar() {
  let best = null, bd = 0.75;
  for (const c of world.lists[P.lvl]) {
    if (c.state !== 'parked' && c.state !== 'alarm' && c.state !== 'chirp') continue;
    const h = carHalf(c);
    const ex = Math.abs(P.x - c.x) - h[0], ez = Math.abs(P.z - c.z) - h[1];
    const d = Math.hypot(Math.max(ex, 0), Math.max(ez, 0));
    if (d < bd) { bd = d; best = c; }
  }
  return best;
}

// ---------------------------------------------------------------- sound
let ac = null, master = null, wet = null;
const voices = [];
function audioStart() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ac = new AC();
  master = ac.createGain(); master.gain.value = 0.0; master.connect(ac.destination);
  master.gain.linearRampToValueAtTime(0.9, ac.currentTime + 1.5);
  // a long concrete room
  const len = Math.floor(ac.sampleRate * 2.6), ir = ac.createBuffer(2, len, ac.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch); let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len; lp += ((Math.random() * 2 - 1) - lp) * (0.5 - 0.42 * t);
      d[i] = lp * Math.pow(1 - t, 2.4) * (i < 400 ? i / 400 : 1);
    }
  }
  const conv = ac.createConvolver(); conv.buffer = ir;
  wet = ac.createGain(); wet.gain.value = 0.55; wet.connect(conv); conv.connect(master);
  // ventilation and ballast hum
  const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), nd = nb.getChannelData(0);
  let b = 0; for (let i = 0; i < nd.length; i++) { b = b * 0.985 + (Math.random() * 2 - 1) * 0.06; nd[i] = b; }
  const ns = ac.createBufferSource(); ns.buffer = nb; ns.loop = true;
  const nf = ac.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = 260;
  const ng = ac.createGain(); ng.gain.value = 0.5; ns.connect(nf); nf.connect(ng); ng.connect(master); ns.start();
  const hum = ac.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 100;
  const hf = ac.createBiquadFilter(); hf.type = 'bandpass'; hf.frequency.value = 200; hf.Q.value = 3;
  const hg = ac.createGain(); hg.gain.value = 0.012; hum.connect(hf); hf.connect(hg); hg.connect(master); hum.start();
  audio.hum = hg; audio.vent = ng;
}
const audio = {};
// a sound with a place in the building: its loudness, side and muffling follow the listener
function voice(pos, lvl, life, loud) {
  const g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(), f = ac.createBiquadFilter();
  f.type = 'lowpass'; g.gain.value = 0; f.connect(p); p.connect(g); g.connect(master); g.connect(wet);
  const v = { pos, lvl, g, p, f, until: ac.currentTime + life, loud: loud || 1 };
  voices.push(v); placeVoice(v, true);
  return v;
}
function placeVoice(v, now) {
  const dx = v.pos.x - P.x, dz = v.pos.z - P.z, d = Math.hypot(dx, dz);
  let gain, pan, cut;
  const dl = Math.abs(v.lvl - P.lvl);
  if (dl === 0) {
    gain = 1 / (1 + d * d / 70); pan = Math.sin(Math.atan2(dz, dx) - P.yaw) * Math.min(1, d / 1.5) * 0.92; cut = Math.max(1400, 11000 - d * 190);
  } else if (dl === 1) { gain = 0.16 / (1 + d * d / 260); pan = 0; cut = 380; } else { gain = 0; pan = 0; cut = 300; }
  gain *= v.loud;
  const t = ac.currentTime, k = now ? 0.001 : 0.08;
  v.g.gain.setTargetAtTime(gain, t, k); v.f.frequency.setTargetAtTime(cut, t, k);
  if (v.p.pan) v.p.pan.setTargetAtTime(pan, t, k);
}
function beep(v, freq, at, dur, type, vol) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type || 'square'; o.frequency.value = freq;
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol || 0.2, at + 0.004);
  g.gain.setValueAtTime(vol || 0.2, at + dur - 0.01); g.gain.linearRampToValueAtTime(0, at + dur);
  o.connect(g); g.connect(v.f); o.start(at); o.stop(at + dur + 0.02);
  return o;
}
function noiseBurst(dest, at, dur, freq, q, vol, type) {
  const n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
  const s = ac.createBufferSource(); s.buffer = b;
  const f = ac.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const g = ac.createGain(); g.gain.value = vol; s.connect(f); f.connect(g); g.connect(dest); s.start(at);
}
function sndChirp(car, kind) {
  if (!ac) return;
  const v = voice(car, car.lvl, 1.2, 1), t = ac.currentTime + 0.02;
  if (kind === 'mine') { beep(v, 2960, t, 0.07); beep(v, 2960, t + 0.16, 0.07); }
  else if (kind === 'unlock') { beep(v, 2960, t, 0.05); noiseBurst(v.f, t + 0.05, 0.09, 300, 1, 1.2, 'lowpass'); }
  else { const f = 1900 + (car.bay * 137 % 900); beep(v, f, t, 0.1); if (car.bay % 2) beep(v, f * 1.25, t + 0.2, 0.1); }
}
function sndAlarm(car) {
  if (!ac) return;
  const v = voice(car, car.lvl, 5.2, 1.5), t = ac.currentTime + 0.05;
  for (let i = 0; i < 12; i++) beep(v, i % 2 ? 1250 : 940, t + i * 0.42, 0.36, 'square', 0.16);
}
function sndHorn(car) {
  if (!ac) return;
  const v = voice(car, car.lvl, 0.8, 1.4), t = ac.currentTime + 0.02;
  beep(v, 415, t, 0.32, 'sawtooth', 0.16); beep(v, 494, t, 0.32, 'sawtooth', 0.14);
}
function sndEngine(car) {
  if (!ac) return null;
  const v = voice(car, car.lvl, 60, 1.1);
  const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
  o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = 46; o2.frequency.value = 69.4;
  lp.type = 'lowpass'; lp.frequency.value = 330; g.gain.value = 0;
  g.gain.linearRampToValueAtTime(0.26, ac.currentTime + 0.5);
  o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(v.f); o.start(); o2.start();
  noiseBurst(v.f, ac.currentTime, 0.5, 700, 2, 0.5);
  v.eng = { o, o2, g };
  return v;
}
function stopEngine(v) {
  if (!v || !v.eng) return;
  const t = ac.currentTime; v.eng.g.gain.setTargetAtTime(0, t, 0.3); v.eng.o.stop(t + 1.5); v.eng.o2.stop(t + 1.5); v.until = t + 1.6;
}
function sndStep() {
  if (!ac) return;
  const t = ac.currentTime, g = ac.createGain(); g.gain.value = 1; g.connect(master); g.connect(wet);
  noiseBurst(g, t, 0.07, P.x < 0 || P.x > W ? 520 : 760 + Math.random() * 200, 1.4, 0.16 + Math.random() * 0.05);
  noiseBurst(g, t, 0.05, 150, 1, 0.22, 'lowpass');
}
function sndClick() { if (ac) noiseBurst(master, ac.currentTime, 0.03, 2400, 3, 0.25); }
function sndThunk() {
  if (!ac) return;
  const g = ac.createGain(); g.gain.value = 1; g.connect(master); g.connect(wet);
  noiseBurst(g, ac.currentTime, 0.16, 160, 0.8, 1.6, 'lowpass');
}
function sndFar() {
  // somebody else's tyres on painted concrete, a long way off
  if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + 0.05;
  o.type = 'sawtooth'; o.frequency.setValueAtTime(1300 + Math.random() * 500, t); o.frequency.linearRampToValueAtTime(900, t + 0.8);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.14, t + 0.15); g.gain.linearRampToValueAtTime(0, t + 0.9);
  o.connect(g); g.connect(wet); o.start(t); o.stop(t + 1);
}
let nextFar = 20;

// ---------------------------------------------------------------- drawing
let cw = 2, ch = 2, proj = IDENT;
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  let w = Math.max(2, Math.floor(innerWidth * dpr)), h = Math.max(2, Math.floor(innerHeight * dpr));
  const big = Math.max(w, h); if (big > 1700) { w = Math.floor(w * 1700 / big); h = Math.floor(h * 1700 / big); }
  cv.width = cw = w; cv.height = ch = h;
  const asp = w / h;
  proj = perspective(asp > 1 ? 1.12 : 1.5, asp, 0.08, 220);
}
addEventListener('resize', resize); resize();

function bindMesh(m) {
  gl.bindBuffer(gl.ARRAY_BUFFER, m.buf);
  const B = STRIDE * 4;
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, B, 0);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, B, 12);
  gl.vertexAttribPointer(2, 3, gl.FLOAT, false, B, 24);
  gl.vertexAttribPointer(3, 2, gl.FLOAT, false, B, 36);
  gl.vertexAttribPointer(4, 1, gl.FLOAT, false, B, 44);
}
const plPos = new Float32Array(12), plCol = new Float32Array(12);
const glows = [];

function drawScene(cam, L, cars, allOn, vx, vy, vw, vh, P4, mem) {
  const roof = L === TOP;
  const fog = roof ? [0.045, 0.035, 0.075] : [0.010, 0.018, 0.016];
  gl.viewport(vx, vy, vw, vh);
  gl.enable(gl.SCISSOR_TEST); gl.scissor(vx, vy, vw, vh);
  gl.clearColor(Math.pow(fog[0], 0.72), Math.pow(fog[1], 0.72), Math.pow(fog[2], 0.72), 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.disable(gl.SCISSOR_TEST);
  gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true);
  const VP = mul(P4, viewMat(cam.x, cam.y, cam.z, cam.yaw, cam.pitch || 0));
  gl.useProgram(main.p);
  for (let i = 0; i < 5; i++) gl.enableVertexAttribArray(i);
  const u = main.u;
  gl.uniformMatrix4fv(u.uVP, false, VP);
  gl.uniform3f(u.uCam, cam.x, cam.y, cam.z);
  gl.uniform3fv(u.uLevelCol, mem ? [0.5, 0.5, 0.5] : LEVEL_COL[L]);
  gl.uniform1f(u.uMem, mem ? 1 : 0);
  gl.uniform3fv(u.uTube, roof ? [1.0, 0.60, 0.30] : [0.84, 1.02, 0.88]);
  gl.uniform3fv(u.uFog, fog);
  gl.uniform1f(u.uFogD, roof ? 0.007 : 0.021);
  gl.uniform1f(u.uAllOn, allOn);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlasTex); gl.uniform1i(u.uAtlas, 0);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, zoneTex); gl.uniform1i(u.uZone, 1);
  // lamps that light the concrete
  plPos.fill(0); plCol.fill(0); glows.length = 0;
  let nl = 0;
  const addLight = (x, y, z, r, g, b) => { if (nl < 4) { plPos.set([x, y, z], nl * 3); plCol.set([r, g, b], nl * 3); nl++; } };
  for (const c of cars) {
    if (c.state === 'gone') continue;
    const V = VARIANTS[c.v], hl = V.L / 2, hw = V.W / 2, ly = carMesh[c.v].ly + 0.07 + c.y;
    const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
    const at = (lx, lz) => [c.x + lx * cs - lz * sn, ly, c.z + lx * sn + lz * cs];
    if (c.ind > 0.5) {
      addLight(c.x, 1.7 + c.y, c.z, 2.2, 1.0, 0.08);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) glows.push([at(sx * (hl + 0.05), sz * hw), 1.1, [1, 0.5, 0.05]]);
    }
    if (c.lamp > 0.05) {
      const f = at(hl + 3.2, 0); addLight(f[0], 0.7 + c.y, f[2], 2.4 * c.lamp, 2.3 * c.lamp, 1.9 * c.lamp);
      for (const sz of [-1, 1]) { glows.push([at(hl + 0.06, sz * (hw - 0.34)), 1.5 * c.lamp, [1, 0.95, 0.8]]); glows.push([at(-hl - 0.06, sz * (hw - 0.3)), 0.6 * c.lamp, [0.9, 0.05, 0.03]]); }
    }
  }
  gl.uniform3fv(u.uPLp, plPos); gl.uniform3fv(u.uPLc, plCol);
  // the level
  gl.uniformMatrix4fv(u.uM, false, IDENT);
  gl.uniform3f(u.uTint, 1, 1, 1); gl.uniform1f(u.uLamp, 1); gl.uniform1f(u.uInd, 0);
  bindMesh(levelMesh[L]); gl.drawArrays(gl.TRIANGLES, 0, levelMesh[L].n);
  if (L === 1) {
    bindMesh(postMesh); gl.uniformMatrix4fv(u.uM, false, modelY(-2.2, 0, 13.3, 0)); gl.drawArrays(gl.TRIANGLES, 0, postMesh.n);
    bindMesh(armMesh); gl.uniformMatrix4fv(u.uM, false, modelArm(-2.2, 1.0, 13.3, armAngle)); gl.drawArrays(gl.TRIANGLES, 0, armMesh.n);
  }
  // the cars
  let bound = -1;
  for (const c of cars) {
    if (c.state === 'gone') continue;
    if (bound !== c.v) { bindMesh(carMesh[c.v]); bound = c.v; }
    gl.uniformMatrix4fv(u.uM, false, modelY(c.x, c.y, c.z, c.yaw));
    gl.uniform3fv(u.uTint, c.col); gl.uniform1f(u.uLamp, c.lamp); gl.uniform1f(u.uInd, c.ind);
    gl.drawArrays(gl.TRIANGLES, 0, carMesh[c.v].n);
  }
  // halos
  if (glows.length) {
    gl.useProgram(glow.p);
    for (let i = 1; i < 5; i++) gl.disableVertexAttribArray(i);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    gl.uniformMatrix4fv(glow.u.uVP, false, VP);
    gl.uniform3f(glow.u.uR, -Math.sin(cam.yaw), 0, Math.cos(cam.yaw));
    for (const g of glows) {
      gl.uniform3fv(glow.u.uCtr, g[0]); gl.uniform1f(glow.u.uS, g[1]); gl.uniform3fv(glow.u.uCol, g[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    gl.depthMask(true); gl.disable(gl.BLEND);
  }
}

// ---------------------------------------------------------------- what you remember
// One picture for today and one for each of the last two times, in no particular order.
function memoryPicture(seed, into) {
  const w = seed === store.cur.seed ? world : buildWorld(seed);
  const car = w.mine, R = ROWS[car.row];
  const side = (seed % 2) ? 1 : -1;
  const cam = { x: clamp(car.x + side * 3.4, 2, W - 2), y: 1.55, z: R.aisle + (R.aisle > R.z ? 1.2 : -1.2), yaw: 0 };
  cam.yaw = Math.atan2(car.z - cam.z, car.x - cam.x);
  const mw = 240, mh = 160;
  drawScene(cam, car.lvl, w.lists[car.lvl], 1, 0, 0, mw, mh, perspective(0.95, mw / mh, 0.1, 200), true);
  const c = document.createElement('canvas'); c.width = mw; c.height = mh;
  c.getContext('2d').drawImage(cv, 0, cv.height - mh, mw, mh, 0, 0, mw, mh);
  const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'A blurred memory of a parked car'); b.appendChild(c);
  into.push(b);
}
(() => {
  const saved = [cv.width, cv.height];
  cv.width = Math.max(cv.width, 240); cv.height = Math.max(cv.height, 160);
  const pics = [];
  memoryPicture(store.cur.seed, pics);
  // you have parked here before; of course you have
  const others = store.past.slice(-2).map((s) => s.seed);
  for (let i = 0; others.length < 2; i++) others.push((store.cur.seed * (13 + i * 4) + 101 + i) % 999999937 + 1);
  for (const s of others) memoryPicture(s, pics);
  const r = rng(store.cur.seed + 3);
  pics.sort(() => r() - 0.5).forEach((b) => memEl.appendChild(b));
  cv.width = saved[0]; cv.height = saved[1];
})();
memEl.addEventListener('click', () => { if (started) memEl.classList.toggle('big'); else begin(); });

// ---------------------------------------------------------------- the ticket
const GRACE = 200; // seconds to get out after paying
const SHOPPING = (1 * 60 + 56) * 60 + 30; // you were in the shops for a while
const pad = (n) => String(n).padStart(2, '0');
function fee(sec) {
  const h = sec / 3600;
  if (h <= 2) return 3.2; if (h <= 3) return 5.5; if (h <= 4) return 7; if (h <= 24) return 14;
  return 14 * Math.ceil(h / 24);
}
let lastFee = 0;
function ticket() {
  const t0 = store.cur.t0 || Date.now();
  const stay = SHOPPING + (found ? foundAt - t0 : Date.now() - t0) / 1000;
  const inAt = new Date(t0 - SHOPPING * 1000);
  $('tno').textContent = 'TICKET ' + String(store.cur.seed % 100000).padStart(5, '0');
  $('tin').textContent = pad(inAt.getHours()) + ':' + pad(inAt.getMinutes());
  const h = Math.floor(stay / 3600), m = Math.floor(stay / 60) % 60, s = Math.floor(stay) % 60;
  $('tstay').textContent = h + ':' + pad(m) + ':' + pad(s);
  let f = fee(stay);
  const c = store.cur, note = $('tnote');
  if (c && c.paidAt) {
    const left = GRACE - (Date.now() - c.paidAt) / 1000;
    if (left > 0 || found) {
      $('tpay').textContent = 'PAID'; $('tpay').classList.remove('up');
      const by = new Date(c.paidAt + GRACE * 1000);
      note.textContent = 'EXIT BY ' + pad(by.getHours()) + ':' + pad(by.getMinutes()) + ':' + pad(by.getSeconds());
      lastFee = 0;
      return { stay, f: c.paidAmt };
    }
    f = Math.max(1.5, f - c.paidAmt);
    note.textContent = 'PAYMENT EXPIRED. EXCESS DUE';
    if (!c.lapsed) { c.lapsed = true; save(); $('tpay').classList.add('up'); if (started) sndClick(); say('Your payment has run out. There is an excess to pay.'); }
  } else note.textContent = '';
  $('tpay').textContent = '\u00a3' + f.toFixed(2);
  if (lastFee && f > lastFee) { $('tpay').classList.add('up'); if (started) sndClick(); }
  lastFee = f;
  return { stay, f };
}
let foundAt = 0;
ticket(); setInterval(() => { if (!found) ticket(); }, 1000);

// ---------------------------------------------------------------- doing things
function say(s) { sayEl.textContent = s; }
function begin() {
  if (started) return;
  started = true;
  if (!store.cur.t0) { store.cur.t0 = Date.now(); save(); }
  audioStart();
  document.body.classList.remove('pre');
  fadeEl.classList.add('slow');
  setTimeout(() => fadeEl.classList.remove('slow'), 1600);
  say('You are on level 1 of a car park, by the door from the shops. Your car is somewhere in the building.');
}
function pressFob() {
  if (found) return;
  if (!started) { begin(); }
  audioStart();
  fobPresses++;
  const dead = fobPresses > BATTERY;
  fobEl.classList.add('on'); fobEl.classList.toggle('weak', fobPresses > BATTERY * 0.6);
  setTimeout(() => fobEl.classList.remove('on'), dead ? 60 : 260);
  sndClick();
  if (dead) { say('The fob does nothing. The battery has gone.'); return; }
  const d = Math.hypot(myCar.x - P.x, myCar.z - P.z), dl = Math.abs(myCar.lvl - P.lvl), range = fobRange();
  if ((dl === 0 && d < range) || (dl === 1 && d < range * 0.7)) {
    fobTimer = 1.4; sndChirp(myCar, 'mine');
    say(dl === 0 ? 'Your car answers, somewhere on this level.' : 'Something answers, muffled, through the concrete.');
  } else say('Nothing answers.');
}
function tryDoor() {
  const c = nearestCar();
  if (!c || found) return;
  audioStart();
  if (c.mine) { finish(); return; }
  if (c.state === 'alarm') return;
  wrongTries++; c.state = 'alarm'; c.t = 0; sndThunk(); sndAlarm(c);
  say('That is not your car. Its alarm is going off.');
}
function nearMachine() { return P.lvl === 1 && Math.hypot(P.x - 1.75, P.z - 21.65) < 1.6; }
function pay() {
  const c = store.cur; if (!c || found) return;
  audioStart();
  if (c.paidAt && Date.now() - c.paidAt < GRACE * 1000) { sndClick(); return; }
  const { f } = ticket();
  c.paidAmt = (c.paidAmt && c.lapsed ? c.paidAmt : 0) + f; c.paidAt = Date.now(); c.lapsed = false; c.paidTimes = (c.paidTimes || 0) + 1; save();
  if (ac) { sndThunk(); const g = ac.createGain(); g.gain.value = 0.5; g.connect(master); for (let i = 0; i < 9; i++) noiseBurst(g, ac.currentTime + 0.35 + i * 0.07, 0.05, 1900, 5, 0.5); }
  ticket();
  say('Paid. You have a little over three minutes to drive out.');
}
function finish() {
  found = true; foundAt = Date.now();
  sndChirp(myCar, 'unlock'); fobTimer = 0.5; myCar.lamp = 1;
  input.fwd = input.turn = 0; stickEl.style.display = 'none';
  const { stay, f } = ticket();
  const R = $('report');
  const row = (a, b) => { const p = document.createElement('p'), s = document.createElement('span'), e = document.createElement('em'); s.textContent = a; e.textContent = b; p.append(s, e); R.appendChild(p); };
  row('FOUND ON', myCar.lvl === TOP ? 'LEVEL 5, THE ROOF' : 'LEVEL ' + myCar.lvl);
  row('LEVELS WALKED', walked.join(' '));
  row('FOB PRESSED', fobPresses + (fobPresses === 1 ? ' TIME' : ' TIMES') + (fobPresses > BATTERY ? ', FLAT' : ''));
  row('OTHER PEOPLE\u2019S CARS TRIED', String(wrongTries));
  row('WALKED PAST IT', passes + (passes === 1 ? ' TIME' : ' TIMES'));
  const pc = store.cur;
  row('PAID', !pc.paidAt ? 'NO. THE MACHINE IS ON LEVEL 1' : (foundAt - pc.paidAt > GRACE * 1000 ? 'YES, AND IT RAN OUT' : pc.paidTimes > 1 ? 'YES, ' + pc.paidTimes + ' TIMES' : 'YES, WITH TIME TO SPARE'));
  const last = store.past[store.past.length - 1];
  const note = document.createElement('p'); note.className = 'note';
  note.textContent = last
    ? (last.level === myCar.lvl ? 'SAME LEVEL AS LAST TIME. YOU STILL LOOKED EVERYWHERE ELSE.' : 'LAST TIME IT WAS LEVEL ' + last.level + '. THAT IS THE ONE YOU REMEMBERED.')
    : 'OF THE THREE PLACES YOU REMEMBERED, ONE WAS TODAY. NEXT TIME THIS ONE WILL BE IN THERE TOO.';
  R.appendChild(note);
  store.past.push({ seed: store.cur.seed, level: myCar.lvl }); if (store.past.length > 6) store.past.shift();
  store.n++; store.cur = null; save();
  say('It is your car. You found it on level ' + myCar.lvl + '.');
  setTimeout(() => { fadeEl.classList.add('slow'); fadeEl.style.opacity = 0.86; sndThunk(); }, 1300);
  setTimeout(() => { document.body.classList.add('done'); tryEl.classList.remove('show'); $('again').focus({ preventScroll: true }); }, 2500);
}
$('again').addEventListener('click', () => location.reload());
fobEl.addEventListener('click', pressFob);
tryEl.addEventListener('click', () => { if (tryEl.dataset.m === 'pay') pay(); else tryDoor(); });

// walking: a thumb-stick wherever the finger lands; up to walk, sideways to turn
cv.addEventListener('pointerdown', (e) => {
  if (!started) { begin(); return; }
  if (found || input.pid !== null) return;
  input.pid = e.pointerId; input.ox = e.clientX; input.oy = e.clientY;
  try { cv.setPointerCapture(e.pointerId); } catch (err) { /* fine */ }
  stickEl.style.display = 'block'; stickEl.style.left = e.clientX + 'px'; stickEl.style.top = e.clientY + 'px';
  stickEl.firstChild.style.transform = '';
  memEl.classList.remove('big');
  e.preventDefault();
});
cv.addEventListener('pointermove', (e) => {
  if (e.pointerId !== input.pid) return;
  const dx = e.clientX - input.ox, dy = e.clientY - input.oy;
  const dead = (v, z) => Math.abs(v) < z ? 0 : (v - Math.sign(v) * z);
  input.turn = clamp(dead(dx, 8) / 64, -1, 1);
  input.fwd = clamp(-dead(dy, 10) / 52, -0.6, 1);
  const m = Math.hypot(dx, dy), k = m > 50 ? 50 / m : 1;
  stickEl.firstChild.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
});
const release = (e) => {
  if (e.pointerId !== input.pid) return;
  input.pid = null; input.turn = input.fwd = 0; stickEl.style.display = 'none';
};
cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release);
cv.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) {
    keys[k] = true; e.preventDefault(); if (!started) begin();
  } else if (k === 'f' || (k === ' ' && document.activeElement === document.body)) { e.preventDefault(); if (!e.repeat) pressFob(); }
  else if (k === 'e') { if (!e.repeat) { if (!nearestCar() && nearMachine()) pay(); else tryDoor(); } }
  else if (k === 'm') { if (started) memEl.classList.toggle('big'); }
});
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

// ---------------------------------------------------------------- other people leaving
function departurePath(c) {
  const R = ROWS[c.row], pts = [[c.x, c.z], [c.x, R.aisle]];
  if (R.aisle === 24) pts.push([52, 24], [52, 8]);
  pts.push([4, 8], [4, 16], [-RAMP_LEN - 2, 16]);
  return pts;
}
function startDeparture(L) {
  const cands = world.lists[L].filter((c) => c.state === 'parked' && !c.mine && Math.hypot(c.x - P.x, c.z - P.z) > 7);
  if (cands.length < 9) return;
  const c = cands[Math.floor(Math.random() * cands.length)];
  c.state = 'chirp'; c.t = 0; sndChirp(c, 'other');
}
function thinOut(L, n) {
  for (let i = 0; i < n; i++) {
    const cands = world.lists[L].filter((c) => c.state === 'parked' && !c.mine);
    if (cands.length < 14) return;
    cands[Math.floor(Math.random() * cands.length)].state = 'gone';
  }
}
function updateCars(dt) {
  armWant = 0;
  for (const c of world.lists[P.lvl]) {
    if (c.mine) { c.ind = fobTimer > 0 && (fobTimer % 0.7) > 0.35 ? 1 : 0; continue; }
    if (c.state === 'alarm') {
      c.t += dt; c.ind = (c.t % 0.84) < 0.42 ? 1 : 0;
      if (c.t > 5.1) { c.state = 'parked'; c.ind = 0; }
    } else if (c.state === 'chirp') {
      c.t += dt; c.ind = c.t < 1.1 && (c.t % 0.55) < 0.28 ? 1 : 0;
      if (c.t > 3.2) { c.state = 'leaving'; c.path = departurePath(c); c.seg = 0; c.speed = 0; c.lamp = 1; c.ind = 0; c.honked = 0; c.voice = sndEngine(c); }
    } else if (c.state === 'leaving') {
      const tgt = c.path[c.seg + 1];
      let dx = tgt[0] - c.x, dz = tgt[1] - c.z; const d = Math.hypot(dx, dz) || 1e-6; dx /= d; dz /= d;
      // wait for whoever is standing in the road
      const px = P.x - c.x, pz = P.z - c.z, pd = Math.hypot(px, pz);
      const blocked = pd < 5 && (px * dx + pz * dz) / (pd || 1) > 0.45;
      const want = blocked ? 0 : (c.seg === 0 ? 1.6 : Math.min(5.2, 1.4 + d * 0.9));
      c.speed += clamp(want - c.speed, -9 * dt, 2.4 * dt);
      if (blocked && c.speed < 0.1) { c.honked += dt; if (c.honked > 1.6) { sndHorn(c); c.honked = -3; } }
      const stepD = Math.min(d, c.speed * dt);
      c.x += dx * stepD; c.z += dz * stepD; c.y = rampY(c.x, P.lvl);
      if (c.seg > 0 || d < 2.2) {
        const want2 = Math.atan2(dz, dx); let da = want2 - c.yaw; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
        if (c.seg === 0 && Math.abs(da) > 2.0) da = 0; // reversing out
        c.yaw += clamp(da, -1.9 * dt * Math.max(0.3, c.speed / 2), 1.9 * dt * Math.max(0.3, c.speed / 2));
      }
      if (d - stepD < 0.05) c.seg++;
      if (c.voice && c.voice.eng) { c.voice.eng.o.frequency.value = 40 + c.speed * 9; c.voice.eng.o2.frequency.value = 60 + c.speed * 13.5; }
      if (P.lvl === 1 && c.x < 9 && c.seg >= c.path.length - 3) armWant = 1;
      // the lights come on for cars too
      wake(c.x, c.z, 9);
      if (c.seg >= c.path.length - 1) { c.state = 'gone'; stopEngine(c.voice); }
    }
  }
  armAngle += clamp(armWant * 1.35 - armAngle, -1.6 * dt, 1.6 * dt);
  nextDeparture -= dt;
  if (nextDeparture < 0 && started && !found) { nextDeparture = 16 + Math.random() * 26; startDeparture(P.lvl); }
}
function leaveLevel(L) {
  for (const c of world.lists[L]) {
    if (c.state === 'leaving' || c.state === 'chirp') { c.state = 'gone'; stopEngine(c.voice); }
    if (c.state === 'alarm') { c.state = 'parked'; c.ind = 0; }
  }
  lastSeen[L] = tNow;
}
function enterLevel(L) {
  thinOut(L, Math.min(6, Math.floor((tNow - lastSeen[L]) / 40)));
  const roof = L === TOP;
  for (let i = 0; i < ZX * ZZ; i++) { zoneVal[i] = roof ? 0.42 : 0.06; zoneTimer[i] = 0; }
  walked.push(L); if (walked.length > 14) walked.splice(1, 1);
  nearMine = false;
  nextDeparture = Math.min(nextDeparture, 6 + Math.random() * 8);
  say(L === TOP ? 'Level 5. The roof.' : 'Level ' + L + '.');
}

function wake(x, z, r) {
  for (let j = 0; j < ZZ; j++) for (let i = 0; i < ZX; i++) {
    const cx = (i + 0.5) * W / ZX, cz = (j + 0.5) * D / ZZ, k = j * ZX + i;
    if (Math.hypot(cx - x, cz - z) < r) { if (zoneTimer[k] <= 0 && zoneVal[k] < 0.3) zoneDelay[k] = Math.random() * 0.5; zoneTimer[k] = 7 + (k % 3); }
  }
}
function updateZones(dt) {
  if (P.lvl === TOP) { for (let i = 0; i < ZX * ZZ; i++) zoneBytes[i] = 107; }
  else {
    wake(P.x, P.z, 12.5);
    for (let i = 0; i < ZX * ZZ; i++) {
      if (zoneDelay[i] > 0) { zoneDelay[i] -= dt; continue; }
      zoneTimer[i] -= dt;
      const want = zoneTimer[i] > 0 ? 1 : 0.06;
      zoneVal[i] += (want - zoneVal[i]) * Math.min(1, dt * (want > zoneVal[i] ? 5 : 0.9));
      zoneBytes[i] = Math.round(clamp(zoneVal[i], 0, 1) * 255);
    }
  }
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, zoneTex);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ZX, ZZ, gl.LUMINANCE, gl.UNSIGNED_BYTE, zoneBytes);
}

// ---------------------------------------------------------------- the loop
function frame(ms) {
  requestAnimationFrame(frame);
  const t = ms / 1000; let dt = Math.min(0.05, t - lastT || 0.016); lastT = t;
  if (document.hidden) return;
  tNow += dt;
  if (started && !found) {
    const kf = (keys.arrowup || keys.w ? 1 : 0) - (keys.arrowdown || keys.s ? 0.6 : 0);
    const kt = (keys.arrowright || keys.d ? 1 : 0) - (keys.arrowleft || keys.a ? 1 : 0);
    input.kf += (kf - input.kf) * Math.min(1, dt * 9); input.kt += (kt - input.kt) * Math.min(1, dt * 9);
    const fwd = clamp(input.fwd + input.kf, -0.6, 1), turn = clamp(input.turn + input.kt, -1, 1);
    P.yaw += turn * 2.1 * dt;
    const sp = fwd * 3.5, ox = P.x, oz = P.z;
    P.x += Math.cos(P.yaw) * sp * dt; P.z += Math.sin(P.yaw) * sp * dt;
    collide();
    const moved = Math.hypot(P.x - ox, P.z - oz);
    P.step += moved;
    if (P.step > 0.78) { P.step = 0; sndStep(); }
    P.bob += moved * 4.0;
    // up and down the ramps
    if (P.x > W + RAMP_LEN - 0.4 && P.lvl < TOP) { leaveLevel(P.lvl); P.lvl++; P.x = -RAMP_LEN + 0.8; enterLevel(P.lvl); }
    else if (P.x < -RAMP_LEN + 0.4 && P.lvl > 1) { leaveLevel(P.lvl); P.lvl--; P.x = W + RAMP_LEN - 0.8; enterLevel(P.lvl); }
    // walking past it
    if (P.lvl === myCar.lvl) {
      const d = Math.hypot(myCar.x - P.x, myCar.z - P.z);
      if (!nearMine && d < 8) nearMine = true;
      else if (nearMine && d > 15) { nearMine = false; passes++; }
    }
    const nc = nearestCar();
    const pm = !nc && nearMachine();
    if (tryEl.dataset.m !== (pm ? 'pay' : 'try')) { tryEl.dataset.m = pm ? 'pay' : 'try'; tryEl.textContent = pm ? 'PAY' : 'TRY THE DOOR'; }
    tryEl.classList.toggle('show', !!nc || pm);
    nextFar -= dt; if (nextFar < 0) { nextFar = 14 + Math.random() * 30; sndFar(); }
  }
  if (fobTimer > 0) fobTimer -= dt;
  updateCars(dt);
  updateZones(dt);
  P.y = rampY(P.x, P.lvl);
  if (ac) {
    for (let i = voices.length - 1; i >= 0; i--) {
      const v = voices[i];
      if (ac.currentTime > v.until) { v.g.disconnect(); voices.splice(i, 1); } else placeVoice(v);
    }
    const roofK = P.lvl === TOP ? 0.25 : 1;
    audio.hum.gain.setTargetAtTime(0.012 * roofK, ac.currentTime, 0.4); wet.gain.setTargetAtTime(0.55 * roofK + 0.05, ac.currentTime, 0.4);
  }
  // going into the dark of a ramp
  if (!found && started && !fadeEl.classList.contains('slow')) {
    const deep = P.x > W ? (P.x - W - 4.5) / 4.6 : P.x < 0 && P.lvl > 1 ? (-P.x - 4.5) / 4.6 : 0;
    fadeEl.style.opacity = clamp(deep, 0, 1);
  }
  const slope = P.x > W && P.lvl < TOP ? SLOPE : P.x < 0 && P.lvl > 1 ? -SLOPE : 0;
  const cam = {
    x: P.x, y: P.y + 1.62 + (reduced ? 0 : Math.sin(P.bob) * 0.028), z: P.z, yaw: P.yaw,
    pitch: slope * Math.cos(P.yaw) * 0.6 - (cw > ch ? 0.05 : 0.13),
  };
  drawScene(cam, P.lvl, world.lists[P.lvl], 0, 0, 0, cw, ch, proj);
}
requestAnimationFrame(frame);
})();
