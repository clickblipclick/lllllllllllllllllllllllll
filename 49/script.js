// 49: You do not need to do anything else
// An invented government service for reporting a death, and beside it the
// folder of papers you need in order to answer it. Everything here is
// invented: the office, the person, the numbers.
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var main = $('main'), folder = $('folder'), tabsEl = $('tabs'), stage = $('stage');
  var folderTab = $('folderTab'), folderClose = $('folderClose');
  var modal = $('modal'), modalText = $('modalText'), modalBtn = $('modalBtn'), modalTitle = $('modalTitle');

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function norm(s) { return String(s || '').replace(/[^a-z0-9]/gi, '').toUpperCase(); }

  // ---------- dates ----------
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  function plus(d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); return x; }
  function long(d) { return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); }
  function shortD(d) { return d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3).toUpperCase() + ' ' + d.getFullYear(); }
  var NOW = new Date();
  var TODAY = new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate());
  var DIED = plus(TODAY, -9);

  // ---------- what the papers say ----------
  var REC = {
    name: 'Maureen Edith Halloran',
    cert: 'MC 448 2071',
    cit: 'HP 41 03 14 C',
    elec: '8840 2217 06',
    bus: 'CT 0091 4472',
    lib: 'L 02291 7'
  };

  // ---------- state ----------
  var S = {
    step: 0, first: '', rel: '', relOther: '', present: '',
    fullName: '', dd: '', dm: '', dy: '', cert: '', cit: '',
    alone: '', occupant: '', elec: '', credit: '',
    keep: { pension: true, bus: true, lib: true, roll: true, blood: true, tv: true },
    bus: '', lib: '', seeds: '',
    owed: '', creditor: '', creditorOther: '', amount: '',
    more: '', declare: false, survey: ''
  };
  var viewed = {};          // paper faces the visitor has looked at
  var tForm = 0, tFolder = 0, where = 'form';
  var asked = 0, signedOut = 0;
  var lastAct = Date.now();
  var errors = [];

  function nm() { var f = document.getElementById('first'); return (f ? f.value : S.first).trim().split(/\s+/)[0] || ''; }

  // ====================================================================
  // THE FOLDER
  // ====================================================================
  var hand = function (s, cls) { return '<span class="hand ' + (cls || '') + '">' + s + '</span>'; };

  var PAPERS = [
    {
      key: 'cert', tab: 'Certificate',
      front: function () {
        return '<div class="paper cert"><p class="p-small">Counterfoil No. <b class="typed">' + REC.cert + '</b></p>' +
          '<h3>Medical Certificate of Cause of Death</h3>' +
          '<p class="p-small">For use only by a registered practitioner who has been in attendance during the last illness</p>' +
          '<dl class="p-dl">' +
          '<dt>Name of deceased</dt><dd class="typed">' + REC.name.toUpperCase() + '</dd>' +
          '<dt>Date of death</dt><dd class="typed">' + shortD(DIED) + '</dd>' +
          '<dt>Age as stated to me</dt><dd class="typed">85</dd>' +
          '<dt>Place of death</dt><dd class="typed">WARD 6, ST COLUMB&rsquo;S</dd>' +
          '<dt>I (a)</dt><dd class="typed">BRONCHOPNEUMONIA</dd>' +
          '<dt>II</dt><dd class="typed">FRAILTY OF OLD AGE</dd>' +
          '<dt>Seen after death by me</dt><dd class="typed">YES</dd>' +
          '</dl><p class="sig">' + hand('R. Okafor', 'biro scrawl') + '<span class="p-small"> Signature</span></p></div>';
      }
    },
    {
      key: 'pension', tab: 'Pension letter',
      front: function () {
        return '<div class="paper letter"><p class="lh">Pensions Directorate</p>' +
          '<p class="typed">Mrs M E Halloran<br>9 Tanner&rsquo;s Row</p>' +
          '<p class="boxed">Citizen number<br><b class="typed big">' + REC.cit + '</b></p>' +
          '<p>Annual statement of entitlement. From April your weekly rate will be <b>&pound;203.85</b>, paid four-weekly in arrears.</p>' +
          '<p class="p-small">You must tell us at once if your circumstances change.</p></div>';
      },
      backName: '1 column of sums in pencil (correct)',
      back: function () {
        return '<div class="paper letter verso"><div class="sums">' +
          hand('gas', 'pencil') + hand('41.20', 'pencil') +
          hand('Jean &ndash; raffle', 'pencil') + hand('5.00', 'pencil') +
          hand('window cleaner<br><small>(owe him from Nov!)</small>', 'pencil') + hand('12.00', 'pencil') +
          hand('hair', 'pencil') + hand('18.50', 'pencil') +
          '<span class="rule"></span>' +
          hand('', 'pencil') + hand('76.70', 'pencil') +
          '</div><p>' + hand('leaves plenty. stop fretting', 'pencil') + '</p></div>';
      }
    },
    {
      key: 'bus', tab: 'Bus pass',
      frontName: '1 photograph (does not meet current standards)',
      front: function () {
        return '<div class="paper pass"><div class="pass-top">Concessionary Travel</div><div class="pass-body">' +
          '<svg class="photo" viewBox="0 0 60 76" role="img" aria-label="A small photograph of an old woman with white hair and glasses, laughing, slightly out of the frame">' +
          '<rect width="60" height="76" fill="#b9c4cf"/>' +
          '<path d="M6 76c0-17 10-23 28-23s26 6 26 23z" fill="#7b4a63"/>' +
          '<ellipse cx="35" cy="34" rx="15" ry="18" fill="#e9c4a9"/>' +
          '<path d="M17 34c-3-18 8-25 19-25 12 0 21 8 17 25-2-9-7-14-17-15-9 0-16 5-19 15z" fill="#f4f1ea"/>' +
          '<circle cx="29" cy="34" r="5" fill="none" stroke="#3a3030" stroke-width="1.3"/><circle cx="42" cy="34" r="5" fill="none" stroke="#3a3030" stroke-width="1.3"/><path d="M34 34h3" stroke="#3a3030" stroke-width="1.3"/>' +
          '<path d="M27 33.5q2-2.4 4 0M40 33.5q2-2.4 4 0" fill="none" stroke="#3a3030" stroke-width="1.1"/>' +
          '<path d="M28 43q8 8 15 0q-7 2-15 0z" fill="#fff" stroke="#8a4a44" stroke-width="1"/>' +
          '</svg>' +
          '<div><p class="pass-name">Mrs M E Halloran</p><p class="p-small">Pass number</p><p class="typed big">' + REC.bus + '</p>' +
          '<p class="p-small">Valid until</p><p class="typed">03 / 2031</p></div></div>' +
          '<p class="p-small pass-foot">Not transferable. Must be shown on boarding.</p></div>';
      }
    },
    {
      key: 'lib', tab: 'Library card',
      front: function () {
        return '<div class="paper libcard"><p class="lh">County Libraries</p>' +
          '<p class="barcode" aria-hidden="true"></p><p class="typed big">' + REC.lib + '</p>' +
          '<p class="p-small">Borrower: HALLORAN M E &middot; Large print &middot; Joined 1968</p></div>';
      },
      backName: '1 bookmark, at page 212 of 340',
      back: function () {
        var due = shortD(plus(DIED, 16));
        return '<div class="paper slip"><p class="p-small">ON LOAN &mdash; DUE BACK ' + due + '</p>' +
          '<ol class="typed"><li>A WINTER IN MADEIRA</li><li>THE TIDE MILL (LARGE PRINT)</li><li>ROSES: A PRACTICAL GUIDE</li></ol>' +
          '<p class="p-small">Fines are charged at 20p a day.</p>' +
          '<p>' + hand('Tide Mill &ndash; up to p.212 of 340. Jean, do NOT tell me who did it', 'biro') + '</p></div>';
      }
    },
    {
      key: 'bill', tab: 'Electricity bill',
      front: function () {
        return '<div class="paper bill"><p class="lh">Tanner Valley Electricity</p>' +
          '<p class="typed">Mrs M Halloran<br>9 Tanner&rsquo;s Row</p>' +
          '<p class="boxed">Account number<br><b class="typed big">' + REC.elec + '</b></p>' +
          '<table class="p-table"><tr><td>Balance brought forward</td><td>&pound;88.40 CR</td></tr><tr><td>Electricity used this quarter</td><td>&pound;25.28</td></tr><tr><th>Your account is in credit</th><th>&pound;63.12</th></tr></table>' +
          '<p class="p-small">You used 31% less than similar homes. Well done!</p></div>';
      },
      backName: '1 shopping list (5 items, none bought)',
      back: function () {
        var n = nm();
        return '<div class="paper bill verso"><ul class="list">' +
          '<li>' + hand('tea &ndash; loose, NOT bags', 'biro') + '</li>' +
          '<li>' + hand('stamps (2nd)', 'biro') + '</li>' +
          '<li>' + hand('bird seed', 'biro') + '</li>' +
          '<li>' + hand('something nice for ' + (n ? esc(n) : 'Saturday'), 'biro') + '</li>' +
          '<li>' + hand('bulb for landing <small>(' + (n ? 'ask ' + esc(n) + ', NOT the chair' : 'NOT the chair') + ')</small>', 'biro') + '</li>' +
          '</ul></div>';
      }
    },
    {
      key: 'diary', tab: 'Kitchen diary',
      frontName: '', // filled in when drawn
      front: function () {
        var n = nm();
        var start = plus(DIED, -4), lastTick = plus(DIED, -3);
        var E = {
          0: 'chiropodist 2.30', 1: 'bins (green)', 2: 'whist &ndash; Jean&rsquo;s turn for cake', 3: 'hair 10.15',
          6: 'boiler man AM &ndash; BE IN', 8: n ? 'ring ' + esc(n) : 'ring the children',
          9: 'whist &ndash; MY turn (lemon drizzle)', 11: (n ? esc(n) + ' coming!!' : 'visitors!!') + ' change bed', 13: 'library books back'
        };
        var h = '<div class="paper diary"><p class="lh">' + MONTHS[start.getMonth()] + ' ' + start.getFullYear() + '</p><ol class="days">';
        var total = 0, undone = 0;
        for (var i = 0; i < 14; i++) {
          var d = plus(start, i), e = E[i], done = d <= lastTick, wd = (d.getDay() + 6) % 7;
          if (e) { total++; if (!done) undone++; }
          h += '<li' + (wd === 0 && i ? ' class="wk"' : '') + '><span class="dn">' + DAYS[wd] + ' ' + d.getDate() + '</span>' +
            (e ? hand(e + (done ? ' <span class="tick" aria-label="ticked">&#10003;</span>' : ''), 'biro') : '') + '</li>';
        }
        this.frontName = total + ' diary entries, ' + undone + ' of them not ticked';
        return h + '</ol></div>';
      }
    },
    {
      key: 'seeds', tab: 'Seed order',
      frontName: '1 note about slugs',
      front: function () {
        return '<div class="paper seeds"><p class="lh">Hartley&rsquo;s Seeds &middot; Spring order</p>' +
          '<table class="p-table"><tr><td>Sweet pea &lsquo;Matucana&rsquo;</td><td>' + hand('2', 'biro') + '</td></tr>' +
          '<tr><td>Runner bean &lsquo;Painted Lady&rsquo;</td><td>' + hand('1', 'biro') + '</td></tr>' +
          '<tr><td>Nasturtium, mixed</td><td>' + hand('1', 'biro') + '</td></tr></table>' +
          '<p class="p-small">Customer copy. Dispatched in time for sowing.</p>' +
          '<p>' + hand('for the back fence. Try AGAIN &ndash; slugs had the last lot', 'biro') + '</p></div>';
      }
    }
  ];

  var cur = null, side = 'front';
  function drawTabs() {
    tabsEl.innerHTML = PAPERS.map(function (p, i) {
      return '<button type="button" class="tab" data-i="' + i + '" aria-pressed="' + (cur === i) + '">' + p.tab + '</button>';
    }).join('');
  }
  function showPaper(i, s) {
    cur = i; side = s || 'front';
    var p = PAPERS[i];
    var html = p[side]();
    viewed[p.key + ':' + side] = true;
    stage.innerHTML = html + (p.back
      ? '<button type="button" class="turn" id="turn">' + (side === 'front' ? 'Turn it over' : 'Turn it back') + '</button>'
      : '');
    drawTabs();
  }
  tabsEl.addEventListener('click', function (e) {
    var b = e.target.closest('.tab'); if (!b) return;
    showPaper(+b.dataset.i);
  });
  stage.addEventListener('click', function (e) {
    if (e.target.id === 'turn') { showPaper(cur, side === 'front' ? 'back' : 'front'); var t = $('turn'); if (t) t.focus(); }
  });
  function openFolder(open) {
    document.body.classList.toggle('folder-open', open);
    folderTab.setAttribute('aria-expanded', String(open));
    if (open) { where = 'folder'; if (cur === null) stage.innerHTML = '<p class="stage-empty">A cardboard folder with an elastic band. Seven things in it.</p>'; }
    else where = 'form';
  }
  folderTab.addEventListener('click', function () { openFolder(true); folderClose.focus(); });
  folderClose.addEventListener('click', function () { openFolder(false); folderTab.focus(); });
  drawTabs();
  stage.innerHTML = '<p class="stage-empty">A cardboard folder with an elastic band. Seven things in it.</p>';

  // where is the visitor's attention: the form or the folder
  function mark(e) {
    if (folder.contains(e.target) || e.target === folderTab) where = 'folder';
    else if (main.contains(e.target)) { where = 'form'; lastAct = Date.now(); }
  }
  document.addEventListener('pointerdown', mark, true);
  document.addEventListener('focusin', mark, true);
  document.addEventListener('input', mark, true);
  document.addEventListener('keydown', function (e) {
    mark(e);
    if (e.key === 'Escape' && document.body.classList.contains('folder-open')) openFolder(false);
  }, true);

  // ====================================================================
  // THE FORM
  // ====================================================================
  function err(id) {
    for (var i = 0; i < errors.length; i++) if (errors[i].id === id) return errors[i];
    return null;
  }
  function errMsg(id) {
    var e = err(id);
    return e ? '<p class="error-msg" id="' + id + '-err"><span class="vh">Error: </span>' + e.msg + '</p>' : '';
  }
  function group(id, inner) { return '<div class="group' + (err(id) ? ' has-err' : '') + '">' + inner + '</div>'; }
  function text(id, label, hint, opts) {
    opts = opts || {};
    return group(id, '<label class="lbl" for="' + id + '">' + label + '</label>' +
      (hint ? '<p class="hint" id="' + id + '-hint">' + hint + '</p>' : '') + errMsg(id) +
      '<input class="inp ' + (opts.cls || '') + '" id="' + id + '" type="text" autocomplete="off" spellcheck="false" value="' + esc(S[id]) + '"' +
      (opts.mode ? ' inputmode="' + opts.mode + '"' : '') + (opts.max ? ' maxlength="' + opts.max + '"' : '') + '>');
  }
  function radios(id, legend, hint, options) {
    return group(id, '<fieldset><legend class="lbl">' + legend + '</legend>' +
      (hint ? '<p class="hint">' + hint + '</p>' : '') + errMsg(id) +
      options.map(function (o, i) {
        return '<label class="choice"><input type="radio" name="' + id + '" id="' + id + (i ? '-' + i : '') + '" value="' + esc(o[0]) + '"' +
          (S[id] === o[0] ? ' checked' : '') + '><span>' + o[1] + '</span></label>';
      }).join('') + '</fieldset>');
  }
  function select(id, label, hint, options) {
    return group(id, '<label class="lbl" for="' + id + '">' + label + '</label>' +
      (hint ? '<p class="hint">' + hint + '</p>' : '') + errMsg(id) +
      '<select class="inp sel" id="' + id + '"><option value="">Choose one</option>' +
      options.map(function (o) { return '<option' + (S[id] === o ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select>');
  }
  function val(id) { var el = $(id); return el ? el.value : S[id]; }
  function rad(id) { var el = main.querySelector('input[name="' + id + '"]:checked'); return el ? el.value : ''; }

  var RELS = ['Husband, wife or civil partner', 'Son or daughter', 'Brother or sister', 'Grandchild', 'Friend', 'Neighbour', 'Solicitor or executor', 'Other'];
  var KEEP = [
    ['pension', 'State pension', 'the state pension'],
    ['bus', 'Concessionary travel pass', 'the travel pass'],
    ['lib', 'Library membership', 'the library membership'],
    ['roll', 'Entry on the electoral register', 'an entry on the electoral register'],
    ['blood', 'Blood donor record', 'the blood donor record'],
    ['tv', 'Free television licence (over 75)', 'the television licence']
  ];
  var TENSE = [
    [/\b(she|he|mum|mam|mom|it|that|who)[’']s\b/i, null],
    [/\bis\b/i, 'was'], [/\bisn[’']t\b/i, 'wasn’t'], [/\bare\b/i, 'were'], [/\bhas\b/i, 'had'],
    [/\bloves\b/i, 'loved'], [/\blikes\b/i, 'liked'], [/\blives\b/i, 'lived'], [/\bmakes\b/i, 'made'],
    [/\bsays\b/i, 'said'], [/\bhates\b/i, 'hated'], [/\bknows\b/i, 'knew'], [/\bwants\b/i, 'wanted'],
    [/\bdoes\b/i, 'did'], [/\bdoesn[’']t\b/i, 'didn’t'], [/\bwill\b/i, 'would'], [/\bcan\b/i, 'could']
  ];
  function tenseHit(s) {
    for (var i = 0; i < TENSE.length; i++) {
      var m = TENSE[i][0].exec(s);
      if (m) {
        var to = TENSE[i][1];
        if (to === null) to = m[0].replace(/[’']s$/i, ' was');
        return { from: m[0], to: to, index: m.index };
      }
    }
    return null;
  }
  function tenseFix(s) {
    var h, guard = 0;
    while ((h = tenseHit(s)) && guard++ < 60) {
      var to = h.to;
      if (h.from[0] !== h.from[0].toLowerCase() && TENSE[0][0].test(h.from) === false) to = to[0].toUpperCase() + to.slice(1);
      s = s.slice(0, h.index) + to + s.slice(h.index + h.from.length);
    }
    return s;
  }

  var STEPS = [
    // 0 start
    {
      title: 'Report a death once',
      body: function () {
        return '<p class="lede">Use this service to tell 14 departments and organisations that someone has died, so that you do not have to tell each of them yourself.</p>' +
          '<p>It takes around 8 minutes.</p>' +
          '<h2>Before you start</h2><p>You will need:</p><ul class="bullets">' +
          '<li>the medical certificate</li><li>their citizen number</li><li>their electricity account number</li>' +
          '<li>their travel pass and library card, if they had them</li></ul>' +
          '<p>Most people find these in a folder or a kitchen drawer.</p>' +
          '<div class="inset">For your security, you will be signed out if you do not use the form for 90 seconds.</div>';
      },
      button: 'Start now'
    },
    // 1 you
    {
      title: 'About you',
      body: function () {
        return text('first', 'Your first name', 'We will use this to address you.', { max: 24 }) +
          select('rel', 'Your relationship to the person who has died', '', RELS) +
          (S.rel === 'Other' ? text('relOther', 'Describe the relationship', 'You have 20 characters.', { max: 20 }) : '') +
          radios('present', 'Were you present at the death?', '', [['Yes', 'Yes'], ['No', 'No']]);
      },
      read: function () { S.first = val('first'); S.rel = val('rel'); S.relOther = val('relOther'); S.present = rad('present'); },
      check: function () {
        var e = [];
        if (!S.first.trim()) e.push({ id: 'first', msg: 'Enter your first name' });
        if (!S.rel) e.push({ id: 'rel', msg: 'Choose the relationship that fits best' });
        if (S.rel === 'Other' && !S.relOther.trim()) e.push({ id: 'relOther', msg: 'Describe the relationship in 20 characters or fewer' });
        if (!S.present) e.push({ id: 'present', msg: 'Select yes or no. ‘Nearly’ is recorded as no.' });
        return e;
      }
    },
    // 2 the person
    {
      title: 'About the person who has died',
      body: function () {
        return text('fullName', 'Their full name', 'As it appears on the medical certificate.') +
          group('dd', '<fieldset><legend class="lbl">Date of death</legend><p class="hint">For example, ' + DIED.getDate() + ' ' + (DIED.getMonth() + 1) + ' ' + DIED.getFullYear() + '. This is on the certificate.</p>' + errMsg('dd') +
            '<div class="date">' + ['dd', 'dm', 'dy'].map(function (k, i) {
              return '<div><label class="lbl small" for="' + k + '">' + ['Day', 'Month', 'Year'][i] + '</label><input class="inp ' + (i === 2 ? 'w4' : 'w2') + '" id="' + k + '" type="text" inputmode="numeric" autocomplete="off" maxlength="' + (i === 2 ? 4 : 2) + '" value="' + esc(S[k]) + '"></div>';
            }).join('') + '</div></fieldset>') +
          text('cert', 'Certificate counterfoil number', 'Two letters and seven numbers, at the top of the certificate.', { cls: 'w10' }) +
          text('cit', 'Their citizen number', 'It is on any letter from the Pensions Directorate. For example, QQ 12 34 56 C.', { cls: 'w10' });
      },
      read: function () { ['fullName', 'dd', 'dm', 'dy', 'cert', 'cit'].forEach(function (k) { S[k] = val(k); }); },
      check: function () {
        var e = [], n = S.fullName.trim().replace(/\s+/g, ' ');
        if (!n) e.push({ id: 'fullName', msg: 'Enter their full name' });
        else if (/^(my )?(mum|mam|mom|mother|mummy|mammy|ma|nan|nana|gran|granny|grandma|her)$/i.test(n)) e.push({ id: 'fullName', msg: '‘' + esc(n) + '’ is not a name we hold. Enter the full name as it appears on the certificate.' });
        else if (norm(n) !== norm(REC.name)) e.push({ id: 'fullName', msg: norm(n) === 'MAUREENHALLORAN' ? 'Include any middle names shown on the certificate' : 'This name does not match the certificate. Check the certificate.' });
        if (!S.dd.trim() || !S.dm.trim() || !S.dy.trim()) e.push({ id: 'dd', msg: 'Enter the date of death' });
        else if (+S.dd !== DIED.getDate() || +S.dm !== DIED.getMonth() + 1 || +S.dy !== DIED.getFullYear()) {
          var t = new Date(+S.dy, +S.dm - 1, +S.dd);
          e.push({ id: 'dd', msg: t > TODAY ? 'The date of death must be in the past' : 'This date does not match the certificate' });
        }
        if (!S.cert.trim()) e.push({ id: 'cert', msg: 'Enter the counterfoil number' });
        else if (norm(S.cert) !== norm(REC.cert)) e.push({ id: 'cert', msg: 'We do not recognise this counterfoil number' });
        if (!S.cit.trim()) e.push({ id: 'cit', msg: 'Enter their citizen number' });
        else if (norm(S.cit) !== norm(REC.cit)) e.push({ id: 'cit', msg: 'This citizen number does not belong to the person named above' });
        return e;
      }
    },
    // 3 home
    {
      title: 'Their home',
      body: function () {
        return '<div class="inset">The address we hold is<br><b>9 Tanner&rsquo;s Row</b></div>' +
          radios('alone', 'Did the person live alone?', '', [['Yes', 'Yes'], ['No', 'No']]) +
          select('occupant', 'Who lives at the address now?', '', ['I do', 'Another relative', 'A tenant', 'Nobody']) +
          text('elec', 'Electricity account number', 'Ten numbers, on any bill.', { cls: 'w10', mode: 'numeric' }) +
          radios('credit', 'If the account is in credit, who should the money go to?', '', [['me', 'Me'], ['estate', 'The estate'], ['fund', 'The supplier&rsquo;s hardship fund']]);
      },
      read: function () { S.alone = rad('alone'); S.occupant = val('occupant'); S.elec = val('elec'); S.credit = rad('credit'); },
      check: function () {
        var e = [];
        if (!S.alone) e.push({ id: 'alone', msg: 'Select yes if the person lived alone' });
        if (!S.occupant) e.push({ id: 'occupant', msg: 'Choose who lives at the address now. If the house is empty, choose ‘Nobody’.' });
        if (!S.elec.trim()) e.push({ id: 'elec', msg: 'Enter the electricity account number' });
        else if (norm(S.elec) !== norm(REC.elec)) e.push({ id: 'elec', msg: 'This account is not at the address we hold. Check the bill.' });
        if (!S.credit) e.push({ id: 'credit', msg: 'Select who should receive any credit' });
        return e;
      }
    },
    // 4 things in their name
    {
      title: 'Things in their name',
      body: function () {
        return group('keep', '<fieldset><legend class="lbl">We found these in the person&rsquo;s name. They will be closed.</legend>' +
          '<p class="hint">Untick anything you want to keep open.</p>' + errMsg('keep') +
          KEEP.map(function (k, i) {
            return '<label class="choice box"><input type="checkbox" id="keep' + (i ? '-' + k[0] : '') + '" data-keep="' + k[0] + '"' + (S.keep[k[0]] ? ' checked' : '') + '><span>' + k[1] + '</span></label>';
          }).join('') + '</fieldset>') +
          text('bus', 'Travel pass number', 'On the front of the pass, under the photograph.', { cls: 'w10' }) +
          text('lib', 'Library card number', '', { cls: 'w10' }) +
          radios('seeds', 'Hartley&rsquo;s Seeds is holding an order for dispatch in spring. What should happen to it?', '', [['cancel', 'Cancel the order'], ['send', 'Send it to me instead']]);
      },
      read: function () {
        main.querySelectorAll('[data-keep]').forEach(function (c) { S.keep[c.dataset.keep] = c.checked; });
        S.bus = val('bus'); S.lib = val('lib'); S.seeds = rad('seeds');
      },
      check: function () {
        var e = [];
        var off = KEEP.filter(function (k) { return !S.keep[k[0]]; });
        if (off.length) e.push({ id: 'keep', msg: 'You cannot keep ' + off[0][2] + ' open for a person who has died' + (off.length > 1 ? '. This also applies to ' + (off.length - 1) + ' other item' + (off.length > 2 ? 's' : '') + ' you unticked.' : '') });
        if (!S.bus.trim()) e.push({ id: 'bus', msg: 'Enter the travel pass number' });
        else if (norm(S.bus) !== norm(REC.bus)) e.push({ id: 'bus', msg: 'We could not find a pass with this number' });
        if (!S.lib.trim()) e.push({ id: 'lib', msg: 'Enter the library card number' });
        else if (norm(S.lib) !== norm(REC.lib)) e.push({ id: 'lib', msg: 'We could not find a library card with this number' });
        if (!S.seeds) e.push({ id: 'seeds', msg: 'Select what should happen to the order' });
        return e;
      }
    },
    // 5 money owed
    {
      title: 'Money owed',
      body: function () {
        return radios('owed', 'Did the person owe money to anyone?', 'Include anything written down informally.', [['Yes', 'Yes'], ['No', 'No']]) +
          (S.owed === 'Yes'
            ? select('creditor', 'Who did they owe it to?', '', ['A bank or building society', 'A credit card provider', 'A utility company', 'The Office of Civil Records', 'Someone else']) +
              (S.creditor === 'Someone else' ? text('creditorOther', 'Who?', '', { max: 30 }) : '') +
              text('amount', 'How much, in pounds?', '', { cls: 'w5', mode: 'decimal' })
            : '');
      },
      read: function () { S.owed = rad('owed'); S.creditor = val('creditor'); S.creditorOther = val('creditorOther'); S.amount = val('amount'); },
      check: function () {
        var e = [];
        if (!S.owed) e.push({ id: 'owed', msg: 'Select yes if the person owed money to anyone' });
        if (S.owed === 'Yes') {
          if (!S.creditor) e.push({ id: 'creditor', msg: 'Choose who the money was owed to' });
          if (S.creditor === 'Someone else' && !S.creditorOther.trim()) e.push({ id: 'creditorOther', msg: 'Enter who the money was owed to' });
          if (!/^\s*£?\s*\d+(\.\d{1,2})?\s*$/.test(S.amount)) e.push({ id: 'amount', msg: 'Enter an amount, like 12 or 12.00' });
        }
        return e;
      }
    },
    // 6 anything else
    {
      title: 'Is there anything else you want to tell us about them?',
      body: function () {
        var left = 100 - S.more.length;
        var e = err('more');
        return group('more', '<label class="lbl vh" for="more">Anything else you want to tell us about them</label>' +
          '<p class="hint">This is optional. Do not include account numbers.</p>' + errMsg('more') +
          (e && e.fix ? '<p><button type="button" class="link" id="fixTense">Correct it for me</button></p>' : '') +
          '<textarea class="inp area" id="more" rows="4">' + esc(S.more) + '</textarea>' +
          '<p class="count' + (left < 0 ? ' over' : '') + '" id="count" aria-live="polite">' + countText(left) + '</p>');
      },
      read: function () { S.more = val('more'); },
      check: function () {
        var e = [], h = tenseHit(S.more);
        if (S.more.length > 100) e.push({ id: 'more', msg: 'What you tell us about them must be 100 characters or fewer' });
        else if (h) e.push({ id: 'more', fix: true, msg: 'This service can only record the person in the past tense. Change ‘' + esc(h.from) + '’ to ‘' + esc(h.to) + '’.' });
        return e;
      }
    },
    // 7 check
    {
      title: 'Check your answers before sending',
      body: function () {
        var rows = [
          ['Your name', esc(S.first)],
          ['Relationship', esc(S.rel === 'Other' ? S.relOther : S.rel)],
          ['Present at the death', S.present],
          ['Person who has died', REC.name],
          ['Date of death', long(DIED)],
          ['Lived alone', S.alone],
          ['Lives there now', esc(S.occupant)],
          ['To be closed', '6 records'],
          ['Seed order', S.seeds === 'send' ? 'Send to me' : 'Cancel'],
          ['Money owed', S.owed === 'Yes' ? '&pound;' + money(S.amount) + ' to ' + esc(S.creditor === 'Someone else' ? S.creditorOther : S.creditor.toLowerCase()) : 'None'],
          ['Anything else', S.more.trim() ? esc(S.more) : 'Nothing']
        ];
        return '<dl class="summary">' + rows.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('') + '</dl>' +
          '<h2>Declaration</h2>' +
          group('declare', errMsg('declare') + '<label class="choice box"><input type="checkbox" id="declare"' + (S.declare ? ' checked' : '') + '><span>I confirm that ' + REC.name + ' has died, and that I understand this cannot be undone.</span></label>');
      },
      read: function () { S.declare = $('declare').checked; },
      check: function () { return S.declare ? [] : [{ id: 'declare', msg: 'Tick the box to confirm that the person has died' }]; },
      button: 'Confirm and send'
    }
  ];

  function money(s) { return (parseFloat(String(s).replace(/[^\d.]/g, '')) || 0).toFixed(2); }
  function countText(left) {
    return left >= 0 ? 'You have ' + left + ' character' + (left === 1 ? '' : 's') + ' remaining'
      : 'You have ' + (-left) + ' character' + (left === -1 ? '' : 's') + ' too many';
  }
  function dur(s) {
    s = Math.round(s); var m = Math.floor(s / 60), r = s % 60;
    return (m ? m + ' minute' + (m === 1 ? '' : 's') + ' ' : '') + r + ' second' + (r === 1 ? '' : 's');
  }

  function render(focusTop) {
    if (S.step === 8) return renderDone();
    var st = STEPS[S.step];
    var h = '';
    if (S.step > 0) h += '<button type="button" class="back" id="back">Back</button>';
    if (errors.length) {
      h += '<div class="error-summary" id="errsum" tabindex="-1" role="alert"><h2>There is a problem</h2><ul>' +
        errors.map(function (e) { return '<li><a href="#' + e.id + '" data-go="' + e.id + '">' + e.msg + '</a></li>'; }).join('') + '</ul></div>';
    }
    h += '<form id="f" novalidate>';
    if (S.step > 0) h += '<p class="caption">Step ' + S.step + ' of 7</p>';
    h += '<h1>' + st.title + '</h1>' + st.body() +
      '<button type="submit" class="btn' + (S.step === 0 ? ' start' : '') + '">' + (st.button || 'Continue') + '</button></form>';
    main.innerHTML = h;
    if (errors.length) $('errsum').focus();
    else if (focusTop) { main.focus({ preventScroll: true }); window.scrollTo(0, 0); }
  }

  function submit() {
    var st = STEPS[S.step];
    if (st.read) st.read();
    errors = st.check ? st.check() : [];
    if (!errors.length) S.step++;
    render(true);
    if (errors.length) window.scrollTo(0, 0);
  }

  main.addEventListener('submit', function (e) { e.preventDefault(); submit(); });
  main.addEventListener('click', function (e) {
    var t = e.target;
    if (t.id === 'back') { var st = STEPS[S.step]; if (st.read) st.read(); errors = []; S.step--; render(true); }
    else if (t.dataset && t.dataset.go) {
      e.preventDefault();
      var el = $(t.dataset.go); if (el) { el.focus(); }
    }
    else if (t.id === 'fixTense') {
      S.more = tenseFix(val('more'));
      errors = STEPS[6].check();
      render(false);
      var a = $('more'); if (a) a.focus();
    }
  });
  // fields that reveal other fields
  main.addEventListener('change', function (e) {
    var t = e.target;
    if (t.id === 'rel' || t.name === 'owed' || t.id === 'creditor') {
      var id = t.id; STEPS[S.step].read(); render(false);
      var again = $(id); if (again) again.focus();
    }
    if (t.name === 'survey') {
      S.survey = t.value;
      var out = $('surveyOut');
      if (out) out.textContent = 'Thank you. Your feedback helps us improve this service for the next person.';
    }
  });
  main.addEventListener('input', function (e) {
    if (e.target.id === 'more') {
      var left = 100 - e.target.value.length, c = $('count');
      c.textContent = countText(left); c.classList.toggle('over', left < 0);
    }
  });

  // ---------- the acknowledgement ----------
  function renderDone() {
    var n = esc(nm());
    var ref = 'D49-' + String(DIED.getFullYear()).slice(2) + ('0' + (DIED.getMonth() + 1)).slice(-2) + ('0' + DIED.getDate()).slice(-2) + '-0412';
    var creditTo = { me: 'will be paid to you', estate: 'will be paid to the estate', fund: 'has been donated to the hardship fund' }[S.credit];
    var orgs = [
      ['Pensions Directorate', 'Payments stopped. Anything paid after ' + long(DIED) + ' will be recovered.'],
      ['Electoral Registration', 'Removed from the register.'],
      ['County Libraries', 'Membership closed after 58 years. 3 items recalled, due ' + long(plus(DIED, 16)) + '. Fines continue to apply.'],
      ['Concessionary Travel', 'Pass ' + REC.bus + ' cancelled. It was valid until March 2031. No refund is due.'],
      ['Tanner Valley Electricity', 'Account closed. The credit of &pound;63.12 ' + creditTo + '.'],
      ['Television Licensing', 'Free licence ended.'],
      ['Blood Service', 'Removed from the donor register. 41 donations. Thank you for your support.'],
      ['Passport Office', 'Passport cancelled. Cut off the top right-hand corner and return it.'],
      ['Driver Licensing', 'No licence held.'],
      ['Revenue', 'A final calculation will be sent to the estate in 6 to 8 weeks.'],
      ['Council Tax', S.occupant === 'Nobody' ? 'Single occupier discount ended. An empty property charge applies after 6 months.' : 'Single occupier discount ended.'],
      ['St Columb&rsquo;s Outpatients', 'Appointment on ' + long(plus(DIED, 20)) + ' cancelled and offered to another patient.'],
      ['Tanner Valley Water', 'A final meter reading has been requested.'],
      ['Hartley&rsquo;s Seeds', S.seeds === 'send'
        ? 'Order redirected to you: sweet pea &lsquo;Matucana&rsquo; &times;2, runner bean &lsquo;Painted Lady&rsquo;, nasturtium. Sow the sweet peas under glass in February.'
        : 'Order cancelled.']
    ];
    var debt = '';
    if (S.owed === 'Yes') {
      debt = S.creditor === 'Someone else'
        ? '<p>You told us about &pound;' + money(S.amount) + ' owed to &lsquo;' + esc(S.creditorOther.trim()) + '&rsquo;. We can only notify registered creditors. You may wish to settle this yourself.</p>'
        : '<p>We have told the creditor about the &pound;' + money(S.amount) + '. They will write to the estate.</p>';
    }
    var kept = [];
    PAPERS.forEach(function (p) {
      if (viewed[p.key + ':front'] && p.frontName) kept.push(p.frontName);
      if (viewed[p.key + ':back'] && p.backName) kept.push(p.backName);
    });
    var h = '<div class="panel"><h1>Notification complete</h1><p>Your reference number<br><b>' + ref + '</b></p></div>' +
      '<p class="lede">Thank you' + (n ? ', ' + n : '') + '. We have told everyone.</p>' +
      '<h2>What we have done</h2><dl class="summary done">' +
      orgs.map(function (o) { return '<div><dt>' + o[0] + '</dt><dd>' + o[1] + '</dd></div>'; }).join('') + '</dl>' + debt +
      '<h2>What you told us about them</h2>' +
      (S.more.trim()
        ? '<div class="inset">&ldquo;' + esc(S.more.trim()) + '&rdquo;</div><p>This has been received. The box is not monitored.</p>'
        : '<p>You did not tell us anything else about them.</p>') +
      '<h2>Documents you consulted that we have no field for</h2>' +
      (kept.length
        ? '<ul class="bullets">' + kept.map(function (k) { return '<li>' + k + '</li>'; }).join('') + '</ul><p>These have not been recorded. You may keep them.</p>'
        : '<p>None.</p>') +
      '<h2>Your visit</h2><dl class="summary done">' +
      '<div><dt>Time spent on the form</dt><dd>' + dur(tForm) + '</dd></div>' +
      '<div><dt>Time spent in the folder</dt><dd>' + dur(tFolder) + '</dd></div>' +
      '<div><dt>Present at the death</dt><dd>' + S.present + '</dd></div>' +
      (asked ? '<div><dt>Times we asked if you were still there</dt><dd>' + asked + (signedOut ? ' (signed out ' + signedOut + ')' : '') + '</dd></div>' : '') +
      '</dl>' +
      '<fieldset class="group"><legend class="lbl">Overall, how did you find this service?</legend>' +
      ['Very satisfied', 'Satisfied', 'Neither satisfied nor dissatisfied', 'Dissatisfied', 'Very dissatisfied'].map(function (o, i) {
        return '<label class="choice"><input type="radio" name="survey" value="' + i + '"><span>' + o + '</span></label>';
      }).join('') + '<p id="surveyOut" class="hint" aria-live="polite"></p></fieldset>' +
      '<p class="last">You do not need to do anything else.</p>';
    main.innerHTML = h;
    main.focus({ preventScroll: true }); window.scrollTo(0, 0);
  }

  // ====================================================================
  // THE CLOCK: time spent, and the sign-out warning
  // ====================================================================
  var IDLE = 90, GRACE = 30, graceLeft = 0, modalOpen = false, out = false;
  function openModal() {
    modalOpen = true; out = false; asked++; graceLeft = GRACE;
    modalTitle.textContent = 'Are you still there?';
    modalBtn.textContent = 'I am still here';
    drawModal(); modal.hidden = false; modalBtn.focus();
  }
  function drawModal() {
    modalText.textContent = out
      ? 'We signed you out to protect ' + REC.name + '’s information. Your answers have been saved.'
      : 'You have not used the form for a while. To protect ' + REC.name + '’s information we will sign you out in ' + graceLeft + ' second' + (graceLeft === 1 ? '' : 's') + '.';
  }
  modalBtn.addEventListener('click', function () {
    modal.hidden = true; modalOpen = false; lastAct = Date.now();
    var back = document.body.classList.contains('folder-open') ? folderClose : main;
    back.focus({ preventScroll: true });
  });
  modal.addEventListener('keydown', function (e) { if (e.key === 'Tab') { e.preventDefault(); modalBtn.focus(); } });

  setInterval(function () {
    if (document.hidden || S.step < 1 || S.step > 7) { lastAct = Date.now(); return; }
    if (where === 'folder') tFolder++; else tForm++;
    if (modalOpen) {
      if (!out) {
        graceLeft--;
        if (graceLeft <= 0) { out = true; signedOut++; modalTitle.textContent = 'You have been signed out'; modalBtn.textContent = 'Sign back in'; }
        if (out || graceLeft % 5 === 0 || graceLeft < 5) drawModal(); else modalText.textContent = modalText.textContent.replace(/\d+ seconds?\.$/, graceLeft + ' seconds.');
      }
    } else if (Date.now() - lastAct > IDLE * 1000) openModal();
  }, 1000);

  render(false);
})();
