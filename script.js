// None of it was heading for you
//
// Light does not travel out of the sun; it gets lost in it. Each step of the
// thread drawn here is one scattering in a random direction, and nothing ever
// points it outward: it reaches the edge only by having wandered there.
//
// Two figures are real and were looked up for this piece:
//   170,000 years  the photon diffusion time of the present sun, from
//                  Mitalas and Sills, "On the photon diffusion time scale
//                  for the sun", The Astrophysical Journal, 1992
//   8 min 20 s     the time light then takes from the sun's surface to Earth
// Everything else is the page's own random walk. The walk is scaled so that
// its average length reads as 170,000 years; any single thread may take far
// less or far more. The drawing is not to scale and "you" is a mark, not data.
(() => {
  'use strict';

  const canvas = document.getElementById('sun');
  const youEl = document.getElementById('you');
  const logEl = document.getElementById('log');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const STEP = 1 / 150;                 // one scattering, in solar radii
  const MEAN_STEPS = 1 / (STEP * STEP); // mean steps for a 2D walk to leave the disc
  const YEARS_PER_STEP = 170000 / MEAN_STEPS;
  const STEPS_PER_SEC = still ? 240 : 360;
  const nf = new Intl.NumberFormat('en-GB');

  let W = 1, H = 1, dpr = 1, cx = 0, cy = 0, R = 1, ex = 0, ey = 0;

  // ---------- the walk ----------
  let path = new Float32Array(1 << 16), plen = 0;
  let px = 0, py = 0, steps = 0, count = 0;
  let phase = 'walk', phaseT = 0, ray = null;
  const rays = [];
  let live = null;

  function begin() {
    count += 1; px = 0; py = 0; steps = 0; plen = 0; phase = 'walk'; ray = null;
    pushPoint(0, 0);
    live = document.createElement('li');
    logEl.prepend(live);
    while (logEl.children.length > 5) logEl.lastChild.remove();
    writeLive();
  }
  function pushPoint(x, y) {
    if (plen + 2 > path.length) { const n = new Float32Array(path.length * 2); n.set(path); path = n; }
    path[plen++] = x; path[plen++] = y;
  }
  function writeLive() {
    const yrs = Math.round(steps * YEARS_PER_STEP / 10) * 10;
    const out = Math.min(99, Math.floor(Math.hypot(px, py) * 100));
    live.innerHTML = '<b>No. ' + count + '</b>' + nf.format(yrs) + ' years lost, ' + out + '% of the way out';
  }
  function escape(dx, dy) {
    // it leaves along whatever direction it happened to be going
    const r = Math.hypot(px, py);
    if (dx * px + dy * py <= 0) { dx = px / r; dy = py / r; }
    ray = { x: px, y: py, dx, dy, t: 0 };
    rays.push(ray);
    if (rays.length > 60) rays.shift();
    // how far from you it was aimed
    const sx = cx + px * R, sy = cy + py * R;
    const a = Math.atan2(ey - sy, ex - sx), b = Math.atan2(dy, dx);
    let miss = Math.abs(a - b) * 180 / Math.PI; if (miss > 180) miss = 360 - miss;
    const yrs = Math.round(steps * YEARS_PER_STEP / 10) * 10;
    const hit = miss < 1;
    live.innerHTML = '<b>No. ' + count + '</b>out after ' + nf.format(yrs) + ' years, then 8 min 20 s in a straight line. ' +
      (hit ? 'This one reached you.' : 'Missed you by ' + Math.max(1, Math.round(miss)) + '°.');
    if (hit) live.className = 'hit';
    phase = 'ray'; phaseT = 0;
  }

  // ---------- webgl ----------
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false });
  let lineProg, fillProg, sunProg, quad, lineBuf, fbo, tex, ok = !!gl;

  function shader(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function program(vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, shader(gl.VERTEX_SHADER, vs)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  }
  const VS_QUAD = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }';
  const VS_LINE = 'attribute vec2 a; uniform vec4 m; void main(){ gl_Position = vec4(a * m.xy + m.zw, 0., 1.); }';
  const FS_FILL = 'precision mediump float; uniform vec4 c; void main(){ gl_FragColor = c; }';
  const FS_SUN = `
precision highp float;
uniform vec2 res, ctr, head;
uniform float rad, time, headOn;
uniform sampler2D trail;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
}
float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 4; i++){ v += a * noise(p); p = p * 2.03 + 7.1; a *= .5; } return v; }
void main(){
  vec2 q = (gl_FragCoord.xy - ctr) / rad;
  float d = length(q);
  // outside: cold dark, a thin crimson breath at the limb
  vec3 col = vec3(.078, .024, .028) + vec3(.55, .05, .09) * exp(-(d - 1.) * 9.) * step(1., d) * .55;
  if (d < 1.){
    float t = time * .02;
    // radiative interior: dense, smooth, hotter toward the middle
    vec3 core = vec3(1., .78, .66), mid = vec3(.80, .10, .16), outer = vec3(.50, .035, .085);
    vec3 c = mix(core, mid, smoothstep(0., .34, d));
    c = mix(c, outer, smoothstep(.34, .98, d));
    c *= .92 + .16 * fbm(q * 3. + t);
    // convection zone: seething cells
    float g = fbm(q * 26. + vec2(t * 3., -t * 2.)) - .5;
    c += vec3(.5, .09, .07) * g * smoothstep(.66, .78, d);
    // faint seams where one layer hands over to the next
    c += vec3(.16, .03, .03) * (smoothstep(.012, 0., abs(d - .25)) + smoothstep(.01, 0., abs(d - .71)));
    // limb darkening
    c *= .5 + .5 * pow(max(0., 1. - d * d), .3);
    col = mix(c, col, smoothstep(.992, 1., d));
  }
  vec4 tr = texture2D(trail, gl_FragCoord.xy / res);
  col = mix(col, vec3(1., .97, .80), min(1., tr.r * 1.5) * .93);
  col = mix(col, vec3(1., .93, .74), tr.g * .9);
  float h = length(gl_FragCoord.xy - head) / rad;
  col += vec3(1., .95, .8) * headOn * (.9 * smoothstep(.016, .004, h) + .22 * exp(-h * 38.));
  col += (hash(gl_FragCoord.xy + fract(time)) - .5) * .012;
  gl_FragColor = vec4(col, 1.);
}`;

  function setup() {
    lineProg = program(VS_LINE, FS_FILL);
    fillProg = program(VS_QUAD, FS_FILL);
    sunProg = program(VS_QUAD, FS_SUN);
    quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    lineBuf = gl.createBuffer();
    tex = gl.createTexture();
    fbo = gl.createFramebuffer();
    gl.enableVertexAttribArray(0);
  }
  function target() {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, canvas.width, canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  }
  // draw line vertices (solar radii) into the trail texture, adding to one channel
  function lines(data, n, mode, r, g) {
    if (n < 2) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(lineProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
    gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, n * 2), gl.DYNAMIC_DRAW);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    // y is flipped: the walk is kept in page coordinates
    gl.uniform4f(gl.getUniformLocation(lineProg, 'm'), 2 * R / W, -2 * R / H, 2 * cx / W - 1, 1 - 2 * cy / H);
    gl.uniform4f(gl.getUniformLocation(lineProg, 'c'), r, g, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.drawArrays(mode, 0, n);
    gl.disable(gl.BLEND);
  }
  function dim(r, g) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(fillProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform4f(gl.getUniformLocation(fillProg, 'c'), r, g, 1, 1);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_COLOR);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disable(gl.BLEND);
  }
  const INK = 0.3;
  const seg = new Float32Array(4);
  function raySeg(r, from, to, g) {
    seg[0] = r.x + r.dx * from; seg[1] = r.y + r.dy * from;
    seg[2] = r.x + r.dx * to;   seg[3] = r.y + r.dy * to;
    lines(seg, 2, gl.LINES, 0, g);
  }
  function redrawAll() {
    target();
    lines(path, plen / 2, gl.LINE_STRIP, INK, 0);
    for (const r of rays) raySeg(r, 0, r.t, r === ray ? 0.85 : 0.3);
  }

  // ---------- layout ----------
  function layout() {
    W = innerWidth; H = innerHeight;
    dpr = Math.min(devicePixelRatio || 1, 2);
    const tall = H > W * 1.05;
    document.body.classList.toggle('tall', tall);
    if (tall) {
      R = Math.min(W * 0.43, H * 0.27); cx = W / 2; cy = Math.max(R + 22, H * 0.33);
      ex = W / 2; ey = H - 30;
      logEl.style.top = Math.round(cy + R + 34) + 'px';
    } else {
      R = Math.min(H * 0.4, W * 0.27); cx = Math.max(R + 30, W * 0.36); cy = H / 2;
      ex = W - 26; ey = H * 0.5;
      logEl.style.top = Math.round(ey + 26) + 'px';
    }
    youEl.style.transform = 'translate(' + ex + 'px,' + ey + 'px)';
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    if (ok) redrawAll();
  }

  // ---------- the loop ----------
  let last = 0, owed = 0, lastText = 0;
  const batch = new Float32Array(2 * 64);
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    if (phase === 'walk') {
      owed += dt * STEPS_PER_SEC;
      let n = Math.min(60, Math.floor(owed)); owed -= Math.floor(owed);
      let k = 0; batch[k++] = px; batch[k++] = py;
      while (n-- > 0) {
        const a = Math.random() * 6.283185307, dx = Math.cos(a), dy = Math.sin(a);
        px += dx * STEP; py += dy * STEP; steps += 1;
        const r = Math.hypot(px, py);
        if (r >= 1) { px /= r; py /= r; }
        pushPoint(px, py); batch[k++] = px; batch[k++] = py;
        if (r >= 1) { escape(dx, dy); break; }
      }
      if (ok) lines(batch, k / 2, gl.LINE_STRIP, INK, 0);
      if (phase === 'walk' && now - lastText > 250) { writeLive(); lastText = now; }
    } else if (phase === 'ray') {
      // at this scale eight minutes is nothing: it is simply gone
      const before = ray.t;
      ray.t = still ? 12 : Math.min(12, ray.t + dt * 26);
      if (ok) raySeg(ray, before, ray.t, 0.85);
      if (ray.t >= 12) { phase = 'rest'; phaseT = 0; }
    } else {
      phaseT += dt;
      if (phaseT > 3.2) {
        // the old thread and the old rays go faint, and another one starts
        ray = null;
        if (ok) { dim(0.32, 1); redrawRays(); }
        begin();
      }
    }
    if (!ok) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(sunProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const u = (n) => gl.getUniformLocation(sunProg, n);
    gl.uniform2f(u('res'), canvas.width, canvas.height);
    gl.uniform2f(u('ctr'), cx * dpr, (H - cy) * dpr);
    gl.uniform1f(u('rad'), R * dpr);
    gl.uniform1f(u('time'), still ? 0 : (now / 1000) % 3600);
    gl.uniform2f(u('head'), (cx + px * R) * dpr, (H - cy - py * R) * dpr);
    gl.uniform1f(u('headOn'), phase === 'walk' ? 1 : 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(u('trail'), 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  // rays are kept in the green channel; repaint them faint after the newest one stops being new
  function redrawRays() {
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.colorMask(false, true, false, false);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.colorMask(true, true, true, true);
    for (const r of rays) raySeg(r, 0, r.t, 0.3);
  }

  if (ok) {
    try { setup(); } catch (e) { ok = false; }
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); ok = false; });
    canvas.addEventListener('webglcontextrestored', () => { try { setup(); ok = true; redrawAll(); } catch (e) { ok = false; } });
  }
  layout();
  addEventListener('resize', layout);
  begin();
  requestAnimationFrame(frame);
})();
