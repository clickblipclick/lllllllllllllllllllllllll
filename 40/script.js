// Ask Dennis
// An invented building society's night batch, on a machine nobody left can read.
// Nothing here is data: the society, the staff, the accounts and every figure are invented.
(() => {
'use strict';
const $ = (s) => document.querySelector(s);
const out = $('#out'), inp = $('#in'), ps = $('#ps'), keys = $('#keys'), screen = $('#screen');
const paper = $('#paper'), sheet = $('#sheet'), feed = $('#feed'), barText = $('#barText'), barBtns = $('#barBtns');
const statusEl = $('#status');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const p2 = (n) => String(n).padStart(2, '0');
const p4 = (n) => String(n).padStart(4, '0');
const dmy = (d) => `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${p2(d.getFullYear() % 100)}`;
const hm = (d) => `${p2(d.getHours())}:${p2(d.getMinutes())}`;
const days = (n) => new Date(Date.now() + n * 864e5);
const wait = (ms) => new Promise((r) => setTimeout(r, calm ? Math.min(ms, 60) : ms));

const T0 = new Date();
const Y = T0.getFullYear();
const YY = Y % 100;            // this year, as the machine holds it
const BOND = (Y + 1) % 100;    // the year the new bond matures in
const OPEN = (Y + 5) % 100;    // the year the oldest open book was opened (95 years ago)
const OPENY = Y - 95;

// ---------------------------------------------------------------- memory
const KEY = 'l40';
const S = { P: null, O: null, F: null, me: null, notes: [], ed: {}, runs: 0, clean: null, visits: 0 };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* none */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* none */ } };
const P = () => (S.P == null ? BOND : S.P);
const O = () => (S.O == null ? 40 : S.O);
const F = () => (S.F == null ? 'M' : S.F);
const myTag = () => (S.me ? S.me + p2(YY) : null);
S.visits++;
const session = { prints: 0, runs: 0, changes: 0, notes: 0, lastFail: null };

// ---------------------------------------------------------------- the staff
const STAFF = {
  MO: ['OYELARAN, MAUREEN', 'CHIEF PROGRAMMER 1968-1989', 'LEFT        31.03.89  RETIRED', 'LAST LOGIN  31.03.89  17:30', 'PENSION     CEASED 11.2016'],
  DJH: ['HOLROYD, DENNIS J.', 'OPERATOR 1971. PROGRAMMER 1973-1999', 'LEFT        30.09.99  EARLY RETIREMENT', 'LAST LOGIN  30.09.99  16:58', 'ON CALL, UNPAID, UNTIL 2004', 'PENSION     CEASED 03.2011'],
  KB: ['BRENNAN, KATHLEEN', 'PROGRAMMER 1979-1996', 'LEFT        19.07.96  RESIGNED', 'LAST LOGIN  19.07.96  12:02', 'FORWARDING ADDRESS: NONE HELD'],
  PJW: ['WHITLOW, PETER J.', 'TRAINEE, THEN PROGRAMMER 1988-1993', 'LEFT        02.04.93  TO A BANK', 'LAST LOGIN  02.04.93  09:14', 'REFERENCE GIVEN 1993. NOTHING SINCE'],
  RSN: ['NANDAKUMAR, R. S.', 'CONTRACTOR (YEAR 2000) 1999-2000', 'LEFT        31.01.00  CONTRACT ENDED', 'LAST LOGIN  31.01.00  18:40', 'AGENCY NO LONGER TRADING'],
  TGL: ['LLEWELLYN, T. G.', 'PROGRAMMER 2003-2019', 'LEFT        28.06.19  DEPARTMENT CLOSED', 'LAST LOGIN  28.06.19  17:02', 'TELEPHONE ON FILE: NOT RECOGNISED'],
  NS: ['NIGHT SHIFT (SHARED LOGIN)', 'OPERATORS 1974-2006', 'LEFT        2006  REPLACED BY A TIMER', 'LAST LOGIN  24.12.06  06:00'],
};
const tagWho = (tag) => (tag || '').replace(/\d+$/, '');
const tagYear = (tag) => { const m = /(\d\d)$/.exec(tag || ''); if (!m) return ''; const y = +m[1]; return String(y >= 68 ? 1900 + y : 2000 + y); };

