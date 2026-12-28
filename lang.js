'use strict';
// Everything the narrator says, in Tunisian. Each entry gives a text, or several to choose from at random.
// Players' genders are unknown, so sentences are built to work for anyone.
const SECS = require('./voice-secs.json'); // how long each recording lasts, so the game waits for the narrator
const ROLES = {
  villager: 'ولد الحومة', wolf: 'الذيب', seer: 'الدڨّازة', witch: 'السحّارة', hunter: 'الصيّاد', cupid: 'الخطّابة', girl: 'البنيّة', thief: 'السرّاق',
  guard: 'العسّاس', elder: 'الشيباني', idiot: 'البهلول', scapegoat: 'كبش الفدا', sister: 'الأخت', fox: 'الثعلب', bear: 'مول السلوڨي', raven: 'الغراب',
  bigbad: 'الذيب الكبير', white: 'الذيب الأبيض',
};
const few = (n, one, two, some, many) => n === 1 ? one : n === 2 ? two : n <= 10 ? `${n} ${some}` : `${n} ${many}`;
const votes = n => few(n, 'صوت واحد', 'زوز أصوات', 'أصوات', 'صوت');
const players = n => few(n, 'لاعب واحد', 'زوز لاعبين', 'لاعبين', 'لاعب');
const and = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join('، ')} و${l.at(-1)}`;
const was = r => r ? ` الكارطة كانت: ${ROLES[r]}.` : '';

const TEXT = {
  // the night
  deal: 'الكوارط تفرّقت. شوف كارطتك في السر، وما تقول لحد شكون إنت.',
  night: ['الليل طاح على الحومة. الناس الكل تغمّض عينيها.', 'آخر ضو في الحومة تطفى. الناس الكل رقدت.', 'القمرة طلعت فوق السطوحات. الناس الكل رقدت.'],
  thiefWakes: 'السرّاق يفيق ويشوف الزوز كوارط اللي قعدو في الوسط.', thiefSleeps: 'السرّاق يرجع يرقد.',
  cupidWakes: 'الخطّابة تفيق وتختار زوز ملاعبية باش يطيحو في الغرام.', loversWake: 'الخطّابة ترجع ترقد. الزوز عشّاق يفيقو ويتعرّفو على بعضهم.',
  sistersWake: 'الزوز خوات يفيقو ويتعرّفو على بعضهم.',
  seerWakes: 'الدڨّازة تفيق وتختار شكون تكشف كارطتو.', seerSleeps: 'الدڨّازة ترجع ترقد.',
  foxWakes: 'الثعلب يفيق ويشمّ ريحة ثلاثة جيران.', foxSleeps: 'الثعلب يرجع يرقد.',
  guardWakes: 'العسّاس يفيق ويختار شكون يحمي الليلة.', guardSleeps: 'العسّاس يرجع يرقد.',
  wolvesWake: 'الذيوبة يفيقو، يتعرّفو على بعضهم، ويختارو شكون باش ياكلو.', wolvesSleep: 'الذيوبة شبعو ورجعو يرقدو.',
  bigbadWakes: 'الذيب الكبير مازال جيعان. يفيق وحدو باش ياكل فريسة ثانية.', bigbadSleeps: 'الذيب يرجع يرقد.',
  whiteWakes: 'الذيب الأبيض يفيق وحدو. ياخي باش يغدر بواحد من الذيوبة الليلة؟', whiteSleeps: 'الذيب يرجع يرقد.',
  witchWakes: 'السحّارة تفيق. باش تستعمل دوا الشفا، ولا السم؟', witchSleeps: 'السحّارة ترجع ترقد.',
  ravenWakes: 'الغراب يفيق، وينجّم يخلّي ريشة قدّام باب. مول الدار يبدا التصويت الجاي بزوز أصوات ضدّو.', ravenSleeps: 'الغراب يرجع يرقد.',
  // the morning
  sunrise: 'الشمس طلعت. الحومة فاقت…',
  nobodyDied: ['الناس الكل حلّت شبابكها. البارح ما مات حد!', 'الحمد لله، الناس الكل لاباس عليها الصباح.'],
  manyDied: n => `ليلة كحلة. ${n === 2 ? 'زوز' : n} من الناس ما فاقوش الصباح.`,
  diedNight: (n, r) => [`فقدنا ${n} البارح في الليل.${was(r)}`, `باب دار ${n} لقيناه مكسّر. فقدنا ${n}.${was(r)}`, `دار ${n} ساكتة، وما فاق فيها حد. فقدنا ${n}.${was(r)}`],
  diedVote: (n, r) => `الحومة حكمت: ${n} على برّا.${was(r)}`,
  diedScape: n => `الحومة تقسمت، وحصلت كيف العادة في كبش الفدا. ${n} على برّا.`,
  diedShot: (n, r) => `آخر كرطوشة متاع الصيّاد جات في ${n}.${was(r)}`,
  diedGrief: (n, r) => `قلب ${n} تكسر من الحزن، والعاشق ما يعيش وحدو. فقدنا ${n} زادة.${was(r)}`,
  powersLost: 'الحومة قتلت الشيباني متاعها بيديها. من كثر الندم، أولاد الحومة الكل ضاعت قدراتهم.',
  hunterAims: n => `${n} هو الصيّاد، وقبل ما يطلع آخر نفس هزّ المكحلة. شكون باش يهزّ معاه؟`,
  hunterMissed: 'الصيّاد طاح قبل ما يضرب بالمكحلة.',
  dogBarks: 'هَو هَو هَو! السلوڨي ينبح. ثمّة ذيب ساكن بجنب مول السلوڨي.', dogCalm: 'السلوڨي راقد ومتهنّي الصباح.',
  feather: n => `ريشة كحلة قدّام باب ${n}. الغراب حطّ زوز أصوات ضدّ ${n} اليوم.`,
  // the day
  needCaptain: 'الحومة يلزمها عمدة، وصوتو يتحسب بزوز. صوّتو على اللي تثيقو فيه.',
  captainElected: n => `العمدة الجديد: ${n}. مبروك!`,
  captainDead: n => `العمدة ${n} خرج من اللعبة، ويلزم يسمّي شكون ياخو بلاصتو.`,
  captainFool: n => `${n} ما عادش ينجّم يكون عمدة، ويلزم يسمّي شكون ياخو بلاصتو.`,
  captainNew: n => `العمدة الجديد: ${n}. صوت العمدة يتحسب بزوز.`,
  debate: n => `قعدو ${players(n)}. احكيو مع بعضكم: شكون الذيب؟`,
  voteNow: 'وفا الحديث. صوّتو على شكون تحبّو تخرّجو.',
  electorsOnly: 'كيما وصّى كبش الفدا، موش الناس الكل تنجّم تصوّت اليوم.',
  goatWish: n => `${n} عندو آخر كلمة: يختار شكون ينجّم يصوّت غدوة.`,
  goatChose: l => `غدوة، كان ${and(l)} ينجّمو يصوّتو.`,
  fool: n => `استنّاو! ${n} طلع البهلول متاع الحومة. خلّاوه يعيش، أما ما عادش يصوّت بالكل.`,
  noVictim: 'الحومة ما تفاهمتش. اليوم ما يخرج حد.',
  nobodyVoted: 'ما صوّت حد.',
  resultLynch: (n, v) => `الأصوات تحسبت: ${votes(v)} ضدّ ${n}. الحكم باش يتنفّذ.`,
  resultCaptain: (n, v) => `الأصوات تحسبت: ${votes(v)} لـ${n}.`,
  tie: (l, again) => `تعادل بين ${and(l)}.${again ? ' عاودو صوّتو، كان عليهم.' : ''}`,
  // the end
  calm: 'خمسة أيام تعدّاو وما مات حد. الحومة سيّبت عليها، وما ربح حد.',
  winNobody: 'الحومة فرغت. ما قعد حد، وما ربح حد.',
  winLovers: (a, b) => `ما قعدو كان ${a} و${b}، ذيب وبنادم جمعهم الغرام. ربحو العشّاق!`,
  winVillage: 'آخر ذيب مات. ربحت الحومة!',
  winWhite: n => `ما قعد كان ${n}، الذيب الأبيض. ربح وحدو!`,
  winWolves: 'ما عاد فمّا حد يتّاكل. ربحو الذيوبة!',
  broken: 'صارت مشكلة في اللعبة. مول الحومة ينجّم يرجع للبداية.',

  // private notes
  nDealt: r => `كارطتك: ${ROLES[r]}.`, nSwapped: r => `بدّلت كارطتك. توّا إنت: ${ROLES[r]}.`,
  nMatched: (a, b) => `جمعت بين ${a} و${b}.`, nLove: n => `إنت و${n} في غرام بعضكم.`,
  nSaw: (n, r) => `كارطة ${n}: ${ROLES[r]}.`, nSister: n => `${n} من خواتك. تنجّم تثيق.`, nNoSister: 'الأخت الأخرى موش في الحومة.',
  nFoxYes: l => `ثمّة على الأقل ذيب بين ${and(l)}.`, nFoxNo: l => `ما فمّا حتى ذيب بين ${and(l)}. ضاعت حاسّة الشم متاعك.`,
  nGuarded: n => `حميت ${n}.`, nBigbad: n => `هجمت على ${n} زادة.`, nWhite: n => `غدرت بـ${n}.`, nRaven: n => `خلّيت ريشة قدّام باب ${n}.`,
  nCaughtMe: 'الذيوبة شدّوك تتجسّس عليهم.', nCaught: n => `شدّيتو ${n} (البنيّة) تتجسّس عليكم. الذيوبة بدّلو الفريسة.`,
  nGlimpse: l => `ريت خيال في ضو القمرة: الذيب هو ${l.join(' ولا ')}.`, nHealed: n => `داويت ${n}.`, nPoisoned: n => `سمّمت ${n}.`,

  // what really happened, shown once the game is over
  sGuard: n => `العسّاس حمى ${n} من الذيوبة.`, sElder: n => `الشيباني (${n}) سلّك من الهجمة الأولى.`,
  sThief: (n, r) => `السرّاق (${n}) خذا من الوسط كارطة: ${ROLES[r]}.`, sThiefKept: n => `السرّاق (${n}) ما مسّش الكوارط.`,
  sMatched: (n, a, b) => `الخطّابة (${n}) جمعت بين ${a} و${b}.`, sSaw: (n, t, r) => `الدڨّازة (${n}) كشفت كارطة ${t}: ${ROLES[r]}.`,
  sFox: (n, l, y) => `الثعلب (${n}) شمّ ${and(l)}: ${y ? 'ثمّة ذيب' : 'ما فمّا حتى ذيب، وضاعت قدرتو'}.`, sGuarded: (n, t) => `العسّاس (${n}) اختار يحمي ${t}.`,
  sBigbad: (n, t) => `الذيب الكبير (${n}) هجم على ${t} زادة.`, sWhite: (n, t) => `الذيب الأبيض (${n}) غدر بـ${t}، ذيب كيفو.`, sRaven: (n, t) => `الغراب (${n}) خلّى ريشة لـ${t}.`,
  sCaught: n => `الذيوبة شدّو البنيّة (${n}) تتجسّس عليهم.`, sGlimpse: (n, l) => `البنيّة (${n}) تجسّست وشكّت في ${l.join(' ولا ')}.`,
  sAttack: n => `الذيوبة هجمو على ${n}.`, sNoAttack: 'الذيوبة ما تفاهموش على فريسة.',
  sHealed: (n, t) => `السحّارة (${n}) داوات ${t}.`, sPoisoned: (n, t) => `السحّارة (${n}) سمّمت ${t}.`,
  sPowers: n => `الحومة قتلت الشيباني (${n}) وضاعت القدرات.`, sGrief: (n, t) => `قلب ${n} تكسر على ${t}.`, sShot: (n, t) => `الصيّاد (${n}) ضرب ${t}.`,
  sDog: n => `السلوڨي شمّ ذيب بجنب ${n}.`, sCaptain: n => `العمدة: ${n}.`, sGoat: n => `الأصوات تعادلت، ومات كبش الفدا (${n}).`,
  sFool: n => `الحومة حبّت تخرّج البهلول (${n}).`, sNobody: 'الحومة ما خرّجت حد.', sVoted: n => `الحومة خرّجت ${n}.`,
};

const ERR = {
  name: 'اكتب اسمك قبل.', started: 'اللعبة بدات. استنّى الطرح الجاي.', full: 'الحومة معبّية.', taken: 'ثمّة شكون عندو نفس الاسم في الحومة هذي.', face: 'الصورة هذي خذاها واحد آخر.',
  cards: (c, n) => `اخترت ${c} كوارط لـ${players(n)}. نحّي كوارط ولا زيد ملاعبية.`, wolves: 'الذيوبة برشا على الحومة هذي.',
  missing: n => `مازال ناقص ${players(n)}. كان تحب تبدا توّا، نقّص في عدد الملاعبية.`,
  busy: 'ثمّة برشا حوم محلولة توّا. عاود بعد شويّة.', noCode: 'ما فمّا حتى حومة بالكود هذا.', kicked: 'مول الحومة خرّجك.',
};
const BOTS = ['عم الصادق', 'خالتي منّانة', 'سي المختار', 'للّا زهرة', 'عم خميّس', 'دادا مبروكة', 'سي الهادي', 'خالتي شريفة', 'عم بلڨاسم', 'للّا فاطمة', 'سي عمر', 'خالتي حليمة'];

// say.key(...args) gives { k: key, text }. Players are passed as objects; their names are isolated so Latin names sit well in Arabic text.
const iso = v => Array.isArray(v) ? v.map(iso) : v && v.name ? `\u2068${v.name}\u2069` : v;
// What the narrator plays for a line: recorded clips (public/voice), and names as '@name'. Recordings cannot know
// the players, so a line about someone has a general recording, followed by the name.
function clips(k, i, a) {
  const out = [i === null ? k : `${k}_${i}`];
  if (k === 'tie' && a[1]) out[0] = 'tieAgain';
  for (const v of a.flat()) if (v && v.name) { const b = BOTS.indexOf(v.name); out.push(b < 0 ? '@' + v.name : `bot_${b}`); }
  if (k.startsWith('died') && ROLES[a[1]]) out.push('role_' + a[1]);
  return out;
}
const say = Object.fromEntries(Object.entries(TEXT).map(([k, v]) => [k, (...a) => {
  let t = typeof v === 'function' ? v(...a.map(iso)) : v, i = null;
  if (Array.isArray(t)) { i = Math.floor(Math.random() * t.length); t = t[i]; }
  const c = clips(k, i, a);
  return { k, text: t, clips: c, secs: c.reduce((n, x) => n + (SECS[x] || (x[0] === '@' ? 1 : 0)), 0) };
}]));
module.exports = { ROLES, say, ERR, BOTS };
