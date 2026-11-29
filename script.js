// Tomorrow, so far.
// Every time on this page is worked out from the visitor's own clock by the
// browser's time zone tables (Intl). Nothing is stored and nothing is fetched.
// The remarks beside each time are guesses from the hour, not reports.

const PLACES = [
  ["Kiritimati", "Pacific/Kiritimati"],
  ["Chatham Islands", "Pacific/Chatham"],
  ["Apia", "Pacific/Apia"],
  ["Auckland", "Pacific/Auckland"],
  ["Suva", "Pacific/Fiji"],
  ["Nouméa", "Pacific/Noumea"],
  ["Sydney", "Australia/Sydney"],
  ["Adelaide", "Australia/Adelaide"],
  ["Tokyo", "Asia/Tokyo"],
  ["Eucla", "Australia/Eucla"],
  ["Shanghai", "Asia/Shanghai"],
  ["Bangkok", "Asia/Bangkok"],
  ["Yangon", "Asia/Yangon"],
  ["Dhaka", "Asia/Dhaka"],
  ["Kathmandu", "Asia/Kathmandu"],
  ["Kolkata", "Asia/Kolkata"],
  ["Karachi", "Asia/Karachi"],
  ["Kabul", "Asia/Kabul"],
  ["Dubai", "Asia/Dubai"],
  ["Tehran", "Asia/Tehran"],
  ["Nairobi", "Africa/Nairobi"],
  ["Cairo", "Africa/Cairo"],
  ["Paris", "Europe/Paris"],
  ["London", "Europe/London"],
  ["Azores", "Atlantic/Azores"],
  ["Fernando de Noronha", "America/Noronha"],
  ["São Paulo", "America/Sao_Paulo"],
  ["St. John's", "America/St_Johns"],
  ["Halifax", "America/Halifax"],
  ["New York", "America/New_York"],
  ["Chicago", "America/Chicago"],
  ["Denver", "America/Denver"],
  ["Los Angeles", "America/Los_Angeles"],
  ["Anchorage", "America/Anchorage"],
  ["Marquesas", "Pacific/Marquesas"],
  ["Honolulu", "Pacific/Honolulu"],
  ["Pago Pago", "Pacific/Pago_Pago"],
  ["Baker Island", "Etc/GMT+12", "nobody lives here"],
];

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const REL = { "-2": "the day before", "-1": "yesterday", "0": "today", "1": "tomorrow", "2": "the day after" };
const DAY = 864e5;

const formatters = new Map();
function wallClock(zone, now) {
  // The zone's wall clock, returned as if it were UTC, so it can be compared.
  let f = formatters.get(zone);
  if (f === undefined) {
    try {
      f = new Intl.DateTimeFormat("en-GB", {
        timeZone: zone, hourCycle: "h23",
        year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric",
      });
    } catch (e) { f = null; }
    formatters.set(zone, f);
  }
  if (!f) return null;
  const p = {};
  for (const part of f.formatToParts(now)) p[part.type] = +part.value;
  return Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute);
}

function remark(h, weekday) {
  const off = weekday === 0 || weekday === 6;
  if (h < 5) return "asleep";
  if (h < 6) return "first alarms";
  if (h < 7) return off ? "still asleep" : "kettles";
  if (h < 8) return off ? "lying in" : "getting up";
  if (h < 9) return off ? "breakfast" : "on the way in";
  if (h < 12) return off ? "a slow morning" : "at work";
  if (h < 14) return "lunch";
  if (h < 17) return off ? "the afternoon" : "back at work";
  if (h < 18) return off ? "the afternoon" : "going home";
  if (h < 20) return "dinner";
  if (h < 22) return "washing up";
  return "going to bed";
}

const span = (ms) => {
  const m = Math.max(0, Math.floor(ms / 6e4));
  return (m >= 60 ? Math.floor(m / 60) + " h " : "") + String(m % 60).padStart(m >= 60 ? 2 : 1, "0") + " min";
};

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

const list = document.getElementById("world");

function draw() {
  const now = new Date();
  const here = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), now.getMinutes());
  const hereDay = Math.floor(here / DAY);

  const rows = [{ name: "you", wall: here, you: true }];
  for (const [name, zone, note] of PLACES) {
    const wall = wallClock(zone, now);
    if (wall !== null) rows.push({ name, wall, note });
  }
  rows.sort((a, b) => b.wall - a.wall || (b.you ? 1 : 0) - (a.you ? 1 : 0));

  const frag = document.createDocumentFragment();
  let last = null;
  for (const r of rows) {
    const d = new Date(r.wall);
    const rel = Math.max(-2, Math.min(2, Math.floor(r.wall / DAY) - hereDay));
    const weekday = d.getUTCDay();

    if (last !== null && rel !== last.rel) {
      // A date is born when the furthest-ahead clock (fourteen hours past
      // Greenwich) reaches midnight and ends when the furthest-behind one
      // (twelve hours short of it) does.
      const upperBegan = (hereDay + last.rel) * DAY - 14 * 36e5;
      const lowerEnds = (hereDay + rel + 1) * DAY + 12 * 36e5;
      const seam = el("li", "seam");
      seam.append(
        el("span", "", "▲ " + REL[last.rel] + ": " + DAYS[last.weekday] + ", " + span(now - upperBegan) + " old"),
        el("span", "", "▼ " + REL[rel] + ": " + DAYS[weekday] + ", " + span(lowerEnds - now) + " left")
      );
      frag.append(seam);
    }

    const h = d.getUTCHours(), m = d.getUTCMinutes();
    const li = el("li", "d" + rel + (r.you ? " you" : ""));
    const sun = Math.cos(((h + m / 60 - 13) / 24) * 2 * Math.PI);
    li.style.setProperty("--n", (0.34 * (1 - sun) / 2).toFixed(3));
    li.append(
      el("span", "p", r.you ? "▸ you" : r.name),
      el("span", "w", r.note || remark(h, weekday)),
      el("span", "c", DAYS[weekday].slice(0, 3) + " " + String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0"))
    );
    frag.append(li);
    last = { rel, weekday };
  }
  list.replaceChildren(frag);
}

draw();
setInterval(draw, 10000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) draw(); });