// ---------------------------------------------------------------- the listings
function sources() {
  const due = Y + 1;
  return {
    NIGHTLY: ['JOB', `* NIGHTLY. RUNS AT 0200 EVERY NIGHT@MO74
* INCLUDING CHRISTMAS. DO NOT RUN IT@MO74
* TWICE.@MO74
* YOU CAN RUN IT TWICE NOW. D.@DJH83
 STEP01 EXEC BACKUP@MO74
* COPIES THE LEDGERS TO TAPE.@MO74
* THERE IS NO TAPE. IT WRITES TO A@TGL09
* FILE CALLED TAPE.@TGL09
 STEP02 EXEC POSTING@MO74
* YESTERDAY'S COUNTER WORK.@MO74
 STEP03 EXEC DATECHK@DJH76
* CHECKS TODAY COMES AFTER YESTERDAY.@DJH76
* ONCE IT DID NOT. 29.02.76.@DJH76
 STEP04 EXEC INTCALC@MO74
* EVERY ACCOUNT, EVERY NIGHT.@MO74
 STEP05 EXEC SUSPENS@MO74
* SWEEPS THE ODD FRACTIONS OF A PENNY@MO74
* INTO ACCOUNT 0000019.@MO74
 STEP06 EXEC STMTPRT@KB82
 STEP07 EXEC OPENDAY@MO74
* TELLS THE BRANCHES THAT YESTERDAY@MO74
* HAPPENED. NO BRANCH OPENS UNTIL@MO74
* THIS STEP ENDS CLEAN.@MO74
*@NS85
*        I I I@NS85
*      (~~~~~~~)   HAPPY 40TH DENNIS@NS85
*      (_______)   FROM NIGHT SHIFT@NS85
*@NS85
* WHO PUT A CAKE IN PRODUCTION.@DJH85
* LEAVE IT IN.@DJH85
*@TGL19
* 28.06.19. I AM THE LAST ONE AND@TGL19
* TODAY IS MY LAST DAY. IT ALL RUNS.@TGL19
* I NEVER CHANGED A LINE I DID NOT@TGL19
* UNDERSTAND AND I ASK THE SAME OF@TGL19
* YOU. THE COMMENTS ARE TRUE. THEY@TGL19
* ARE ALL THERE IS. GOOD LUCK.@TGL19`],
    DATEUTL: ['CBL', `* DATEUTL. EVERY DATE IN THE SOCIETY@MO74
* COMES THROUGH HERE. DAY, MONTH,@MO74
* YEAR, TWO FIGURES EACH. THERE IS NO@MO74
* ROOM ON THE CARD FOR THE CENTURY@MO74
* AND NO NEED OF IT.@MO74
* THERE IS NOW A NEED OF IT.@DJH98
 DAY-NUMBER.@MO74
     COMPUTE DDD = DD + CUM-DAYS (MM).@MO74
     IF LEAP-YEAR AND MM > 2@MO74
         ADD 1 TO DDD.@MO74
 LEAP-TEST.@MO74
     DIVIDE YY BY 4 GIVING Q@MO74
         REMAINDER R.@MO74
* 2000 IS A LEAP YEAR. 1900 WAS NOT.@DJH98
* THE TEST ABOVE IS WRONG FOR 1900@DJH98
* AND RIGHT FOR 2000, BY LUCK. LEAVE.@DJH98
 EXPAND-YEAR.@DJH98
* FOUR MILLION RECORDS HOLD THE YEAR@DJH98
* AS TWO FIGURES AND I HAVE BEEN@DJH98
* GIVEN SIX WEEKS. SO: A WINDOW.@DJH98
* BELOW THE PIVOT A YEAR IS 20YY.@DJH98
* AT THE PIVOT OR OVER IT IS 19YY.@DJH98
     IF YY < PIVOT@DJH98
         COMPUTE CCYY = 2000 + YY@DJH98
     ELSE@DJH98
         COMPUTE CCYY = 1900 + YY.@DJH98
* I HAVE SET IT AT ${p2(BOND)}. THAT IS ${due - 1998} YEARS@DJH98
* OFF. I SHALL BE ${due - 1945} AND THIS MACHINE@DJH98
* SCRAP. IT WILL SEE US BOTH OUT.@DJH98
 77  PIVOT  PIC 99  VALUE ${p2(P())}.@DJH98#P
* IF YOU ARE READING THIS BECAUSE IT@DJH98
* DID NOT SEE US OUT, I AM SORRY.@DJH98
* MOVE THE PIVOT ON. BUT NOT PAST THE@DJH98
* OLDEST BOOK STILL OPEN, OR SHE WILL@DJH98
* BE READ AS NOT YET BORN. TODAY THAT@DJH98
* IS 0004417, OPENED IN ${p2(OPEN)}. ASK@DJH98
* BRANCH 03 HOW SHE IS BEFORE YOU GO@DJH98
* HIGHER. THEN WRITE DOWN WHAT YOU@DJH98
* DID, FOR THE NEXT ONE. D.@DJH98
* CHECKED FOR YEAR 2000. NO CHANGE.@RSN99
* AGREE WITH ALL OF THE ABOVE.@RSN99
* RANG BRANCH 03. SHE IS WELL.@TGL14`],
    INTCALC: ['CBL', `* INTCALC. INTEREST, NIGHTLY.@MO74
* WRITTEN DOWN FROM THE HAND LEDGER@MO74
* RULES OF ${OPENY} AS MISS PELL SAID@MO74
* THEM TO ME. SHE NEVER WROTE THEM@MO74
* DOWN. SHE DID THEM IN HER HEAD.@MO74
 DAILY-INTEREST.@MO74
     COMPUTE INT-DUE =@MO74
         BALANCE * RATE / 36500.@MO74
* 36500 AND NOT 36525. THE LEAP DAY@MO74
* IS A PRESENT TO THE MEMBER. (PELL)@MO74
 ROUNDING.@MO74
* THE ODD HALFPENNY GOES TO THE@MO74
* MEMBER. ALWAYS. IT IS THEIR SOCIETY.@MO74
* AUDITORS WANT IT ROUNDED TO THE@KB86
* SOCIETY. CHANGED.@KB86
* CHANGED BACK. SHOW ME THE MINUTE.@MO86
* BOARD MINUTE 86/114. CHANGED.@KB87
* MINUTE 87/31 RESCINDS 86/114. I@MO87
* WENT TO THE BOARD MYSELF.@MO87
* MAUREEN RETIRED ON FRIDAY. I AM@KB89
* LEAVING IT HER WAY. NOBODY TELL THE@KB89
* AUDITORS.@KB89
 77  FAVOUR  PIC X  VALUE '${F()}'.@KB89#F
* M = MEMBER. S = SOCIETY.@KB86
 SPECIAL-CASES.@MO74
* 0004417 MRS E ARKWRIGHT, BRANCH 03.@MO74
* A QUARTER POINT OVER THE BOOK RATE@MO74
* FOR LIFE. THE MANAGER PROMISED IT@MO74
* IN WRITING IN 1962 AFTER THE@MO74
* BUSINESS WITH THE ROOF. SHE HAS@MO74
* KEPT THE LETTER.@MO74
     IF ACCT-NO = 0004417@MO74
         ADD 0.25 TO RATE.@MO74
* DO NOT TOUCH. ASK DENNIS.@PJW91
* DENNIS SAYS ASK MAUREEN.@PJW91
* MAUREEN SAYS IT STAYS. (BY POST)@PJW91
 TERM-INTEREST.@KB82
* FOR BONDS WITH A MATURITY DATE.@KB82
* NOT RUN SINCE THE 1979 BONDS WERE@KB82
* PAID OFF. LEFT IN, IN CASE.@KB82
     CALL 'DATEUTL' USING MAT-DATE.@KB82
     COMPUTE TERM-DAYS =@KB82
         MAT-DAYNO - TODAY-DAYNO.@KB82
     IF TERM-DAYS < 0@KB82
         GO TO ABEND-TERM.@KB82#A
* IF YOU HAVE LANDED HERE THE SUM IS@DJH98
* RIGHT AND THE DATE IS WRONG. SEE@DJH98
* DATEUTL, EXPAND-YEAR.@DJH98`],
    STMTPRT: ['CBL', `* STMTPRT. STATEMENTS, AND BRANCH@KB82
* TOTALS FOR THE MANAGERS' MORNING.@KB82
 01  BR-TABLE.@KB82
     05  BR-TOT  OCCURS ${p2(O())} TIMES.@KB82#O
* 40 IS PLENTY. WE HAVE 11 BRANCHES@KB82
* AND THE BOARD WILL NOT PAY FOR A@KB82
* TWELFTH.@KB82
* THE REGION IS 4K AND A SLOT IS 96@KB82
* BYTES. 42 IS THE WALL. AFTER THAT@KB82
* SOMEBODY MUST BUY STORE.@KB82
* 23 = THE AGENCIES. 31 = POSTAL.@PJW92
* 39 = CASH MACHINES, ALL OF THEM.@RSN99
* 40 = TELEPHONE. THAT IS THE LAST@TGL11
* SLOT. I HAVE TOLD THEM. TWICE.@TGL11
 ADD-TO-BRANCH.@KB82
     ADD AMOUNT TO BR-TOT (BRANCH-NO).@KB82#B
 GREETING.@MO74
* IN DECEMBER PRINT 'A HAPPY@MO74
* CHRISTMAS TO ALL OUR MEMBERS' AT@MO74
* THE FOOT. MISS PELL ALWAYS WROTE IT@MO74
* ON BY HAND.@MO74
     IF MM = 12 MOVE XMAS-LINE TO FOOT.@MO74
* TAKEN OUT ON INSTRUCTION.@TGL08
* PUT BACK. 212 LETTERS.@TGL08
 PAPER.@KB82
* NOBODY HAS HAD A PAPER STATEMENT@TGL17
* SINCE 2016. IT STILL COMPOSES EVERY@TGL17
* PAGE AND THE PAGE GOES TO A FILE@TGL17
* THAT THE WEB SITE READS. DO NOT@TGL17
* TIDY THIS UP.@TGL17`],
  };
}
const ORDER = ['NIGHTLY', 'DATEUTL', 'INTCALC', 'STMTPRT'];

