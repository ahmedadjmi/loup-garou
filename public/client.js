'use strict';
{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} } };

const ROLES = {
  villager: ['Villager', 'Simple Villageois', 'You have no special power. Watch, argue, and vote out the werewolves.'],
  wolf: ['Werewolf', 'Loup-Garou', 'Each night, agree with your pack on one victim. By day, pretend to be a villager.'],
  seer: ['Seer', 'Voyante', 'Each night, look at the true card of one player.'],
  witch: ['Witch', 'Sorcière', 'You have one healing potion and one poison for the whole game. You see who the wolves attacked, and may use either or both in one night.'],
  hunter: ['Hunter', 'Chasseur', 'When you die, for any reason, you immediately shoot another player.'],
  cupid: ['Cupid', 'Cupidon', 'On the first night, make two players fall in love (you may pick yourself). If one dies, so does the other.'],
  girl: ['Little Girl', 'Petite Fille', 'While the werewolves are awake you may peek at them. If a wolf looks around at that moment, you die instead of their victim.'],
  thief: ['Thief', 'Voleur', 'On the first night, look at the two cards left over and swap yours for one of them if you like. If both are werewolves, you must take one.'],
};
const CARD = { ...ROLES, captain: ['Captain', 'Capitaine', 'Elected by the village on the first morning, on top of their normal card. Their vote counts double, and when they die they name a successor.'] };
const GLYPH = {
  villager: '<path d="M14 4h6v18q0 6 9 7V4h6v25q9-1 9-7V4h6v18q0 12-15 13v25h-6V35Q14 34 14 22z"/>',
  wolf: '<path fill-rule="evenodd" d="M10 6l13 12h18L54 6l2 27-10 14-14 12-14-12L8 33zM19 30l10 5-7 4zM45 30l-10 5 7 4z"/>',
  seer: '<path fill-rule="evenodd" d="M4 32q28-32 56 0-28 32-56 0zM32 20a12 12 0 100 24 12 12 0 000-24zM32 26a6 6 0 110 12 6 6 0 010-12z"/>',
  witch: '<path fill-rule="evenodd" d="M24 4h16v6h-3v12l17 28q3 8-6 8H16q-9 0-6-8l17-28V10h-3zM24 38h16l-5-9h-6z"/>',
  hunter: '<path fill-rule="evenodd" d="M29 4h6v7a21 21 0 0118 18h7v6h-7a21 21 0 01-18 18v7h-6v-7a21 21 0 01-18-18H4v-6h7a21 21 0 0118-18zM32 17a15 15 0 100 30 15 15 0 000-30zM32 27a5 5 0 110 10 5 5 0 010-10z"/>',
  cupid: '<path d="M32 56Q6 38 8 22 12 8 24 12q6 2 8 8 2-6 8-8 12-4 16 10 2 16-24 34z"/><path d="M2 50 50 14l-2-8 12-2-2 12-6 2L6 56z" stroke="var(--card)" stroke-width="2"/>',
  girl: '<path fill-rule="evenodd" d="M14 4h36v56H14zM32 18a8 8 0 00-5 14l-4 16h18l-4-16a8 8 0 00-5-14z"/>',
  thief: '<path fill-rule="evenodd" d="M4 22q28-10 56 0-1 22-14 22-9 0-14-9-5 9-14 9Q5 44 4 22zM14 28q7-3 12 3-7 5-12-3zM50 28q-7-3-12 3 7 5 12-3z"/>',
  captain: '<path d="M32 4l8 18 20 2-15 13 5 20-18-11-18 11 5-20L4 24l20-2z"/>',
};
const glyph = r => `<svg class="glyph" viewBox="0 0 64 64" aria-hidden="true">${GLYPH[r]}</svg>`;
const TITLES = { lobby: 'The village gathers', deal: 'Your secret card', night: 'Night falls', thief: 'The Thief', cupid: 'Cupid', lovers: 'The Lovers', seer: 'The Seer', wolves: 'The Werewolves', witch: 'The Witch', dawn: 'Daybreak', hunter: 'The Hunter', captain: 'The Captain', debate: 'The debate', vote: 'The vote', over: 'The end' };

