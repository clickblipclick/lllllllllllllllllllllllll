// 24. Nothing happened while you blinked
// The page blinks, as you do. Its figures are only ever rewritten while
// its lids are down, so no one has seen them change. The time it reports
// as shut is its own, measured; nothing here is data.
(() => {
  const lid = document.getElementById("lid");
  const lower = document.getElementById("lower");
  const pOpen = document.getElementById("open");
  const pShut = document.getElementById("shut");
  const pYou = document.getElementById("you");
  const soft = matchMedia("(prefers-reduced-motion: reduce)");
  const setSoft = () => document.body.classList.toggle("soft", soft.matches);
  setSoft();
  soft.addEventListener("change", setSoft);

  let openMs = 0;   // time the tab has been visible
  let shutMs = 0;   // of that, time with the lids down
  let blinks = 0;
  let last = performance.now();
  let phase = "open"; // open | closing | held | opening
  let t0 = 0, dur = 0, hold = 0;
  let next = 1900;  // ms of open time until the next blink
  let again = false; // a double blink

  const plural = (n, w) => n + " " + w + (n === 1 ? "" : "s");
  const span = (ms) => {
    const s = Math.floor(ms / 1000);
    if (s < 60) return plural(s, "second");
    const m = Math.floor(s / 60), r = s % 60;
    if (m < 60) return plural(m, "minute") + (r ? " " + plural(r, "second") : "");
    const h = Math.floor(m / 60), mm = m % 60;
    return plural(h, "hour") + (mm ? " " + plural(mm, "minute") : "");
  };

  const rewrite = () => {
    pOpen.textContent = "This page has been open for " + span(openMs) + ".";
    const s = shutMs / 1000;
    pShut.textContent = "Its eyes were shut for " + (s < 100 ? s.toFixed(1) : Math.round(s)) + " of " + (openMs < 2000 ? "it" : "them") + ".";
    pYou.textContent = blinks < 2
      ? "So were yours, more or less."
      : "It has blinked " + blinks + " times. You have kept roughly the same pace and saw none of yours. Neither of these figures has ever been seen to change.";
  };

  const place = (k) => { // k: 0 open, 1 shut
    if (document.body.classList.contains("soft")) {
      lid.style.opacity = (k * 0.92).toFixed(3);
      lid.style.transform = lower.style.transform = "";
    } else {
      lid.style.opacity = "";
      lid.style.transform = "translateY(" + (-101 + 101 * k).toFixed(2) + "%)";
      lower.style.transform = "translateY(" + (101 - 62 * k).toFixed(2) + "%)";
    }
  };
  const ease = (x) => x * x * (3 - 2 * x);

  const frame = (now) => {
    const dt = Math.min(now - last, 100);
    last = now;
    if (!document.hidden) {
      openMs += dt;
      const slow = document.body.classList.contains("soft") ? 3.2 : 1;
      if (phase === "open") {
        next -= dt;
        if (next <= 0) {
          phase = "closing"; t0 = now;
          const long = !again && Math.random() < 0.12; // now and then, a slow one
          dur = (long ? 260 : 95) * slow;
          hold = long ? 520 : 70 + Math.random() * 50;
        }
      } else if (phase === "closing") {
        const x = (now - t0) / dur;
        if (x > 0.6) shutMs += dt;
        if (x >= 1) { place(1); phase = "held"; t0 = now; blinks++; rewrite(); }
        else place(ease(x));
      } else if (phase === "held") {
        shutMs += dt;
        if (now - t0 >= hold) { phase = "opening"; t0 = now; dur = (dur > 200 * slow ? 420 : 170) * slow; }
      } else {
        const x = (now - t0) / dur;
        if (x < 0.4) shutMs += dt;
        if (x >= 1) {
          place(0); phase = "open";
          if (!again && Math.random() < 0.16) { again = true; next = 140; }
          else { again = false; next = (2600 + Math.random() * 4200) * (slow > 1 ? 1.6 : 1); }
        } else place(1 - ease(x));
      }
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
})();