// A file as numbered lines, with the visitor's own comments slotted in below the lines they were left on.
function fileLines(name) {
  const [ext, text] = sources()[name];
  const rows = [];
  text.split('\n').forEach((raw, i) => {
    const at = raw.lastIndexOf('@');
    let tag = raw.slice(at + 1), key = null;
    const h = tag.indexOf('#');
    if (h >= 0) { key = tag.slice(h + 1); tag = tag.slice(0, h); }
    if (key && S.ed[key]) tag = S.ed[key];
    rows.push({ no: (i + 1) * 10, text: raw.slice(0, at), tag, key, base: i });
    let k = 0;
    for (const n of S.notes) if (n.f === name && n.i === i) rows.push({ no: (i + 1) * 10 + ++k, text: '* ' + n.t, tag: n.g, mine: true, base: i });
  });
  rows.ext = ext; rows.name = name;
  return rows;
}
const findFile = (w) => { w = (w || '').toUpperCase().replace(/\..*$/, ''); return w ? ORDER.find((n) => n === w) || ORDER.find((n) => n.startsWith(w)) : null; };
const lineOfKey = (name, key) => fileLines(name).find((r) => r.key === key).no;
const linesBy = (who) => ORDER.reduce((a, n) => a + fileLines(n).filter((r) => tagWho(r.tag) === who).length, 0);

// ---------------------------------------------------------------- sound (silent until the first touch or key)
let ac = null, loud = true, noiseBuf = null;
function wake() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  try {
    ac = new AC();
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch (e) { ac = null; }
}
function burst(freq, dur, vol, when = 0) {
  if (!ac || !loud) return;
  const t = ac.currentTime + when, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  s.connect(f).connect(g).connect(ac.destination); s.start(t, Math.random() * 0.3, dur + 0.02);
}
function tone(freq, dur, vol, when = 0) {
  if (!ac || !loud) return;
  const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain();
  o.type = 'square'; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.setValueAtTime(vol, t + dur - 0.02); g.gain.linearRampToValueAtTime(0, t + dur);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + 0.02);
}
const tick = () => burst(2600, 0.018, 0.02);
const chatter = (n) => { for (let i = 0; i < n; i++) { burst(1500 + Math.random() * 900, 0.05, 0.05, i * 0.062); if (i % 3 === 0) burst(240, 0.04, 0.05, i * 0.062); } };

// ---------------------------------------------------------------- the screen
let busy = false, pending = null, off = false;
function put(text, cls) {
  const row = document.createElement('div');
  if (cls) row.className = cls;
  const re = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g; let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) row.append(text.slice(last, m.index));
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tok'; b.dataset.cmd = m[1]; b.textContent = m[2] || m[1];
    row.append(b); last = re.lastIndex;
  }
  if (last < text.length) row.append(text.slice(last));
  out.append(row);
  while (out.childElementCount > 500) out.firstElementChild.remove();
  out.scrollTop = out.scrollHeight;
}
async function say(lines, cls, gap = 26) {
  for (const l of [].concat(lines)) { put(l, cls); tick(); if (!calm) await wait(gap); }
}
function setKeys(list) {
  keys.textContent = '';
  for (const [label, cmd, hot, id] of list) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.dataset.cmd = cmd; if (hot) b.className = 'hot'; if (id) b.id = id;
    keys.append(b);
  }
}
const mainKeys = () => setKeys([['HELP', 'HELP'], ['DIR', 'DIR'], ['MAIL' + (unread() ? ' *' : ''), 'MAIL', unread() > 0], ['RUN NIGHTLY', 'RUN NIGHTLY'], ['WHO', 'WHO'], ['PAPER', '\u0001PAPER', 0, 'pk']]);
function ask(label, note) {
  ps.textContent = label + '>';
  setKeys([['CANCEL', '\u0001CANCEL']]);
  if (note) put(note, 'dim');
  busy = false;
  return new Promise((res) => { pending = (v) => { ps.textContent = 'READY>'; busy = true; res(v); }; });
}
function submit(raw) {
  wake();
  if (off) return logon();
  const v = raw.replace(/[\u0000-\u001f]/g, '').trim().toUpperCase();
  if (pending) { const r = pending; pending = null; put(ps.textContent + ' ' + v, 'me'); r(v); return; }
  if (busy || !v) return;
  exec(v);
}
$('#line').addEventListener('submit', (e) => { e.preventDefault(); const v = inp.value; inp.value = ''; submit(v); });
function press(cmd) {
  wake();
  if (off) return logon();
  if (cmd === '\u0001PAPER') { paper.classList.toggle('show'); return; }
  if (cmd === '\u0001CANCEL') { if (pending) { const r = pending; pending = null; put('CANCELLED', 'dim'); r(''); } return; }
  if (pending || busy) return;
  exec(cmd);
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-cmd]');
  if (b) { press(b.dataset.cmd); return; }
  if (e.target.closest('#screen')) {
    wake();
    if (off) return logon();
    if (!String(getSelection())) inp.focus({ preventScroll: true });
  }
});
document.addEventListener('keydown', (e) => {
  wake();
  if (off && e.key === 'Enter') { e.preventDefault(); logon(); return; }
  if (e.key === 'Escape') { if (paper.classList.contains('show')) paper.classList.remove('show'); else if (pending) press('\u0001CANCEL'); inp.focus(); return; }
  if (e.target === inp || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.closest && e.target.closest('button') && (e.key === 'Enter' || e.key === ' ' || e.key === 'Tab')) return;
  if (e.key.length === 1 && e.key !== ' ') inp.focus();
});

