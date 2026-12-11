// Please remove me from this list
//
// A reply-all storm in an invented company's mail client. Nothing here is
// data: the company, the staff and every message are made up, and every
// figure in the closing report is counted from what actually happened on
// this visit. Nothing typed is kept or sent anywhere.
//
// The machine has four parts that push on each other:
//   1. people  - each delivered message provokes replies (a branching process)
//   2. server  - a queue whose capacity falls as it fills, so mail runs late
//   3. offices - IT, HR, Legal, a director, two out-of-office robots, a sofa
//   4. you     - whose every tool is another message, or does nothing
(() => {
'use strict';

const $ = (s) => document.querySelector(s);
const rnd = Math.random;
const pick = (a) => a[(rnd() * a.length) | 0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = (n) => Math.round(n).toLocaleString('en-GB');
const poisson = (l) => { let k = 0, p = Math.exp(-l), s = p, u = rnd(); while (u > s && k < 12) { k++; p *= l / k; s += p; } return k; };

const STAFF = 4812;
const SPEED = 30;                 // simulated seconds per real second
const QUOTA = 50000;              // KB
const TS = (() => { const m = /x(\d+)/.exec(location.hash); return m ? clamp(+m[1], 1, 40) : 1; })();
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------- people

const FIRST = ('Aisha Alan Amara Anders Beatriz Callum Chidi Claire Dariusz Deepa Edith Emeka Farah Fiona Gareth Grace Hamid Hannah Ian Ingrid Jamal Joanne Kasia Kenji Leila Lorcan Maeve Mateo Nadia Niall Olu Oksana Pavel Petra Rashid Rhiannon Sanjay Siobhan Tariq Tess Uma Viktor Wendy Xin Yasmin Zoltan Bronagh Desmond Elif Fergus Gwen Hector Imogen Jozef Kirsty Laszlo Mirela Noor Owen Pilar').split(' ');
const LAST = ('Abernethy Adeyemi Bakshi Bjork Castellanos Chowdhury Dalgleish Ekström Fairweather Gallacher Haddad Iwasaki Jankowski Kettering Lundqvist Mbeki Nakagawa Okonkwo Pemberton Quayle Rasmussen Sandhu Tavares Uddin Vasquez Whitlock Yilmaz Zielinski Ashworth Brannigan Cardozo Delacroix Eriksen Fonseca Garside Holloway Ibrahim Jessop Kowalczyk Lindholm Macaulay Novak Onyango Prentice Ramsbottom Stavros Thackeray Underhill Varga Wetherby').split(' ');
const DEPTS = ['Finance', 'Sales', 'Procurement', 'Customer Care', 'Logistics', 'Marketing', 'Engineering', 'Legal', 'Payroll', 'Estates', 'Compliance', 'Reception', 'Warehouse 2', 'Data', 'Training', 'Fleet', 'Audit', 'Design', 'Accounts Payable', 'Quality'];
const OFFICES = ['Leeds', 'Rotterdam', 'Aberdeen', 'Kraków', 'Cork', 'Singapore', 'Halifax', 'Swindon', 'the warehouse', 'Porto', 'the Leeds office again, different desk', 'floor 3 (we are the fridge)', 'home, I am on leave', 'the car park'];

const P = (name, dept, o) => Object.assign({ name, dept }, o || {});
const YOU = P('You', '', { me: true });
const DERVLA = P('Dervla Quist', 'Facilities');
const MARCUS = P('Marcus Oyelaran', 'Sales');
const GORDON = P('Gordon Pell', 'Regional Director');
const ANNEKE = P('Anneke Vroom', 'Training');
const TOBIAS = P('Tobias Lindqvist', 'Procurement', { robot: true });
const YUKI = P('Yuki Aranda', 'Procurement', { robot: true });
const PRIYANKA = P('Priyanka Rao', 'Marketing');
const WILF = P('Wilf Ormerod', 'left 2019');
const CONFESSOR = P('Bernard Twigg', 'Audit');
const IT = P('IT Service Desk', '', { sys: true });
const HR = P('People Team', 'HR', { sys: true });
const LEGAL = P('Legal & Compliance', '', { sys: true });
const CEOPA = P('Office of the Chief Executive', '', { sys: true });
const MAILSYS = P('Mail System', '', { sys: true });
const PRINTER = P('MFP-3F-02', 'printer', { sys: true, robot: true });

const pool = [];
const taken = new Set();
function stranger() {
  if (pool.length > 24 && rnd() < 0.45) return pick(pool);
  for (let i = 0; i < 8; i++) {
    const name = pick(FIRST) + ' ' + pick(LAST);
    if (taken.has(name)) continue;
    taken.add(name);
    const p = P(name, pick(DEPTS));
    pool.push(p);
    return p;
  }
  return pick(pool);
}

// ---------------------------------------------------------------- words

const BASE_SUBJ = 'Fridge on 3: will be emptied Friday';

const T = {
  confused: [
    'Why am I getting these?',
    'I don\'t think this was meant for me. I don\'t work on 3.',
    'Is this something I need to action?',
    'I think you meant to send that just to Dervla.',
    'Sorry, who is Marcus?',
    'I work in Aberdeen. We don\'t have a third floor.',
    'Was this meant for the whole company?',
    'Is this a phishing test? Do I report it?',
    'I think this has gone to everyone by mistake. Letting everyone know.',
    'Do I need to do anything about the fridge? I am in Rotterdam.',
    'What is this regarding please?',
    'Not sure why I\'m copied on this.',
    'I think I am the wrong recipient. So, I suspect, are most of us.',
  ],
  remove: [
    'Please remove me from this list.',
    'Please remove me from this list.',
    'Please remove me from this list.',
    'Please take me off this distribution.',
    'Remove me please.',
    'UNSUBSCRIBE',
    'unsubscribe',
    'Please remove me too.',
    'Also me.',
    'Me as well please.',
    'How do I get off this list? Asking everyone, apparently.',
    'Kindly remove my address from this thread. Thanks in advance.',
    'Take me off this please, I\'m trying to work.',
    'Remove.',
    'Please remove me from this list. Second request.',
    'STOP EMAILING ME. Remove me from this list.',
  ],
  stop: [
    'Please stop replying all.',
    'PLEASE STOP REPLYING ALL.',
    'Can everyone please stop hitting Reply All.',
    'Every time someone replies all to say stop replying all, 4,812 people get an email. Please stop.',
    'To everyone replying all to ask people to stop replying all: stop.',
    'STOP.',
    'If you want this to stop, do not reply. That includes replying to this.',
    'Just don\'t reply. It is that simple.',
    'Agreed. Stop replying all, everybody.',
    '+1 to stopping.',
    'I have {n} of these now. Please, stop.',
    'Guys. Stop replying all.',
    'Stop replying all!!!!',
    'The only way this ends is if nobody replies. Starting now.',
    'For the love of God stop replying to all.',
    'I am begging you all, individually and as a group.',
    'STOP REPLYING ALL TO TELL PEOPLE TO STOP REPLYING ALL',
    'Could we all agree that this is the last one?',
  ],
  meta: [
    'That is now {k} people who have replied all to ask people not to reply all.',
    'You realise you replied all to say that.',
    'With respect, the last message was also a reply all.',
    'Could everyone stop telling everyone to stop? It\'s the telling that\'s the emails.',
    'I notice the people saying stop are sending more than the people being told.',
    'This email is to confirm that I will not be replying.',
    'I haven\'t replied at all so far and I just want that noted.',
  ],
  explain: [
    'For those who are unsure: "Reply" sends your message to the sender only. "Reply All" sends it to everyone the original was sent to, in this case all 4,812 of us. I hope that helps.',
    'Small correction to the above: Reply All also includes anyone in Cc.',
    'Tip: you can select the conversation and press Ignore. It doesn\'t work, but you can.',
    'The list is called ALL-STAFF. You are staff. That is why you are on it.',
    'You cannot be removed from ALL-STAFF by asking 4,812 colleagues. You would have to resign.',
    'Nobody here can remove you. We are all just other people who are also on the list.',
    'The Reply All button is the big blue one. The one you want is the small grey one next to it.',
    'To unsubscribe you need to raise a ticket with IT. Do not send it to this list. I have sent mine to this list by mistake, apologies.',
  ],
  social: [
    'I\'m just here for the lasagne.',
    'This is the most I have heard from Finance all year.',
    'Can we do this every Friday?',
    'Hi Mum.',
    'First day here. Is it always like this?',
    '+1',
    'Following.',
    'Has anyone tried turning the fridge off and on again?',
    'Just back from lunch. What\'s this about a fridge?',
    'Scrolled up to find out what this is about. There is no up.',
    'I didn\'t know we had this many people.',
    'Nice to finally put some names to names.',
    'lol',
    'Adding my manager for visibility.',
    'Honestly the best thing to happen here since the fire drill.',
    'Is this the Christmas party?',
  ],
  fridge: [
    'There is a yoghurt in there dated March. It is not mine.',
    'Does this include the freezer compartment?',
    'Whose is the oat milk with DO NOT USE on it? Asking generally.',
    'Can I just say the fridge on 5 is much worse.',
    'For the record, the blue tub was there on Monday. I am saying nothing further.',
  ],
  opportunist: [
    'Since we\'re all here: my band is playing the Fox & Compass on Friday. Free entry.',
    'Reminder that the charity bake sale is Thursday. Unrelated but efficient.',
    'Has anyone got a phone charger on 5?',
    'While this is open: whoever has the good stapler from Accounts Payable, we know.',
    'I am doing a sponsored walk in May. No pressure. 4,812 of you though.',
    'Does anyone want a kitten? Serious enquiries only. Reply to me, not all.',
  ],
  late: [
    'Has this been sorted? Only seeing these now.',
    'My emails are arriving {d} minutes late. Is anyone else\'s? Reply all so I know.',
    'Ignore my last message, I\'ve just seen the one before it.',
    'Replying to something from about {d} minutes ago: yes.',
    'Sorry if this has already been said, mine are coming through in the wrong order.',
    'Just catching up on this thread. What did I miss?',
    'I am getting replies to emails I haven\'t received yet.',
  ],
  itreply: [
    'Thanks IT!',
    'Noted, will not reply.',
    'Does this include replying to say we won\'t reply?',
    'Acknowledged.',
    'Understood. Not replying.',
    'Thank you for the update.',
    'Will do.',
    'Is this message itself to all staff? Just checking before I don\'t reply.',
    'Received, thanks.',
    'Confirming I have read this.',
  ],
  hrreply: [
    'The attachment has filled my mailbox.',
    'Page 12 says not to send large attachments to ALL-STAFF.',
    'Can\'t open the PDF on my phone. Could someone paste it into an email?',
    'Thanks, read all 38 pages. Replying as instructed.',
    'Is version 7 the final FINAL or is there a v8?',
  ],
  meetreply: [
    'Accepted', 'Accepted', 'Accepted', 'Declined', 'Declined', 'Tentative', 'Tentative',
    'Declined: I will be reading email.',
    'Accepted. Is there a dial-in?',
    'New time proposed: never.',
    'Declined: Room 3.02 holds eight people.',
    'Tentative. Depends if this is still going.',
    'Accepted on behalf of the whole Leeds office.',
  ],
  ceoreply: [
    'Thank you for your leadership on this.',
    'Hear hear.',
    'Fully support this message.',
    'Well said.',
    'Agreed 100%. Stop, everyone.',
  ],
  recallreply: [
    'What did it say?',
    'I\'d already read it.',
    'Too late, I read it.',
    'The recall has made me go back and read it properly.',
  ],
  sofareply: [
    'Is the sofa still available?',
    'Would you take £60?',
    'What are the dimensions of the sofa?',
    'Does it come apart? Our stairs turn.',
    'Is it more of a blue grey or a brown grey?',
    'Can you deliver to Halifax?',
  ],
  bounce: [
    'Delivery has failed to this recipient: {name}. The recipient\'s mailbox is full.',
  ],
  receipt: [
    'Your message was read at {time}.',
  ],
  toyou_stop: [
    'Agreed with the last sender. PLEASE STOP.',
    'You replied all to say that.',
    'Thank you. Finally someone said it. Again.',
    '+1 to the person above.',
    'What they said.',
    'Yes. Exactly this. Everyone read the last email and then stop.',
  ],
  toyou_remove: [
    'You can\'t be removed by asking. None of us can.',
    'Me too please.',
    'Same request as the last person.',
    'If they remove that person, can they remove me?',
    'The list is ALL-STAFF. You would have to resign.',
    'Adding my name under theirs.',
  ],
  toyou_other: [
    'Who was that?',
    'Not sure all 4,812 of us needed that.',
    '+1',
    'Noted.',
    'Could you not.',
    'I don\'t think that helped, but thank you.',
    'Was that meant for everyone?',
    'Thanks for sharing with the group.',
  ],
  toyou_blank: [
    'Your last email was blank. Was that deliberate?',
    'Blank email received. Please advise.',
    'Got an empty one from someone. Is it me?',
  ],
  ignored_new: [
    ['New thread, as some people seem to be ignoring the old one', 'Starting this afresh so it reaches everybody. Could we all please stop replying to the fridge email? Reply here to confirm.'],
    ['Fridge thread (continued here)', 'I gather the original conversation is being filtered by some colleagues, so I am continuing it here where it will be seen.'],
    ['PLEASE READ: re the other thread', 'Sending separately because I am told people have muted the other one. Please stop replying to it. You may reply to this one.'],
  ],
};

const NEWSUBJ = {
  stop: ['PLEASE STOP (was: Fridge on 3)', 'Can we stop replying to the fridge email', 'Reply All', 'STOP', 'Re the emails'],
  remove: ['Remove me', 'unsubscribe', 'Removal request', 'Please remove'],
  confused: ['What is this?', 'Wrong recipient?', 'Fridge???'],
  social: ['lol (was: Fridge on 3)', 'Hello everyone'],
  late: ['Email delays', 'Is email broken?'],
  explain: ['How Reply All works', 'How to leave ALL-STAFF (you can\'t)'],
};

const FOOTERS = [
  'Please consider the environment before printing this email.',
  'This message is confidential and intended only for the named recipient. If you have received it in error, please notify the sender and delete it.',
  'Sent from my phone, please excuse brevity.',
  'My working day may not be your working day. Please do not feel obliged to reply.',
  'I work Tuesdays to Thursdays.',
  'Think before you send: does everyone need this?',
];

// ---------------------------------------------------------------- state

let now = 0;                               // engine seconds (real, scaled by TS)
let simMs = Date.now();                    // simulated wall clock
let nextId = 1;
const all = [];                            // every message, in creation order
const folders = { inbox: [], sent: [], deleted: [], ignored: [] };
const pending = [];                        // replies being typed: {at, make}
const queue = [];                          // the mail server
const timers = [];                         // {at, fn}
let credit = 0;

let phase = 'pre';                         // pre, storm, drain, epilogue, after
let Nh = 0;                                // human messages this round (damps the storm)
let K = 380;                               // the company's total appetite for this
let total = 0;                             // messages delivered to ALL-STAFF, ever
const fired = new Set();
const stats = { stop: 0, remove: 0, explain: 0, auto: 0, sofa: 0, fridge: 0, official: 0, you: 0, byName: new Map(), threads: new Set() };
let stormStartSim = 0;
let lastDelayMin = 0;
let oooTobias = false, oooYuki = false, loopOn = false, loopCount = 0;
let sofaSold = false;
let restricted = false;
let legalHold = false;
let usedKB = 14300;
let quotaWarned = false;
const ignoredThreads = new Set();
let ignoreCount = 0;
const recentBodies = [];
let recent = [];                           // recently delivered human messages

let view = 'inbox';
let sel = null;
let composeMode = null;
let sound = false, actx = null, lastDing = 0;

// ---------------------------------------------------------------- time

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const hm = (ms) => { const d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const dayOf = (ms) => DAYS[new Date(ms).getDay()];
const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
const shortTime = (ms) => sameDay(ms, simMs) ? hm(ms) : dayOf(ms);
const longTime = (ms) => dayOf(ms) + ' ' + hm(ms);
const after = (sec, fn) => timers.push({ at: now + sec, fn });

// ---------------------------------------------------------------- messages

const threadKey = (s) => s.replace(/^((re|fw|accepted|declined|tentative|automatic reply|read|recall|undeliverable):\s*)+/i, '').toLowerCase();

function reSubj(parent) {
  const s = parent ? parent.subj : BASE_SUBJ;
  if (!/^RE: /i.test(s)) return 'RE: ' + s;
  if (rnd() < 0.1 && !/^(RE: ){3}/i.test(s)) return 'RE: ' + s;
  return s;
}

function fill(text, from) {
  return text
    .replace('{n}', fmt(Math.max(total, 9)))
    .replace('{k}', fmt(Math.max(stats.stop + stats.remove, 3)))
    .replace('{d}', fmt(Math.max(lastDelayMin, 6)))
    .replace('{name}', from ? from.name : 'A colleague')
    .replace('{time}', hm(simMs));
}

function fresh(list) {
  let t = pick(list);
  for (let i = 0; i < 5 && recentBodies.includes(t); i++) t = pick(list);
  recentBodies.push(t);
  if (recentBodies.length > 9) recentBodies.shift();
  return t;
}

function mk(from, subj, body, cat, parent, o) {
  const m = Object.assign({
    id: nextId++, from, subj, body, cat, parent: parent || null,
    sent: simMs, recv: 0, unread: true, folder: null,
    size: 28 + ((rnd() * 60) | 0), toAll: true, spawn: 1,
  }, o || {});
  if (m.sig === undefined && !from.sys && !from.robot && !from.me && rnd() < 0.22) {
    m.sig = from.name + '\n' + from.dept + ', Northfold Group\n' + pick(FOOTERS);
  }
  m.thread = threadKey(m.subj);
  all.push(m);
  return m;
}

// what an ordinary member of staff says in reply to `parent`
function humanReply(parent) {
  const n = Nh;
  let cat;
  if (parent && parent.cat === 'sofa' && rnd() < 0.5) cat = 'sofareply';
  else if (parent && parent.kind === 'it' && rnd() < 0.55) cat = 'itreply';
  else if (parent && parent.kind === 'hr' && rnd() < 0.5) cat = 'hrreply';
  else if (parent && parent.kind === 'ceo' && rnd() < 0.6) cat = 'ceoreply';
  else {
    const w = {
      confused: n < 14 ? 5 : Math.max(0.5, 2.4 - n / 70),
      remove: n < 8 ? 0.4 : 3.6,
      stop: n < 10 ? 0.2 : Math.min(7.5, 0.8 + n / 18),
      explain: n > 26 ? 0.75 : 0,
      meta: n > 60 ? 0.9 : 0,
      social: n < 6 ? 0.6 : 1.15,
      late: lastDelayMin > 8 ? 1.3 : 0,
      fridge: 0.28,
      opportunist: n > 90 ? 0.22 : 0,
      bounce: n > 150 ? 0.3 : 0,
      receipt: n > 70 ? 0.2 : 0,
    };
    let sum = 0; for (const k in w) sum += w[k];
    let r = rnd() * sum;
    for (const k in w) { r -= w[k]; if (r <= 0) { cat = k; break; } }
  }
  const from = cat === 'explain' && rnd() < 0.4 ? ANNEKE : stranger();
  let subj = reSubj(parent);
  let body = fill(fresh(T[cat]), from);
  const o = {};
  if (cat === 'bounce') { subj = 'Undeliverable: ' + (parent ? parent.subj : BASE_SUBJ); o.spawn = 0; o.auto = true; }
  else if (cat === 'receipt') { subj = 'Read: ' + (parent ? parent.subj : BASE_SUBJ); o.spawn = 0; o.auto = true; }
  else if (cat === 'sofareply') { if (sofaSold && rnd() < 0.5) body = 'Is the sofa still available?'; }
  else if (NEWSUBJ[cat] && rnd() < 0.075) subj = pick(NEWSUBJ[cat]);
  if (cat === 'stop') o.spawn = 1.15;
  if (cat === 'meetreply') o.spawn = 0.1;
  return mk(from, subj, body, cat, parent, o);
}

const send = (m) => { m.sent = simMs; queue.push(m); return m; };
const type = (sec, make) => pending.push({ at: now + sec, make });
const burst = (parent, n, list, spread, o) => {
  for (let i = 0; i < n; i++) type(1 + rnd() * spread, () => mk(stranger(), reSubj(parent), fill(fresh(list)), (o && o.cat) || 'social', parent, o));
};

// ---------------------------------------------------------------- the offices

const EVENTS = [
  [10, () => type(0.5, () => mk(stranger(), reSubj(last()), 'Please remove me from this list.', 'remove', last()))],
  [16, () => type(1, () => mk(MARCUS, reSubj(last()), 'Sorry, did not mean to send that to everyone. But has anyone seen it?', 'fridge', last()))],
  [22, () => { oooTobias = true; }],
  [30, () => { oooYuki = true; }],
  [34, () => type(1, () => mk(WILF, 'Remove me', 'I left in 2019. Please remove me from this list.', 'remove', last()))],
  [40, () => type(0.5, () => mk(GORDON, reSubj(last()), 'Please stop replying all.', 'stop', last(), { sig: 'Gordon Pell\nRegional Director (North)' }))],
  [48, () => type(1, () => mk(DERVLA, reSubj(last()), 'To be clear, this was only ever about the fridge.', 'fridge', last()))],
  [60, () => type(0.5, () => {
    const m = mk(IT, 'IT NOTICE: Do not reply all', 'IT is aware of a high volume of messages to ALL-STAFF.\nPlease do not reply to the thread. Please do not reply to this message.', 'official', null, { kind: 'it', spawn: 0.4, onDeliver: (x) => burst(x, 13, T.itreply, 14) });
    return m;
  })],
  [90, () => type(0.5, () => mk(GORDON, 'PLEASE STOP', 'PLEASE STOP REPLYING ALL.', 'stop', last(), {
    sig: 'Gordon Pell\nRegional Director (North)',
    onDeliver: (x) => after(9, () => send(mk(GORDON, 'Recall: PLEASE STOP', 'Gordon Pell would like to recall the message "PLEASE STOP".', 'auto', x, { auto: true, spawn: 0, onDeliver: (y) => burst(y, 5, T.recallreply, 9) }))),
  }))],
  [100, () => type(0.5, () => mk(PRIYANKA, 'FOR SALE: sofa (was RE: Fridge on 3)', 'While I have everyone: 3-seater sofa, grey, good condition, £80, collection from Stockport. Photos on request.', 'sofa', null, {
    spawn: 0.3,
    onDeliver: (x) => {
      burst(x, 6, T.sofareply, 22, { cat: 'sofa' });
      after(26, () => { sofaSold = true; send(mk(PRIYANKA, 'RE: FOR SALE: sofa (was RE: Fridge on 3)', 'Sofa now sold, thanks all! Please stop asking.', 'sofa', x, { spawn: 0.2, onDeliver: (y) => burst(y, 3, ['Is the sofa still available?', 'Shame. Is the sofa still available?', 'Do you have another sofa?'], 30, { cat: 'sofa' }) })); });
    },
  }))],
  [120, () => type(0.5, () => mk(stranger(), 'Hello everyone', 'Hi from the Leeds office!', 'social', null, {
    spawn: 0.2,
    onDeliver: (x) => { OFFICES.slice(1).sort(() => rnd() - 0.5).slice(0, 10).forEach((o) => type(1 + rnd() * 16, () => mk(stranger(), 'RE: Hello everyone', 'Hi from ' + o + '!', 'social', x, { spawn: 0.3 }))); },
  }))],
  [135, () => type(0.5, () => mk(PRINTER, 'Scanned from MFP-3F-02', 'Please find your scan attached. (1 page)', 'auto', null, { auto: true, spawn: 0.3, attach: 'scan_0041.pdf (1.2 MB)', size: 1200 }))],
  [150, () => type(0.5, () => mk(IT, 'IT NOTICE 2: Automatic replies', 'Automatic replies have been disabled for two accounts in Procurement which were replying to each other.\nTo repeat: do not reply all. Replies to this notice are being counted.', 'official', null, { kind: 'it', spawn: 0.3, onDeliver: (x) => { loopOn = false; oooTobias = oooYuki = false; burst(x, 6, T.itreply, 10); } }))],
  [170, () => type(0.5, () => mk(GORDON, reSubj(last()), 'I WILL NOT ASK AGAIN.', 'stop', last(), { sig: 'Gordon Pell\nRegional Director (North)' }))],
  [180, () => type(0.5, () => mk(HR, 'Reminder: Email Etiquette Policy', 'In light of today\'s volume, a reminder of our Email Etiquette Policy (attached).\nPlease read all 38 pages before replying.', 'official', null, { kind: 'hr', spawn: 0.3, attach: 'Email_Etiquette_v7_FINAL(2).pdf (4.1 MB)', size: 4100, onDeliver: (x) => burst(x, 8, T.hrreply, 14) }))],
  [205, () => type(0.5, () => mk(CEOPA, 'A message from the Chief Executive', 'Sent on behalf of the Chief Executive:\n"Stop."', 'official', null, { kind: 'ceo', spawn: 0.5, onDeliver: (x) => burst(x, 7, T.ceoreply, 10) }))],
  [215, () => type(0.5, () => mk(HR, 'Invitation: All-hands to discuss email volume', 'When: today, 30 minutes\nWhere: Room 3.02 (capacity 8)\nRequired: ALL-STAFF (4,812)\n\nPlease respond to this invitation.', 'official', null, {
    kind: 'meet', spawn: 0,
    onDeliver: (x) => { for (let i = 0; i < 26; i++) type(1 + rnd() * 26, () => { const b = fresh(T.meetreply); const w = /^(Accepted|Declined|Tentative|New time)/.exec(b)[1]; return mk(stranger(), (w === 'New time' ? 'New time proposed' : w) + ': All-hands to discuss email volume', b, 'auto', x, { auto: /^\w+$/.test(b), spawn: 0.1 }); }); },
  }))],
  [230, () => type(0.5, () => mk(GORDON, reSubj(last()), 'Asking again.', 'stop', last(), { sig: 'Gordon Pell\nRegional Director (North)' }))],
  [250, () => type(0.5, () => mk(LEGAL, 'LEGAL HOLD: ALL-STAFF correspondence', 'All messages sent to ALL-STAFF today are now subject to a preservation notice.\nDo not delete any message in these threads. Items you have already deleted have been restored to your Inbox.', 'official', null, { kind: 'legal', spawn: 0.3, onDeliver: (x) => { restoreDeleted(); burst(x, 3, ['Does that include this one?', 'I had just finished deleting them.', 'Restored items are showing as unread. All of them.'], 8); } }))],
];

const last = () => recent.length ? pick(recent.slice(-6)) : null;

function restrict() {
  if (restricted) return;
  phase = 'drain';
  send(mk(IT, 'IT NOTICE 3: ALL-STAFF restricted', 'ALL-STAFF has been restricted to authorised senders.\nMessages already accepted by the server will still be delivered. There are ' + fmt(queue.length + pending.length + 1) + ' of them.', 'official', null, { kind: 'it', spawn: 0, onDeliver: () => { restricted = true; $('#lNote').textContent = 'Restricted to authorised senders.'; $('#lNote').classList.add('locked'); } }));
}

function epilogue() {
  phase = 'epilogue';
  let t = 4;
  const at = (gap, fn) => { t += gap; after(t, fn); };
  const direct = (m) => { m.sent = simMs; deliver(m); return m; };
  let test, conf, rep;
  at(0, () => { test = direct(mk(stranger(), 'Test', 'Testing whether I am an authorised sender.', 'social', null, { spawn: 0 })); });
  at(3, () => direct(mk(test.from, 'RE: Test', 'Apparently yes.', 'social', test, { spawn: 0 })));
  at(8, () => { conf = direct(mk(CONFESSOR, 'RE: ' + BASE_SUBJ, 'It was me. I ate the lasagne on Tuesday. I thought it was communal.\nIt was very good. Sorry, Marcus.', 'fridge', null, { spawn: 0 })); });
  at(6, () => direct(mk(MARCUS, 'RE: ' + BASE_SUBJ, 'Thank you for your honesty, Bernard.', 'fridge', conf, { spawn: 0 })));
  at(10, () => { rep = direct(report()); });
  at(8, () => direct(mk(stranger(), 'RE: ' + rep.subj, 'Thanks, very useful summary.', 'social', rep, { spawn: 0 })));
  at(3, () => direct(mk(stranger(), 'RE: ' + rep.subj, '+1', 'social', rep, { spawn: 0 })));
  at(22, () => {
    // the weekend passes
    const d = new Date(simMs);
    d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7));
    d.setHours(9, 2, 0, 0);
    simMs = d.getTime();
    restricted = false;
    $('#lNote').textContent = 'Anyone may send.'; $('#lNote').classList.remove('locked');
    phase = 'after';
    refreshTimes();
    // the planned maintenance, as promised, with no impact to users
    if (folders.ignored.length || ignoredThreads.size) {
      const back = folders.ignored.splice(0);
      ignoredThreads.clear();
      for (const x of back) { x.folder = 'inbox'; x.unread = true; folders.inbox.push(x); }
      const note = mk(IT, 'Maintenance complete: mail server', 'Sunday\'s planned maintenance of the mail server completed successfully.\nNo impact to users is expected.\n\nKnown issue: all Ignore rules have been cleared, and ' + fmt(back.length) + ' ignored message' + (back.length === 1 ? ' has' : 's have') + ' been returned to your Inbox as unread.', 'system', null, { toAll: false, spawn: 0, size: 3, counted: false, kind: 'it' });
      note.sent = simMs - 3600000 * 2; place(note);
      if (view !== 'sent') renderList();
      counts(); tools();
    }
    const m = direct(mk(DERVLA, 'Fridge on 3: will be emptied Friday', 'Weekly reminder: the fridge on the third floor will be emptied this Friday at 4pm.\nPlease label anything you want kept.\n\nThere is no need to reply to this email.', 'fridge', null, { spawn: 0, sig: 'Dervla Quist\nFacilities, Northfold Group' }));
    after(40, () => { if (phase !== 'after') return; const q = direct(mk(MARCUS, 'RE: ' + m.subj, 'Is it safe to bring lasagne this week?', 'fridge', m, { spawn: 0 }));
      after(20, () => { if (phase === 'after') direct(mk(stranger(), 'RE: ' + m.subj, 'Please remove me from this list.', 'remove', q, { spawn: 0 })); }); });
  });
}

function report() {
  const asking = stats.stop + stats.remove;
  const pct = total ? Math.round(100 * asking / total) : 0;
  const mins = Math.max(1, Math.round((simMs - stormStartSim) / 60000));
  const dur = mins >= 60 ? Math.floor(mins / 60) + ' h ' + (mins % 60) + ' min' : mins + ' min';
  const hours = total * STAFF * 6 / 3600;
  const top = [...stats.byName.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const youRank = [...stats.byName.entries()].sort((a, b) => b[1] - a[1]).findIndex((e) => e[0] === 'You') + 1;
  const table = [
    ['Messages sent to ALL-STAFF', fmt(total)],
    ['Individual deliveries (x 4,812)', fmt(total * STAFF)],
    ['Duration', dur],
    ['Staff time, at 6 seconds to open and delete each', fmt(hours) + ' hours'],
    ['which in working days is', fmt(hours / 7.5)],
    ['Messages asking for it to stop, or to be removed', fmt(asking) + ' (' + pct + '%)'],
    ['Messages explaining how Reply All works', fmt(stats.explain)],
    ['Automatic replies, receipts, bounces and invitations', fmt(stats.auto)],
    ['Messages from IT, HR, Legal and the Chief Executive', fmt(stats.official)],
    ['Messages about the sofa', fmt(stats.sofa)],
    ['Messages about the fridge', fmt(stats.fridge)],
    ['Separate conversations it became', fmt(stats.threads.size)],
    ['Sent by you', stats.you ? fmt(stats.you) + (youRank ? ' (rank ' + youRank + ')' : '') : 'none'],
  ];
  const body = 'Summary of today\'s ALL-STAFF incident, for information.\n\n'
    + 'Root cause: one reply. Contributing cause: ' + fmt(asking) + ' requests for it to end, each sent to everyone.\n\n'
    + (stats.you ? 'You are named in the table above.' : 'You sent nothing. This is the only known mitigation and it made no measurable difference.')
    + '\n\nThe restriction on ALL-STAFF will be lifted on Monday. The lasagne has not been recovered.\n\nPlease do not reply to this message.';
  return mk(IT, 'Post-incident summary: ALL-STAFF', body, 'official', null, { spawn: 0, table, top, kind: 'it', counted: false });
}

// ---------------------------------------------------------------- the server

function quotaAdd(kb) {
  usedKB = Math.max(0, usedKB + kb);
  const pct = usedKB / QUOTA;
  const q = $('.quota');
  $('#qPct').textContent = Math.min(100, Math.round(pct * 100)) + '%';
  $('#qFill').style.width = Math.min(100, pct * 100) + '%';
  $('#qSub').textContent = (Math.min(usedKB, QUOTA) / 1000).toFixed(1) + ' MB of 50 MB';
  q.classList.toggle('warn', pct > 0.8 && pct < 1);
  q.classList.toggle('full', pct >= 1);
  if (pct >= 1 && !quotaWarned) {
    quotaWarned = true;
    const m = mk(MAILSYS, 'Your mailbox is full', 'Your mailbox has reached its 50 MB limit.\nYou can no longer send messages. You can still receive them.\n\nTo free space, delete items you no longer need.' + (legalHold ? '\nItems under a preservation notice cannot be deleted.' : ''), 'system', null, { toAll: false, spawn: 0, size: 2, counted: false });
    m.sent = simMs; place(m);
  }
}

function place(m) {
  m.recv = simMs;
  const f = m.from.me && !m.echo ? 'sent' : ignoredThreads.has(m.thread) && m.toAll ? 'ignored' : 'inbox';
  m.folder = f;
  folders[f].push(m);
  if (f !== 'inbox') m.unread = false;
  quotaAdd(m.size);
  if (view === f) addRow(m, true);
  counts();
}

function deliver(m) {
  const delayMin = Math.round((simMs - m.sent) / 60000);
  m.late = delayMin >= 5;
  if (m.toAll && m.counted !== false) {
    total++;
    if (m.auto) stats.auto++;
    else if (m.cat === 'meta') stats.stop++;
    else if (m.cat === 'stop' || m.cat === 'remove' || m.cat === 'explain' || m.cat === 'sofa' || m.cat === 'fridge' || m.cat === 'official') stats[m.cat]++;
    if (m.from.me) stats.you++;
    stats.byName.set(m.from.name, (stats.byName.get(m.from.name) || 0) + 1);
    stats.threads.add(m.thread);
  }
  if (m.echo) { m.folder = null; }
  place(m);
  ding();
  if (m.onDeliver) m.onDeliver(m);

  const human = !m.auto && !m.from.sys && !m.from.robot;
  if (human && m.toAll) { recent.push(m); if (recent.length > 14) recent.shift(); }

  if (phase === 'pre' || phase === 'storm') {
    if (human) Nh++;
    // replies this message provokes
    const R = restricted ? 0 : 1.75 * Math.max(0, 1 - Nh / K) * m.spawn;
    const k = poisson(R);
    for (let i = 0; i < k; i++) type(1.4 + rnd() * 2.2 + rnd() * rnd() * 9, () => humanReply(m));
    // the two out-of-office robots
    if (human) {
      if (oooTobias && rnd() < 0.07) type(0.3, () => ooo(TOBIAS, m));
      if (oooYuki && rnd() < 0.07) type(0.3, () => ooo(YUKI, m));
    }
    if (m.from.robot && oooTobias && oooYuki && (m.from === TOBIAS || m.from === YUKI)) {
      if (!loopOn && loopCount === 0) loopOn = true;
      if (loopOn && loopCount < 34) { loopCount++; type(1.6 + rnd(), () => ooo(m.from === TOBIAS ? YUKI : TOBIAS, m)); }
    }
    for (const [at, fn] of EVENTS) if (Nh >= at && !fired.has(at)) { fired.add(at); fn(); }
    if (phase === 'storm' && Nh >= Math.round(K * 0.8)) restrict();
  }
}

function ooo(who, parent) {
  const other = who === TOBIAS ? YUKI : TOBIAS;
  const body = who === TOBIAS
    ? 'I am out of the office until Monday with no access to email.\nFor anything urgent please contact ' + other.name + '.'
    : 'I am on annual leave and will reply on my return.\nFor anything urgent please contact ' + other.name + '.';
  return mk(who, 'Automatic reply: ' + parent.subj.replace(/^(Automatic reply: )+/, ''), body, 'auto', parent, { auto: true, spawn: 0, size: 12 });
}

function restoreDeleted() {
  legalHold = true;
  const d = folders.deleted.splice(0);
  for (const m of d) { m.folder = 'inbox'; m.unread = true; folders.inbox.push(m); quotaAdd(m.size); }
  if (d.length) flash(fmt(d.length) + ' deleted item' + (d.length > 1 ? 's' : '') + ' restored by Legal');
  if (view === 'inbox' || view === 'deleted') renderList();
  counts();
}

// ---------------------------------------------------------------- the loop

function startStorm(seed) {
  phase = 'storm';
  if (!stormStartSim) stormStartSim = simMs;
  Nh = 0; fired.clear(); loopCount = 0; loopOn = false; oooTobias = oooYuki = false; sofaSold = false;
  if (seed) type(2.5, () => humanReply(seed));
}

function step(dt) {
  now += dt;
  simMs += dt * SPEED * 1000;

  for (let i = timers.length - 1; i >= 0; i--) if (timers[i].at <= now) { const t = timers.splice(i, 1)[0]; t.fn(); }

  for (let i = pending.length - 1; i >= 0; i--) {
    if (pending[i].at <= now) {
      const p = pending.splice(i, 1)[0];
      if (restricted) continue;
      const m = p.make();
      if (m) send(m);
    }
  }

  // capacity falls as the queue fills: the server is busy delivering each one 4,812 times
  const cap = Math.max(2.6, 5.5 / (1 + queue.length / 70));
  credit += cap * dt;
  while (credit >= 1 && queue.length) { credit -= 1; deliver(queue.shift()); }
  if (!queue.length) credit = Math.min(credit, 1);
  lastDelayMin = queue.length ? Math.round((simMs - queue[0].sent) / 60000) : 0;

  if (phase === 'storm') {
    // someone, somewhere, is always about to
    if (pending.length < 2 && queue.length < 3 && rnd() < dt * 0.9) type(0.8 + rnd() * 2.4, () => humanReply(last()));
  } else if (phase === 'drain') {
    if (restricted && !queue.length) epilogue();
  }
}

// ---------------------------------------------------------------- list

const rowsEl = $('#rows'), listEl = $('#list');
const rowOf = new Map();
let ROWH = 58;

function rowFor(m, isNew) {
  const li = document.createElement('li');
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'r' + (m.unread ? ' un' : '') + (m.from.sys ? ' sys' : '') + (m.from.me ? ' me' : '') + (m.late ? ' late' : '') + (isNew && !reduce ? ' new' : '') + (sel === m ? ' sel' : '');
  const f = document.createElement('span'); f.className = 'f'; f.textContent = m.from.name;
  const t = document.createElement('span'); t.className = 't'; t.textContent = shortTime(m.sent);
  const s = document.createElement('span'); s.className = 's';
  if (m.attach) { const c = document.createElement('i'); c.className = 'clip'; s.appendChild(c); }
  s.appendChild(document.createTextNode(m.subj));
  const p = document.createElement('span'); p.className = 'p'; p.textContent = m.body.replace(/\n+/g, ' ');
  b.append(f, t, s, p);
  b.addEventListener('click', () => open(m));
  li.appendChild(b);
  rowOf.set(m, b);
  return li;
}

let holding = false; const held = [];
listEl.addEventListener('pointerdown', () => { holding = true; });
const release = () => { holding = false; while (held.length) addRow(held.shift(), true); };
addEventListener('pointerup', release); addEventListener('pointercancel', release);

function addRow(m, isNew) {
  if (holding) { held.push(m); return; }
  if (m.folder !== view) return;
  const st = listEl.scrollTop;
  rowsEl.insertBefore(rowFor(m, isNew), rowsEl.firstChild);
  if (st > 4) listEl.scrollTop = st + ROWH;
  if (rowsEl.childElementCount > 600) { const l = rowsEl.lastChild; rowsEl.removeChild(l); }
  $('#listEmpty').hidden = true;
}

function renderList() {
  rowOf.clear();
  rowsEl.textContent = '';
  const a = folders[view];
  const frag = document.createDocumentFragment();
  for (let i = a.length - 1, n = 0; i >= 0 && n < 600; i--, n++) frag.appendChild(rowFor(a[i], false));
  rowsEl.appendChild(frag);
  $('#listEmpty').hidden = a.length > 0;
  const first = rowsEl.querySelector('li');
  if (first) ROWH = first.offsetHeight || ROWH;
}

function refreshTimes() {
  for (const [m, b] of rowOf) b.querySelector('.t').textContent = shortTime(m.sent);
}

function counts() {
  let u = 0; for (const m of folders.inbox) if (m.unread) u++;
  $('#cInbox').textContent = u ? fmt(u) : '';
  $('#cSent').textContent = folders.sent.length || '';
  $('#cDeleted').textContent = folders.deleted.length || '';
  $('#cIgnored').textContent = folders.ignored.length || '';
  $('#wintitle').textContent = (view === 'inbox' ? 'Inbox' : view[0].toUpperCase() + view.slice(1)) + (u ? ' (' + fmt(u) + ' unread)' : '');
}

document.querySelectorAll('.folder').forEach((b) => b.addEventListener('click', () => {
  view = b.dataset.f;
  document.querySelectorAll('.folder').forEach((x) => x.classList.toggle('on', x === b));
  renderList(); listEl.scrollTop = 0; counts();
}));

// ---------------------------------------------------------------- reading

const COLORS = ['#6b87a8', '#a8746b', '#6ba88a', '#9a6ba8', '#a89a6b', '#5f8f9c', '#b0677f', '#7d8f5a'];
const hue = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return COLORS[Math.abs(h) % COLORS.length]; };
const initials = (s) => s.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

function paras(el, text) {
  for (const line of text.split('\n')) { if (!line) continue; const p = document.createElement('p'); p.textContent = line; el.appendChild(p); }
}

function open(m) {
  if (sel && rowOf.get(sel)) rowOf.get(sel).classList.remove('sel');
  sel = m;
  if (m.unread) { m.unread = false; counts(); }
  const b = rowOf.get(m); if (b) { b.classList.remove('un'); b.classList.add('sel'); }
  closeCompose();
  $('#readNone').hidden = true; $('#msg').hidden = false;
  $('#mSubj').textContent = m.subj;
  const av = $('#mAv'); av.textContent = initials(m.from.name); av.style.background = m.from.sys ? '#b98a1e' : m.from.me ? '#1d7a46' : hue(m.from.name);
  const mf = $('#mFrom'); mf.textContent = m.from.name; if (m.from.dept) { const s = document.createElement('span'); s.textContent = '  ' + m.from.dept; mf.appendChild(s); }
  $('#mTo').textContent = 'To: ' + (m.toAll ? 'ALL-STAFF (4,812 recipients)' : m.to ? m.to : 'you');
  const w = $('#mWhen'); w.textContent = 'Sent ' + longTime(m.sent);
  const d = Math.round((m.recv - m.sent) / 60000);
  if (m.recv && d >= 2) { const e = document.createElement('em'); e.textContent = '  received ' + hm(m.recv) + ', ' + d + ' min late'; w.appendChild(e); }
  const a = $('#mAttach'); a.hidden = !m.attach; a.textContent = m.attach || '';
  const body = $('#mBody'); body.textContent = '';
  if (m.table) {
    paras(body, m.body.split('\n\n')[0]);
    const t = document.createElement('table');
    for (const [k, v] of m.table) { const tr = t.insertRow(); tr.insertCell().textContent = k; tr.insertCell().textContent = v; }
    body.appendChild(t);
    if (m.top && m.top.length) {
      const p = document.createElement('p'); p.textContent = 'Most messages sent:'; body.appendChild(p);
      const ol = document.createElement('ol');
      for (const [n, c] of m.top) { const li = document.createElement('li'); li.textContent = (n === 'You' ? 'You' : n) + ', ' + c; ol.appendChild(li); }
      body.appendChild(ol);
    }
    paras(body, m.body.split('\n\n').slice(1).join('\n'));
  } else paras(body, m.body);
  if (m.sig) { const s = document.createElement('div'); s.className = 'sig'; s.textContent = m.sig; body.appendChild(s); }
  const q = $('#mQuote'); q.textContent = '';
  let host = q, p = m.parent;
  for (let depth = 0; p && depth < 4; depth++, p = p.parent) {
    const bq = document.createElement('blockquote');
    const h = document.createElement('div'); h.className = 'qh'; h.textContent = 'On ' + longTime(p.sent) + ', ' + p.from.name + ' wrote:';
    bq.appendChild(h); paras(bq, p.body);
    host.appendChild(bq); host = bq;
  }
  $('#app').classList.add('reading');
  $('#read').scrollTop = 0;
  tools();
}

function tools() {
  const on = !!sel;
  $('#bAll').disabled = !on || !sel.toAll;
  $('#bReply').disabled = !on || sel.from.me;
  $('#bDel').disabled = !on || sel.folder === 'deleted';
  $('#bIgn').disabled = !on || !sel.toAll || ignoredThreads.has(sel.thread);
}

function closeReading() {
  $('#app').classList.remove('reading');
}
$('#bBack').addEventListener('click', closeReading);

function clearSel() {
  sel = null; $('#msg').hidden = true; $('#readNone').hidden = false; closeCompose(); closeReading(); tools();
}

// ---------------------------------------------------------------- your tools

function removeFrom(m) {
  const a = folders[m.folder]; const i = a.indexOf(m); if (i >= 0) a.splice(i, 1);
  const b = rowOf.get(m); if (b) { b.parentNode.remove(); rowOf.delete(m); }
}

$('#bDel').addEventListener('click', () => {
  if (!sel) return;
  const m = sel;
  if (legalHold && m.toAll) { flash('Cannot delete: item is under a preservation notice'); return; }
  const a = folders[m.folder], i = a.indexOf(m);
  const next = a[i - 1] || a[i + 1];
  removeFrom(m);
  m.folder = 'deleted'; m.unread = false; folders.deleted.push(m);
  quotaAdd(-m.size);
  if (quotaWarned && usedKB < QUOTA) quotaWarned = false;
  counts();
  $('#listEmpty').hidden = folders[view].length > 0;
  if (next && matchMedia('(min-width: 821px)').matches) open(next); else clearSel();
});

$('#bIgn').addEventListener('click', () => {
  if (!sel || !sel.toAll) return;
  const key = sel.thread;
  ignoredThreads.add(key);
  const moved = folders.inbox.filter((m) => m.thread === key && m.toAll);
  folders.inbox = folders.inbox.filter((m) => !(m.thread === key && m.toAll));
  for (const m of moved) { m.folder = 'ignored'; m.unread = false; folders.ignored.push(m); }
  flash('Ignoring 1 conversation (' + fmt(moved.length) + ' messages moved)');
  renderList(); counts(); clearSel();
  // word gets round
  if (phase === 'storm' || phase === 'pre') {
    const v = T.ignored_new[ignoreCount % T.ignored_new.length]; ignoreCount++;
    type(3 + rnd() * 2, () => mk(stranger(), v[0] + (ignoreCount > 3 ? ' (' + ignoreCount + ')' : ''), v[1], 'stop', null, { spawn: 1.6 }));
  }
});

const DRAFTS_ALL = ['Please stop replying all.', 'Please remove me from this list.', 'Has anyone actually seen the lasagne?'];
const DRAFTS_ONE = ['Please don\'t reply all. Just reply to the sender, like this.', 'Could you not have sent that to everyone?', 'Is the sofa still available?'];

function openCompose(mode) {
  if (!sel) return;
  composeMode = mode;
  const all = mode === 'all';
  const to = $('#cTo');
  to.textContent = all ? 'ALL-STAFF (4,812 recipients)' : sel.from.name;
  to.classList.toggle('all', all);
  const chips = $('#chips'); chips.textContent = '';
  for (const d of (all ? DRAFTS_ALL : DRAFTS_ONE)) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = d;
    b.addEventListener('click', () => { $('#cText').value = d; $('#cText').focus(); });
    chips.appendChild(b);
  }
  $('#cText').value = (all ? DRAFTS_ALL : DRAFTS_ONE)[0];
  $('#cErr').hidden = true;
  $('#compose').hidden = false;
  $('#compose').scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  if (matchMedia('(pointer: fine)').matches) { $('#cText').focus(); $('#cText').select(); }
}
function closeCompose() { composeMode = null; $('#compose').hidden = true; }

$('#bAll').addEventListener('click', () => openCompose('all'));
$('#bReply').addEventListener('click', () => openCompose('one'));
$('#cDiscard').addEventListener('click', closeCompose);
$('#cText').addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); sendYours(); } });
$('#compose').addEventListener('submit', (e) => { e.preventDefault(); sendYours(); });

