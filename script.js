// Sounds good!
// Whatever you type is yours only while you are typing it. Each finished word is
// corrected toward the word most people would have used, and each finished
// sentence toward the sentence everybody sends. Nothing here is data: the list of
// corrections is made up, and nothing typed is stored or leaves the page.

const SOFT = {
  hate: "don't love", hated: "didn't love", hates: "doesn't love", love: 'like', loved: 'liked', adore: 'like',
  furious: 'a bit frustrated', angry: 'frustrated', livid: 'a bit frustrated', rage: 'concern', mad: 'surprised',
  terrified: 'a little nervous', scared: 'unsure', afraid: 'unsure', frightened: 'unsure', panic: 'a think',
  devastated: 'disappointed', heartbroken: 'a bit down', miserable: 'tired', depressed: 'tired', sad: 'tired',
  lonely: 'busy', alone: 'independent', exhausted: 'tired', unhappy: 'tired', grief: 'a lot',
  awful: 'not ideal', terrible: 'not ideal', horrible: 'not great', disgusting: 'interesting', bad: 'not ideal',
  worst: 'not the best', best: 'good', amazing: 'nice', incredible: 'nice', wonderful: 'nice', great: 'nice',
  beautiful: 'nice', gorgeous: 'nice', brilliant: 'good', perfect: 'fine', ecstatic: 'pleased', thrilled: 'pleased',
  happy: 'fine', joy: 'fun', stupid: 'different', dumb: 'different', idiot: 'character', idiots: 'characters',
  liar: 'storyteller', lied: 'misspoke', lie: 'mix-up', lies: 'mix-ups', lying: 'misspeaking',
  die: 'go', dying: 'struggling', dead: 'away', died: 'left', death: 'that', kill: 'stop', killed: 'stopped',
  never: 'rarely', always: 'often', nobody: 'not everyone', everyone: 'some people', everybody: 'some people',
  everything: 'a few things', nothing: 'not much', need: 'would like', want: "wouldn't mind", must: 'could',
  "can't": 'might not', cant: 'might not', "won't": 'may not', wont: 'may not', no: 'hmm', yes: 'sure',
  miss: 'thought of', crying: 'having a moment', cry: 'have a moment', cried: 'had a moment',
  scream: 'say something', screaming: 'saying something', pain: 'discomfort', hurts: 'is a lot', hurt: 'surprised',
  broken: 'quirky', ruined: 'changed', failed: 'learned', failure: 'learning experience', quit: 'step back',
  fired: 'moving on', divorce: 'change', ugly: 'unique', fat: 'well', old: 'experienced', boring: 'relaxing',
  bored: 'relaxed', insane: 'a lot', crazy: 'a lot', obsessed: 'interested', desperate: 'keen',
  starving: 'peckish', freezing: 'chilly', god: 'gosh', hell: 'heck', damn: 'darn',
  fuck: 'wow', fucking: 'very', fucked: 'tricky', shit: 'stuff', shitty: 'tricky', bullshit: 'feedback',
  ass: 'person', asshole: 'person', bastard: 'person', bitch: 'person', crap: 'stuff',
  very: 'quite', really: 'quite', so: 'quite', extremely: 'quite', absolutely: 'quite', totally: 'quite',
  completely: 'fairly', utterly: 'fairly', please: 'if possible', now: 'when you can', immediately: 'at some point',
  urgent: 'on my radar', help: 'input', war: 'situation', genocide: 'situation', murder: 'incident',
  stole: 'borrowed', stolen: 'borrowed', cheated: 'was busy', betrayed: 'surprised', truth: 'perspective',
  wrong: 'different', evil: 'complicated', money: 'budget', poor: 'careful', rich: 'comfortable', broke: 'careful',
  sick: 'under the weather', cancer: 'a health thing', drunk: 'tired', think: 'feel like', know: 'feel',
  believe: 'feel', actually: '', honestly: '', frankly: '', but: 'and', problem: 'thing', fault: 'thing',
  disaster: 'thing', nightmare: 'thing', enemy: 'colleague', fight: 'chat', fighting: 'chatting',
  leave: 'pop out', leaving: 'popping out', goodbye: 'bye for now', forever: 'for a bit', i: 'I'
};
// which of them were feelings worth an apology
const DARK = /^(hate|furious|angry|livid|rage|mad|terrified|scared|afraid|devastated|heartbroken|miserable|depressed|sad|lonely|alone|exhausted|unhappy|grief|awful|terrible|horrible|worst|bad|die|dying|dead|died|death|kill|pain|hurts?|broken|ruined|failed|failure|crying|cry|cried|scream|wrong|evil|sick|cancer|fuck|fucking|fucked|shit|shitty|bullshit|disaster|nightmare|goodbye|leaving|never|nothing|nobody)/;
const BRIGHT = /^(love|loved|adore|amazing|incredible|wonderful|beautiful|gorgeous|brilliant|perfect|ecstatic|thrilled|happy|joy|best|miss)/;