// ---------- scenery ----------
{
  const house = (x, w, h) => `<path class="roof" d="M${x} 420V${420 - h}l${w / 2}-${w * .55} ${w / 2} ${w * .55}V420z"/><path class="lit" d="M${x + w * .22} ${430 - h}h${w * .2}v22h-${w * .2}zM${x + w * .58} ${430 - h}h${w * .2}v22h-${w * .2}z"/>`;
  const stars = Array.from({ length: 46 }, (_, i) => `<circle cx="${(i * 263) % 1200}" cy="${(i * 97) % 230}" r="${1 + i % 3 * .7}"/>`).join('');
  $('art').innerHTML = `<g class="stars">${stars}</g><circle class="orb" cx="880" cy="150" r="104"/>
  <g id="wolf" class="roof"><path d="M800 262l14-52 22-34 8-30-4-36 16-22 3-16 9 10 14-14-1 20 26-26 10 6-14 26-22 22 6 40 22 60 30 34 18 12z"/></g>
  <path class="hill" d="M0 330q180-90 420-30 180 40 330-34 130-60 250-10 110 40 200 0V420H0z"/>
  ${[[20, 90, 60], [130, 70, 92], [215, 110, 54], [345, 74, 80], [440, 96, 50], [560, 80, 72], [655, 104, 46], [780, 70, 78], [870, 100, 52], [990, 78, 84], [1085, 100, 56]].map(a => house(...a)).join('')}
  <path class="roof" d="M520 420V290l14-70 14 70v130z"/>`;
}

let face = parseInt(store.get('lg-face'), 10); if (!(face >= 0 && face < ART.PEOPLE.length)) face = Math.floor(Math.random() * ART.PEOPLE.length);

// ---------- connection ----------
let ws, S = null, session = null, skew = 0, tab = 'story', sel = [], selStep = null, peekOpen = false, healOn = false, card = null, hideCard = false, retry = 0, pending = null;
try { session = JSON.parse(store.get('lg-session')); } catch {}
const send = o => { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); else toast('Not connected yet. Try again in a second.'); };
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
    else if (m.t === 'replaced') { goHome(true); toast('This village was opened in another tab.'); }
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
  const u = new SpeechSynthesisUtterance(text); u.lang = 'en-GB'; u.rate = .95; u.pitch = .8; speechSynthesis.speak(u);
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
const P = id => S.players.find(p => p.id === id), nm = id => P(id)?.name || '?';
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
  $('voice').hidden = !S; $('voice').textContent = voiceOn() ? 'Voice on' : 'Voice off'; $('voice').setAttribute('aria-pressed', voiceOn());
  if (!S) { put('me-face', `${ART.avatar(face)}<button type="button" data-do="faces">Choose my portrait</button>`); $('where').textContent = ''; $('title').textContent = 'Loup Garou'; $('say').textContent = 'Some of your friends are werewolves. Find them before they eat the village.'; return; }
  $('where').textContent = S.phase === 'lobby' ? '' : S.phase === 'over' ? S.code : S.night ? `${S.phase === 'day' ? 'Day' : 'Night'} ${S.night}` : S.code;
  $('title').textContent = TITLES[S.scene] || 'Loup Garou';
  const last = S.log.at(-1);
  $('say').textContent = S.phase === 'lobby' ? 'Share the code. The game can start when everyone is here.' : last ? last.text : '';
  put('action', action()); put('tally', tally()); put('players', players()); put('setup', S.phase === 'lobby' ? setup() : '');
  side(); tick();
}

const timer = '<div class="time"><i></i></div>';
const cardArt = r => `<figure class="card ${r}">${ART.scene(r)}<figcaption>${CARD[r][0]}<small>${CARD[r][1]}</small></figcaption></figure>`;
const panel = (g, title, body, turn) => `<div class="panel ${turn ? 'turn' : ''}"><div class="with">${glyph(g)}<div><h2>${title}</h2>${body}</div></div>`;
const myCard = () => {
  const r = S.me.role, [en, fr, what] = ROLES[r];
  if (hideCard) return `<div class="panel"><div class="row"><b>Your card is hidden.</b><button data-do="card">Show my card</button></div></div>`;
  const cap = S.captain === S.me.id && S.me.alive;
  const extra = [S.me.lover && `You are in love with <b>${esc(nm(S.me.lover))}</b>. If one of you dies, so does the other.`,
    cap && 'You are the Captain. Your vote counts double.',
    S.me.potions && `Healing potion: ${S.me.potions.heal ? 'ready' : 'used'}. Poison: ${S.me.potions.poison ? 'ready' : 'used'}.`].filter(Boolean).map(t => `<p>${t}</p>`).join('');
  return `<div class="panel mine">${cardArt(r)}<div><p>${what}</p>${extra}<div class="row"><button data-do="card">Hide my card</button><button data-do="cards">All cards</button></div></div></div>`;
};