function err(t) { const e = $('#cErr'); e.textContent = t; e.hidden = false; }

function sendYours() {
  if (!sel || !composeMode) return;
  const text = $('#cText').value.trim().slice(0, 600);
  const parent = sel;
  if (usedKB >= QUOTA) { err('Not sent. Your mailbox is full. You can still receive.'); return; }
  const subj = /^RE: /i.test(parent.subj) ? parent.subj : 'RE: ' + parent.subj;

  if (composeMode === 'all') {
    if (restricted || phase === 'drain' || phase === 'epilogue') {
      const m = mk(MAILSYS, 'Undeliverable: ' + subj, 'Your message was not delivered.\nYou are not an authorised sender to ALL-STAFF.\n\nYour message: "' + (text || '(blank)') + '"', 'system', null, { toAll: false, spawn: 0, size: 3, counted: false });
      m.sent = simMs; place(m); closeCompose();
      flash('Not delivered: ALL-STAFF is restricted');
      return;
    }
    const mine = mk(YOU, subj, text || '(no text)', /stop|quit|enough/i.test(text) ? 'stop' : /remove|unsub|take me off|off this/i.test(text) ? 'remove' : /fridge|lasagn|tub/i.test(text) ? 'fridge' : /sofa|couch/i.test(text) ? 'sofa' : 'social', parent, { size: 30 });
    mine.sent = simMs; place(mine);
    // and it comes back to you, like everyone else's
    const echo = Object.assign({}, mine, { id: nextId++, echo: true, unread: true, folder: null, counted: undefined, spawn: 0.6, onDeliver: (x) => repliesToYou(x, text) });
    echo.counted = undefined; all.push(echo); queue.push(echo);
    mine.counted = false;
    if (phase === 'after') { K = 240; startStorm(null); }
    else if (phase === 'pre') { /* you were first */ }
    else K += 22;
    flash('Sent to 4,812 recipients');
  } else {
    const mine = mk(YOU, subj, text || '(no text)', 'private', parent, { toAll: false, to: parent.from.name, size: 20, counted: false });
    mine.sent = simMs; place(mine);
    const who = parent.from;
    if (who.sys || who.robot) {
      after(2.5, () => { const m = mk(who.robot ? who : MAILSYS, who.robot ? 'Automatic reply: ' + subj : 'Your request has been logged', who.robot ? 'I am out of the office. For anything urgent please contact a colleague.' : 'Thank you for contacting ' + who.name + '.\nYour reference is #' + (48000 + ((rnd() * 900) | 0)) + '. You are number ' + fmt(total + 40 + ((rnd() * 200) | 0)) + ' in the queue.\n\nPlease do not reply to this message.', 'system', mine, { toAll: false, spawn: 0, size: 3, counted: false }); m.sent = simMs; place(m); });
    } else if (!restricted && (phase === 'storm' || phase === 'pre' || phase === 'after')) {
      // they answer you. They answer everyone.
      type(3 + rnd() * 3, () => mk(who, subj, pick(['Replying to all, as I think everyone should see this.', 'Copying everyone back in for transparency.', 'Sharing with the group since it affects us all.']) + '\nA colleague wrote to me privately to say: "' + (text || '(nothing, it was blank)') + '"', 'social', mine, { spawn: 1.5 }));
      if (phase === 'after') { K = 240; startStorm(null); }
    } else {
      after(4, () => { const m = mk(who, subj, 'I would reply to everyone but apparently I can\'t now. So: noted.', 'private', mine, { toAll: false, spawn: 0, size: 6, counted: false }); m.sent = simMs; place(m); });
    }
    flash('Sent to ' + who.name);
  }
  closeCompose();
}

