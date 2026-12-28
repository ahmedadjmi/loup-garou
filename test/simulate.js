'use strict';
// Plays many full games with bots, checking the rules and that no secret leaks into a player's view.
const assert = require('assert');
const { Game } = require('../game'), { decide } = require('../bots');
const [MODE = 'all', FROM = 0, N = 100] = process.argv.slice(2).map((x, i) => i ? +x : x), wins = {}, seen = {};

function leakCheck(g) {
  for (const p of g.players) {
    const v = g.view(p);
    if (g.phase === 'over' || g.phase === 'lobby') continue;
    assert(!v.chron, 'chronicle leaked');
    const ghost = p.revealed && !p.pending;
    for (const q of v.players) {
      const real = g.get(q.id);
      if (q.role && q.id !== p.id && !ghost && !real.revealed) assert(p.role === 'wolf' && real.role === 'wolf' && g.wolvesMet, 'role leaked');
      if (q.inLove) assert(ghost, 'lovers leaked');
    }
    if (v.me.lover) assert(g.lovers.includes(p.id));
    if (p.role !== 'wolf') assert(!v.chats.wolves.length, 'wolf chat leaked');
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
  const a = g.alive(), w = a.filter(p => p.role === 'wolf');
  assert(g.ballots > 0 || g.night === 1, 'no votes were cast');
  const t = g.winner.team; wins[t] = (wins[t] || 0) + 1;
  if (t === 'village') assert(!w.length); if (t === 'wolves') assert.equal(w.length, a.length);
  if (t === 'lovers') { assert.equal(a.length, 2); assert.equal(w.length, 1); }
  if (g.lovers) assert.equal(g.get(g.lovers[0]).alive, g.get(g.lovers[1]).alive, 'a lover survived the other');
  for (const c of g.chron) for (const k of ['healed', 'poisoned', 'shot', 'grief', 'caught', 'glimpsed', 'from the centre', 'fall in love', 'could not agree', 'nobody']) if (c.text.includes(k)) seen[k] = (seen[k] || 0) + 1;
  assert(g.chron.filter(c => c.text.includes('healed')).length <= 1); assert(g.chron.filter(c => c.text.includes('poisoned')).length <= 1);
}

// Hand-played rule checks: drive a fixed set-up with scripted choices.
async function scripted(roles, script) {
  const g = new Game('S', { scale: 0.0004 });
  roles.forEach((r, i) => g.addPlayer('P' + i, true));
  g.settings.captain = false; g.settings.auto = false;
  let first = true, q = false;
  g.onChange = () => {
    if (first && g.scene === 'deal') { first = false; g.deck = roles; g.players.forEach((p, i) => p.role = roles[i]); }
    if (q) return; q = true;
    setImmediate(() => { q = false; for (const p of g.players) { const v = g.view(p); if (!v.step?.mine) continue; const s = script(v, g, +p.name.slice(1)); const m = s === undefined ? decide(v) : s && { step: v.step.id, ...s }; if (m) g.act(p, m); } });
  };
  Object.assign(g.settings, { wolves: 1, seer: false, witch: false, hunter: false, cupid: false, girl: false, thief: false });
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
  g = await scripted(['wolf', 'witch', V, V], v => v.step.type === 'wolves' ? { target: id(2) } : v.step.type === 'witch' ? (assert.equal(v.step.victim, id(2)), { heal: true, poison: id(0) }) : undefined);
  assert.equal(g.winner.team, 'village'); assert.equal(g.alive().length, 3);
  // Wolves who disagree kill nobody.
  let voted = 0;
  g = await scripted(['wolf', 'wolf', V, V, V], (v, g, i) => v.step.type === 'wolves' && g.night === 1 ? { target: id(2 + i) } : undefined);
  assert(g.chron.some(c => c.night === 1 && c.text.includes('could not agree')));
  // A spying Little Girl who is noticed becomes the victim.
  g = await scripted(['wolf', 'girl', V, V], (v, g) => v.step.type === 'girl' ? (v.step.open ? null : { peek: true }) : v.step.type === 'wolves' && g.night === 1 ? { look: true } : undefined);
  assert(g.chron.some(c => c.text.includes('caught')));
  // Two tied votes: nobody dies.
  g = await scripted(['wolf', V, V, V, V], (v, g, i) => v.step.type === 'wolves' && g.night === 1 ? { target: id(4) } : v.step.type === 'ballot' && g.night === 1 ? { target: i < 2 ? id(2) : id(1) } : undefined);
  assert(g.chron.some(c => c.night === 1 && c.text.includes('eliminated nobody')) && g.log.some(l => /tie between (P1 and P2|P2 and P1)\. Vote again/.test(l.text)));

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