function action() {
  const st = S.step, host = S.host === S.me.id;
  if (S.phase === 'lobby') return `<div class="panel"><p>Village code</p><div id="code-big">${esc(S.code)}</div><div class="row"><button class="main" data-do="share">Copy invite link</button><button data-do="faces">Change my portrait</button><button data-do="cards">See all the cards</button><span>${S.players.length} here</span></div></div>`;
  if (S.phase === 'over') {
    const won = S.winner.ids.includes(S.me.id);
    return panel({ wolves: 'wolf', lovers: 'cupid', village: 'villager', nobody: 'villager' }[S.winner.team], S.winner.team === 'nobody' ? 'Nobody wins' : won ? 'You won' : 'You lost',
      `<p>Your card: ${esc(ROLES[S.me.role][0])}. Open “What really happened” to read every secret move.</p>`, won) + (host ? '<div class="row"><button class="main" data-do="again">Play again</button></div>' : '<p>The host can start another game.</p>') + '</div>';
  }
  const one = sel[0] && esc(nm(sel[0])), dis = c => c ? '' : 'disabled';
  let out = '';
  if (st?.mine) {
    const turn = (g, t, b, foot = '') => panel(g, t, b, true) + timer + (foot && `<div class="row">${foot}</div>`) + '</div>';
    const go = (label, ok) => `<button class="main" id="go" data-do="go" ${dis(ok)}>${label}</button>`;
    switch (st.type) {
      case 'deal': return myCard() + (st.ready ? '<p>Waiting for the others to look at their cards…</p>' : '<div class="row" style="margin:14px 0"><button class="main" data-do="ok">I know my role</button></div>') + timer;
      case 'thief': out = turn('thief', 'Take a card?', `<p>${st.must ? 'Both cards are werewolves. You must take one.' : 'You may swap your card for one of these.'}</p>`,
        `<div class="cards">${st.cards.map((r, i) => `<button data-card="${i}" aria-pressed="${card === i}">${cardArt(r)}</button>`).join('')}</div>${go('Take this card', card !== null)}${st.must ? '' : '<button data-do="keep">Stay the Thief</button>'}`); break;
      case 'cupid': out = turn('cupid', 'Choose two lovers', '<p>Tap two players below. You may choose yourself.</p>', go(sel.length === 2 ? `Join ${esc(nm(sel[0]))} and ${esc(nm(sel[1]))}` : 'Choose two players', sel.length === 2)); break;
      case 'lovers': out = turn('cupid', `You are in love with ${esc(nm(st.lover))}`, '<p>If one of you dies, the other dies too. You cannot vote against each other. If one of you is a werewolf and the other is not, you win only as the last two alive.</p>', st.ready ? '' : '<button class="main" data-do="ok">Go back to sleep</button>'); break;
      case 'seer': out = turn('seer', 'Whose card will you see?', '<p>Tap a player below.</p>', go(one ? `Look at ${one}` : 'Choose a player', one)); break;
      case 'seen': out = turn(st.role, `${esc(nm(st.target))} is ${/^[aeiou]/i.test(ROLES[st.role][0]) ? 'an' : 'a'} ${ROLES[st.role][0]}`, '<p>This is saved in your notes.</p>', '<button class="main" data-do="ok">Go back to sleep</button>'); break;
      case 'wolves': {
        const picks = Object.entries(st.picks).map(([w, t]) => `<p>${esc(nm(w))} wants <b>${esc(nm(t))}</b></p>`).join('');
        out = turn('wolf', 'Choose your victim', `<p>The whole pack must agree, or nobody dies. Talk in the Pack chat.</p>${picks}`,
          go(one ? `Attack ${one}` : 'Choose a victim', one) + (st.spy ? '<button data-do="look" data-cool="' + st.lookCool + '">Look around for a spy</button>' : '')); break;
      }
      case 'girl': out = turn('girl', st.open ? 'Your eyes are open' : 'Dare to peek?',
        st.open ? `<p>Keep them open for four seconds to glimpse a wolf. Close them if you are scared.</p>${st.eyeing.length ? `<p>They are looking at <b>${st.eyeing.map(i => esc(nm(i))).join(', ')}</b>.</p>` : ''}${st.heard.map(t => `<p>“${esc(t)}”</p>`).join('')}`
          : st.glimpse ? `<p>You saw a shape: <b>${st.glimpse.map(i => esc(nm(i))).join(' or ')}</b> is a Werewolf.</p>` : '<p>Open your eyes to hear the wolves and glimpse one of them. If a wolf looks around at that moment, you die.</p>',
        st.open ? '<button class="main" data-do="shut">Close my eyes</button>' : `<button class="main" data-do="peek" data-cool="${st.cool}">Peek</button>`); break;
      case 'witch': out = turn('witch', 'Your potions', `<p>${st.victim ? `<b>${esc(nm(st.victim))}</b> was attacked and will die tonight.` : st.quiet ? 'Nobody was attacked tonight.' : 'You have no healing potion left, so you cannot tell who was attacked.'}</p>${st.poison ? '<p>To poison someone, tap them below.</p>' : '<p>Your poison is used up.</p>'}`,
        (st.victim ? `<button data-do="heal" aria-pressed="${healOn}">${healOn ? 'Healing ' + esc(nm(st.victim)) + '. Undo' : 'Heal ' + esc(nm(st.victim))}</button>` : '') +
        go([healOn && 'Heal', one && `Poison ${one}`].filter(Boolean).join(' and ').replace('and P', 'and p') || 'Do nothing', true)); break;
      case 'hunter': out = turn('hunter', 'Your last shot', '<p>You are dying. Tap the player you take with you.</p>', go(one ? `Shoot ${one}` : 'Choose a target', one)); break;
      case 'successor': out = turn('captain', 'Name a new Captain', '<p>Tap the player who takes over your double vote.</p>', go(one ? `Choose ${one}` : 'Choose a player', one)); break;
      case 'debate': { const me = st.ready.includes(S.me.id);
        out = `<div class="panel"><h2>Find the werewolves</h2><p>Talk out loud, on a call, or in the Village chat.</p>${timer}<div class="row"><button class="main" data-do="ok">${me ? 'Wait, keep talking' : 'I am ready to vote'}</button><span>${st.ready.length} of ${S.players.filter(p => p.alive).length} ready</span>${host ? '<button data-do="extend">Add 1 minute</button><button data-do="skip">Vote now</button>' : ''}</div></div>`; break; }
      case 'ballot': out = turn(st.kind === 'captain' ? 'captain' : 'hunter', st.kind === 'captain' ? 'Elect the Captain' : 'Who should die?',
        `<p>${st.round === 2 ? 'Second round: only the tied players. ' : ''}${st.chose ? `You voted for <b>${esc(nm(st.chose))}</b>. You can still change it.` : 'Votes stay secret until everyone has voted.'}</p>`,
        go(one ? (st.chose === sel[0] ? 'Vote sent' : `Vote for ${one}`) : 'Choose a player', one && st.chose !== sel[0]) + `<span>${st.voted.length} of ${S.players.filter(p => p.alive).length} voted</span>`); break;
    }
  } else if (st) {
    const t = st.type === 'debate' ? 'The village is debating' : st.type === 'ballot' ? `${st.voted.length} of ${S.players.filter(p => p.alive).length} have voted` : st.waiting ? `Waiting for ${esc(nm(st.waiting))}` : 'Waiting';
    out = `<div class="panel"><b>${t}</b>${timer}${host && st.type === 'debate' ? '<div class="row"><button data-do="extend">Add 1 minute</button><button data-do="skip">Vote now</button></div>' : ''}</div>`;
  } else if (S.phase === 'night' && S.me.alive) out = '<div class="panel"><h2>You are asleep</h2><p>Keep your eyes closed. This screen will tell you when it is your turn.</p></div>';
  if (!S.me.alive && !(st?.mine)) return out + `<div class="panel"><h2>You are dead</h2><p>${S.me.ghost ? 'You can now see every card. Tell the living nothing. Chat with the other ghosts instead.' : 'Rest in peace.'}</p></div>`;
  if (st?.mine && st.type !== 'debate') return out;
  return out + `<div style="margin-top:${out ? 18 : 0}px">${myCard()}</div>`;
}