// ---------------------------------------------------------------- the printer
let onPaper = null, selNo = null;
async function printFile(name, focusNo, quiet) {
  const rows = fileLines(name);
  onPaper = name; selNo = null; session.prints++;
  feed.textContent = '';
  const head = (t) => { const d = document.createElement('div'); d.className = 'hd'; d.textContent = t; feed.append(d); };
  head(`THRALE & MARSH MUTUAL     ${name}.${rows.ext}`);
  head(`${dmy(new Date())} ${hm(new Date())}   ${rows.length} LINES   BY/YEAR`);
  head('');
  if (!quiet) { paper.classList.add('show'); chatter(Math.min(26, rows.length)); }
  sheet.scrollTop = 0;
  let i = 0, target = null;
  for (const r of rows) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ln' + (r.mine || (r.key && S.ed[r.key]) ? ' mine' : '');
    b.dataset.no = r.no; b.dataset.tag = r.tag; b.dataset.key = r.key || '';
    b.textContent = `${p4(r.no)} ${r.text.padEnd(40)} ${r.tag}`;
    feed.append(b);
    if (focusNo && r.no === focusNo) target = b;
    if (!calm && !quiet && ++i % 3 === 0) await wait(22);
  }
  if (target) { pick(target); target.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); } else showBar();
}
function showBar(b) {
  barBtns.textContent = '';
  const add = (label, cmd) => { const x = document.createElement('button'); x.type = 'button'; x.textContent = label; x.dataset.cmd = cmd; barBtns.append(x); };
  if (!b) { barText.textContent = onPaper ? 'TOUCH A LINE TO ASK WHOSE IT IS.' : 'NOTHING PRINTED YET.'; return; }
  const who = tagWho(b.dataset.tag), no = b.dataset.no;
  const nm = STAFF[who] ? STAFF[who][0] : who === S.me ? 'YOU' : '';
  const n = feed.querySelectorAll('.same').length + 1;
  barText.textContent = `${p4(no)}  ${who} ${tagYear(b.dataset.tag)}  ${nm}  (${n} LINE${n > 1 ? 'S' : ''} HERE)`;
  add('WHO ' + who, 'WHO ' + who);
  add('NOTE', `NOTE ${onPaper} ${no}`);
  if ('PFO'.includes(b.dataset.key) && b.dataset.key) add('EDIT', `EDIT ${onPaper} ${no}`);
}
function pick(b) {
  const who = tagWho(b.dataset.tag);
  feed.querySelectorAll('.ln').forEach((x) => { x.classList.remove('sel'); x.classList.toggle('same', x !== b && tagWho(x.dataset.tag) === who); });
  b.classList.add('sel'); selNo = +b.dataset.no; showBar(b);
}
feed.addEventListener('click', (e) => { const b = e.target.closest('.ln'); if (b) { wake(); pick(b); } });
barBtns.addEventListener('click', () => { paper.classList.remove('show'); });
$('#tear').addEventListener('click', () => paper.classList.remove('show'));
function printBlank() {
  feed.textContent = '';
  const d = document.createElement('div'); d.className = 'empty';
  d.textContent = '\n\n   (THE PRINTER IS LOADED AND IDLE.\n    LIST A FILE AND IT COMES OUT HERE.)';
  feed.append(d); showBar();
}

// ---------------------------------------------------------------- mail
const mail = [];
const unread = () => mail.filter((m) => !m.read).length;
function post(from, body) { mail.push({ from, at: new Date(), body, read: false }); if (!pending && !busy) mainKeys(); }
function deadline() {
  const d = new Date(), h = d.getHours();
  if (h < 9) { const m = (9 * 60) - (h * 60 + d.getMinutes()); return `THE BRANCHES OPEN AT 09:00. THAT IS ${Math.floor(m / 60)}H ${p2(m % 60)}M FROM NOW.`; }
  if (h < 17) return 'THE BRANCHES OPENED AT 09:00 WITH THE DAY BEFORE YESTERDAY\'S MONEY ON EVERY SCREEN.';
  return 'THE BRANCHES SHUT AT 17:00 AFTER A DAY OF STALE BALANCES, AND TONIGHT\'S RUN IS DUE AT 02:00 ON TOP OF THIS ONE.';
}
const FEN = 'A. FENWICK, DUTY OPERATIONS';

