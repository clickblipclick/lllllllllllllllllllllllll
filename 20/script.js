// So sorry, something's come up
// A crammed week. You never cancel anything; you wait to be cancelled on.
(() => {
  'use strict';

  const HL = ['#fff04d', '#ff9ecb', '#7fe3d0', '#b9ef5a'];
  const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

  // day, time, hours, what, small print, who cancels, how
  const PLANS = [
    [0, '7:30', 1, 'spin w/ Hattie', 'she booked the front row', 'Hattie', 'can’t do spin tmrw, knee is being weird. sorry!!'],
    [0, '19:00', 2.5, 'book club', 'read the book (any of it)', 'Book club', 'Has anyone actually finished it? No? Shall we push to next month'],
    [1, '12:30', 1.5, 'lunch – Marcus', '“pick your brain”', 'Marcus', 'Got to bump lunch, mad week. Circle back soon?'],
    [1, '18:30', 3, 'Colin’s leaving drinks', 'which one is Colin', 'Office', 'Leaving drinks are postponed. Colin is now staying.'],
    [2, '8:00', 0.75, 'dentist', 'floss before!!', 'Brightside Dental', 'We need to rearrange your appointment. We’ll be in touch with a new time.'],
    [2, '20:00', 1.5, 'ring Auntie Rue', 'sit down first', 'Auntie Rue', 'Darling can we speak next week instead, I have bridge'],
    [3, '12:00', 1.5, 'team “fun” lunch', 'mandatory', 'People Team', 'Team lunch has moved to Q1 for budget reasons. Thanks for your flexibility!'],
    [3, '19:00', 1.5, '5-a-side', 'in goal again', 'Thurs footy', 'pitch is waterlogged. OFF tonight'],
    [4, '19:30', 4, 'dinner at the Okafors’', 'bring a pudding', 'Ngozi', 'SO sorry, both kids have come down with it. Rain check??'],
    [5, '10:00', 6, 'help Dev move', '3rd floor, no lift', 'Dev', 'van’s fallen through!! move is off till further notice'],
    [5, '16:30', 2.5, 'Ottilie’s 4th birthday', 'soft play. present!', 'Ottilie’s mum', 'The soft play has flooded. Party cancelled. Ottilie is fine about it'],
    [5, '20:00', 3, 'gig – Wren’s brother’s band', 'stand near the front', 'Wren', 'the drummer has quit. gig’s off. honestly a relief'],
    [6, '11:00', 2.5, 'brunch – everyone', 'table for 11', 'Brunch!!', 'is anyone actually up for tomorrow… no? ok. another time!'],
    [6, '16:00', 1.5, '10k w/ Tobias', 'he has a watch', 'Tobias', 'slept terribly. can we not']
  ];

  // What you say back. It gets easier.
  const REPLIES = [
    'oh no! no worries at all',
    'aw, such a shame! another time x',
    'totally understand, don’t give it a thought',
    'gutted!! but of course',
    'no no, don’t apologise!',
    'ah what a pity. next time!',
    'honestly no problem at all',
    'NO worries. none. at all',
    'oh that’s such a shame :(',
    'please don’t worry!!',
    'completely fine. completely',
    'devastated!! (it’s fine)',
    'no worries!!!!',
    'what a shame!!!!!!'
  ];

  const $ = (id) => document.getElementById(id);
  const week = $('week'), note = $('note'), nothing = $('nothing');
  const freeEl = $('free'), freeBox = $('freebox');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const TOTAL = PLANS.reduce((a, p) => a + p[2], 0);

  let monday = (() => {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d;
  })();
  const todayIdx = (new Date().getDay() + 6) % 7;
  let weekOffset = 0;
  let free = 0;
  let replyN = 0;
  let cards = [];
  const slots = [];

  function isoWeek(d) {
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    return Math.ceil(((t - y0) / 864e5 + 1) / 7);
  }

  function hours(h) {
    const w = Math.floor(h + 1e-9), f = Math.round((h - w) * 4);
    const g = ['', '¼', '½', '¾'][f];
    return (w || !g ? String(w) : '') + g;
  }

  function header() {
    const a = new Date(monday); a.setDate(a.getDate() + weekOffset * 7);
    const b = new Date(a); b.setDate(b.getDate() + 6);
    $('wk').textContent = 'week ' + isoWeek(a);
    $('dates').textContent = a.getDate() + ' ' + MONTHS[a.getMonth()] + ' – ' + b.getDate() + ' ' + MONTHS[b.getMonth()];
    week.querySelectorAll('.day').forEach((el, i) => {
      const d = new Date(a); d.setDate(d.getDate() + i);
      el.querySelector('h2 span').textContent = ' ' + d.getDate();
      el.classList.toggle('today', weekOffset === 0 && i === todayIdx);
    });
  }

  function showFree() {
    freeEl.textContent = hours(free);
    const e = free / TOTAL;
    document.documentElement.style.setProperty('--ease', e.toFixed(3));
    freeBox.classList.toggle('all', e > 0.999);
  }

  DAYS.forEach((name) => {
    const day = document.createElement('div');
    day.className = 'day';
    const h = document.createElement('h2');
    h.textContent = name;
    h.appendChild(document.createElement('span'));
    const s = document.createElement('div');
    s.className = 'slots';
    day.append(h, s);
    week.appendChild(day);
    slots.push(s);
  });

  function span(cls, text) {
    const s = document.createElement('span');
    s.className = cls;
    s.textContent = text;
    return s;
  }

  function addCard(p, i) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'plan';
    el.style.setProperty('--hl', HL[(i * 3 + p[0]) % HL.length]);
    el.style.setProperty('--dur', p[2]);
    const draft = span('d', '');
    el.append(span('t', p[1]), span('w', p[3]), span('s', p[4]), draft);
    el.setAttribute('aria-label', DAYS[p[0]] + ' ' + p[1] + ', ' + p[3] + '. Try to cancel.');
    const card = { p, el, draft, state: 'on', busy: null };
    el.addEventListener('click', () => wobble(card));
    // keep each day in time order
    const sibs = cards.filter((c) => c.p[0] === p[0] && c.el.isConnected && PLANS.indexOf(c.p) > i)
      .sort((x, y) => PLANS.indexOf(x.p) - PLANS.indexOf(y.p));
    slots[p[0]].insertBefore(el, sibs.length ? sibs[0].el : null);
    cards.push(card);
    return card;
  }

  // You, trying to cancel something. You don't.
  async function type(card, text, ms) {
    for (let i = 1; i <= text.length; i++) {
      card.draft.textContent = text.slice(0, i);
      await sleep(calm.matches ? 0 : ms);
    }
  }
  async function untype(card, ms) {
    while (card.draft.textContent.length) {
      card.draft.textContent = card.draft.textContent.slice(0, -1);
      await sleep(calm.matches ? 0 : ms);
    }
  }
  const EXCUSES = ['so sorry, I don’t think I can ma', 'hey! really sorry but someth', 'I hate to do this but I', 'would you mind awfully if w'];
  const CAVES = ['see you there!', 'can’t wait!!', 'looking forward to it x', 'all good for this!'];
  let wobbles = 0;
  function wobble(card) {
    if (card.state !== 'on' || card.busy) return;
    const k = wobbles++;
    card.busy = (async () => {
      await type(card, EXCUSES[k % EXCUSES.length], 42);
      await sleep(700);
      await untype(card, 16);
      await sleep(250);
      if (card.state === 'on') {
        await type(card, CAVES[k % CAVES.length], 50);
        card.el.classList.add('sure');
        card.sure = true;
      }
      card.busy = null;
    })();
  }

  // sound: the phone buzzing on the table, only once the visitor has touched the page
  let ac = null;
  addEventListener('pointerdown', () => {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } }
    if (ac && ac.state === 'suspended') ac.resume();
  });
  addEventListener('keydown', () => { if (ac && ac.state === 'suspended') ac.resume(); });
  function buzz() {
    if (!ac || ac.state !== 'running') return;
    const t = ac.currentTime + 0.02;
    const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
    o.type = 'square'; o.frequency.value = 165;
    f.type = 'lowpass'; f.frequency.value = 420;
    g.gain.value = 0;
    [0, 0.19].forEach((d) => {
      g.gain.setValueAtTime(0, t + d);
      g.gain.linearRampToValueAtTime(0.05, t + d + 0.012);
      g.gain.setValueAtTime(0.05, t + d + 0.1);
      g.gain.linearRampToValueAtTime(0, t + d + 0.13);
    });
    o.connect(f).connect(g).connect(ac.destination);
    o.start(t); o.stop(t + 0.4);
  }

  function banner(who, msg, replyText, fuse) {
    return new Promise((done) => {
      note.textContent = '';
      const w = document.createElement('div'); w.className = 'who'; w.textContent = who;
      const m = document.createElement('div'); m.className = 'msg'; m.textContent = msg;
      note.append(w, m);
      let b = null, timer = 0, over = false;
      const finish = async () => {
        if (over) return;
        over = true;
        clearTimeout(timer);
        if (b) { b.classList.add('sent'); b.disabled = true; b.textContent = replyText + '  ✓'; }
        await sleep(replyText ? 1100 : 0);
        note.classList.remove('on');
        await sleep(calm.matches ? 0 : 450);
        done();
      };
      if (replyText) {
        b = document.createElement('button');
        b.type = 'button'; b.className = 'reply'; b.textContent = replyText;
        b.style.setProperty('--fuse', fuse + 'ms');
        b.addEventListener('click', finish);
        note.appendChild(b);
      }
      note.classList.add('on');
      buzz();
      timer = setTimeout(finish, fuse);
    });
  }

  async function collapse(card) {
    const el = card.el;
    if (!calm.matches) {
      el.style.height = el.offsetHeight + 'px';
      el.style.minHeight = '0';
      void el.offsetHeight;
      el.classList.add('gone');
      await sleep(720);
    }
    el.remove();
  }

  async function cancel(card) {
    if (card.busy) await card.busy;
    card.state = 'off';
    card.el.classList.add('off');
    card.el.disabled = true;
    card.draft.textContent = '';
    const reply = REPLIES[replyN++ % REPLIES.length];
    await banner(card.p[5], card.p[6], reply, 6500);
    await collapse(card);
    free += card.p[2];
    showFree();
  }

  function next() {
    const live = cards.filter((c) => c.state === 'on');
    if (!live.length) return null;
    // the ones you confirmed hold out longest
    const loose = live.filter((c) => !c.sure && !c.busy);
    const pool = loose.length ? loose : live;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  async function run() {
    header();
    showFree();
    PLANS.forEach((p, i) => addCard(p, i));
    for (;;) {
      await sleep(4200);
      for (let c = next(); c; c = next()) {
        await cancel(c);
        await sleep(1600 + Math.random() * 2600);
      }
      nothing.classList.add('on');
      await sleep(24000);
      // and then everyone reschedules
      await banner('Everyone', 'right!! rescheduling. how’s next week for you?', 'perfect!', 6500);
      nothing.classList.remove('on');
      weekOffset++;
      free = 0;
      cards = [];
      header();
      showFree();
      const order = PLANS.map((p, i) => i).sort(() => Math.random() - 0.5);
      for (const i of order) {
        addCard(PLANS[i], i);
        await sleep(calm.matches ? 0 : 420);
      }
    }
  }

  run();
})();
