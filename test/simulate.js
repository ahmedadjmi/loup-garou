'use strict';
const fs = require('fs');
// Plays many full games with bots, checking the rules and that no secret leaks into a player's view.
const assert = require('assert');
const { Game, isWolf, SPECIALS } = require('../game'), { decide } = require('../bots');
const [MODE = 'all', FROM = 0, N = 100] = process.argv.slice(2).map((x, i) => i ? +x : x), wins = {}, seen = {};

function leakCheck(g) {
  for (const p of g.players) {
    const v = g.view(p);
    if (g.phase === 'over' || g.phase === 'lobby') continue;
    assert(!v.chron, 'chronicle leaked');
    
    for (const q of v.players) {
      const real = g.get(q.id);
      if (q.role && q.id !== p.id && !(real.revealed && g.settings.reveal)) assert(real.known || (isWolf(p) && isWolf(real) && g.wolvesMet && q.role === 'wolf') || (p.role === 'sister' && real.role === 'sister' && g.sistersMet), 'role leaked');
      assert(!q.inLove, 'lovers leaked');
    }
    if (v.me.lover) assert(g.lovers.includes(p.id));
    if (!isWolf(p)) assert(!v.chats.wolves.length, 'wolf chat leaked');
    if (g.step?.hidden && !g.step.actors.includes(p.id)) assert(!v.step, 'hidden step leaked');
    assert(!JSON.stringify(v).includes(p.token), 'token leaked');
  }
}

const deadline = (g, ms) => Promise.race([g.running, new Promise((_, r) => setTimeout(() => r(Error('stuck at ' + g.scene + ' ' + g.step?.type + ' night ' + g.night)), ms).unref())]);

async function one(i) {
  const n = 4 + i % 15;
  const g = new Game('T', { scale: 0.0004 });
  for (let k = 0; k < n; k++) g.addPlayer('P' + k, true);
  if (i % 2) g.configure({ thief: true, cupid: n > 5, girl: n > 6 });
  g.configure({ size: n, reveal: i % 4 !== 0 });
  if (i % 3) { // a random hand of expansion cards
    const s = { wolves: 1 }; for (const k of SPECIALS) s[k] = Math.random() < 0.4;
    g.configure(s);
    while (g.problem()) { const on = SPECIALS.filter(k => g.settings[k]); if (!on.length) break; g.configure({ [on[Math.floor(Math.random() * on.length)]]: false }); }
  }
  if (i % 5 === 0) g.configure({ captain: false });
  if (g.problem()) return;
  let queued = false;
  g.onChange = () => {
    if (g.tally) g.ballots = (g.ballots || 0) + Object.keys(g.tally.votes).length;
    leakCheck(g);
    if (queued) return; queued = true;
    setImmediate(() => { queued = false; for (const p of g.players) { if (i % 7 === 0 && Math.random() < 0.1) continue; const m = decide(g.view(p)); if (m) g.act(p, m); } });
  };
  g.start();
  await deadline(g, 20000);
  assert.equal(g.phase, 'over', g.log.at(-1)?.text);
  const a = g.alive(), w = a.filter(isWolf);
  if (g.winner.team === 'white') assert(a.length === 1 && a[0].role === 'white');
  assert(g.ballots > 0 || g.night === 1, 'no votes were cast');
  const t = g.winner.team; wins[t] = (wins[t] || 0) + 1;
  if (t === 'village') assert(!w.length); if (t === 'wolves') assert.equal(w.length, a.length);
  if (t === 'lovers') { assert.equal(a.length, 2); assert.equal(w.length, 1); }
  if (g.lovers) assert.equal(g.get(g.lovers[0]).alive, g.get(g.lovers[1]).alive, 'a lover survived the other');
  for (const l of g.log) for (const c of l.clips) assert(c[0] === '@' || fs.existsSync(`${__dirname}/../public/voice/${c}.mp3`), `no recording: ${c}`);
  for (const c of g.chron) for (const k of [c.k]) seen[k] = (seen[k] || 0) + 1;
  assert(g.chron.filter(c => c.k === 'sHealed').length <= 1); assert(g.chron.filter(c => c.k === 'sPoisoned').length <= 1);
}