// ---------------------------------------------------------------- the night's work
function verdict() {
  if (P() <= YY) return 3;
  if (P() <= BOND) return 4;
  if (P() > OPEN) return 44;
  if (O() < 41) return 6;
  if (O() > 42) return 66;
  return 0;
}
const windowEnd = () => new Date(2000 + P() - 1 + (P() - 1 < YY ? 100 : 0), 0, 1); // first night a one-year bond reaches the pivot
async function runNightly() {
  S.runs++; session.runs++; save();
  const t = Date.now(); let sec = 0;
  const st = () => { const d = new Date(t + sec * 1000); return `${hm(d)}:${p2(d.getSeconds())}`; };
  const step = async (n, name, ms, res) => {
    put(`${st()} STEP0${n} ${name.padEnd(8)} ..`); tick();
    await wait(ms); sec += Math.max(1, Math.round(ms / 350));
    out.lastElementChild.textContent = `${st()} STEP0${n} ${name.padEnd(8)} ${res}`;
    out.scrollTop = out.scrollHeight;
  };
  const v = verdict();
  const abend = async (lines, mailBody) => {
    tone(196, 0.5, 0.05);
    await say(['*** ABEND ***', ...lines, 'NIGHTLY DID NOT END CLEAN.'], null, 60);
    S.clean = null; save();
    const same = session.lastFail === v; session.lastFail = v;
    setTimeout(() => { post(FEN, same ? ['SAME MESSAGE AS LAST TIME. I CAN READ THAT MUCH.', deadline()] : mailBody); if (!busy && !pending) say('YOU HAVE NEW [[MAIL]].', 'dim'); }, 2600);
  };
  await say([`${st()} NIGHTLY STARTED BY ${S.me || 'AGENCY'}`, '']);
  await step(1, 'BACKUP', 700, 'OK  214 REELS TO "TAPE"');
  await step(2, 'POSTING', 900, 'OK  3,118 ITEMS');
  if (v === 3) {
    await step(3, 'DATECHK', 500, 'FAILED');
    return abend([`TODAY ${dmy(new Date())} READ AS ${p2(new Date().getDate())}.${p2(new Date().getMonth() + 1)}.19${p2(YY)}`, 'TODAY IS BEFORE YESTERDAY.', `SEE [[LIST DATEUTL ${lineOfKey('DATEUTL', 'P')}|DATEUTL ${p4(lineOfKey('DATEUTL', 'P'))}]]`],
      ['IT IS NOW FAILING EARLIER THAN IT WAS. I DO NOT KNOW WHAT A PIVOT IS BUT THE MACHINE NOW THINKS IT IS ' + (1900 + YY) + '.', 'THE SOCIETY DID EXIST THEN. THE MACHINE DID NOT.']);
  }
  await step(3, 'DATECHK', 500, 'OK  TODAY AFTER YESTERDAY');
  if (v === 4) {
    const mat = days(364), ln = lineOfKey('INTCALC', 'A');
    await step(4, 'INTCALC', 1300, 'FAILED');
    return abend([`INTCALC LINE ${p4(ln)}  TERM-DAYS NEGATIVE`, `BOND [[ENQ 0031206|0031206]] MATURES ${dmy(mat)}`, `             READ AS ${p2(mat.getDate())}.${p2(mat.getMonth() + 1)}.19${p2(BOND)}`, `SEE [[LIST INTCALC ${ln}|INTCALC ${p4(ln)}]]`],
      ['NO CHANGE THEN.', deadline()]);
  }
  if (v === 44) {
    await step(4, 'INTCALC', 1100, 'FAILED');
    return abend(['INTCALC  ACCOUNT NOT YET OPENED', `BOOK [[ENQ 0004417|0004417]] OPENED 02.05.${p2(OPEN)}`, `             READ AS 02.05.20${p2(OPEN)}`, `SEE [[LIST DATEUTL ${lineOfKey('DATEUTL', 'P')}|DATEUTL ${p4(lineOfKey('DATEUTL', 'P'))}]]`],
      ['I RANG BRANCH 03 AT HOME, AS THE LISTING APPARENTLY SAYS TO. MRS ARKWRIGHT WAS IN ON THURSDAY FOR HER INTEREST AND IS, QUOTE, VERY MUCH WITH US. SHE IS ' + (Y - OPENY) + '.', 'WHY IS A COMPUTER ASKING AFTER HER?']);
  }
  await step(4, 'INTCALC', 1500, 'OK  61,204 BOOKS, 1 SPECIAL');
  await step(5, 'SUSPENS', 600, F() === 'M' ? 'OK  3,019 HALFPENNIES OUT' : 'OK  3,019 HALFPENNIES KEPT');
  if (v === 6) {
    await step(6, 'STMTPRT', 900, 'FAILED');
    return abend([`SUBSCRIPT 41 OUTSIDE BR-TOT (${O()})`, 'BRANCH 41 IS NOT IN THE LISTING', `SEE [[LIST STMTPRT ${lineOfKey('STMTPRT', 'B')}|STMTPRT ${p4(lineOfKey('STMTPRT', 'B'))}]]`],
      ['STEP 6. IT HAS NOT REACHED STEP 6 ALL NIGHT. WHATEVER YOU DID, IT WAS THE RIGHT SORT OF THING.', 'BRANCH 41 IS THE TELEPHONE APP. IT WENT LIVE YESTERDAY AS ITS OWN BRANCH. NOBODY ASKED THE MACHINE.']);
  }
  if (v === 66) {
    await step(6, 'STMTPRT', 400, 'FAILED');
    return abend([`STMTPRT WILL NOT LOAD`, `${O()} SLOTS X 96 = ${O() * 96} BYTES`, 'REGION IS 4096', `SEE [[LIST STMTPRT ${lineOfKey('STMTPRT', 'O')}|STMTPRT ${p4(lineOfKey('STMTPRT', 'O'))}]]`],
      ['IT SAYS IT WANTS MORE STORE. THE PEOPLE WHO SOLD US STORE STOPPED ANSWERING IN 2003.', deadline()]);
  }
  const xmas = new Date().getMonth() === 11;
  await step(6, 'STMTPRT', 1200, 'OK  4,870 PAGES' + (xmas ? ' + GREETING' : ' TO FILE'));
  await step(7, 'OPENDAY', 800, 'OK  41 BRANCHES TOLD');
  tone(523, 0.12, 0.04); tone(784, 0.25, 0.04, 0.14);
  const end = windowEnd(), nights = Math.max(0, Math.ceil((end - Date.now()) / 864e5));
  const first = !S.clean; S.clean = dmy(new Date()); save(); session.lastFail = null;
  await say(['', `${st()} NIGHTLY ENDED CLEAN`, '', ` YEARS UNDERSTOOD    19${p2(P())} TO 20${p2(P() - 1)}`, ` NEXT FAILURE        ${dmy(end)}`, ` NIGHTS UNTIL THEN   ${nights.toLocaleString('en-GB')}`,
    ` BRANCH SLOTS FREE   ${O() - 41}`, ` ROUNDING FAVOURS    ${F() === 'M' ? 'THE MEMBER' : 'THE SOCIETY'}`, ` PROGRAMMERS, STAFF  0`, ` PROGRAMMERS, HERE   1`, ''], null, 70);
  if (first) {
    await say([`CHANGES BY ${S.me} THIS SESSION: ${session.changes}`, `COMMENTS LEFT FOR THE NEXT ONE: ${S.notes.length}`, '', 'ADD ANYTHING ELSE THEY SHOULD KNOW WITH', 'NOTE, THEN [[LOGOUT]]. THE COMMENTS STAY.']);
    setTimeout(() => {
      const b = ['IT IS THROUGH. THE BRANCHES HAVE TODAY.', `I DO NOT KNOW WHAT YOU CHANGED AND I GATHER NOBODY WILL UNTIL ${end.getFullYear()}, WHEN I SHALL BE RETIRED AND IT WILL BE SOMEBODY ELSE'S NIGHT.`, 'THANK YOU. INVOICE THE AGENCY.'];
      if (F() === 'S') b.push('PS. AUDIT HAVE BEEN ASKING ABOUT THE HALFPENNIES SINCE 1986. I HAVE NOT SEEN YOUR CHANGE AND I SUGGEST NOR HAVE YOU.');
      post(FEN, b); if (!busy && !pending) say('YOU HAVE NEW [[MAIL]].', 'dim');
    }, 3000);
  }
}