function repliesToYou(x, text) {
  if (restricted) return;
  const key = !text ? 'toyou_blank' : /stop|quit|enough/i.test(text) ? 'toyou_stop' : /remove|unsub|take me off|off this/i.test(text) ? 'toyou_remove' : null;
  const n = 4 + ((rnd() * 4) | 0);
  if (/fridge|lasagn|tub/i.test(text)) {
    type(2, () => mk(MARCUS, x.subj, 'Thank you. Finally someone on topic. Blue tub, second shelf.', 'fridge', x));
    type(5, () => mk(DERVLA, x.subj, 'Yes. Friday. As per the original email.', 'fridge', x));
    type(6, () => mk(stranger(), x.subj, 'Please don\'t encourage the fridge people.', 'social', x));
  } else if (/sofa|couch/i.test(text)) {
    type(2.5, () => mk(PRIYANKA, x.subj, sofaSold ? 'Sold, sorry! Please stop asking.' : 'Yes, still available! Collection only.', 'sofa', x));
  }
  const list = T[key || 'toyou_other'];
  for (let i = 0; i < n; i++) type(1.5 + rnd() * 7, () => mk(stranger(), x.subj, fill(fresh(list)), key === 'toyou_stop' ? 'stop' : key === 'toyou_remove' ? 'remove' : 'social', x));
}

