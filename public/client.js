'use strict';
{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} } };

const ROLES = {
  villager: ['ولد الحومة', 'Villageois', 'ما عندك حتى قدرة خاصّة. حلّ عينيك، احكي، وصوّت باش تخرّجو الذيوبة.'],
  wolf: ['الذيب', 'Loup-Garou', 'كل ليلة، تتفاهم مع الذيوبة على فريسة وحدة. وفي النهار، اعمل روحك ولد حومة.'],
  seer: ['الدڨّازة', 'Voyante', 'كل ليلة، تكشف كارطة لاعب واحد وتعرف حقيقتو.'],
  witch: ['السحّارة', 'Sorcière', 'عندك دوا شفا واحد وسم واحد للّعبة الكل. تشوف على شكون هجمو الذيوبة، وتنجّم تستعمل واحد ولا الزوز في نفس الليلة.'],
  hunter: ['الصيّاد', 'Chasseur', 'كي تموت، بأي طريقة، تضرب بالمكحلة وتهزّ معاك لاعب آخر.'],
  cupid: ['الخطّابة', 'Cupidon', 'في الليلة الأولى، تجمع بين زوز ملاعبية في الغرام (تنجّم تختار روحك). كان واحد فيهم مات، الآخر يموت معاه.'],
  girl: ['البنيّة', 'Petite Fille', 'وقت الذيوبة فايقين، تنجّم تطلّ عليهم من ورا الباب. كان ذيب تلفّت في نفس اللحظة، تموت إنت في عوض الفريسة.'],
  guard: ['العسّاس', 'Salvateur', 'كل ليلة، تحمي لاعب من الذيوبة. تنجّم تحمي روحك، أما موش نفس اللاعب ليلتين ورا بعضهم. البنيّة ما تتحماش.'],
  elder: ['الشيباني', 'Ancien', 'تسلّك من أول هجمة متاع الذيوبة. أما كان الحومة هي اللي قتلتك (بالتصويت، بالسم ولا بالمكحلة)، أولاد الحومة الكل تضيع قدراتهم.'],
  idiot: ['البهلول', 'Idiot du Village', 'كان الحومة صوّتت باش تخرّجك، تورّي كارطتك وتقعد عايش، أما ما عادش تصوّت بالكل.'],
  scapegoat: ['كبش الفدا', 'Bouc Émissaire', 'كان التصويت تعادل، تموت إنت في عوضهم. وتختار شكون ينجّم يصوّت غدوة.'],
  sister: ['الأخت', 'Deux Sœurs', 'ثمّة زوز خوات. في الليلة الأولى تتعرّفو على بعضكم، وهكّا عندك شكون تثيق فيه.'],
  fox: ['الثعلب', 'Renard', 'كل ليلة، تختار لاعب وتعرف كان ثمّة ذيب بينو وبين زوز جيرانو. كان ما فمّا حتى ذيب، تضيع قدرتك.'],
  bear: ['مول السلوڨي', 'Montreur d’Ours', 'كل صباح، السلوڨي متاعك ينبح قدّام الناس الكل كان واحد من زوز جيرانك ذيب.'],
  raven: ['الغراب', 'Corbeau', 'كل ليلة، تنجّم تخلّي ريشة للاعب. يبدا التصويت الجاي بزوز أصوات ضدّو.'],
  bigbad: ['الذيب الكبير', 'Grand Méchant Loup', 'تصيد مع الذيوبة، ومن بعد تاكل فريسة ثانية وحدك، كل ليلة حتى لين يموت ذيب.'],
  white: ['الذيب الأبيض', 'Loup-Garou Blanc', 'تصيد مع الذيوبة، أما تربح كان قعدت وحدك حيّ. ليلة إي وليلة لا، تنجّم تغدر بذيب آخر.'],
  thief: ['السرّاق', 'Voleur', 'في الليلة الأولى، تشوف الزوز كوارط اللي قعدو وتنجّم تبدّل كارطتك بوحدة منهم. كان الزوز ذيوبة، يلزمك تاخو وحدة.'],
};
const CARD = { ...ROLES, captain: ['العمدة', 'Capitaine', 'الحومة تنتخبو في الصباح الأول، وتقعد عندو كارطتو العادية زادة. صوتو يتحسب بزوز، وكي يموت يسمّي شكون ياخو بلاصتو.'] };
const GLYPH = {
  villager: '<path d="M14 4h6v18q0 6 9 7V4h6v25q9-1 9-7V4h6v18q0 12-15 13v25h-6V35Q14 34 14 22z"/>',
  wolf: '<path fill-rule="evenodd" d="M10 6l13 12h18L54 6l2 27-10 14-14 12-14-12L8 33zM19 30l10 5-7 4zM45 30l-10 5 7 4z"/>',
  seer: '<path fill-rule="evenodd" d="M4 32q28-32 56 0-28 32-56 0zM32 20a12 12 0 100 24 12 12 0 000-24zM32 26a6 6 0 110 12 6 6 0 010-12z"/>',
  witch: '<path fill-rule="evenodd" d="M24 4h16v6h-3v12l17 28q3 8-6 8H16q-9 0-6-8l17-28V10h-3zM24 38h16l-5-9h-6z"/>',
  cupid: '<path d="M32 56Q6 38 8 22 12 8 24 12q6 2 8 8 2-6 8-8 12-4 16 10 2 16-24 34z"/><path d="M2 50 50 14l-2-8 12-2-2 12-6 2L6 56z" stroke="var(--card)" stroke-width="2"/>',
  girl: '<path fill-rule="evenodd" d="M14 4h36v56H14zM32 18a8 8 0 00-5 14l-4 16h18l-4-16a8 8 0 00-5-14z"/>',
  thief: '<path fill-rule="evenodd" d="M4 22q28-10 56 0-1 22-14 22-9 0-14-9-5 9-14 9Q5 44 4 22zM14 28q7-3 12 3-7 5-12-3zM50 28q-7-3-12 3 7 5 12-3z"/>',
  target: '<path fill-rule="evenodd" d="M29 4h6v7a21 21 0 0118 18h7v6h-7a21 21 0 01-18 18v7h-6v-7a21 21 0 01-18-18H4v-6h7a21 21 0 0118-18zM32 17a15 15 0 100 30 15 15 0 000-30zM32 27a5 5 0 110 10 5 5 0 010-10z"/>',
  captain: '<path d="M32 4l8 18 20 2-15 13 5 20-18-11-18 11 5-20L4 24l20-2z"/>',
};
const glyph = r => r !== 'captain' && ART.has(r) ? ART.scene(r) : `<svg class="glyph" viewBox="0 0 64 64" aria-hidden="true">${GLYPH[r]}</svg>`;
const isWolf = r => ['wolf', 'bigbad', 'white'].includes(r);
const TITLES = { guard: 'العسّاس', sister: 'الزوز خوات', fox: 'الثعلب', raven: 'الغراب', bigbad: 'الذيب الكبير', white: 'الذيب الأبيض', scapegoat: 'كبش الفدا', lobby: 'الحومة تتلمّ', deal: 'كارطتك السرّية', night: 'الليل طاح', thief: 'السرّاق', cupid: 'الخطّابة', lovers: 'العشّاق', seer: 'الدڨّازة', wolves: 'الذيوبة', witch: 'السحّارة', dawn: 'طلع النهار', hunter: 'الصيّاد', captain: 'العمدة', debate: 'النقاش', vote: 'التصويت', over: 'وفات اللعبة' };
const HELLO = 'واحد من أصحابك ذيب. اعرفو قبل ما ياكل الحومة الكل.';
const few = (n, one, two, some, many) => n === 1 ? one : n === 2 ? two : n <= 10 ? `${n} ${some}` : `${n} ${many}`;
const alive = () => S.players.filter(p => p.alive).length;