function tally() {
  const t = S.tally; if (!t || S.phase !== 'day') return '';
  const rows = Object.entries(t.score).sort((a, b) => b[1] - a[1]), max = Math.max(1, ...rows.map(r => r[1]));
  return rows.length ? `<div class="panel"><h2>How everyone voted</h2><div class="bars">${rows.map(([id, n]) => `<div><b>${esc(nm(id))}</b><span><i style="width:${n / max * 100}%">${n}</i></span><small>${Object.entries(t.votes).filter(v => v[1] === id).map(([v]) => esc(nm(v)) + (t.kind === 'lynch' && v === S.captain ? ' (Captain, ×2)' : '')).join(', ')}</small></div>`).join('')}</div></div>` : '';
}

function players() {
  const st = S.step, host = S.host === S.me.id;
  return S.players.map(p => {
    const can = st?.mine && st.targets?.includes(p.id), on = can && sel.includes(p.id);
    const tags = [p.id === S.me.id && 'you', p.id === S.host && S.phase === 'lobby' && 'host', S.captain === p.id && p.alive && 'Captain', p.role && !(hideCard && S.phase !== 'over' && p.id === S.me.id) && ROLES[p.role][0], (p.inLove || (p.id === S.me.lover && !hideCard)) && 'in love',
      st?.voted?.includes(p.id) && 'voted', st?.ready?.includes?.(p.id) && 'ready', p.bot ? 'bot' : p.left ? 'left' : !p.connected && 'offline'].filter(Boolean);
    const art = `<span class="pic">${ART.avatar(p.face)}${S.captain === p.id && p.alive ? `<i class="badge">${glyph('captain')}</i>` : ''}${p.alive ? '' : '<svg class="cross" viewBox="0 0 100 100"><path d="M12 12 88 88M88 12 12 88"/></svg>'}</span>`;
    const kick = host && p.id !== S.me.id && !p.left && (S.phase === 'lobby' || (!p.connected && S.phase !== 'over')) ? `<button class="kick" data-kick="${p.id}">Remove</button>` : '';
    return `<li class="${p.alive ? '' : 'dead'} ${p.connected ? '' : 'off'}"><button class="p" id="pl-${p.id}" data-pick="${p.id}" aria-pressed="${!!on}" ${can ? '' : 'disabled'}>${art}<span>${esc(p.name)}</span><small>${tags.join(', ')}</small></button>${kick}</li>`;
  }).join('');
}