// ---------------------------------------------------------------- change control
async function whoAmI() {
  if (S.me) return true;
  await say(['CHANGE CONTROL: EVERY LINE CARRIES THE', 'INITIALS OF WHOEVER WROTE IT. HOUSE RULE, 1974.']);
  for (;;) {
    const v = await ask('YOUR INITIALS');
    if (!v) return false;
    if (!/^[A-Z]{2,3}$/.test(v)) { await say('TWO OR THREE LETTERS.'); continue; }
    if (STAFF[v]) { await say(`${v} IS ${STAFF[v][0].replace(/\.$/, '')}. THEY ARE NOT YOU.`); continue; }
    if (['RUN', 'DIR', 'WHO', 'ENQ', 'CAL', 'LS', 'CAT'].includes(v)) { await say('THAT IS A COMMAND, NOT A PERSON.'); continue; }
    S.me = v; save(); return true;
  }
}
async function comment(why) {
  for (;;) {
    const v = await ask('COMMENT', why);
    if (!v) return null;
    const t = v.replace(/[^A-Z0-9 .,;:'"?!()\/&+=%-]/g, '').slice(0, 38).trim();
    if (!t) { await say('PLAIN LETTERS AND FIGURES.'); continue; }
    return t;
  }
}
async function cmdNote(a) {
  const name = findFile(a[0]), no = parseInt(a[1], 10);
  if (!name || !no) return say(['NOTE name line', ' E.G. NOTE DATEUTL 300   (OR TOUCH A LINE ON THE PAPER)']);
  const rows = fileLines(name), row = rows.find((r) => r.no === no);
  if (!row) return say(`${name} HAS NO LINE ${p4(no)}.`);
  if (S.notes.filter((n) => n.f === name && n.i === row.base).length >= 9) return say('NO ROOM. THE LINES ARE FULL JUST THERE.');
  if (!(await whoAmI())) return;
  await say([`BELOW ${name} ${p4(row.base * 10 + 10)}:`, ` ${rows.find((r) => r.no === row.base * 10 + 10).text.trim()}`]);
  const t = await comment('UP TO 38 LETTERS. IT WILL BE READ BY SOMEONE YOU WILL NOT MEET.');
  if (!t) return;
  S.notes.push({ f: name, i: row.base, t, g: myTag() }); session.notes++; save();
  const n = fileLines(name).filter((r) => r.base === row.base).pop();
  await say([`FILED AS ${name} ${p4(n.no)}  ${myTag()}`, 'NOBODY HAS EVER DELETED A COMMENT HERE.']);
  printFile(name, n.no);
}
async function cmdEdit(a) {
  const name = findFile(a[0]), no = parseInt(a[1], 10);
  if (!name || !no) return say(['EDIT name line', ' E.G. EDIT DATEUTL 300']);
  const row = fileLines(name).find((r) => r.no === no);
  if (!row) return say(`${name} HAS NO LINE ${p4(no)}.`);
  if (row.text.startsWith('*')) return say(['THAT IS A COMMENT. COMMENTS ARE NOT AMENDED.', `ANSWER IT INSTEAD: [[NOTE ${name} ${no}]]`]);
  if (!row.key || !'PFO'.includes(row.key)) return say([`${name} ${p4(no)} IS LOGIC, AND FROZEN.`, 'CHANGE CONTROL 1999/14: NO LOGIC IS ALTERED', 'WITHOUT A STAFF PROGRAMMER. THERE ARE NONE.', 'A LINE HOLDING A VALUE MAY BE AMENDED.']);
  if (!(await whoAmI())) return;
  await say([`${name} ${p4(no)}  ${row.tag}`, ` ${row.text.trim()}`]);
  let val;
  for (;;) {
    const v = await ask('NEW VALUE');
    if (!v) return;
    if (row.key === 'F') { if (v === 'M' || v === 'S') { val = v; break; } await say('M OR S.'); continue; }
    if (/^\d{1,2}$/.test(v)) { val = +v; break; }
    await say('PIC 99: TWO FIGURES, 00 TO 99.');
  }
  const cur = row.key === 'P' ? P() : row.key === 'O' ? O() : F();
  if (val === cur) return say('THAT IS WHAT IT SAYS ALREADY.');
  const t = await comment('NO CHANGE IS TAKEN WITHOUT A COMMENT. SAY WHAT YOU DID AND WHY.');
  if (!t) return say('NOT CHANGED.');
  S[row.key] = val; S.ed[row.key] = myTag(); S.clean = null;
  S.notes.push({ f: name, i: row.base, t, g: myTag() }); session.changes++; save();
  const now = fileLines(name).find((r) => r.no === no);
  await say(['AMENDED.', `${name} ${p4(no)}  ${now.tag}`, ` ${now.text.trim()}`, `THE LINE IS YOURS NOW. [[RUN NIGHTLY]] TO TRY IT.`]);
  if (row.key === 'F') await say(val === 'S' ? 'KB86 AND KB87 DID THIS. MO UNDID IT TWICE.' : 'AS MO HAD IT.', 'dim');
  printFile(name, no);
}

// ---------------------------------------------------------------- commands
async function cmdWho(a) {
  const w = tagWho((a[0] || '').toUpperCase());
  if (!w) {
    const rows = Object.keys(STAFF).map((k) => ` [[WHO ${k}|${k.padEnd(4)}]] ${STAFF[k][1].replace(/^.*?(\d{4}.*)$/, '$1').slice(-9).padEnd(10)} ${String(linesBy(k)).padStart(3)} LINES`);
    if (S.me) rows.push(` [[WHO ${S.me}|${S.me.padEnd(4)}]] ${String(Y).padEnd(10)} ${String(linesBy(S.me)).padStart(3)} LINES`);
    return say(['LOGGED ON: 1  (YOU)', 'ON STAFF WHO CAN READ THIS MACHINE: 0', '', 'WHOSE LINES RUN EVERY NIGHT:', ...rows]);
  }
  if (w === 'PELL' || w === 'MISS') return say(['PELL, MISS D.  CHIEF CLERK 1929-1971', 'NEVER HAD A LOGIN. SEE [[LIST INTCALC 10|INTCALC]].', 'THE RULES ARE HERS. THE MACHINE IS HER, SLOWER.']);
  if (w === 'DENNIS') return cmdWho(['DJH']);
  if (w === 'MAUREEN') return cmdWho(['MO']);
  if (S.me && w === S.me) return say([`${S.me}  AGENCY CONTRACTOR, ON CALL`, `JOINED      ${dmy(T0)}`, `LEAVES      ${dmy(new Date())}`, `LINES STILL RUNNING EVERY NIGHT: ${linesBy(S.me)}`, 'NOBODY HERE KNOWS YOUR NAME EITHER.']);
  const s = STAFF[w];
  if (!s) return say(`NO ${w} ON THE STAFF FILE.`);
  await say([`${w}  ${s[0]}`, ...s.slice(1), `LINES STILL RUNNING EVERY NIGHT: ${linesBy(w)}`]);
  if (w === 'DJH') await say('MAILBOX CLOSED 30.09.99. 3 UNREAD.', 'dim');
}
async function cmdMail() {
  const fresh = mail.filter((m) => !m.read);
  const show = fresh.length ? fresh : mail.slice(-1);
  if (!fresh.length) await say('NO NEW MAIL. THE LAST ONE WAS:', 'dim');
  for (const m of show) {
    m.read = true;
    await say(['', `FROM ${m.from}`, `SENT ${dmy(m.at)} ${hm(m.at)}`], 'dim');
    await say(m.body);
  }
  await say('');
}
async function cmdEnq(a) {
  const n = (a[0] || '').replace(/\D/g, '');
  if (!n) return say('ENQ account   E.G. ENQ 0004417');
  const no = +n, thu = (() => { const d = new Date(); do d.setDate(d.getDate() - 1); while (d.getDay() !== 4); return d; })();
  if (no === 4417) return say(['0004417  ARKWRIGHT, MRS E.    BRANCH 03', `OPENED   02.05.${p2(OPEN)}  ONE SHILLING,`, '         BY HER FATHER, IN HER NAME', 'BALANCE  2,114.07', 'RATE     BOOK + 0.25  SEE [[LIST INTCALC 260|INTCALC 0260]]', `LAST AT THE COUNTER   ${dmy(thu)}`, 'DEATH NOTIFIED        NO']);
  if (no === 19) return say(['0000019  SUSPENSE: ODD FRACTIONS', 'OPENED   01.04.74', `BALANCE  ${F() === 'M' ? '0.00' : '15.09'}`, 'GIVEN TO MEMBERS IN HALFPENNIES', `SINCE 1974            9,412.33`, 'SEE [[LIST INTCALC 120|INTCALC 0120]]']);
  if (no === 31206) return say(['0031206  ONE-YEAR BOND  (PRODUCT 0312, NEW)', `SOLD     ${dmy(days(-1))}  BRANCH 41`, `MATURES  ${dmy(days(364))}`, 'BRANCH 41 IS NOT IN THE BRANCH LISTING', 'FIRST DATED PRODUCT SINCE 1979']);
  return say([`${String(no).padStart(7, '0')}  A MEMBER.`, 'MEMBERS\' BOOKS ARE NOT SHOWN TO CONTRACTORS.']);
}
async function cmdFind(a) {
  const w = a.join(' ');
  if (w.length < 2) return say('FIND word');
  const hits = [];
  for (const n of ORDER) for (const r of fileLines(n)) if (r.text.includes(w)) hits.push(`[[LIST ${n} ${r.no}|${n} ${p4(r.no)}]] ${r.tag}`);
  if (!hits.length) return say(`"${w}" IS NOT WRITTEN DOWN ANYWHERE.`);
  await say([`"${w}": ${hits.length} LINE${hits.length > 1 ? 'S' : ''}`, ...hits.slice(0, 14).map((h) => ' ' + h)]);
  if (hits.length > 14) await say(` AND ${hits.length - 14} MORE.`, 'dim');
}
async function cmdCal() {
  const d = new Date(), y = d.getFullYear(), m = d.getMonth();
  const names = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
  const L = ['', `        ${names[m]} ${y}`, '', '    MON TUE WED THU FRI SAT SUN'];
  let row = '    ' + '    '.repeat((new Date(y, m, 1).getDay() + 6) % 7);
  const last = new Date(y, m + 1, 0).getDate();
  for (let i = 1; i <= last; i++) {
    row += (i === d.getDate() ? '*' + p2(i) : ' ' + String(i).padStart(2)) + ' ';
    if ((new Date(y, m, i).getDay() + 6) % 7 === 6 || i === last) { L.push(row); row = '    '; }
  }
  L.push('', '    * = TONIGHT', '', '    CAL. WRITTEN ON THE QUIET FOR', '    NIGHT SHIFT, WHO HAD NO WINDOW', '    AND NO CALENDAR.  D. 1979', '', `    PRINTED ${S.runs + S.visits + 9861} TIMES`);
  onPaper = null; feed.textContent = ''; paper.classList.add('show'); chatter(14); session.prints++;
  for (const t of L) { const e = document.createElement('div'); e.className = 'hd'; e.textContent = t; feed.append(e); }
  showBar(); barText.textContent = 'CAL.JOB  DJH79';
  await say('CAL: ON THE PRINTER.');
}
const HELP = ['COMMANDS', ' DIR              WHAT IS ON THE DISC', ' LIST name        PRINT A FILE', ' FIND word        WHERE A WORD IS WRITTEN', ' WHO  initials    WHOSE A LINE IS', ' RUN  NIGHTLY     DO THE NIGHT\'S WORK', ' EDIT name line   AMEND A VALUE', ' NOTE name line   ADD A COMMENT BELOW A LINE', ' ENQ  account     LOOK AT AN ACCOUNT', ' MAIL             READ YOUR MAIL', ' QUIET            PRINTER NOISE OFF, OR ON', ' LOGOUT', 'THE LAST COLUMN OF A LISTING SAYS WHO WROTE', 'THE LINE AND IN WHAT YEAR. ON THE PAPER,', 'TOUCH ANY LINE.'];
async function exec(v) {
  busy = true;
  put('READY> ' + v, 'me');
  const a = v.split(/\s+/), c = a.shift();
  try {
    if (c === 'HELP' || c === '?') await say(HELP);
    else if (c === 'DIR' || c === 'LS') {
      await say([' NAME         LINES  LAST HAND', ...ORDER.map((n) => { const r = fileLines(n); const lastTag = r.reduce((b, x) => (+tagYear(x.tag) >= +tagYear(b) ? x.tag : b), 'MO74'); return ` [[LIST ${n}|${(n + '.' + r.ext).padEnd(12)}]] ${String(r.length).padStart(5)}  ${lastTag}`; }),
        ' [[RUN CAL|CAL.JOB     ]]    31  DJH79', ' STAFF.DAT        8  [[WHO|WHO]]', '', '4 PROGRAMS. NO MANUAL. THE MANUAL WAS', 'MISS PELL.']);
    } else if (['LIST', 'TYPE', 'CAT', 'PRINT', 'READ', 'OPEN'].includes(c)) {
      const n = findFile(a[0]);
      if (!n) await say(a[0] && /^CAL|^STAFF/.test(a[0]) ? 'THAT ONE IS NOT FOR READING. TRY [[RUN CAL]] OR [[WHO]].' : 'LIST name   SEE [[DIR]]');
      else { await say(`${n}: ON THE PRINTER.`); await printFile(n, parseInt(a[1], 10) || 0); }
    } else if (c === 'RUN' || c === 'EXEC' || c === 'SUBMIT') {
      const w = a[0] || '';
      if (w.startsWith('CAL')) await cmdCal();
      else if (!w || 'NIGHTLY'.startsWith(w)) await runNightly();
      else if (findFile(w)) await say([`${findFile(w)} IS NOT RUN BY HAND. IT IS A STEP OF`, '[[RUN NIGHTLY|NIGHTLY]] AND ONLY MAKES SENSE AFTER THE STEPS BEFORE IT.']);
      else await say(`NO JOB CALLED ${w}.`);
    } else if (c === 'NIGHTLY') await runNightly();
    else if (c === 'CAL') await cmdCal();
    else if (c === 'EDIT' || c === 'AMEND' || c === 'CHANGE') await cmdEdit(a);
    else if (c === 'NOTE' || c === 'COMMENT') await cmdNote(a);
    else if (c === 'WHO' || c === 'BLAME' || c === 'FINGER') await cmdWho(a);
    else if (c === 'MAIL') { if (a[0] && STAFF[tagWho(a[0])]) await say([`MAIL TO ${tagWho(a[0])} CANNOT BE DELIVERED.`, 'THE MAILBOX IS CLOSED. WRITE IT IN THE', 'LISTING. THAT IS WHERE THEY ALL WROTE TO', 'EACH OTHER.']); else await cmdMail(); }
    else if (c === 'ENQ' || c === 'ENQUIRY' || c === 'ACCOUNT') await cmdEnq(a);
    else if (c === 'FIND' || c === 'GREP' || c === 'SEARCH') await cmdFind(a);
    else if (c === 'QUIET' || c === 'SOUND') { loud = !loud; await say(loud ? 'PRINTER NOISE ON.' : 'PRINTER NOISE OFF.'); }
    else if (c === 'TIME' || c === 'DATE') await say([`${dmy(new Date())} ${hm(new Date())}`, `HELD ON EVERY RECORD AS YEAR ${p2(YY)}.`, `READ BY THIS MACHINE AS ${P() > YY ? 2000 + YY : 1900 + YY}.`]);
    else if (c === 'LOGOUT' || c === 'LOGOFF' || c === 'EXIT' || c === 'BYE' || c === 'QUIT') { await logout(); return; }
    else if (c === 'DELETE' || c === 'DEL' || c === 'RM' || c === 'ERASE') await say('NOTHING HAS BEEN DELETED HERE SINCE 1974. NOT TONIGHT.');
    else if (c === 'RESTORE' || c === 'UNDO') await say(['RESTORE FROM TAPE?', 'THERE IS NO TAPE. SEE [[LIST NIGHTLY 60|NIGHTLY 0060]].', 'WHAT YOU CHANGED YOU CAN CHANGE AGAIN, WITH A COMMENT.']);
    else if (/^(HELLO|HI|ANYONE|DENNIS|HELP ME)/.test(v)) await say(['NOBODY ELSE IS LOGGED ON.', 'EVERYTHING THEY HAD TO SAY IS IN THE LISTINGS.']);
    else if (findFile(c) && c.length > 2) { await say(`${findFile(c)}: ON THE PRINTER.`); await printFile(findFile(c), parseInt(a[0], 10) || 0); }
    else await say(`"${c.slice(0, 20)}" IS NOT A COMMAND. [[HELP]]`);
  } catch (e) { put('SYSTEM ERROR. THAT ONE IS NOT YOURS TO FIX.'); }
  busy = false; mainKeys();
}

// ---------------------------------------------------------------- logging on and off
async function logout() {
  await say(['', `${S.me || 'AGENCY'} LOGGED OFF ${hm(new Date())}.  USERS: 0`, 'NIGHTLY WILL RUN AT 02:00 WHETHER OR NOT', 'ANYBODY IS HERE.', ''], null, 120);
  save(); off = true; screen.classList.add('off'); setKeys([['LOG ON', 'LOGON']]); busy = false;
}
async function logon() {
  if (busy) return;
  off = false; screen.classList.remove('off'); out.textContent = '';
  await boot();
}
async function boot() {
  busy = true;
  const v = verdict() || !S.clean;
  if (verdict()) { S.clean = null; save(); }
  await say(['THRALE & MARSH MUTUAL SOCIETY', 'SYSTEM B     COMMISSIONED 01.04.74', `${dmy(new Date())}  ${hm(new Date())}     USERS: 1`, '', `LOGGED ON: ${S.me ? S.me + ', ' : ''}AGENCY CONTRACTOR, ON CALL`, 'LAST LOGIN BY A STAFF PROGRAMMER: 28.06.19', ''], null, 70);
  if (v) {
    await say(' NIGHTLY DID NOT END CLEAN ', 'hi');
    if (!mail.length) {
      post('SYSTEM B', [S.ed.P || S.ed.O ? 'NIGHTLY HAS NOT ENDED CLEAN SINCE THE PROGRAMS WERE LAST AMENDED.' : 'NIGHTLY ABENDED AT STEP04 INTCALC.', 'NO PROGRAMMER ON STAFF. AGENCY PAGED.']);
      post(FEN, ['YOU ARE THE AGENCY\'S ON-CALL, THEN. NOBODY HERE CAN READ THIS MACHINE. T. LLEWELLYN WAS THE LAST AND WE LET HIM GO IN 2019.', deadline(), 'ALL THAT CHANGED YESTERDAY: MARKETING LAUNCHED A ONE-YEAR BOND, AND THE TELEPHONE APP WENT LIVE.', 'THERE IS NO MANUAL. I AM TOLD THE LISTINGS ARE THE MANUAL. START WITH RUN NIGHTLY AND READ WHAT IT POINTS AT.']);
    }
    await say(['', `YOU HAVE ${unread()} NEW [[MAIL]].   [[HELP]]   [[DIR]]`]);
  } else {
    const end = windowEnd(), nights = Math.max(0, Math.ceil((end - Date.now()) / 864e5));
    await say([`LAST CLEAN RUN: ${S.clean || 'NOT ON RECORD'}`, `LAST HAND ON THE PROGRAMS: ${S.ed.P || S.ed.O || 'TGL19'}`, `NIGHTS LEFT BEFORE THE DATES FAIL: ${nights.toLocaleString('en-GB')}`, '', 'NOTHING IS WRONG TONIGHT. THE LISTINGS ARE', 'STILL THERE TO READ, AND TO ADD TO.  [[DIR]]']);
    const mine = S.notes[S.notes.length - 1];
    if (mine && !onPaper) { const r = fileLines(mine.f).filter((x) => x.mine && x.base === mine.i).pop(); if (r) printFile(mine.f, r.no, true); }
  }
  busy = false; mainKeys();
}

// ---------------------------------------------------------------- the room
function fit() {
  const w = screen.clientWidth - (innerWidth <= 860 ? 20 : 30);
  const fs = Math.max(9.5, Math.min(19, w / (52 * 0.605)));
  document.documentElement.style.setProperty('--fs', fs.toFixed(2) + 'px');
}
addEventListener('resize', fit); fit();
function lamp() {
  const v = verdict(), d = new Date();
  statusEl.textContent = '';
  const a = document.createElement('span'); a.textContent = `SYSTEM B  ${dmy(d)} ${hm(d)}`;
  const b = document.createElement('b'); const bad = v || !S.clean; b.textContent = bad ? '\u25cf NIGHTLY NOT CLEAN' : '\u25cf NIGHTLY CLEAN'; b.className = bad ? '' : 'ok';
  const c = document.createElement('span'); c.textContent = 'PROGRAMMERS ON STAFF: 0';
  statusEl.append(a, b, c);
}
setInterval(lamp, 5000); lamp();
printBlank();
if (!('ontouchstart' in window)) inp.focus({ preventScroll: true });
boot();
})();