// Hand-played rule checks: drive a fixed set-up with scripted choices.
async function scripted(roles, script, reveal = true) {
  const g = new Game('S', { scale: 0.0004 });
  roles.forEach((r, i) => g.addPlayer('P' + i, true));
  g.settings.captain = false; g.settings.reveal = reveal; g.settings.auto = false;
  let first = true, q = false;
  g.onChange = () => {
    if (first && g.scene === 'deal') { first = false; g.deck = roles; g.players.forEach((p, i) => p.role = roles[i]); }
    if (q) return; q = true;
    setImmediate(() => { q = false; for (const p of g.players) { const v = g.view(p); if (!v.step?.mine) continue; const s = script(v, g, +p.name.slice(1)); const m = s === undefined ? decide(v) : s && { step: v.step.id, ...s }; if (m) g.act(p, m); } });
  };
  Object.assign(g.settings, { wolves: 1, seer: false, witch: false, hunter: false, cupid: false, girl: false, thief: false, guard: false, elder: false, size: roles.length });
  g.start(); await deadline(g, 5000); return g;
}
const id = i => 'p' + (i + 1);

async function rules() {
  const V = 'villager';
  // Mixed lovers win together; lovers cannot vote for each other.
  let g = await scripted(['wolf', 'cupid', V, V], (v, g, i) => {
    if (v.step.type === 'cupid') return { targets: [id(0), id(2)] };
    if (v.step.type === 'wolves') { assert(!v.step.targets.includes(id(2))); return { target: v.step.targets[0] }; }
    if (v.step.type === 'ballot') { if (i === 0) assert(!v.step.targets.includes(id(2))); if (i === 2) assert(!v.step.targets.includes(id(0))); return { target: i === 3 ? id(0) : id(3) }; }
  });
  assert.equal(g.winner.team, 'lovers');
  // Hunter eaten at night shoots the last wolf: village wins.
  g = await scripted(['wolf', 'hunter', V, V], v => v.step.type === 'wolves' ? { target: id(1) } : v.step.type === 'hunter' ? { target: id(0) } : undefined);
  assert.equal(g.winner.team, 'village'); assert.equal(g.night, 1);
  // Witch heals the victim and poisons the wolf in the same night.
  g = await scripted(['wolf', 'witch', V, V], v => v.step.type === 'wolves' ? { target: id(2) } : v.step.type === 'witch' ? (assert.deepEqual(v.step.victims, [id(2)]), { heal: id(2), poison: id(0) }) : undefined);
  assert.equal(g.winner.team, 'village'); assert.equal(g.alive().length, 3);
  // Wolves who disagree kill nobody.
  let voted = 0;
  g = await scripted(['wolf', 'wolf', V, V, V], (v, g, i) => v.step.type === 'wolves' && g.night === 1 ? { target: id(2 + i) } : undefined);
  assert(g.chron.some(c => c.night === 1 && c.k === 'sNoAttack'));
  // A spying Little Girl who is noticed becomes the victim.
  g = await scripted(['wolf', 'girl', V, V], (v, g) => v.step.type === 'girl' ? (v.step.open ? null : { peek: true }) : v.step.type === 'wolves' && g.night === 1 ? { look: true } : undefined);
  assert(g.chron.some(c => c.k === 'sCaught'));
  // Two tied votes: nobody dies.
  g = await scripted(['wolf', V, V, V, V], (v, g, i) => v.step.type === 'wolves' && g.night === 1 ? { target: id(4) } : v.step.type === 'ballot' && g.night === 1 ? { target: i < 2 ? id(2) : id(1) } : undefined);
  assert(g.chron.some(c => c.night === 1 && c.k === 'sNobody') && g.log.some(l => l.k === 'tie' && /P1.*P2|P2.*P1/.test(l.text)));

  const has = (g, k, n, name = '') => g.chron.some(c => c.k === k && c.text.includes(name) && (!n || c.night === n)), log = (g, k, name = '') => g.log.some(l => l.k === k && l.text.includes(name));
  const T = (v, t) => v.step.type === t;
  // Guard: saves the victim, and may not choose the same player twice in a row.
  g = await scripted(['wolf', 'guard', V, V], (v, g) => { if (g.night === 2 && T(v, 'guard')) assert(!v.step.targets.includes(id(2))); if (g.night === 1) return T(v, 'wolves') || T(v, 'guard') ? { target: id(2) } : undefined; });
  assert(has(g, 'sGuard', 1, 'P2'));
  // Elder: survives one bite, not two.
  g = await scripted(['wolf', 'elder', V, V, V, V], (v, g, i) => T(v, 'wolves') && g.night < 3 ? { target: id(1) } : T(v, 'ballot') && g.night < 3 ? { target: i % 2 ? id(2) : id(3) } : undefined);
  assert(has(g, 'sElder', 1)); assert(g.log.some(l => l.k === 'diedNight' && /P1.*الشيباني/.test(l.text)));
  // Elder voted out: the Seer is never called again.
  g = await scripted(['wolf', 'elder', 'seer', V, V, V], (v, g, i) => T(v, 'wolves') && g.night === 1 ? { target: id(5) } : T(v, 'ballot') && g.night === 1 ? { target: i === 1 ? id(0) : id(1) } : undefined);
  assert(has(g, 'sPowers', 1)); assert(!has(g, 'sSaw', 2));
  // Village Idiot: survives the vote, then has no vote and cannot be chosen again.
  g = await scripted(['wolf', 'idiot', V, V, V], (v, g, i) => { if (g.night === 2 && T(v, 'ballot')) assert(i !== 1 && !v.step.targets.includes(id(1))); return T(v, 'wolves') && g.night === 1 ? { target: id(4) } : T(v, 'ballot') && g.night === 1 ? { target: i === 1 ? id(0) : id(1) } : undefined; });
  assert(log(g, 'fool'));
  // Scapegoat: dies on a tie and picks tomorrow's voters.
  g = await scripted(['wolf', 'scapegoat', V, V, V, V, V], (v, g, i) => { if (g.night === 2 && T(v, 'ballot')) assert.equal(i, 3); return T(v, 'wolves') ? { target: g.night === 1 ? id(6) : id(5) } : T(v, 'ballot') && g.night === 1 ? { target: i % 2 ? id(2) : id(3) } : T(v, 'scapegoat') ? { targets: [id(3)] } : undefined; });
  assert(has(g, 'sGoat', 1)); assert(log(g, 'goatChose', 'P3'));
  // Raven: two votes against decide a vote. P0 has 2 real votes + 2, P2 has 2.
  g = await scripted(['wolf', 'raven', V, V, V], (v, g, i) => T(v, 'wolves') ? { target: id(4) } : T(v, 'raven') ? { target: id(0) } : T(v, 'ballot') ? { target: i >= 2 ? id(0) : id(2) } : undefined);
  assert.equal(g.winner.team, 'village'); assert.equal(g.night, 1);
  // Fox and Bear Tamer read their neighbours; the Big Bad Wolf takes a second victim.
  g = await scripted(['bigbad', 'bear', V, 'fox', V, V, V], (v, g) => T(v, 'fox') && g.night === 1 ? { target: id(3) } : g.night === 1 && T(v, 'wolves') ? { target: id(4) } : g.night === 1 && T(v, 'bigbad') ? { target: id(5) } : undefined);
  assert(has(g, 'sFox', 1, 'ضاعت')); assert(has(g, 'sDog', 1)); assert(log(g, 'manyDied', 'زوز'));
  // Two Sisters know each other; the White Werewolf kills the pack on night 2 and can win alone.
  g = await scripted(['wolf', 'white', 'sister', 'sister', V, V], (v, g, i) => { if (T(v, 'sister')) assert.equal(v.step.sister, id(i === 2 ? 3 : 2)); if (i === 0 && g.wolvesMet && g.phase !== 'over') assert.equal(v.players[1].role, 'wolf'); return T(v, 'white') ? { target: id(0) } : T(v, 'ballot') ? { target: i % 2 ? id(4) : id(5) } : T(v, 'wolves') ? { target: v.step.targets[0] } : undefined; });
  assert(has(g, 'sWhite', 2));
  // Hidden cards: deaths name no role, dead roles and the Big Bad Wolf are still called, and the dead see no cards.
  g = await scripted(['wolf', 'seer', 'bigbad', V, V, V, V, V], (v, g, i) => {
    if (g.night === 2 && !v.me.alive && v.phase !== 'over') assert(v.players.every(q => q.role === null || q.id === v.me.id || (isWolf(v.me.role) && isWolf(q.role))));
    return g.night > 1 ? undefined : T(v, 'wolves') ? { target: id(1) } : T(v, 'bigbad') ? { target: id(7) } : T(v, 'ballot') ? { target: i === 0 ? id(3) : id(0) } : undefined;
  }, false);
  const died = g.log.filter(l => l.tone === 'death').map(l => l.text).join(' ');
  assert(died.includes('P1') && !/الكارطة|الدڨّازة|ولد الحومة/.test(died), died);
  for (const t of ['seerWakes', 'bigbadWakes']) assert.equal(g.log.filter(l => l.k === t).length, g.night, t);
  // Suggested hands are legal and roughly fair at every size.
  for (let n = 4; n <= 24; n++) { const x = new Game('B', {}); x.configure({ size: n }); assert(Math.abs(x.balance()) <= 5, `unbalanced at ${n}: ${x.balance()}`); assert(x.buildDeck().deck.length === n); }
  // Every line works with a Latin name and never prints a hole.
  const { say, ROLES } = require('../lang'), me = { name: 'Sami' };
  for (const [k, f] of Object.entries(say)) for (let i = 0; i < 6; i++) {
    const list = ['goatChose', 'nFoxYes', 'nFoxNo', 'nGlimpse', 'tie'].includes(k), sec = ['sFox', 'sGlimpse'].includes(k);
    const t = f(...(list ? [[me, me], true] : sec ? [me, [me, me], true] : k === 'nDealt' || k === 'nSwapped' ? ['seer'] : ['nSaw', 'sThief'].includes(k) || k.startsWith('died') ? [me, 'seer'] : k === 'sSaw' ? [me, me, 'seer'] : ['manyDied', 'debate'].includes(k) ? [7] : k.startsWith('result') ? [me, 2] : [me, me, me])).text;
    assert(t && !/undefined|null|NaN|object|false|true/.test(t), k + ': ' + t);
  }
  assert.equal(Object.keys(ROLES).length, 18);
  console.log('Rule checks passed.');
}

async function sims() {
  for (let i = 0; i < N; i += 25) await Promise.all(Array.from({ length: Math.min(25, N - i) }, (_, k) => one(FROM + i + k)));
  console.log(`Games ${FROM}-${FROM + N - 1} passed.`, JSON.stringify({ wins, seen }));
}

function all() { // one process for the rules, three for random games
  const { spawn } = require('child_process');
  const runs = [['rules'], ['sims', 0, 100], ['sims', 100, 100], ['sims', 200, 100]];
  return Promise.all(runs.map(a => new Promise((ok, no) => spawn(process.execPath, [__filename, ...a], { stdio: 'inherit' }).on('exit', c => c ? no(Error(a.join(' ') + ' failed')) : ok()))));
}

({ rules, sims, all })[MODE]().then(() => process.exit(0), e => { console.error(e); process.exit(1); });