function setup() {
  const s = S.settings, host = S.host === S.me.id, d = host ? '' : 'disabled';
  const chk = (k, label) => `<label><input type="checkbox" id="s-${k}" data-set="${k}" ${s[k] ? 'checked' : ''} ${d}>${label}</label>`;
  const opt = (k, label, list) => `<label>${label}<select id="s-${k}" data-set="${k}" ${d}>${list.map(([v, t]) => `<option value="${v}" ${s[k] == v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
  return `<div class="panel"><h2>The cards in play</h2><div class="hand">${Object.keys(S.deck).map(r => `<div>${cardArt(r)}<b>×${S.deck[r]}</b></div>`).join('')}</div><p>${Object.entries(S.deck).map(([r, n]) => `${n} ${ROLES[r][0]}`.replace('Werewolf', n > 1 ? 'Werewolves' : 'Werewolf').replace('Villager', n > 1 ? 'Villagers' : 'Villager')).join(', ')}.${s.thief ? ' Two cards will stay in the centre for the Thief.' : ''}</p>
  <div class="opts">${chk('auto', 'Choose cards for me')}${opt('wolves', 'Werewolves', [1, 2, 3, 4, 5, 6].map(n => [n, n]))}${['seer', 'witch', 'hunter', 'cupid', 'girl', 'thief'].map(k => chk(k, ROLES[k][0])).join('')}${chk('captain', 'Elect a Captain')}${opt('debate', 'Debate', [[60, '1 min'], [120, '2 min'], [180, '3 min'], [300, '5 min'], [480, '8 min']])}${opt('speed', 'Turn timers', [['fast', 'Fast'], ['normal', 'Normal'], ['relaxed', 'Relaxed']])}</div>
  ${host ? `${S.problem ? `<p><b>${esc(S.problem)}</b></p>` : ''}<div class="row"><button class="main" data-do="start" ${S.problem ? 'disabled' : ''}>Start the game</button><button data-do="bot">Add a practice bot</button></div>` : `<p>Waiting for ${esc(nm(S.host))} to start the game.</p>`}</div>`;
}

function side() {
  const tabs = [['story', 'Story'], S.phase === 'over' && ['secret', 'What really happened'], ['village', S.phase === 'lobby' || S.phase === 'over' ? 'Chat' : 'Village'],
    (S.me.role === 'wolf' && S.phase !== 'over' && S.phase !== 'lobby') && ['wolves', 'Pack'], S.me.ghost && S.phase !== 'over' && ['ghosts', 'Ghosts'], S.me.role && ['notes', 'My notes'], ['rules', 'Rules']].filter(Boolean);
  if (!tabs.some(t => t[0] === tab)) tab = 'story';
  put('tabs', tabs.map(([k, t]) => `<button role="tab" id="tab-${k}" data-tab="${k}" aria-selected="${k === tab}">${t}</button>`).join(''));
  const none = t => `<p class="soft">${t}</p>`;
  let h;
  if (tab === 'story') h = S.log.map(l => `<p class="${l.tone}">${esc(l.text)}</p>`).join('') || none('The story of your village will be written here.');
  else if (tab === 'secret') { let n = 0; h = (S.chron || []).map(c => (c.night !== n ? (n = c.night, `<h3>Night ${n}</h3>`) : '') + `<p>${esc(c.text)}</p>`).join('') || none('Nothing secret happened.'); }
  else if (tab === 'notes') h = S.me.notes.map(n => `<p>${n.night ? `Night ${n.night}: ` : ''}${esc(n.text)}</p>`).join('');
  else if (tab === 'rules') h = RULES;
  else h = S.chats[tab].map(c => `<p><b>${esc(c.name)}</b> ${esc(c.text)}</p>`).join('') || none(tab === 'wolves' ? 'Only the pack can read this.' : tab === 'ghosts' ? 'Only the dead can read this.' : 'No messages yet.');
  const pane = $('pane'), end = tab !== 'rules' && (pane.scrollHeight - pane.scrollTop - pane.clientHeight < 60 || pane.dataset.tab !== tab);
  if (pane.dataset.tab !== tab) { pane.dataset.tab = tab; if (tab === 'rules') pane.scrollTop = 0; }
  put('pane', h); if (end) pane.scrollTop = pane.scrollHeight;
  const chat = ['village', 'wolves', 'ghosts'].includes(tab), may = S.me.channel === tab;
  $('chatform').hidden = !chat; $('msg').disabled = !may; $('chatform').querySelector('button').disabled = !may;
  $('msg').placeholder = may ? 'Write a message' : S.me.ghost ? 'The dead cannot speak here' : 'You can write here when it is time';
}
const RULES = `<h3>The goal</h3><p>Villagers win when every werewolf is dead. Werewolves win when everyone else is dead. If Cupid joins a werewolf and a human, those two win by being the last alive.</p>
<h3>Each night</h3><p>The app wakes the roles one by one: Thief, Cupid and the lovers on the first night only, then the Seer, the Werewolves and the Witch.</p>
<h3>Each day</h3><p>The app says who died and turns over their card. The village debates, then everyone votes at the same time. The Captain counts twice. After a tie there is one more vote between the tied players. If that ties too, nobody dies.</p>
<h3>The cards</h3><dl>${Object.values(CARD).map(([a, b, c]) => `<dt>${a} (${b})</dt><dd>${c}</dd>`).join('')}</dl><p><button data-do="cards">See all the cards</button></p>
<h3>Good manners</h3><p>Never show your screen. The dead say nothing to the living.</p>`;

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
  if (d.card) { card = +d.card; return view(); }
  if (d.pick) {
    if (sel.includes(d.pick)) sel = sel.filter(x => x !== d.pick);
    else sel = st.count === 2 ? [...sel, d.pick].slice(-2) : [d.pick];
    return view();
  }
  if (d.face) {
    face = +d.face; store.set('lg-face', face); if (S) send({ t: 'face', face }); $('dlg').close(); return view();
  }
  switch (d.do) {
    case 'close': return $('dlg').close();
    case 'cards': return open('All the cards', `<p>Nine cards. The host chooses which ones are in play.</p><div class="gallery">${Object.keys(CARD).map(r => `<div>${cardArt(r)}<p>${CARD[r][2]}</p></div>`).join('')}</div>`);
    case 'faces': return open('Choose your portrait', `<div class="faces">${ART.PEOPLE.map((a, i) => { const by = S?.players.find(p => p.face === i && p.id !== S.me.id), on = i === myFace(); return `<button data-face="${i}" aria-pressed="${on}" ${by ? 'disabled' : ''}>${ART.avatar(i)}<span>${by ? esc(by.name) : a[0]}</span></button>`; }).join('')}</div>`);
    case 'card': hideCard = !hideCard; return view();
    case 'ok': return act({});
    case 'keep': return act({ card: -1 });
    case 'heal': healOn = !healOn; return view();
    case 'look': toast('You look around for two seconds…'); return act({ look: true });
    case 'peek': return act({ peek: true });
    case 'shut': return act({ peek: false });
    case 'go': return act(st.type === 'thief' ? { card } : st.type === 'cupid' ? { targets: sel } : st.type === 'witch' ? { heal: healOn, poison: sel[0] || null } : { target: sel[0] });
    case 'share': {
      const url = location.origin + '/?v=' + S.code;
      if (navigator.share && /Mobi/.test(navigator.userAgent)) return void navigator.share({ title: 'Loup Garou', text: `Join my village: ${S.code}`, url }).catch(() => {});
      return void (navigator.clipboard ? navigator.clipboard.writeText(url).then(() => toast('Invite link copied.')) : Promise.reject()).catch(() => toast(url));
    }
    case 'start': case 'again': case 'bot': case 'skip': case 'extend': return send({ t: d.do });
  }
});
document.addEventListener('change', e => { const t = e.target, k = t.dataset.set; if (k) { html.delete('setup'); send({ t: 'settings', set: { [k]: t.type === 'checkbox' ? t.checked : /^\d+$/.test(t.value) ? +t.value : t.value } }); } });
$('chatform').addEventListener('submit', e => { e.preventDefault(); const v = $('msg').value.trim(); if (v) { send({ t: 'chat', text: v }); $('msg').value = ''; } });
const enter = o => { const name = $('name').value.trim(); if (!name) { $('name').focus(); return toast('Enter your name first.'); } store.set('lg-name', name); const m = { ...o, name, face }; ws?.readyState === 1 ? send(m) : pending = m; };
$('entry').addEventListener('submit', e => { e.preventDefault(); const code = $('code').value.trim(); if (code.length !== 4) { $('code').focus(); return toast('Enter the four-letter village code, or create a new village.'); } enter({ t: 'join', code }); });
$('create').addEventListener('click', () => enter({ t: 'create' }));
$('voice').addEventListener('click', () => { voice = voiceOn() ? '0' : '1'; store.set('lg-voice', voice); if (voice === '0') window.speechSynthesis?.cancel(); else speak('I am the narrator.'); view(); });
let leaving = 0;
$('leave').addEventListener('click', () => { if (S.phase !== 'lobby' && Date.now() - leaving > 4000) { leaving = Date.now(); return toast('Tap Leave again to abandon the game.'); } send({ t: 'leave' }); });

// ---------- begin ----------
$('name').value = store.get('lg-name') || '';
const inv = new URLSearchParams(location.search).get('v');
if (inv) { $('code').value = inv.slice(0, 4).toUpperCase(); if (session && session.code !== $('code').value) session = null; }
view(); connect();
}