// ---------- scenery ----------
{
  // A medina at the foot of a hill: flat roofs, domes, studded doors and a square minaret.
  const win = (x, y) => `<path class="trim" d="M${x - 3} ${y - 3}h22v28h-22z"/><path class="lit" d="M${x} ${y}h16v22h-16z"/>`;
  const house = (x, w, h, dome) => { const y = 420 - h, m = x + w / 2; return (dome ? `<path class="shade" d="M${m - w * .3} ${y}a${w * .3} ${w * .3} 0 01${w * .6} 0z"/><path class="trim" d="M${m - 1.5} ${y - w * .3 - 14}h3v16h-3z"/>` : '')
    + `<path class="wall" d="M${x} 420V${y}h${w}V420z"/><path class="shade" d="M${x - 4} ${y - 7}h${w + 8}v9h-${w + 8}zM${x + w - 14} ${y + 2}h14V420h-14z"/>` + win(x + w * .16, y + 20) + win(x + w * .56, y + 20)
    + (h > 84 ? `<path class="trim" d="M${m - 17} 420v-26q17-24 34 0v26z"/><path class="door" d="M${m - 13} 420v-24q13-18 26 0v24z"/>` : ''); };
  const palm = (x, y) => `<path class="dark" d="M${x - 4} 420q6-60 0-${420 - y}h7q6 60 2 ${420 - y}z"/><path class="dark" d="M${x} ${y}q-34-22-52 12 26-14 52-12zM${x} ${y}q34-22 52 12-26-14-52-12zM${x} ${y}q-30 4-38 36 14-26 38-36zM${x} ${y}q30 4 38 36-14-26-38-36zM${x} ${y}q-14-34-40-26 26 4 40 26zM${x} ${y}q14-34 40-26-26 4-40 26z"/>`;
  const stars = Array.from({ length: 46 }, (_, i) => `<circle cx="${(i * 263) % 1200}" cy="${(i * 97) % 230}" r="${1 + i % 3 * .7}"/>`).join('');
  $('art').innerHTML = `<g class="stars">${stars}</g><circle class="orb" cx="300" cy="150" r="98"/>
  <g id="wolf" class="dark"><path transform="translate(1180 0) scale(-1 1)" d="M800 262l14-52 22-34 8-30-4-36 16-22 3-16 9 10 14-14-1 20 26-26 10 6-14 26-22 22 6 40 22 60 30 34 18 12z"/></g>
  <path class="hill" d="M0 296q110-60 250-46 130 0 260 62 150-40 330-26 190-60 360 36V420H0z"/>
  ${palm(498, 262)}${palm(1010, 250)}
  ${[[-20, 96, 84, 0], [92, 104, 112, 1], [212, 88, 78, 0], [296, 84, 92, 0], [430, 92, 74, 0], [534, 98, 100, 1]].map(a => house(...a)).join('')}
  <g transform="translate(-186 0)"><path class="wall" d="M560 420V236h62V420z"/><path class="shade" d="M604 236h18V420h-18zM554 226h74v12h-74zM576 226v-34h30v34zM572 186h38v8h-38zM578 186q13-24 26 0z"/><path class="trim" d="M589.500 156h3v18h-3zM580 262q11-16 22 0v26h-22zM580 316q11-16 22 0v26h-22z"/><path class="lit" d="M584 265q7-10 14 0v20h-14zM584 319q7-10 14 0v20h-14z"/><circle class="trim" cx="591" cy="154" r="4"/></g>
  ${[[640, 116, 96, 1], [772, 90, 76, 0], [878, 108, 110, 1], [1002, 92, 82, 0], [1108, 110, 100, 1]].map(a => house(...a)).join('')}`;
}

let face = parseInt(store.get('lg-face'), 10); if (!(face >= 0 && face < ART.PEOPLE.length)) face = Math.floor(Math.random() * ART.PEOPLE.length);

// ---------- connection ----------
let ws, S = null, session = null, skew = 0, tab = 'story', sel = [], selStep = null, peekOpen = false, healOn = false, card = null, hideCard = false, retry = 0, pending = null;
try { session = JSON.parse(store.get('lg-session')); } catch {}
const send = o => { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); else toast('مازلنا ما اتّصلناش. عاود بعد ثانية.'); };
const act = o => S?.step && send({ t: 'act', step: S.step.id, ...o });