// ---------------------------------------------------------------- status and sound

let flashUntil = 0;
function flash(t) { $('#sNote').textContent = t; flashUntil = now + 5; }

function statusBar() {
  const q = queue.length;
  $('#sQueue').textContent = 'Server queue: ' + fmt(q);
  $('#sQueue').classList.toggle('hot', q > 40);
  $('#sDelay').textContent = 'Delivery delay: ' + (lastDelayMin >= 1 ? lastDelayMin + ' min' : 'none');
  $('#sDelay').classList.toggle('hot', lastDelayMin >= 10);
  const c = $('#sConn');
  c.textContent = q > 60 ? 'Server busy' : q > 15 ? 'Connected (slow)' : 'Connected';
  c.className = q > 60 ? 'bad' : q > 15 ? 'busy' : '';
  $('#sClock').textContent = longTime(simMs);
  $('#sDeliv').textContent = total ? 'Deliveries: ' + fmt(total * STAFF) : '';
  const ty = $('#tally');
  if (total >= 8) {
    const asking = stats.stop + stats.remove;
    ty.hidden = false;
    ty.textContent = 'ALL-STAFF: ' + fmt(total) + ' messages so far. ' + fmt(asking) + ' of them ask for it to stop.';
  }
  if (flashUntil && now > flashUntil) { $('#sNote').textContent = ''; flashUntil = 0; }
}