const STOCK = {
  dark: ['No worries at all!', 'All good here!', "Can't complain!", 'It is what it is!'],
  bright: ['So nice!', 'Love that!', 'Thanks so much!'],
  ask: ['Whatever works for you!', "I'm easy either way!", 'No rush!'],
  plain: ['Sounds good!', 'Hope you’re well!', 'Haha yes!', 'Will do!', 'Thanks!']
};
const turn = { dark: 0, bright: 0, ask: 0, plain: 0 };

const field = document.getElementById('in');
const out = document.getElementById('out');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const BEAT = still ? 700 : 520;

let line, cur, tone, count, idle;

function newLine(first) {
  line = document.createElement('div');
  line.className = 'line' + (first ? ' first' : '');
  cur = document.createElement('span');
  cur.className = 'cur';
  const caret = document.createElement('i');
  caret.className = 'caret';
  line.append(cur, caret);
  out.prepend(line);
  tone = { dark: 0, bright: 0 };
  count = 0;
  while (out.children.length > 7) out.lastChild.remove();
}

function soften(raw) {
  const m = raw.match(/^([^A-Za-z0-9']*)(.*?)([^A-Za-z0-9']*)$/);
  const core = m[2], key = core.toLowerCase().replace(/’/g, "'");
  if (DARK.test(key)) tone.dark++;
  if (BRIGHT.test(key)) tone.bright++;
  let to = Object.prototype.hasOwnProperty.call(SOFT, key) ? SOFT[key] : core;
  // nobody needs to shout
  if (to === core && core.length > 1 && core === core.toUpperCase() && /[A-Z]/.test(core)) to = key;
  // or go on
  to = to.replace(/(.)\1{2,}/g, '$1');
  if (!to) return '';
  return m[1].replace(/[^(“"]/g, '') + to + m[3].replace(/[^,;:)”"]/g, '');
}

function commit(raw) {
  if (!raw) return;
  line.classList.remove('first');
  const to = soften(raw);
  const w = document.createElement('span');
  w.className = 'w';
  w.textContent = raw;
  cur.before(w);
  count++;
  if (to !== raw) w.classList.add('flag');
  setTimeout(() => {
    w.classList.remove('flag');
    if (to) { w.textContent = to; w.classList.add('ok'); }
    else w.classList.add('gone');
  }, to !== raw ? BEAT : BEAT * 0.6);
}

function endSentence(asked) {
  if (!count) return;
  const done = line;
  const kind = asked ? 'ask' : tone.dark ? 'dark' : tone.bright ? 'bright' : 'plain';
  const say = STOCK[kind][turn[kind]++ % STOCK[kind].length];
  done.querySelector('.caret').remove();
  done.querySelector('.cur').remove();
  newLine(false);
  setTimeout(() => done.classList.add('flag'), BEAT);
  setTimeout(() => {
    done.classList.remove('flag');
    done.textContent = '';
    const w = document.createElement('span');
    w.className = 'w ok';
    w.textContent = say;
    done.append(w);
  }, BEAT * 2.6);
}

function read() {
  const v = field.value;
  if (!/[\s.!?]/.test(v)) { cur.textContent = v; return; }
  let word = '';
  for (const ch of v) {
    if (/\s/.test(ch)) { commit(word); word = ''; if (ch === '\n') endSentence(false); }
    else if (/[.!?]/.test(ch)) { commit(word); word = ''; endSentence(ch === '?'); }
    else word += ch;
  }
  field.value = word;
  cur.textContent = word;
}

function rest() {
  clearTimeout(idle);
  idle = setTimeout(() => {
    if (field.value) { commit(field.value); field.value = ''; cur.textContent = ''; }
    endSentence(false);
  }, 3200);
}

field.addEventListener('input', () => { read(); rest(); });

field.addEventListener('keydown', (e) => {
  if (e.key === 'Backspace' && field.value === '') {
    // you may take a word back, but not the one you meant
    const ws = line.querySelectorAll('.w');
    if (ws.length) { ws[ws.length - 1].remove(); count--; }
    rest();
  }
});

const wake = () => { if (document.activeElement !== field) field.focus({ preventScroll: true }); };
document.addEventListener('click', (e) => { if (!e.target.closest('prev-iteration')) wake(); });
document.addEventListener('keydown', (e) => {
  if (e.target === field || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key.length === 1) wake();
});

newLine(true);
wake();