function connect() {
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
  ws.onopen = () => { retry = 0; $('net').hidden = true; if (session) send({ t: 'resume', ...session }); else if (pending) { send(pending); } pending = null; };
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.t === 'state') { skew = m.now - Date.now(); const old = S; S = m; onState(old); }
    else if (m.t === 'joined') { session = { code: m.code, token: m.token }; store.set('lg-session', JSON.stringify(session)); history.replaceState(null, '', '/?v=' + m.code); }
    else if (m.t === 'error') toast(m.text);
    else if (m.t === 'gone' || m.t === 'left') { if (m.why) toast(m.why); goHome(); }
    else if (m.t === 'replaced') { goHome(true); toast('الحومة تحلّت في بلاصة أخرى.'); }
  };
  ws.onclose = () => { $('net').hidden = false; setTimeout(connect, Math.min(5000, 400 * 2 ** retry++)); };
}
function goHome(keep) { session = null; S = null; if (!keep) store.set('lg-session', null); history.replaceState(null, '', '/'); view(); }
setInterval(() => ws?.readyState === 1 && ws.send('{"t":"ping"}'), 20000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && ws?.readyState > 1) { retry = 0; } });

let toastT;
function toast(t) { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => $('toast').hidden = true, 4500); }

// ---------- narrator voice and sounds ----------
let voice = store.get('lg-voice'), spoken = 0, audio;
const voiceOn = () => voice === null ? !!S && S.host === S.me.id : voice === '1';
function speak(text) {
  if (!voiceOn() || !window.speechSynthesis) return;
  const all = speechSynthesis.getVoices(), ar = all.filter(v => /^ar/i.test(v.lang)), v = ar.find(v => /TN/i.test(v.lang)) || ar[0];
  if (all.length && !v) { if (!speak.told) { speak.told = true; toast('التليفون هذا ما فيهش صوت عربي. ركّبو من الإعدادات باش تسمع الراوي.'); } return; }
  const u = new SpeechSynthesisUtterance(text.replace(/[\u2068\u2069]/g, '')); u.lang = v ? v.lang : 'ar-TN'; if (v) u.voice = v; u.rate = .95; speechSynthesis.speak(u);
}
function tone(notes) { // [freqFrom, freqTo, start, length, gain]
  if (!voiceOn() || !audio) return;
  for (const [a, b, at, len, vol] of notes) {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
    o.type = 'triangle'; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len * .4); o.frequency.exponentialRampToValueAtTime(a * .9, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(.25, len * .2)); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len);
  }
}
const howl = () => tone([[260, 520, 0, 2.4, .12], [262, 780, .5, 2, .05]]);
const bell = () => [0, 1.1].forEach(t => tone([[392, 393, t, 1.8, .14], [980, 981, t, 1, .04]]));
addEventListener('pointerdown', () => {
  if (audio) return;
  try { audio = new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); speechSynthesis.speak(new SpeechSynthesisUtterance(' ')); } catch {}
});

// ---------- state ----------
const P = id => S.players.find(p => p.id === id), nm = id => `\u2068${P(id)?.name || '؟'}\u2069`;
function onState(old) {
  const st = S.step;
  if (!old || old.code !== S.code) spoken = S.log.at(-1)?.id || 0;
  for (const l of S.log) if (l.id > spoken) { spoken = l.id; speak(l.text); }
  if (old && old.scene !== S.scene) { if (S.scene === 'night') howl(); if (S.scene === 'dawn') bell(); }
  if (old && old.phase !== S.phase) { hideCard = false; if (S.phase === 'over') tab = 'secret'; else if (tab === 'secret') tab = 'story'; }
  if (st?.id !== selStep) {
    selStep = st?.id; sel = st?.chose ? [st.chose] : []; healOn = false; card = null; peekOpen = false;
    if (st?.mine && !document.hidden && audio) navigator.vibrate?.(180);
  }
  if (S.me.channel && old && old.me.channel !== S.me.channel && S.me.channel !== 'village') tab = S.me.channel;
  else if (tab === 'wolves' && old?.scene === 'wolves' && S.scene !== 'wolves') tab = 'story';
  if (st?.targets) sel = sel.filter(id => st.targets.includes(id));
  view();
}

const html = new Map();
function put(id, h) { if (html.get(id) === h) return; html.set(id, h); const f = document.activeElement?.id; $(id).innerHTML = h; if (f && document.activeElement?.id !== f) $(f)?.focus(); }

const open = (t, h) => { $('dlg-title').textContent = t; $('dlg-body').innerHTML = h; $('dlg').showModal(); $('dlg').scrollTop = 0; };
const myFace = () => S ? P(S.me.id).face : face;
function view() {
  document.body.dataset.view = S ? 'game' : 'home';
  document.body.className = S && ((S.phase === 'day') || (S.phase === 'over' && S.winner.team === 'village')) ? 'day' : 'night';
  $('home').hidden = !!S; $('game').hidden = !S; $('leave').hidden = !S;
  $('voice').hidden = !S; $('voice').textContent = voiceOn() ? 'الصوت محلول' : 'الصوت مسكّر'; $('voice').setAttribute('aria-pressed', voiceOn());
  if (!S) { put('me-face', `${ART.avatar(face)}<button type="button" data-do="faces">اختار صورتي</button>`); $('where').textContent = ''; $('title').textContent = 'شكون الذيب؟'; $('say').textContent = HELLO; return; }
  $('where').textContent = S.phase === 'lobby' ? '' : S.phase === 'over' ? S.code : S.night ? `${S.phase === 'day' ? 'النهار' : 'الليلة'} ${S.night}` : S.code;
  $('title').textContent = TITLES[S.scene] || 'شكون الذيب؟';
  const last = S.log.at(-1);
  $('say').textContent = S.phase === 'lobby' ? 'ابعث الكود لأصحابك. اللعبة تبدا كي يتلمّو الناس الكل.' : last ? last.text : '';
  put('action', action()); put('tally', tally()); put('players', players()); put('setup', S.phase === 'lobby' ? setup() : '');
  side(); tick();
}