$('#bSnd').addEventListener('click', () => {
  sound = !sound;
  const b = $('#bSnd'); b.setAttribute('aria-pressed', String(sound)); b.textContent = 'Alerts: ' + (sound ? 'on' : 'off');
  if (sound) {
    if (!actx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) actx = new AC(); }
    if (actx && actx.state === 'suspended') actx.resume();
    lastDing = 0; ding(true);
  }
});

function ding(force) {
  if (!sound || !actx || document.hidden) return;
  const t = actx.currentTime;
  if (!force && t - lastDing < 0.13) return;
  lastDing = t;
  // a polite two-note chime that stops being polite at four a second
  const busy = clamp(queue.length / 60, 0, 1);
  const base = 880 * (1 - busy * 0.12);
  const g = actx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.07, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
  g.connect(actx.destination);
  [[base, 0], [base * 1.335, 0.07]].forEach(([f, d]) => {
    const o = actx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
    const og = actx.createGain(); og.gain.setValueAtTime(0, t); og.gain.setValueAtTime(1, t + d);
    o.connect(og); og.connect(g); o.start(t); o.stop(t + 0.45);
  });
}

// ---------------------------------------------------------------- keyboard

document.addEventListener('keydown', (e) => {
  if (e.target === $('#cText')) { if (e.key === 'Escape') closeCompose(); return; }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    const a = folders[view]; if (!a.length) return;
    let i = sel ? a.indexOf(sel) : a.length;
    i = clamp(i + (e.key === 'ArrowDown' ? -1 : 1), 0, a.length - 1);
    e.preventDefault(); open(a[i]);
    const b = rowOf.get(a[i]); if (b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' }); }
  } else if (e.key === 'Delete' && sel) { $('#bDel').click(); }
  else if (e.key === 'Escape') { if (composeMode) closeCompose(); else closeReading(); }
});

