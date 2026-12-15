// Fair and equal districts.
// Nothing here is data. The county, its 81 precincts, both parties and every
// vote are invented; every figure on the page is counted from the map the
// visitor has drawn.
(() => {
  "use strict";

  const W = 9, N = 81, D = 9, C = 10;
  // R/S: votes Round / Square. Lower case: hollow, could go either way.
  const MAP =
    "SSsSSSSSS" +
    "SsRRSSSSS" +
    "RRRRRSSSS" +
    "RRRRRsSSS" +
    "SRRRRRsSS" +
    "SsrRRrSSS" +
    "SSrssRRrR" +
    "SSsSSRRRr" +
    "SSSSSSrRS";
  const lean = [...MAP].map((c) => c.toUpperCase());
  const hollow = [...MAP].map((c) => c !== c.toUpperCase());
  const squares = () => Array.from({ length: N }, (_, i) => ((i / W | 0) / 3 | 0) * 3 + ((i % W) / 3 | 0));
  const nbs = Array.from({ length: N }, (_, i) => {
    const x = i % W, y = i / W | 0, o = [];
    if (x > 0) o.push(i - 1);
    if (x < W - 1) o.push(i + 1);
    if (y > 0) o.push(i - W);
    if (y < W - 1) o.push(i + W);
    return o;
  });
  const totalR = lean.filter((c) => c === "R").length;
  const ORD = ["first", "second", "third", "fourth", "fifth"];
  const name = { R: "Round", S: "Square" };

  const STAGES = [
    {
      title: "Commission No. 1",
      client: "the Round Party",
      brief: "“We got 39.5% of the vote and we would like to govern. Five seats of the nine will do. Nobody has to change their mind.”",
      test: (t) => t.seats.R >= 5,
      want: "Rounds hold at least 5 of 9",
      now: (t) => `currently ${t.seats.R}`,
      side: "R", need: 5,
    },
    {
      title: "Commission No. 2",
      client: "the Square Party",
      brief: "“We saw what you did for them. We pay better. We have 60.5% and feel that eight seats reflects it. Nine, if you are feeling artistic.”",
      test: (t) => t.seats.S >= 8,
      want: "Squares hold at least 8 of 9",
      now: (t) => `currently ${t.seats.S}`,
      side: "S", need: 8,
    },
    {
      title: "Commission No. 3",
      client: "both parties, jointly",
      brief: "“We have talked. Elections are stressful for everybody. Give every district five solid precincts of one kind, so that no seat can change hands whatever the hollow ones do.”",
      test: (t) => t.safe === D,
      want: "All 9 seats safe from the voters",
      now: (t) => `currently ${t.safe}`,
      side: null,
    },
    {
      title: "No commission",
      client: "nobody",
      brief: "Draw the fair one.",
      test: () => true,
      free: true,
    },
  ];

  const $ = (id) => document.getElementById(id);
  const board = $("board");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");

  let stage = 0;
  let assign = squares();
  let votes = lean.slice();        // what each precinct votes in the election on show
  let history = [];
  let records = [{ a: squares(), r: 3, s: 6, label: "The old map" }];
  let mode = "edit";               // edit | election | done
  let stamped = false;
  let cursor = 40, held = -1;
  let timers = [];

  // ---------- memory ----------
  const KEY = "l34-districts";
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ stage, assign, records })); } catch (e) { /* private window */ }
  }
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!d || !Array.isArray(d.assign) || d.assign.length !== N) return;
      if (!d.assign.every((v) => Number.isInteger(v) && v >= 0 && v < D)) return;
      if (!(d.stage >= 0 && d.stage < STAGES.length)) return;
      stage = d.stage; assign = d.assign;
      if (Array.isArray(d.records) && d.records.length && d.records.every((r) => Array.isArray(r.a) && r.a.length === N)) records = d.records.slice(0, 12);
    } catch (e) { /* ignore */ }
  }

  // ---------- counting ----------
  function pieces(a, d) {
    const cells = [];
    for (let i = 0; i < N; i++) if (a[i] === d) cells.push(i);
    if (!cells.length) return 0;
    const seen = new Set();
    let n = 0;
    for (const c of cells) {
      if (seen.has(c)) continue;
      n++;
      const q = [c]; seen.add(c);
      while (q.length) { const k = q.pop(); for (const m of nbs[k]) if (a[m] === d && !seen.has(m)) { seen.add(m); q.push(m); } }
    }
    return n;
  }

  function tally(a, v) {
    const dist = [];
    const seats = { R: 0, S: 0, T: 0 };
    const waste = { R: 0, S: 0 };
    const dud = new Array(N).fill(false);
    let safe = 0, close = 0, perimSum = 0, votesR = 0;
    for (let d = 0; d < D; d++) {
      const cells = [];
      let R = 0, S = 0, solidR = 0, solidS = 0, perim = 0;
      for (let i = 0; i < N; i++) {
        if (a[i] !== d) continue;
        cells.push(i);
        if (v[i] === "R") R++; else S++;
        if (!hollow[i]) { if (lean[i] === "R") solidR++; else solidS++; }
        perim += 4 - nbs[i].filter((m) => a[m] === d).length;
      }
      const win = R > S ? "R" : S > R ? "S" : "T";
      seats[win]++;
      const need = (cells.length >> 1) + 1;
      // a vote did nothing if it was cast for the loser, or was more than the winner needed
      let kept = 0;
      for (const i of cells) {
        if (win === "T") continue;
        if (v[i] !== win) { dud[i] = true; waste[v[i]]++; }
        else if (kept < need) kept++;
        else { dud[i] = true; waste[win]++; }
      }
      if (Math.max(solidR, solidS) >= 5) safe++;
      if (Math.abs(R - S) === 1) close++;
      perimSum += cells.length ? Math.min(1, 12 / perim) : 0;
      const pc = pieces(a, d);
      dist.push({ d, cells, R, S, solidR, solidS, win, need, size: cells.length, pieces: pc, ok: cells.length === 9 && pc === 1 });
    }
    for (let i = 0; i < N; i++) if (v[i] === "R") votesR++;
    return { dist, seats, waste, dud, safe, close, compact: perimSum / D, votesR };
  }

  // ---------- drawing ----------
  const tint = { R: "var(--rt)", S: "var(--st)", T: "var(--tie)" };
  function mark(i, v, cls) {
    const x = (i % W) * C + C / 2, y = (i / W | 0) * C + C / 2;
    const h = hollow[i] ? " h" : "";
    if (v === "R") return `<circle class="vr${h}${cls}" cx="${x}" cy="${y}" r="${hollow[i] ? 2.3 : 2.8}"/>`;
    const k = hollow[i] ? 2.1 : 2.6;
    return `<rect class="vs${h}${cls}" x="${x - k}" y="${y - k}" width="${k * 2}" height="${k * 2}"/>`;
  }
  function borderPath(a) {
    let p = "";
    for (let i = 0; i < N; i++) {
      const x = i % W, y = i / W | 0;
      if (x < W - 1 && a[i] !== a[i + 1]) p += `M${(x + 1) * C} ${y * C}v${C}`;
      if (y < W - 1 && a[i] !== a[i + W]) p += `M${x * C} ${(y + 1) * C}h${C}`;
    }
    return p;
  }
  function drawBoard(t) {
    const fade = $("counted").checked;
    let s = "";
    for (let i = 0; i < N; i++) {
      const x = (i % W) * C, y = (i / W | 0) * C;
      s += `<rect class="grid" x="${x}" y="${y}" width="${C}" height="${C}" fill="${tint[t.dist[assign[i]].win]}"/>`;
    }
    for (let i = 0; i < N; i++) {
      if (votes[i] !== lean[i]) s += `<rect class="flip" x="${(i % W) * C + 0.9}" y="${(i / W | 0) * C + 0.9}" width="8.2" height="8.2"/>`;
      s += mark(i, votes[i], fade && t.dud[i] ? " dud" : "");
    }
    s += `<path class="borders" d="${borderPath(assign)}"/><rect class="frame" x="0" y="0" width="90" height="90"/>`;
    for (const d of t.dist) {
      if (!d.cells.length) continue;
      let cx = 0, cy = 0;
      for (const i of d.cells) { cx += i % W; cy += i / W | 0; }
      cx /= d.size; cy /= d.size;
      let best = d.cells[0], bd = 1e9;
      for (const i of d.cells) { const q = (i % W - cx) ** 2 + ((i / W | 0) - cy) ** 2; if (q < bd) { bd = q; best = i; } }
      const bx = (best % W) * C + C / 2, by = (best / W | 0) * C + 0.5;
      let txt, cls;
      if (d.size !== 9) { txt = d.size + " of 9"; cls = "bad"; }
      else if (d.pieces > 1) { txt = "in " + d.pieces; cls = "bad"; }
      else if (stage === 2 && mode === "edit") { const safe = Math.max(d.solidR, d.solidS) >= 5; txt = safe ? "safe" : "open"; cls = safe ? "p" + d.win : "open"; }
      else { txt = d.R + ":" + d.S; cls = "p" + d.win; }
      const w = txt.length * 1.75 + 2.2;
      s += `<rect class="pill ${cls}" x="${bx - w / 2}" y="${by}" width="${w}" height="3.9"/><text class="bt ${cls}" x="${bx}" y="${by + 3}">${txt}</text>`;
    }
    s += `<rect class="cursor${held >= 0 ? " held" : ""}" x="${(cursor % W) * C + 1}" y="${(cursor / W | 0) * C + 1}" width="8" height="8"/>`;
    if (stamped) {
      s += `<g transform="rotate(-11 45 45)"><g class="stamp"><rect x="7" y="30" width="76" height="30"/><rect x="8.6" y="31.6" width="72.8" height="26.8" stroke-width=".5"/>` +
        `<text class="sm" x="45" y="37.5">REDISTRICTING COMMISSION</text><text x="45" y="48.6">CERTIFIED</text><text x="45" y="56">LAWFUL</text></g></g>`;
    }
    board.innerHTML = s;
    board.classList.toggle("locked", mode !== "edit");
    document.querySelector(".sheet").classList.toggle("running", mode !== "edit");
  }

  function pct(n, of) { return (100 * n / of).toFixed(1).replace(/\.0$/, "") + "%"; }

  function drawScore(t) {
    $("nR").textContent = t.seats.R;
    $("nS").textContent = t.seats.S;
    $("tokens").innerHTML = "<span class='tr'></span>".repeat(t.seats.R) + "<span class='tt'></span>".repeat(t.seats.T) + "<span class='ts'></span>".repeat(t.seats.S);
    $("barV").style.width = 100 * t.votesR / N + "%";
    $("barS").style.width = 100 * (t.seats.R + t.seats.T / 2) / D + "%";
    $("pctV").textContent = pct(t.votesR, N) + " Round";
    $("pctS").textContent = pct(t.seats.R, D) + " Round";
    $("wasted").textContent = t.seats.T
      ? "A tied district elects nobody until it is redrawn."
      : `Votes that elected no one or were not needed: Round ${t.waste.R} of ${t.votesR}, Square ${t.waste.S} of ${N - t.votesR}.`;
  }

  function compactWords(c) {
    if (c >= 0.95) return ["Compact", "squares, near enough"];
    if (c >= 0.8) return ["Reasonably compact", "the statute asks for no more"];
    if (c >= 0.68) return ["Compact, having regard to local ties", "the ties are not specified"];
    return ["Compact in the opinion of the Commission", "the Commission is you"];
  }

  function li(state, title, note) {
    const sym = state === "ok" ? "✓" : state === "no" ? "✗" : "";
    return `<li class="${state}"><span class="box">${sym}</span><span><span class="t">${title}</span><small>${note}</small></span></li>`;
  }

  function lawful(t) { return t.dist.every((d) => d.ok); }

  function drawChecklist(t) {
    const st = STAGES[stage];
    const wrong = t.dist.filter((d) => d.size !== 9);
    const split = t.dist.filter((d) => d.pieces > 1);
    let h = "";
    h += wrong.length
      ? li("no", "Equal population", `${wrong.length} district${wrong.length === 1 ? " is" : "s are"} the wrong size (marked in yellow). Each must have 9.`)
      : li("ok", "Equal population", "9 precincts in every district. One person, one vote.");
    h += split.length
      ? li("no", "Contiguous", `${split.length} district${split.length === 1 ? " is" : "s are"} in pieces. Touching at a corner does not count.`)
      : li("ok", "Contiguous", "Every district is a single piece.");
    const cw = compactWords(t.compact);
    h += li("ok", cw[0], `Score ${Math.round(t.compact * 100)} of 100; ${cw[1]}.`);
    h += li("ok", "Drawn without regard to party", "As declared by the mapmaker, on signing.");
    if (st.free) {
      const deserved = (D * totalR / N);
      h += li("na", "Proportional", `Round votes would earn ${deserved.toFixed(1)} seats; this map gives ${t.seats.R}.`);
      h += li("na", "Competitive", `${t.close} of 9 seats could be lost by one precinct changing its mind; ${t.safe} cannot be lost at all.`);
      h += li("na", "Fair", "The statute uses this word and does not define it. No test is applied.");
    } else {
      h += li(st.test(t) ? "ok" : "no", "Client’s instructions", `${st.want}: ${st.now(t)}. Not a statutory test.`);
    }
    $("checklist").innerHTML = h;
    const ready = lawful(t) && st.test(t) && mode === "edit";
    $("certify").disabled = !ready;
    $("certify").textContent = st.free ? "File this map" : "Certify this map";
    $("undo").disabled = mode !== "edit" || !history.length;
    $("reset").disabled = mode !== "edit";
    $("decline").hidden = !!st.free || mode !== "edit";
  }

  function thumb(a) {
    const t = tally(a, lean);
    let s = `<svg viewBox="-1 -1 92 92" aria-hidden="true">`;
    for (let i = 0; i < N; i++) s += `<rect x="${(i % W) * C}" y="${(i / W | 0) * C}" width="${C + .2}" height="${C + .2}" fill="${tint[t.dist[a[i]].win]}"/>`;
    s += `<path d="${borderPath(a)}" fill="none" stroke="#0b0b0c" stroke-width="2"/><rect x="0" y="0" width="90" height="90" fill="none" stroke="#0b0b0c" stroke-width="3"/></svg>`;
    return s;
  }
  function drawRecords() {
    $("records").innerHTML = records.map((r) =>
      `<div class="rec">${thumb(r.a)}<b><span class="r">${r.r}</span>:<span class="s">${r.s}</span></b>${r.label}</div>`).join("");
    const outcomes = [...new Set(records.map((r) => r.r))].sort((a, b) => a - b);
    $("same").textContent = records.length < 2 ? "" :
      `Same 81 precincts. Same votes. ${records.length} lawful maps. The Rounds’ 39.5% is worth ${outcomes.join(", ").replace(/, ([^,]*)$/, " or $1")} seats.`;
  }

  function drawStage() {
    const st = STAGES[stage];
    $("stageTitle").textContent = st.title;
    $("client").innerHTML = `Client: <b>${st.client}</b>`;
    $("brief").textContent = st.brief;
    $("how").hidden = stage > 0 && !st.free ? true : false;
    if (st.free) $("how").innerHTML = "<p>No one is paying. The statute asks for districts that are <b>fair and equal</b>. Equal has a test. The other three boxes are measurements, and you will find they pull against each other.</p>";
  }

  let last;
  function update() {
    last = tally(assign, votes);
    drawBoard(last);
    drawScore(last);
    drawChecklist(last);
  }

  // ---------- inspecting one precinct ----------
  function inspect(i) {
    const t = last, d = t.dist[assign[i]];
    const col = "ABCDEFGHI"[i % W], row = (i / W | 0) + 1;
    const v = votes[i];
    let fate;
    if (d.win === "T") fate = "the district is tied and elects no one";
    else if (v !== d.win) fate = "it is counted, and then it elects no one";
    else if (t.dud[i]) fate = "the seat was already won without it";
    else if (d[d.win] === d.need) fate = "the seat hangs on it";
    else fate = "it is one of the " + d.need + " that were needed";
    const score = d.win === "T" ? `tied ${d.R}–${d.S}` : `${name[d.win]} by ${Math.max(d.R, d.S)}–${Math.min(d.R, d.S)}`;
    $("inspect").innerHTML = `<b>Precinct ${col}${row}</b> votes ${name[v]}${hollow[i] ? " (hollow: today, anyway)" : ""}. It has been put in a district that is ${score}; ${fate}.`;
  }

  // ---------- painting ----------
  function count(d) { let n = 0; for (let i = 0; i < N; i++) if (assign[i] === d) n++; return n; }
  function take(i, d) {
    if (assign[i] === d) return false;
    if (count(assign[i]) <= 1) return false;   // a district cannot be abolished
    assign[i] = d;
    return true;
  }
  function cellAt(e) {
    const r = board.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * 94 - 2, y = (e.clientY - r.top) / r.height * 94 - 2;
    return Math.max(0, Math.min(W - 1, x / C | 0)) + W * Math.max(0, Math.min(W - 1, y / C | 0));
  }
  function unstamp() { if (stamped) { stamped = false; } }

  let drag = null;
  board.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    const i = cellAt(e);
    cursor = i;
    if (mode !== "edit") { inspect(i); return; }
    drag = { id: e.pointerId, brush: assign[i], last: i, before: assign.slice(), changed: false, start: i };
    try { board.setPointerCapture(e.pointerId); } catch (err) { /* fine */ }
    e.preventDefault();
  });
  board.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const i = cellAt(e);
    if (i === drag.last) return;
    // walk the cells between, so a fast drag does not skip any
    let x = drag.last % W, y = drag.last / W | 0;
    const tx = i % W, ty = i / W | 0;
    let did = false;
    while (x !== tx || y !== ty) {
      if (Math.abs(tx - x) >= Math.abs(ty - y)) x += Math.sign(tx - x); else y += Math.sign(ty - y);
      if (take(x + y * W, drag.brush)) did = true;
    }
    drag.last = i; cursor = i;
    if (did) { drag.changed = true; unstamp(); update(); inspect(i); }
  });
  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.changed) { history.push(drag.before); if (history.length > 60) history.shift(); save(); update(); }
    else { update(); inspect(drag.start); }
    drag = null;
  }
  board.addEventListener("pointerup", endDrag);
  board.addEventListener("pointercancel", endDrag);

  board.addEventListener("keydown", (e) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (step) {
      e.preventDefault();
      const x = Math.max(0, Math.min(W - 1, cursor % W + step[0])), y = Math.max(0, Math.min(W - 1, (cursor / W | 0) + step[1]));
      cursor = x + y * W;
      if (held >= 0 && mode === "edit") {
        const before = assign.slice();
        if (take(cursor, held)) { history.push(before); unstamp(); save(); }
      }
      update(); inspect(cursor);
    } else if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (mode !== "edit") return;
      held = held >= 0 ? -1 : assign[cursor];
      update();
      $("inspect").textContent = held >= 0 ? "Holding this district. Arrow keys extend it; space puts it down." : "Put down.";
    } else if (e.key === "Escape") { held = -1; update(); }
  });

  $("undo").addEventListener("click", () => {
    if (mode !== "edit" || !history.length) return;
    assign = history.pop(); unstamp(); save(); update();
  });
  $("reset").addEventListener("click", () => {
    if (mode !== "edit") return;
    history.push(assign.slice()); assign = squares(); unstamp(); save(); update();
  });
  $("counted").addEventListener("change", update);

  // ---------- the stamp ----------
  let ac = null;
  function thump() {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
      const t0 = ac.currentTime + 0.02;
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.setValueAtTime(140, t0); o.frequency.exponentialRampToValueAtTime(42, t0 + 0.12);
      g.gain.setValueAtTime(0.5, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
      o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + 0.25);
      const len = ac.sampleRate * 0.06 | 0, buf = ac.createBuffer(1, len, ac.sampleRate), ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
      const n = ac.createBufferSource(), ng = ac.createGain(), f = ac.createBiquadFilter();
      f.type = "lowpass"; f.frequency.value = 1800; ng.gain.value = 0.35;
      n.buffer = buf; n.connect(f).connect(ng).connect(ac.destination); n.start(t0);
    } catch (e) { /* silence is fine */ }
  }

  // ---------- certifying, and what the voters then do ----------
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

  function certify() {
    const t = tally(assign, lean);
    const st = STAGES[stage];
    if (mode !== "edit" || !lawful(t) || !st.test(t)) return;
    held = -1;
    stamped = true;
    thump();
    const label = st.free ? "Filed by you" : "For " + st.client.replace(/^the /, "").replace(", jointly", "");
    if (!(st.free && records.some((r) => r.a.join() === assign.join()))) records.push({ a: assign.slice(), r: t.seats.R, s: t.seats.S, label });
    if (records.length > 12) records.splice(1, 1);
    drawRecords();
    if (st.free) {
      save(); update();
      $("inspect").textContent = fairRemark(t);
      return;
    }
    mode = "election";
    update();
    if (matchMedia("(max-width: 899px)").matches) $("score").scrollIntoView({ block: "start", behavior: reduce.matches ? "auto" : "smooth" });
    runDecade(t);
  }

  function fairRemark(t) {
    const prop = Math.abs(t.seats.R - D * totalR / N) < 0.6;
    if (prop && t.close >= 4 && t.compact >= 0.8) return "Filed. Proportional, contested and tidy at once. Whoever loses the next election will call it a gerrymander, and will be able to show their working.";
    if (prop && t.close <= 1) return "Filed. The seats match the votes, and they will go on matching them whatever the votes do: almost nothing here can be lost.";
    if (t.close >= 5 && !prop) return "Filed. Plenty of close seats, so a small swing will hand one side nearly everything. Competitive and proportional are different promises.";
    if (t.compact >= 0.95) return `Filed. Squares, drawn blind. They happen to give the Rounds ${t.seats.R} of 9; a ruler has politics too, it just does not know which.`;
    return "Filed. It passes every test that has one. Somebody is better off for it; the form has no box for who.";
  }

  function runDecade(nominal) {
    const st = STAGES[stage];
    const body = $("elections");
    body.innerHTML = "";
    $("decade").hidden = false;
    $("verdict").textContent = "";
    $("next").hidden = true;
    let prev = nominal.dist.map((d) => d.win);
    let changed = 0, held5 = 0, k = 0, voteSum = 0;
    const gap = reduce.matches ? 1500 : 1150;
    const one = () => {
      // a national mood, then each hollow precinct makes up its own mind
      const mood = (Math.random() - 0.5) * 0.5;
      votes = lean.map((c, i) => {
        if (!hollow[i]) return c;
        const stay = 0.58 + (c === "R" ? mood : -mood);
        return Math.random() < stay ? c : (c === "R" ? "S" : "R");
      });
      const t = tally(assign, votes);
      const now = t.dist.map((d) => d.win);
      const flips = now.filter((w, i) => w !== prev[i]).length;
      changed += flips; prev = now; voteSum += t.votesR;
      if (st.side && t.seats[st.side] >= st.need) held5++;
      [...body.children].forEach((r) => r.classList.remove("live"));
      const tr = document.createElement("tr");
      tr.className = "live";
      tr.innerHTML = `<td>${ORD[k][0].toUpperCase() + ORD[k].slice(1)}</td><td>${pct(t.votesR, N)}</td><td class="seats"><span class="r">${t.seats.R}</span>:<span class="s">${t.seats.S}</span></td><td>${flips || "none"}</td>`;
      body.appendChild(tr);
      update();
      k++;
      if (k < 5) later(one, gap);
      else later(() => finish(changed, held5, voteSum / 5), gap);
    };
    later(one, 900);
  }

  function finish(changed, held5, meanR) {
    const st = STAGES[stage];
    [...$("elections").children].forEach((r) => r.classList.remove("live"));
    votes = lean.slice();
    mode = "done";
    update();
    const share = pct(meanR, N);
    let v;
    if (stage === 0) {
      v = held5 === 5
        ? `<b>The Round Party governed for the whole decade on about ${share} of the vote.</b> Paid in full. Every one of those elections was free, and every ballot was counted correctly.`
        : `<b>The Rounds lost the chamber in ${5 - held5} of five elections.</b> A district won by one hollow precinct is a district lent, not given. They paid, and mentioned it. The voters had to change their minds to manage it; that was the only way left.`;
    } else if (stage === 1) {
      v = held5 === 5
        ? `<b>Eight seats or better, five times running.</b> The Rounds polled about ${share} throughout and were represented, most years, by one person. The Squares have recommended you to a neighbouring county.`
        : `<b>The Squares fell short of eight in ${5 - held5} of five elections</b> and would like you to know they noticed. They still governed every time. So would they have with the old map; that was never what they were buying.`;
    } else {
      v = changed === 0
        ? `<b>Five elections. No seat changed hands.</b> The hollow precincts changed their minds again and again, as they are free to. Both parties describe the map as a model of cooperation. Turnout is expected to fall.`
        : `<b>${changed} seat${changed === 1 ? "" : "s"} changed hands.</b> Both parties regard this as a defect.`;
    }
    $("verdict").innerHTML = v;
    $("next").hidden = false;
    $("next").textContent = stage === 2 ? "Open the last envelope" : "Open the next envelope";
    save();
  }

  function advance() {
    timers.forEach(clearTimeout); timers = [];
    stage = Math.min(stage + 1, STAGES.length - 1);
    mode = "edit"; stamped = false; votes = lean.slice(); history = []; held = -1;
    $("decade").hidden = true;
    $("inspect").textContent = "";
    drawStage(); save(); update();
    if (matchMedia("(max-width: 899px)").matches) $("stageTitle").scrollIntoView({ block: "start", behavior: reduce.matches ? "auto" : "smooth" });
  }

  $("certify").addEventListener("click", certify);
  $("next").addEventListener("click", advance);
  $("decline").addEventListener("click", () => {
    if (mode !== "edit" || STAGES[stage].free) return;
    advance();
    $("inspect").textContent = "Declined. Somebody else took the commission; the map they drew looked much as yours would have.";
  });

  load();
  drawStage();
  drawRecords();
  update();
})();