const timer = '<div class="time"><i></i></div>';
const cardArt = r => `<figure class="card ${r}">${ART.scene(r)}<figcaption>${CARD[r][0]}<small>${CARD[r][1]}</small></figcaption></figure>`;
const panel = (g, title, body, turn) => `<div class="panel ${turn ? 'turn' : ''}"><div class="with">${glyph(g)}<div><h2>${title}</h2>${body}</div></div>`;
const myCard = () => {
  const r = S.me.role, [en, fr, what] = ROLES[r];
  if (hideCard) return `<div class="panel"><div class="row"><b>كارطتك مخبّية.</b><button data-do="card">ورّيني كارطتي</button></div></div>`;
  const cap = S.captain === S.me.id && S.me.alive;
  const extra = [S.me.lover && `إنت و<b>${esc(nm(S.me.lover))}</b> في غرام بعضكم. كان واحد مات، الآخر يموت معاه.`,
    cap && 'إنت العمدة. صوتك يتحسب بزوز.',
    S.powerless && !isWolf(r) && !['cupid', 'thief', 'villager', 'sister'].includes(r) && 'الحومة قتلت الشيباني. قدرتك ضاعت.',
    S.me.potions && `دوا الشفا: ${S.me.potions.heal ? 'حاضر' : 'وفا'}. السم: ${S.me.potions.poison ? 'حاضر' : 'وفا'}.`].filter(Boolean).map(t => `<p>${t}</p>`).join('');
  return `<div class="panel mine">${cardArt(r)}<div><p>${what}</p>${extra}<div class="row"><button data-do="card">خبّي كارطتي</button><button data-do="cards">الكوارط الكل</button></div></div></div>`;
};