// ---------------------------------------------------------------- beginnings

function seedInbox() {
  const old = (minsAgo, from, subj, body, o) => {
    const m = mk(from, subj, body, 'old', null, Object.assign({ toAll: false, spawn: 0, counted: false, sig: null }, o || {}));
    m.sent = simMs - minsAgo * 60000; m.recv = m.sent; m.unread = false; m.folder = 'inbox'; folders.inbox.push(m);
  };
  old(1630, P('Payroll', '', { sys: true }), 'Your payslip is available', 'Your payslip for this month is now available in the portal.\nPlease do not reply to this message.');
  old(1502, P('Car Park Committee', ''), 'Resurfacing of bays 40 to 72: postponed again', 'Owing to weather, the resurfacing of bays 40 to 72 has been postponed for a fourth time.\nA new date will be circulated.');
  old(1310, P('Lena Abara', 'Finance'), 'RE: Q3 numbers', 'Use final_v3, not final_v2_FINAL. Sorry for the confusion.', { attach: 'Q3_final_v3.xlsx (380 KB)' });
  old(260, P('Social Club', ''), 'Quiz night: team names by Thursday', 'Team names by Thursday please. No more than six to a team and nothing we can\'t read out.');
  old(171, IT, 'Planned maintenance: mail server, Sunday 02:00', 'The mail server will be unavailable for approximately fifteen minutes on Sunday from 02:00.\nNo impact to users is expected.');
  old(44, P('Hugo Marchetti', 'Design'), 'Cake in the kitchen', 'Lemon drizzle, by the kettle on 2. Edit: gone.');
}