function action() {
  const st = S.step, host = S.host === S.me.id;
  if (S.phase === 'lobby') return `<div class="panel"><p>كود الحومة</p><div id="code-big">${esc(S.code)}</div><div class="row"><button class="main" data-do="share">ابعث الدعوة</button><button data-do="faces">بدّل صورتي</button><button data-do="cards">شوف الكوارط الكل</button><span>حضرو ${S.players.length} من ${S.settings.size}</span></div></div>`;
  if (S.phase === 'over') {
    const won = S.winner.ids.includes(S.me.id);
    return panel({ wolves: 'wolf', lovers: 'cupid', village: 'villager', nobody: 'raven', white: 'white' }[S.winner.team], S.winner.team === 'nobody' ? 'ما ربح حد' : won ? 'ربحت!' : 'خسرت',
      `<p>كارطتك كانت: ${esc(ROLES[S.me.role][0])}. حلّ «شنوّة صار بالحق» باش تشوف الأسرار الكل.</p>`, won) + (host ? '<div class="row"><button class="main" data-do="again">طرح آخر</button></div>' : '<p>مول الحومة ينجّم يبدا طرح آخر.</p>') + '</div>';
  }
  const one = sel[0] && esc(nm(sel[0])), dis = c => c ? '' : 'disabled';
  let out = '';
  if (st?.mine) {
    const turn = (g, t, b, foot = '') => panel(g, t, b, true) + timer + (foot && `<div class="row">${foot}</div>`) + '</div>';
    const go = (label, ok) => `<button class="main" id="go" data-do="go" ${dis(ok)}>${label}</button>`;
    switch (st.type) {
      case 'deal': return myCard() + (st.ready ? '<p>نستنّاو في الباقي يشوفو كوارطهم…</p>' : '<div class="row" style="margin:14px 0"><button class="main" data-do="ok">عرفت كارطتي</button></div>') + timer;
      case 'thief': out = turn('thief', 'تبدّل كارطتك؟', `<p>${st.must ? 'الزوز كوارط ذيوبة. يلزمك تاخو وحدة.' : 'تنجّم تبدّل كارطتك بوحدة من هاذم.'}</p>`,
        `<div class="cards">${st.cards.map((r, i) => `<button data-card="${i}" aria-pressed="${card === i}">${cardArt(r)}</button>`).join('')}</div>${go('ناخو الكارطة هذي', card !== null)}${st.must ? '' : '<button data-do="keep">نقعد السرّاق</button>'}`); break;
      case 'cupid': out = turn('cupid', 'اختار زوز عشّاق', '<p>انزل على زوز ملاعبية اللوطة. تنجّم تختار روحك.</p>', go(sel.length === 2 ? `اجمع ${esc(nm(sel[0]))} و${esc(nm(sel[1]))}` : 'اختار زوز ملاعبية', sel.length === 2)); break;
      case 'lovers': out = turn('cupid', `إنت و${esc(nm(st.lover))} في غرام بعضكم`, '<p>كان واحد فيكم مات، الآخر يموت معاه. ما تنجّموش تصوّتو ضدّ بعضكم. وكان واحد ذيب والآخر لا، تربحو كان قعدتو إنتوما الزوز آخر الأحياء.</p>', st.ready ? '' : '<button class="main" data-do="ok">ارجع ارقد</button>'); break;
      case 'seer': out = turn('seer', 'كارطة شكون تكشف؟', '<p>انزل على لاعب اللوطة.</p>', go(one ? `اكشف ${one}` : 'اختار لاعب', one)); break;
      case 'seen': out = turn(st.role, `كارطة ${esc(nm(st.target))}: ${ROLES[st.role][0]}`, '<p>تلقاها مكتوبة في ملاحظاتك.</p>', '<button class="main" data-do="ok">ارجع ارقد</button>'); break;
      case 'sister': out = turn('sister', st.sister ? `لقيت أختك: ${esc(nm(st.sister))}` : 'إنت وحدك', `<p>${st.sister ? 'تنجّم تثيق: هاذي كارطة من أولاد الحومة.' : 'كارطة الأخت الأخرى ما هي عند حد.'}</p>`, st.ready ? '' : '<button class="main" data-do="ok">ارجع ارقد</button>'); break;
      case 'sniff': out = turn('fox', st.found ? 'ثمّة ريحة ذيب' : 'ما فمّا حتى ذيب هنا', `<p>${st.trio.map(i => esc(nm(i))).join('، ')}: ${st.found ? 'على الأقل واحد فيهم ذيب.' : 'حتى واحد فيهم ما هو ذيب. ضاعت قدرتك.'}</p>`, '<button class="main" data-do="ok">ارجع ارقد</button>'); break;
      case 'scapegoat': out = turn('scapegoat', 'شكون يصوّت غدوة؟', '<p>انزل على كل لاعب تخلّيه يصوّت.</p>', go(sel.length ? `خلّي ${sel.length} يصوّتو` : 'اختار على الأقل واحد', sel.length)); break;
      case 'guard': case 'fox': case 'raven': case 'bigbad': case 'white': {
        const [t, b, verb] = { guard: ['شكون تحمي الليلة؟', 'ما تنجّمش تختار نفس اللاعب ليلتين ورا بعضهم.', 'احمي'], fox: ['وين تشمّ؟', 'تعرف على اللاعب اللي تختارو وزوز جيرانو في القايمة، اللي قبلو واللي بعدو.', 'شمّ جيهة'],
          raven: ['تخلّي ريشة؟', 'اللاعب اللي تختارو يبدا التصويت الجاي بزوز أصوات ضدّو.', 'ريشة لـ'], bigbad: ['كول فريسة ثانية', 'الفريسة هذي ليك وحدك.', 'هجوم على'], white: ['تغدر بالذيوبة؟', 'تنجّم تقتل ذيب الليلة.', 'اغدر بـ'] }[st.type];
        out = turn(st.type, t, `<p>${b}</p>`, go(one ? `${verb} ${one}` : 'اختار لاعب', one) + (st.pass ? '<button data-do="pass">ما نعمل شي</button>' : '')); break; }
      case 'wolves': {
        const picks = Object.entries(st.picks).map(([w, t]) => `<p>${esc(nm(w))} ← <b>${esc(nm(t))}</b></p>`).join('');
        out = turn('wolf', 'اختارو الفريسة', `<p>يلزم الذيوبة الكل يتفاهمو، وإلّا ما يموت حد. احكيو في شات الذيوبة.</p>${picks}`,
          go(one ? `هجوم على ${one}` : 'اختار فريسة', one) + (st.spy ? '<button data-do="look" data-cool="' + st.lookCool + '">تلفّت، بالكشي ثمّة شكون يتجسّس</button>' : '')); break;
      }
      case 'girl': out = turn('girl', st.open ? 'قاعد تطلّ عليهم' : 'تتجرّأ تطلّ؟',
        st.open ? `<p>اصبر أربعة ثواني باش تلمح ذيب. كان خفت، سكّر الباب.</p>${st.eyeing.length ? `<p>عينيهم على <b>${st.eyeing.map(i => esc(nm(i))).join('، ')}</b>.</p>` : ''}${st.heard.map(t => `<p>«${esc(t)}»</p>`).join('')}`
          : st.glimpse ? `<p>ريت خيال: الذيب هو <b>${st.glimpse.map(i => esc(nm(i))).join(' ولا ')}</b>.</p>` : '<p>طلّ من ورا الباب باش تسمع الذيوبة وتلمح واحد فيهم. كان ذيب تلفّت في نفس اللحظة، تموت.</p>',
        st.open ? '<button class="main" data-do="shut">سكّر الباب</button>' : `<button class="main" data-do="peek" data-cool="${st.cool}">طلّ</button>`); break;
      case 'witch': out = turn('witch', 'الدوا والسم', `<p>${st.victims.length ? `<b>${st.victims.map(i => esc(nm(i))).join('</b> و<b>')}</b>: الذيوبة هجمو الليلة.` : st.quiet ? 'الليلة ما تهجم على حد.' : 'دوا الشفا وفا، وما تنجّمش تعرف شكون تهجم عليه.'}</p>${st.poison ? '<p>باش تسمّم لاعب، انزل عليه اللوطة.</p>' : '<p>السم وفا.</p>'}`,
        st.victims.map(i => `<button data-heal="${i}" aria-pressed="${healOn === i}">${healOn === i ? 'باش نداوي ' + esc(nm(i)) + ' (بطّل)' : 'داوي ' + esc(nm(i))}</button>`).join('') +
        go([healOn && 'داوي', one && `سمّم ${one}`].filter(Boolean).join(' و') || 'ما نعمل شي', true)); break;
      case 'hunter': out = turn('hunter', 'آخر كرطوشة', '<p>إنت قاعد تموت. اختار شكون تهزّ معاك.</p>', go(one ? `اضرب ${one}` : 'اختار لاعب', one)); break;
      case 'successor': out = turn('captain', 'سمّي عمدة جديد', '<p>اختار شكون ياخو بلاصتك وصوتك اللي بزوز.</p>', go(one ? `نختار ${one}` : 'اختار لاعب', one)); break;
      case 'debate': { const me = st.ready.includes(S.me.id);
        out = `<div class="panel"><h2>لوّجو على الذيوبة</h2><p>احكيو مع بعضكم، في التليفون، ولا في شات الحومة.</p>${timer}<div class="row"><button class="main" data-do="ok">${me ? 'استنّى، مازلنا نحكيو' : 'حاضر للتصويت'}</button><span>حضرو ${st.ready.length} من ${alive()}</span>${host ? '<button data-do="extend">زيد دقيقة</button><button data-do="skip">صوّتو توّا</button>' : ''}</div></div>`; break; }
      case 'ballot': out = turn(st.kind === 'captain' ? 'captain' : 'target', st.kind === 'captain' ? 'انتخبو العمدة' : 'شكون نخرّجو؟',
        `<p>${st.round === 2 ? 'الدورة الثانية: كان اللي تعادلو. ' : ''}${st.chose ? `صوّت على <b>${esc(nm(st.chose))}</b>. مازلت تنجّم تبدّل.` : 'الأصوات سرّية حتى لين الناس الكل تصوّت.'}</p>`,
        go(one ? (st.chose === sel[0] ? 'صوتك وصل' : `صوّت على ${one}`) : 'اختار لاعب', one && st.chose !== sel[0]) + `<span>صوّتو ${st.voted.length} من ${st.total}</span>`); break;
    }
  } else if (st) {
    const t = st.type === 'debate' ? 'الحومة تتناقش' : st.type === 'ballot' ? `صوّتو ${st.voted.length} من ${st.total}` : st.waiting ? `نستنّاو في ${esc(nm(st.waiting))}` : 'نستنّاو';
    out = `<div class="panel"><b>${t}</b>${timer}${host && st.type === 'debate' ? '<div class="row"><button data-do="extend">زيد دقيقة</button><button data-do="skip">صوّتو توّا</button></div>' : ''}</div>`;
  } else if (S.phase === 'night' && S.me.alive) out = '<div class="panel"><h2>إنت راقد توّا</h2><p>غمّض عينيك. التليفون يقلّك كي يجي دورك.</p></div>';
  if (!S.me.alive && !(st?.mine)) return out + `<div class="panel"><h2>خرجت من اللعبة</h2><p>${S.me.ghost ? 'كوارط الأحياء تقعد سرّية حتى لين توفى اللعبة. تنجّم تحكي مع الأرواح الأخرى، أما ما تقول شي للأحياء.' : 'ربّي يرحمك.'}</p></div>`;
  if (st?.mine && st.type !== 'debate') return out;
  return out + `<div style="margin-top:${out ? 18 : 0}px">${myCard()}</div>`;
}

function tally() {
  const t = S.tally; if (!t || S.phase !== 'day') return '';
  const rows = Object.entries(t.score).sort((a, b) => b[1] - a[1]), max = Math.max(1, ...rows.map(r => r[1]));
  return rows.length ? `<div class="panel"><h2>شكون صوّت على شكون</h2><div class="bars">${rows.map(([id, n]) => `<div><b>${esc(nm(id))}</b><span><i style="width:${n / max * 100}%">${n}</i></span><small>${Object.entries(t.votes).filter(v => v[1] === id).map(([v]) => esc(nm(v)) + (t.kind === 'lynch' && v === S.captain ? ' (العمدة، ×2)' : '')).concat(t.mark === id ? ['الغراب، ×2'] : []).join('، ')}</small></div>`).join('')}</div></div>` : '';
}

function players() {
  const st = S.step, host = S.host === S.me.id;
  return S.players.map(p => {
    const can = st?.mine && st.targets?.includes(p.id), on = can && sel.includes(p.id);
    const tags = [p.id === S.me.id && 'إنت', p.id === S.host && S.phase === 'lobby' && 'مول الحومة', S.captain === p.id && p.alive && 'العمدة', p.role && !(hideCard && S.phase !== 'over' && p.id === S.me.id) && ROLES[p.role][0], (p.inLove || (p.id === S.me.lover && !hideCard)) && 'عاشق',
      p.silent && p.alive && 'ما يصوّتش', st?.voted?.includes(p.id) && 'صوّت', st?.ready?.includes?.(p.id) && 'حاضر', p.bot ? 'روبو' : p.left ? 'خرج' : !p.connected && 'مقطوع'].filter(Boolean);
    const art = `<span class="pic">${ART.avatar(p.face)}${S.captain === p.id && p.alive ? `<i class="badge">${glyph('captain')}</i>` : ''}${p.alive ? '' : '<svg class="cross" viewBox="0 0 100 100"><path d="M12 12 88 88M88 12 12 88"/></svg>'}</span>`;
    const kick = host && p.id !== S.me.id && !p.left && (S.phase === 'lobby' || (!p.connected && S.phase !== 'over')) ? `<button class="kick" data-kick="${p.id}">نحّيه</button>` : '';
    return `<li class="${p.alive ? '' : 'dead'} ${p.connected ? '' : 'off'}"><button class="p" id="pl-${p.id}" data-pick="${p.id}" aria-pressed="${!!on}" ${can ? '' : 'disabled'}>${art}<span dir="auto">${esc(p.name)}</span><small>${tags.join('، ')}</small></button>${kick}</li>`;
  }).join('');
}