seedInbox();
renderList();
counts();
quotaAdd(0);
statusBar();

let ORIGINAL;
after(2.2, () => {
  ORIGINAL = mk(DERVLA, BASE_SUBJ, 'Hi all,\nThe fridge on the third floor will be emptied this Friday at 4pm. Anything unlabelled will be thrown away.\nPlease label anything you want kept.\n\nThere is no need to reply to this email.', 'fridge', null, { spawn: 0, sig: 'Dervla Quist\nFacilities, Northfold Group' });
  ORIGINAL.sent = simMs; deliver(ORIGINAL);
});
after(6.5, () => {
  const m = mk(MARCUS, 'RE: ' + BASE_SUBJ, 'Is this about my lasagne? Blue tub, second shelf. Please don\'t bin it, it\'s for Friday.', 'fridge', ORIGINAL, { spawn: 0 });
  m.sent = simMs; deliver(m);
  startStorm(null);
  type(2.4, () => mk(stranger(), 'RE: ' + BASE_SUBJ, 'I think you meant to send that just to Dervla.', 'confused', m, { spawn: 1.3 }));
  type(4.2, () => mk(stranger(), 'RE: ' + BASE_SUBJ, 'Why am I getting these?', 'confused', m, { spawn: 1.3 }));
  type(5.6, () => mk(stranger(), 'RE: ' + BASE_SUBJ, 'Sorry, who is Marcus?', 'confused', m, { spawn: 1.2 }));
});

let lastT = performance.now(), sAcc = 0;
function tick() {
  const t = performance.now();
  let dt = Math.min(90, (t - lastT) / 1000) * TS;   // a hidden tab comes back to what it missed
  lastT = t;
  sAcc += dt;
  while (dt > 0) { const d = Math.min(0.1, dt); step(d); dt -= d; }
  if (sAcc > 0.4) { sAcc = 0; statusBar(); }
}
setInterval(tick, 100);
document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });

})();