function setup() {
  const s = S.settings, host = S.host === S.me.id;
  const chk = (k, label) => `<label><input type="checkbox" id="s-${k}" data-set="${k}" ${s[k] ? 'checked' : ''} ${host ? '' : 'disabled'}>${label}</label>`;
  const opt = (k, label, list) => `<label>${label}<select id="s-${k}" data-set="${k}" ${host ? '' : 'disabled'}>${list.map(([v, t]) => `<option value="${v}" ${s[k] == v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
  const step = (k, label, lo, hi) => `<div class="stepper"><b>${label}</b>${host ? `<button id="less-${k}" data-do="more" data-key="${k}" data-by="-1" aria-label="نقّص" ${s[k] <= lo ? 'disabled' : ''}>−</button>` : ''}<output>${s[k]}</output>${host ? `<button id="more-${k}" data-do="more" data-key="${k}" data-by="1" aria-label="زيد" ${s[k] >= hi ? 'disabled' : ''}>+</button>` : ''}</div>`;
  const seats = s.size, v = S.deck.villager || 0, bal = S.balance;
  const mood = bal < -5 ? 'الذيوبة أقوى' : bal > 5 ? 'الحومة أقوى' : 'متوازنة';
  const pos = Math.max(4, Math.min(96, 50 + bal * 4));
  const group = (title, keys) => `<h3>${title}</h3><div class="picker">${keys.map(k => `<div class="${s[k] ? 'in' : ''}"><button id="c-${k}" data-do="toggle" data-key="${k}" aria-pressed="${!!s[k]}" ${host ? '' : 'disabled'}>${ART.scene(k)}<b>${ROLES[k][0]}${k === 'sister' ? ' ×2' : ''}</b></button><button class="kick" data-info="${k}">شنوّة تعمل</button></div>`).join('')}</div>`;
  const summary = Object.entries(S.deck).map(([r, n]) => r === 'wolf' ? few(n, 'ذيب', 'زوز ذيوبة', 'ذيوبة', 'ذيب') : r === 'villager' ? few(n, 'ولد حومة', 'زوز أولاد حومة', 'أولاد حومة', 'ولد حومة') : r === 'sister' ? 'زوز خوات' : ROLES[r][0]).join('، ');
  return `<div class="panel"><h2>${host ? 'حضّر الكوارط' : 'الكوارط اللي باش نلعبو بيهم'}</h2>
  <div class="steps">${step('size', 'الملاعبية', Math.max(4, S.players.length), 24)}${step('wolves', 'الذيوبة', 1, 6)}</div>
  <div class="balance" role="img" aria-label="${mood}"><i style="left:${pos}%"></i></div><p class="ends"><span>الذيوبة</span><b>${mood}</b><span>الحومة</span></p>
  <p>${summary}.${s.thief ? ' زوز كوارط منهم يقعدو في الوسط للسرّاق.' : ''}</p>
  ${host ? `<p class="soft">انزل على كارطة باش تزيدها ولا تنحّيها. البلايص الأخرى يتعبّاو بأولاد الحومة.</p><div class="row"><button data-do="auto" ${s.auto ? 'disabled' : ''}>${s.auto ? 'هاذم الكوارط المقترحة' : `اقترح كوارط لـ${few(seats, 'لاعب', 'زوز', 'لاعبين', 'لاعب')}`}</button></div>` : `<p class="soft">${esc(nm(S.host))} قاعد يختار في الكوارط. يتفرّقو بالزهر.</p>`}
  ${group('الحومة', ['seer', 'witch', 'hunter', 'girl', 'guard', 'elder', 'idiot', 'scapegoat', 'sister', 'fox', 'bear', 'raven'])}${group('الذيوبة', ['bigbad', 'white'])}${group('المشوّشين', ['cupid', 'thief'])}
  <h3>القوانين</h3><div class="opts">${chk('captain', 'ننتخبو عمدة')}${chk('reveal', 'نورّيو كوارط اللي يموتو')}${opt('debate', 'وقت النقاش', [[60, 'دقيقة'], [120, 'دقيقتين'], [180, '3 دقايق'], [300, '5 دقايق'], [480, '8 دقايق']])}${opt('speed', 'وقت كل دور', [['fast', 'فيسع'], ['normal', 'عادي'], ['relaxed', 'على مهل']])}</div>
  ${host ? `${S.problem ? `<p><b>${esc(S.problem)}</b></p>` : ''}<div class="row"><button class="main" data-do="start" ${S.problem ? 'disabled' : ''}>فرّق الكوارط وابدا</button><button data-do="bot">زيد روبو</button></div>` : ''}</div>`;
}

function side() {
  const tabs = [['story', 'الحكاية'], S.phase === 'over' && ['secret', 'شنوّة صار بالحق'], ['village', S.phase === 'lobby' || S.phase === 'over' ? 'الشات' : 'شات الحومة'],
    (isWolf(S.me.role) && S.phase !== 'over' && S.phase !== 'lobby') && ['wolves', 'شات الذيوبة'], S.me.ghost && S.phase !== 'over' && ['ghosts', 'الأرواح'], S.me.role && ['notes', 'ملاحظاتي'], ['rules', 'القوانين']].filter(Boolean);
  if (!tabs.some(t => t[0] === tab)) tab = 'story';
  put('tabs', tabs.map(([k, t]) => `<button role="tab" id="tab-${k}" data-tab="${k}" aria-selected="${k === tab}">${t}</button>`).join(''));
  const none = t => `<p class="soft">${t}</p>`;
  let h;
  if (tab === 'story') h = S.log.map(l => `<p class="${l.tone}">${esc(l.text)}</p>`).join('') || none('حكاية الحومة باش تتكتب هنا.');
  else if (tab === 'secret') { let n = 0; h = (S.chron || []).map(c => (c.night !== n ? (n = c.night, `<h3>الليلة ${n}</h3>`) : '') + `<p>${esc(c.text)}</p>`).join('') || none('ما صار حتى سر.'); }
  else if (tab === 'notes') h = S.me.notes.map(n => `<p>${n.night ? `الليلة ${n.night}: ` : ''}${esc(n.text)}</p>`).join('');
  else if (tab === 'rules') h = RULES;
  else h = S.chats[tab].map(c => `<p><b><bdi>${esc(c.name)}</bdi>:</b> <bdi>${esc(c.text)}</bdi></p>`).join('') || none(tab === 'wolves' ? 'كان الذيوبة ينجّمو يقراو هنا.' : tab === 'ghosts' ? 'كان الأرواح تنجّم تقرا هنا.' : 'مازال ما ثمّة حتى ميساج.');
  const pane = $('pane'), end = tab !== 'rules' && (pane.scrollHeight - pane.scrollTop - pane.clientHeight < 60 || pane.dataset.tab !== tab);
  if (pane.dataset.tab !== tab) { pane.dataset.tab = tab; if (tab === 'rules') pane.scrollTop = 0; }
  put('pane', h); if (end) pane.scrollTop = pane.scrollHeight;
  const chat = ['village', 'wolves', 'ghosts'].includes(tab), may = S.me.channel === tab;
  $('chatform').hidden = !chat; $('msg').disabled = !may; $('chatform').querySelector('button').disabled = !may;
  $('msg').placeholder = may ? 'اكتب ميساج' : S.me.ghost ? 'الأرواح ما تحكيش هنا' : 'تنجّم تكتب هنا كي يجي الوقت';
}
const RULES = `<h3>شكون يربح؟</h3><p>الحومة تربح كي يموتو الذيوبة الكل. الذيوبة يربحو كي يموتو الباقي الكل. الذيب الأبيض يربح كان قعد وحدو. وكان الخطّابة جمعت ذيب مع واحد من الحومة، العشّاق يربحو كان قعدو هوما الزوز آخر الأحياء.</p>
<h3>في الليل</h3><p>اللعبة تفيّق الأدوار واحد ورا واحد. السرّاق، الخطّابة، العشّاق والخوات كان في الليلة الأولى، ومن بعد الدڨّازة، الثعلب، العسّاس، الذيوبة، السحّارة والغراب.</p>
<h3>الجيران</h3><p>للثعلب ومول السلوڨي، الملاعبية قاعدين في دورة على حسب القايمة. جيرانك هوما الأحياء اللي قبلك واللي بعدك طول، واللخر في القايمة جار الأول.</p>
<h3>في النهار</h3><p>اللعبة تقول شكون مات وتورّي كارطتو، إلّا كان مول الحومة اختار يخبّي الكوارط. اللي يموت ما يشوفش كوارط الأحياء حتى لين توفى اللعبة. الحومة تتناقش، ومن بعد الناس الكل تصوّت في نفس الوقت. صوت العمدة بزوز. كان تعادلو، ثمّة دورة ثانية بين اللي تعادلو، وكان عاودو تعادلو ما يخرج حد. خمسة أيام بلا موت: اللعبة توفى وما يربح حد.</p>
<h3>الكوارط</h3><dl>${Object.values(CARD).map(([a, b, c]) => `<dt>${a} (<bdi>${b}</bdi>)</dt><dd>${c}</dd>`).join('')}</dl><p><button data-do="cards">شوف الكوارط الكل</button></p>
<h3>الأصول</h3><p>ما تورّي شاشتك لحد. واللي مات، ما يقول حتى كلمة للأحياء.</p>`;

function tick() {
  if (!S) return;
  const st = S.step, now = Date.now() + skew;
  if (st?.ends) document.querySelectorAll('.time i').forEach(i => i.style.transform = `scaleX(${Math.max(0, Math.min(1, (st.ends - now) / st.total))})`);
  document.querySelectorAll('[data-cool]').forEach(b => b.disabled = +b.dataset.cool > now);
}
setInterval(tick, 250);

// ---------- input ----------
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const d = b.dataset, st = S?.step;
  if (d.tab) { tab = d.tab; return view(); }
  if (d.kick) return send({ t: 'kick', id: d.kick });
  if (d.info) return open(CARD[d.info][0], `<div class="one">${cardArt(d.info)}<p>${CARD[d.info][2]}</p></div>`);
  if (d.card) { card = +d.card; return view(); }
  if (d.heal) { healOn = healOn === d.heal ? false : d.heal; return view(); }
  if (d.pick) {
    if (sel.includes(d.pick)) sel = sel.filter(x => x !== d.pick);
    else sel = st.count > 2 ? [...sel, d.pick] : st.count === 2 ? [...sel, d.pick].slice(-2) : [d.pick];
    return view();
  }
  if (d.face) {
    face = +d.face; store.set('lg-face', face); if (S) send({ t: 'face', face }); $('dlg').close(); return view();
  }
  switch (d.do) {
    case 'close': return $('dlg').close();
    case 'cards': return open('الكوارط الكل', `<p>${Object.keys(CARD).length} كارطة. مول الحومة يختار بشنوّة باش تلعبو.</p><div class="gallery">${Object.keys(CARD).map(r => `<div>${cardArt(r)}<p>${CARD[r][2]}</p></div>`).join('')}</div>`);
    case 'faces': return open('اختار صورتك', `<div class="faces">${ART.PEOPLE.map((a, i) => { const by = S?.players.find(p => p.face === i && p.id !== S.me.id), on = i === myFace(); return `<button data-face="${i}" aria-pressed="${on}" ${by ? 'disabled' : ''}>${ART.avatar(i)}<span>${by ? esc(by.name) : a[0]}</span></button>`; }).join('')}</div>`);
    case 'card': hideCard = !hideCard; return view();
    case 'ok': return act({});
    case 'keep': return act({ card: -1 });
    case 'pass': return act({ target: null });
    case 'look': toast('تلفّت ثانيتين…'); return act({ look: true });
    case 'peek': return act({ peek: true });
    case 'shut': return act({ peek: false });
    case 'go': return act(st.type === 'thief' ? { card } : st.type === 'cupid' || st.type === 'scapegoat' ? { targets: sel } : st.type === 'witch' ? { heal: healOn, poison: sel[0] || null } : { target: sel[0] });
    case 'share': {
      const url = location.origin + '/?v=' + S.code;
      if (navigator.share && /Mobi/.test(navigator.userAgent)) return void navigator.share({ title: 'شكون الذيب؟', text: `ايجا العب معانا «شكون الذيب؟». كود الحومة: ${S.code}`, url }).catch(() => {});
      return void (navigator.clipboard ? navigator.clipboard.writeText(url).then(() => toast('الرابط تنسخ. ابعثو لأصحابك.')) : Promise.reject()).catch(() => toast(url));
    }
    case 'more': return send({ t: 'settings', set: { [d.key]: S.settings[d.key] + +d.by } });
    case 'auto': return send({ t: 'settings', set: { auto: true } });
    case 'toggle': return send({ t: 'settings', set: { [d.key]: !S.settings[d.key] } });
    case 'start': case 'again': case 'bot': case 'skip': case 'extend': return send({ t: d.do });
  }
});
document.addEventListener('change', e => { const t = e.target, k = t.dataset.set; if (k) { html.delete('setup'); send({ t: 'settings', set: { [k]: t.type === 'checkbox' ? t.checked : /^\d+$/.test(t.value) ? +t.value : t.value } }); } });
$('chatform').addEventListener('submit', e => { e.preventDefault(); const v = $('msg').value.trim(); if (v) { send({ t: 'chat', text: v }); $('msg').value = ''; } });
const enter = o => { const name = $('name').value.trim(); if (!name) { $('name').focus(); return toast('اكتب اسمك قبل.'); } store.set('lg-name', name); const m = { ...o, name, face }; ws?.readyState === 1 ? send(m) : pending = m; };
$('entry').addEventListener('submit', e => { e.preventDefault(); const code = $('code').value.trim(); if (code.length !== 4) { $('code').focus(); return toast('اكتب الكود متاع الحومة (4 حروف)، ولا اعمل حومة جديدة.'); } enter({ t: 'join', code }); });
$('create').addEventListener('click', () => enter({ t: 'create' }));
$('voice').addEventListener('click', () => { voice = voiceOn() ? '0' : '1'; store.set('lg-voice', voice); if (voice === '0') window.speechSynthesis?.cancel(); else speak('أنا الراوي. مرحبا بيكم في الحومة.'); view(); });
let leaving = 0;
$('leave').addEventListener('click', () => { if (S.phase !== 'lobby' && Date.now() - leaving > 4000) { leaving = Date.now(); return toast('عاود انزل على «اخرج» كان تحب تسيّب اللعبة.'); } send({ t: 'leave' }); });

// ---------- begin ----------
$('name').value = store.get('lg-name') || '';
const inv = new URLSearchParams(location.search).get('v');
if (inv) { $('code').value = inv.slice(0, 4).toUpperCase(); if (session && session.code !== $('code').value) session = null; }
view(); connect();
}
