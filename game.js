'use strict';
// The narrator. All secrets live here; view(p) decides what each player may know.
const crypto = require('crypto');

const ROLES = {
  villager: 'Villager', wolf: 'Werewolf', seer: 'Seer', witch: 'Witch', hunter: 'Hunter',
  cupid: 'Cupid', girl: 'Little Girl', thief: 'Thief',
};
const SPECIALS = ['seer', 'witch', 'hunter', 'cupid', 'girl', 'thief'];
const SPEED = { fast: 0.65, normal: 1, relaxed: 1.7 };
const MIN_PLAYERS = 4, MAX_PLAYERS = 24, FACES = 24;
const ABORT = Symbol('abort');

const rnd = n => crypto.randomInt(n);
const pick = a => a[rnd(a.length)];
const pickOr = a => a.length ? pick(a) : null;
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const aRole = r => `${/^[aeiou]/i.test(ROLES[r]) ? 'an' : 'a'} ${ROLES[r]}`;
const theRole = r => (r === 'villager' || r === 'wolf') ? aRole(r) : r === 'cupid' ? 'Cupid' : `the ${ROLES[r]}`;

function suggest(n) {
  return {
    wolves: n < 7 ? 1 : n < 12 ? 2 : n < 18 ? 3 : 4,
    seer: true, witch: n >= 6, hunter: n >= 7, cupid: n >= 8, girl: n >= 9, thief: false,
  };
}

class Game {
  constructor(code, { scale = 1, onChange = () => {} } = {}) {
    Object.assign(this, { code, scale, onChange, players: [], phase: 'lobby', ids: 0 });
    this.settings = { auto: true, captain: true, speed: 'normal', debate: 180, ...suggest(0) };
    this.chats = { village: [], wolves: [], ghosts: [] };
    this.reset();
  }

  reset() {
    Object.assign(this, {
      step: null, night: 0, log: [], chron: [], scene: 'lobby', captain: null, lovers: null, loversMet: false, wolvesMet: false,
      potions: { heal: true, poison: true }, tally: null, winner: null, deck: [], centre: [],
    });
    this.chats.wolves = []; this.chats.ghosts = [];
    this.players = this.players.filter(p => !p.left);
    for (const p of this.players) Object.assign(p, { role: null, alive: true, revealed: false, pending: false, shot: false, notes: [] });
    this.retune();
  }

  // ---------- players ----------
  get(id) { return this.players.find(p => p.id === id); }
  alive() { return this.players.filter(p => p.alive); }
  holders(role) { return this.alive().filter(p => p.role === role); }

  addPlayer(name, bot = false, face) {
    name = String(name || '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
    if (!name) throw Error('Enter a name first.');
    if (this.phase !== 'lobby') throw Error('That game has already started. Wait for the next one.');
    if (this.players.length >= MAX_PLAYERS) throw Error('That village is full.');
    if (this.players.some(p => p.name.toLowerCase() === name.toLowerCase())) throw Error('Someone in this village already has that name.');
    const p = { id: 'p' + (++this.ids), token: crypto.randomBytes(18).toString('base64url'), name, bot, connected: true, face: this.freeFace(face),
      left: false, role: null, alive: true, revealed: false, pending: false, shot: false, notes: [] };
    this.players.push(p);
    if (!this.host || !this.get(this.host)) this.host = p.id;
    this.retune(); this.push();
    return p;
  }

  removePlayer(id) {
    const p = this.get(id); if (!p) return;
    if (this.phase === 'lobby' || this.phase === 'over') this.players = this.players.filter(x => x !== p);
    else { p.left = true; p.connected = false; this.step?.recheck?.(); }
    if (this.host === id) this.passHost();
    this.retune(); this.push();
  }

  // Every player has a different portrait: the one they ask for if it is free, otherwise a random free one.
  freeFace(want) {
    const free = [...Array(FACES).keys()].filter(i => !this.players.some(p => p.face === i));
    return free.includes(want) ? want : pick(free);
  }
  setFace(p, face) {
    if (this.phase !== 'lobby' || p.face === face || !Number.isInteger(face) || face < 0 || face >= FACES) return;
    if (this.players.some(q => q.face === face)) throw Error('Someone already has that portrait.');
    p.face = face; this.push();
  }

  passHost() {
    const next = this.players.find(p => !p.bot && p.connected && p.id !== this.host);
    if (next) this.host = next.id;
  }

  retune() { if (this.phase === 'lobby' && this.settings.auto) Object.assign(this.settings, suggest(this.players.length)); }

  configure(s) {
    const t = this.settings;
    if (typeof s.auto === 'boolean') t.auto = s.auto;
    for (const k of SPECIALS) if (typeof s[k] === 'boolean') { t[k] = s[k]; t.auto = false; }
    if (Number.isInteger(s.wolves)) { t.wolves = Math.max(1, Math.min(6, s.wolves)); t.auto = false; }
    if (typeof s.captain === 'boolean') t.captain = s.captain;
    if (Object.hasOwn(SPEED, s.speed)) t.speed = s.speed;
    if ([60, 120, 180, 300, 480].includes(s.debate)) t.debate = s.debate;
    this.retune(); this.push();
  }

  buildDeck() {
    const s = this.settings, n = this.players.length;
    const deck = [...Array(s.wolves).fill('wolf'), ...SPECIALS.filter(k => s[k])];
    const size = n + (s.thief ? 2 : 0);
    return { deck: [...deck, ...Array(Math.max(0, size - deck.length)).fill('villager')], size };
  }

  problem() {
    const n = this.players.length, { deck, size } = this.buildDeck();
    if (n < MIN_PLAYERS) return `You need at least ${MIN_PLAYERS} players. The board game recommends 8 or more.`;
    if (deck.length > size) return 'There are more special cards than players. Remove a role or a werewolf.';
    if (this.settings.wolves * 2 >= n) return 'Too many werewolves for this village.';
    return null;
  }

  // ---------- plumbing ----------
  push() { this.onChange(this); }

  say(text, tone = 'info') { this.log.push({ id: ++this.ids, text, tone }); this.push(); }
  secret(text) { this.chron.push({ night: this.night, day: this.phase === 'day', text }); }
  note(p, text) { p.notes.push({ night: this.night, text }); }

  // Ask some players for something. Resolves with what the handler returns, or null when time runs out.
  ask({ type, secs, actors = [], data = () => ({}), pub, handler, recheck, hidden = false, fixed = false }) {
    return new Promise((resolve, reject) => {
      const ms = secs * 1000 * this.scale * (fixed ? 1 : SPEED[this.settings.speed]);
      const st = this.step = { id: ++this.ids, type, actors: actors.map(p => p.id), data, pub, hidden, handler };
      const close = fn => v => { if (st.done) return; st.done = true; clearTimeout(st.timer); this.step = null; fn(v); };
      st.finish = close(resolve); st.abort = close(() => reject(ABORT));
      st.recheck = recheck && (() => { const v = recheck(); if (v !== undefined) st.finish(v); });
      st.arm = left => { clearTimeout(st.timer); st.ends = Date.now() + left; st.total = left; st.timer = setTimeout(() => st.finish(null), left); };
      st.arm(ms);
      this.push();
    });
  }
  wait(secs) { return this.ask({ type: 'pause', secs, hidden: true, fixed: true }); }
  async tell(text, tone) { this.say(text, tone); await this.wait(Math.max(3, text.length / 14)); }

  // Wake one role. If nobody holds the card (it is in the centre, or the player left) pretend, so nothing leaks.
  async wake(role, opts) {
    const p = this.holders(role).find(x => !x.left);
    if (!p || opts.skip) { await this.wait(6 + rnd(7)); return null; }
    return { p, v: await this.ask({ ...opts, hidden: true, actors: [p], data: () => opts.data?.(p) || {}, handler: m => opts.handler(m, p) }) };
  }

  // Is this card possibly still in play, as far as the village knows?
  called(role) { return this.deck.filter(r => r === role).length > this.players.filter(p => p.revealed && p.role === role).length; }

  act(p, m) {
    const st = this.step;
    if (!st || st.id !== m.step || !st.actors.includes(p.id) || !st.handler) return;
    const v = st.handler(m, p);
    if (v !== undefined) st.finish(v); else this.push();
  }

  chat(p, text) {
    text = String(text || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 300);
    if (!text) return;
    const ch = this.channel(p); if (!ch) return;
    const now = Date.now(); if (now - (p.lastChat || 0) < 400) return; p.lastChat = now;
    this.chats[ch].push({ id: ++this.ids, from: p.id, name: p.name, text, night: this.night });
    if (this.chats[ch].length > 150) this.chats[ch].shift();
    this.push();
  }
  channel(p) {
    if (this.phase === 'lobby' || this.phase === 'over') return 'village';
    if (p.revealed) return p.pending ? null : 'ghosts';
    if (this.phase === 'day') return 'village';
    return this.scene === 'wolves' && p.role === 'wolf' ? 'wolves' : null;
  }

  // ---------- the game ----------
  start() {
    if (this.phase !== 'lobby') return;
    const bad = this.problem(); if (bad) throw Error(bad);
    this.reset();
    this.deck = this.buildDeck().deck;
    const n = this.players.length;
    let cards;
    do cards = shuffle(this.deck); while (!cards.slice(0, n).includes('wolf'));
    this.players.forEach((p, i) => { p.role = cards[i]; this.note(p, `You were dealt ${theRole(cards[i])}.`); });
    this.centre = cards.slice(n);
    this.phase = 'night'; this.scene = 'deal';
    this.running = this.run().catch(e => { if (e !== ABORT) { console.error(e); this.say('Something went wrong in the village. The host can return to the lobby.'); } });
  }

  toLobby() { this.step?.abort(); this.phase = 'lobby'; this.reset(); this.push(); }

  async run() {
    const ready = new Set();
    const all = () => this.players.every(p => p.left || ready.has(p.id)) ? true : undefined;
    this.say('The cards are dealt. Look at yours in secret, and tell no one what you are.', 'night');
    await this.ask({ type: 'deal', secs: 30, actors: this.players, data: p => ({ ready: ready.has(p.id) }), recheck: all,
      handler: (m, p) => { ready.add(p.id); return all(); } });
    for (;;) {
      if (await this.nightfall()) return;
      if (await this.day()) return;
    }
  }

  async nightfall() {
    this.night++; this.phase = 'night'; this.scene = 'night'; this.tally = null;
    await this.tell(pick([
      'Night falls on the village. Everyone, close your eyes.',
      'The last candle goes out. The village sleeps.',
      'The moon climbs over the rooftops. Everyone falls asleep.']), 'night');
    if (this.night === 1) {
      if (this.called('thief')) await this.thief();
      if (this.called('cupid')) { await this.cupid(); await this.meetLovers(); }
    }
    if (this.called('seer')) await this.seer();
    const victim = await this.wolves();
    let healed = false, poisoned = null;
    if (this.called('witch')) ({ healed, poisoned } = await this.witch(victim));

    this.phase = 'day'; this.scene = 'dawn';
    const dead = new Set(); if (victim && !healed) dead.add(victim); if (poisoned) dead.add(poisoned);
    await this.tell('The sun rises. The village wakes up…', 'day');
    if (!dead.size) await this.tell(pick(['Everyone opens their shutters. Nobody died last night!', 'A miracle: every single villager is alive this morning.']), 'day');
    else {
      if (dead.size > 1) await this.tell(`A terrible night. ${dead.size} people did not wake up.`, 'death');
      await this.kill(shuffle([...dead]), 'night');
    }
    return this.settle();
  }

  async thief() {
    this.scene = 'thief';
    await this.tell('The Thief wakes up and looks at the two cards left in the centre.', 'night');
    const [a, b] = this.centre, must = a === 'wolf' && b === 'wolf';
    const r = await this.wake('thief', { type: 'thief', secs: 35, data: () => ({ cards: this.centre, must }),
      handler: m => m.card === 0 || m.card === 1 ? m.card : (m.card === -1 && !must ? -1 : undefined) });
    const p = r?.p || this.holders('thief')[0];
    if (p) {
      const i = r?.v ?? (must ? 0 : -1);
      if (i >= 0) {
        p.role = this.centre[i]; this.centre[i] = 'thief';
        this.note(p, `You swapped your card. You are now ${theRole(p.role)}.`);
        this.secret(`${p.name}, the Thief, took ${theRole(p.role)} from the centre.`);
      } else this.secret(`${p.name}, the Thief, left the centre cards alone.`);
    }
    this.say('The Thief goes back to sleep.', 'night');
    await this.wait(2);
  }

  async cupid() {
    this.scene = 'cupid';
    await this.tell('Cupid wakes up and chooses two players who will fall in love.', 'night');
    const r = await this.wake('cupid', { type: 'cupid', secs: 45, data: () => ({ targets: this.alive().map(p => p.id), count: 2 }),
      handler: m => { const t = [...new Set(Array.isArray(m.targets) ? m.targets : [])].filter(id => this.get(id)?.alive); return t.length === 2 ? t : undefined; } });
    const p = r?.p || this.holders('cupid')[0];
    if (p) {
      this.lovers = r?.v || shuffle(this.alive()).slice(0, 2).map(x => x.id);
      const [a, b] = this.lovers.map(id => this.get(id));
      this.note(p, `Your arrows struck ${a.name} and ${b.name}.`);
      this.note(a, `You are in love with ${b.name}.`); this.note(b, `You are in love with ${a.name}.`);
      this.secret(`${p.name}, as Cupid, made ${a.name} and ${b.name} fall in love.`);
    }
  }

  async meetLovers() {
    this.scene = 'lovers';
    this.say('Cupid goes back to sleep. The two lovers wake up and find each other.', 'night');
    const ls = (this.lovers || []).map(id => this.get(id)), ok = new Set();
    if (!ls.length) return void await this.wait(8);
    const all = () => ls.every(p => p.left || ok.has(p.id)) ? true : undefined;
    this.loversMet = true;
    await this.ask({ type: 'lovers', secs: 15, hidden: true, actors: ls, data: p => ({ lover: this.loverOf(p).id, ready: ok.has(p.id) }), recheck: all,
      handler: (m, p) => { ok.add(p.id); return all(); } });
    await this.wait(2);
  }
  loverOf(p) { return this.lovers?.includes(p.id) ? this.get(this.lovers.find(id => id !== p.id)) : null; }

  async seer() {
    this.scene = 'seer';
    await this.tell('The Seer wakes up and chooses a player whose true card will be revealed.', 'night');
    const r = await this.wake('seer', { type: 'seer', secs: 45, data: p => ({ targets: this.alive().filter(x => x !== p).map(x => x.id), count: 1 }),
      handler: (m, p) => { const t = this.get(m.target); return t?.alive && t !== p ? t : undefined; } });
    if (r?.v) {
      const t = r.v;
      this.note(r.p, `${t.name} is ${theRole(t.role)}.`);
      this.secret(`${r.p.name}, the Seer, looked at ${t.name}: ${ROLES[t.role]}.`);
      await this.ask({ type: 'seen', secs: 12, hidden: true, actors: [r.p], data: () => ({ target: t.id, role: t.role }), handler: () => true });
    }
    this.say('The Seer goes back to sleep.', 'night');
    await this.wait(2);
  }

  async wolves() {
    this.scene = 'wolves'; this.wolvesMet = true;
    this.say('The Werewolves wake up, recognise each other, and choose a victim.', 'night');
    const pack = this.holders('wolf'), girl = this.holders('girl')[0], picks = {}, S = this.scale * 1000;
    const g = this.peek = { open: false, cool: 0, glimpse: null, look: 0, lookCool: 0 };
    const targets = w => this.alive().filter(p => p.role !== 'wolf' && p !== this.loverOf(w)).map(p => p.id);
    const agreed = () => {
      const need = pack.filter(w => !w.left), got = need.map(w => picks[w.id]);
      return need.length && got.every(x => x && x === got[0]) ? { target: got[0] } : undefined;
    };
    const caught = () => {
      clearTimeout(g.timer); g.open = false;
      this.note(girl, 'The Werewolves caught you spying.');
      for (const w of pack) this.note(w, `You caught ${girl.name}, the Little Girl, spying. The pack turned on them.`);
      this.secret(`The Werewolves caught ${girl.name}, the Little Girl, spying on them.`);
      return { target: girl.id, caught: true };
    };
    const shut = () => { clearTimeout(g.timer); g.open = false; g.cool = Date.now() + 5 * S; };
    let r = await this.ask({
      type: 'wolves', secs: 90, hidden: true, actors: girl ? [...pack, girl] : pack, recheck: agreed,
      data: p => p.role === 'girl'
        ? { type: 'girl', open: g.open, cool: g.cool, glimpse: g.glimpse,
            heard: g.open ? this.chats.wolves.filter(c => c.night === this.night).map(c => c.text).slice(-6) : [],
            eyeing: g.open ? [...new Set(Object.values(picks))] : [] }
        : { targets: targets(p), count: 1, picks: { ...picks }, spy: this.called('girl'), look: g.look, lookCool: g.lookCool },
      handler: (m, p) => {
        const now = Date.now();
        if (p.role === 'girl') {
          if (m.peek && !g.open && now >= g.cool) {
            g.open = true;
            if (now < g.look) return caught();
            const mine = this.step;
            g.timer = setTimeout(() => {
              if (this.step !== mine || !g.open) return;
              shut();
              if (!g.glimpse) {
                const w = pick(pack), other = pickOr(this.alive().filter(x => x.role !== 'wolf' && x !== girl));
                g.glimpse = other ? shuffle([w.id, other.id]) : [w.id];
                this.note(girl, `You saw a shape in the moonlight: ${g.glimpse.map(id => this.get(id).name).join(' or ')} is a Werewolf.`);
                this.secret(`${girl.name}, the Little Girl, peeked and glimpsed ${g.glimpse.map(id => this.get(id).name).join(' or ')}.`);
              }
              this.push();
            }, 4 * S);
          } else if (m.peek === false && g.open) shut();
          return;
        }
        if (m.look) {
          if (now < g.lookCool) return;
          g.look = now + 2 * S; g.lookCool = now + 12 * S;
          return g.open ? caught() : undefined;
        }
        if (targets(p).includes(m.target)) { picks[p.id] = m.target; return agreed(); }
      },
    });
    clearTimeout(g.timer); g.open = false;
    if (!r) { // out of time: absent wolves don't veto, but a real disagreement means no victim
      const got = [...new Set(Object.values(picks))];
      if (got.length === 1) r = { target: got[0] };
    }
    const victim = r ? this.get(r.target) : null;
    this.secret(victim ? `The Werewolves attacked ${victim.name}.` : 'The Werewolves could not agree on a victim.');
    this.say('The Werewolves, their hunger settled, go back to sleep.', 'night');
    await this.wait(3);
    return victim;
  }

  async witch(victim) {
    this.scene = 'witch';
    await this.tell('The Witch wakes up. Will she use her healing potion, or her poison?', 'night');
    const pot = this.potions;
    const r = await this.wake('witch', { type: 'witch', secs: 45, skip: !pot.heal && !pot.poison,
      data: p => ({ victim: pot.heal && victim ? victim.id : null, quiet: !victim, heal: pot.heal, poison: pot.poison,
        targets: pot.poison ? this.alive().filter(x => x !== p).map(x => x.id) : [], count: 1 }),
      handler: (m, p) => {
        const t = m.poison ? this.get(m.poison) : null;
        if (t && (!pot.poison || !t.alive || t === p)) return;
        return { heal: !!m.heal && pot.heal && !!victim, poison: t };
      } });
    const out = { healed: false, poisoned: null };
    if (r?.v?.heal) { pot.heal = false; out.healed = true; this.note(r.p, `You healed ${victim.name}.`); this.secret(`${r.p.name}, the Witch, healed ${victim.name}.`); }
    if (r?.v?.poison) { pot.poison = false; out.poisoned = r.v.poison; this.note(r.p, `You poisoned ${out.poisoned.name}.`); this.secret(`${r.p.name}, the Witch, poisoned ${out.poisoned.name}.`); }
    this.say('The Witch goes back to sleep.', 'night');
    await this.wait(2);
    return out;
  }

  async kill(list, cause) {
    for (const p of list) { p.alive = false; p.pending = true; }
    for (const p of list) {
      p.revealed = true;
      const R = theRole(p.role);
      await this.tell({
        night: () => pick([`${p.name} was found dead this morning. They were ${R}.`, `${p.name}'s door hangs off its hinges. ${p.name} is dead. They were ${R}.`, `${p.name} will never wake again. Their card is turned over: ${ROLES[p.role]}.`]),
        vote: () => `The village has decided. ${p.name} is eliminated. They were ${R}.`,
        shot: () => `The Hunter's last bullet strikes ${p.name}, who dies on the spot. They were ${R}.`,
        grief: () => `${p.name} was in love, and cannot live alone. ${p.name} dies of a broken heart. They were ${R}.`,
      }[cause](), 'death');
    }
    for (const p of list) { const l = this.loverOf(p); if (l?.alive) { this.secret(`${l.name} died of grief for ${p.name}.`); await this.kill([l], 'grief'); } }
  }

  // Last words: the Hunter's shot, then victory, then the Captain's successor.
  async settle() {
    let h;
    while ((h = this.players.find(p => p.role === 'hunter' && p.pending && !p.shot))) {
      h.shot = true; this.scene = 'hunter';
      const targets = this.alive().filter(p => p !== this.loverOf(h)).map(p => p.id);
      if (!targets.length) break;
      await this.tell(`${h.name} was the Hunter, and raises their rifle with their last breath. Who will die with them?`, 'death');
      const t = h.left ? null : await this.ask({ type: 'hunter', secs: 35, actors: [h], pub: () => ({ waiting: h.id }), data: () => ({ targets, count: 1 }),
        handler: m => targets.includes(m.target) ? this.get(m.target) : undefined });
      if (t) { this.secret(`${h.name}, the Hunter, shot ${t.name}.`); await this.kill([t], 'shot'); }
      else await this.tell('The Hunter falls before pulling the trigger.', 'death');
    }
    if (this.checkWin()) return true;
    const c = this.captain && this.get(this.captain);
    if (c && !c.alive) {
      this.scene = 'captain';
      await this.tell(`${c.name} was the Captain, and must name a successor before leaving.`, 'day');
      const targets = this.alive().map(p => p.id);
      const id = c.left ? null : await this.ask({ type: 'successor', secs: 35, actors: [c], pub: () => ({ waiting: c.id }), data: () => ({ targets, count: 1 }),
        handler: m => targets.includes(m.target) ? m.target : undefined });
      this.captain = id || pick(targets);
      await this.tell(`${this.get(this.captain).name} is the new Captain. Their vote counts double.`, 'day');
    }
    for (const p of this.players) p.pending = false;
    return false;
  }

  checkWin() {
    const a = this.alive(), w = a.filter(p => p.role === 'wolf').length;
    const mixed = a.length === 2 && this.lovers && a.every(p => this.lovers.includes(p.id)) && w === 1;
    let team, text;
    if (!a.length) { team = 'nobody'; text = 'The village is silent. Everyone is dead, and nobody wins.'; }
    else if (mixed) { team = 'lovers'; text = `Only ${a[0].name} and ${a[1].name} remain, a Werewolf and a human in love. The Lovers win!`; }
    else if (!w) { team = 'village'; text = 'The last Werewolf is dead. The Village wins!'; }
    else if (w === a.length) { team = 'wolves'; text = 'There is no one left to eat. The Werewolves win!'; }
    else return false;
    this.winner = { team, ids: this.players.filter(p => team === 'lovers' ? this.lovers.includes(p.id) : team === 'wolves' ? p.role === 'wolf' : team === 'village' && p.role !== 'wolf').map(p => p.id) };
    this.phase = 'over'; this.scene = 'over';
    for (const p of this.players) { p.revealed = p.revealed || !p.alive; p.pending = false; }
    this.say(text, 'end');
    return true;
  }

  async day() {
    this.tally = null;
    if (this.settings.captain && !this.captain && this.night === 1) {
      this.scene = 'captain';
      await this.tell('The village needs a Captain, whose vote counts double. Vote for the player you trust.', 'day');
      const id = await this.ballot('captain', this.alive().map(p => p.id));
      this.captain = id || pick(this.tied || this.alive().map(p => p.id));
      this.secret(`${this.get(this.captain).name} became Captain.`);
      await this.tell(`${this.get(this.captain).name} is elected Captain!`, 'day');
      this.tally = null;
    }
    this.scene = 'debate';
    this.say(`${this.alive().length} players are left. Talk it over: who among you is a Werewolf?`, 'day');
    const ready = new Set(), all = () => this.alive().every(p => p.left || ready.has(p.id)) ? true : undefined;
    await this.ask({ type: 'debate', secs: this.settings.debate, fixed: true, actors: this.alive(), recheck: all,
      pub: () => ({ ready: [...ready] }), handler: (m, p) => { ready.has(p.id) ? ready.delete(p.id) : ready.add(p.id); return all(); } });
    this.scene = 'vote';
    await this.tell('The debate is over. Vote for the player you want to eliminate.', 'day');
    const id = await this.ballot('lynch', this.alive().map(p => p.id));
    if (!id) { this.secret('The village eliminated nobody.'); await this.tell('The village cannot decide. Nobody is eliminated today.', 'day'); }
    else { this.secret(`The village eliminated ${this.get(id).name}.`); await this.kill([this.get(id)], 'vote'); }
    return this.settle();
  }

  // Secret simultaneous vote. A tie gives one second round between the tied players.
  async ballot(kind, candidates) {
    for (let round = 1; round <= 2; round++) {
      const votes = {}, voters = this.alive();
      const can = p => candidates.filter(id => kind === 'captain' || (id !== p.id && id !== this.loverOf(p)?.id));
      const all = () => voters.every(p => p.left || votes[p.id] || !can(p).length) ? true : undefined;
      this.tally = null;
      await this.ask({ type: 'ballot', secs: 60, actors: voters, recheck: all, pub: () => ({ kind, voted: Object.keys(votes) }),
        data: p => ({ targets: can(p), count: 1, chose: votes[p.id] || null, round }),
        handler: (m, p) => { if (can(p).includes(m.target)) { votes[p.id] = m.target; return all(); } } });
      const score = {};
      for (const [v, t] of Object.entries(votes)) score[t] = (score[t] || 0) + (kind === 'lynch' && v === this.captain ? 2 : 1);
      this.tally = { kind, votes, score };
      const max = Math.max(0, ...Object.values(score)), top = Object.keys(score).filter(id => score[id] === max);
      const names = top.map(id => this.get(id).name);
      this.tied = top.length ? top : null;
      if (!top.length) { await this.tell('Nobody voted.', 'day'); return null; }
      if (top.length === 1) {
        await this.tell(kind === 'lynch' ? `The votes are in. With ${max} ${max > 1 ? 'votes' : 'vote'}, ${names[0]} is going to die.` : `The votes are in: ${max} for ${names[0]}.`, 'day');
        return top[0];
      }
      await this.tell(`It's a tie between ${names.slice(0, -1).join(', ')} and ${names.at(-1)}.${round === 1 ? ' Vote again, only between them.' : ''}`, 'day');
      candidates = top;
    }
    return null;
  }

  // Host controls during the debate.
  hostSkip() { if (this.step?.type === 'debate') this.step.finish(null); }
  hostExtend() { const s = this.step; if (s?.type === 'debate') { s.arm(Math.min(900e3 * this.scale, s.ends - Date.now() + 60e3 * this.scale)); this.push(); } }

  // ---------- what one player is allowed to know ----------
  view(p) {
    const over = this.phase === 'over', ghost = p.revealed && !p.pending, st = this.step, lover = this.loversMet && this.lovers ? this.loverOf(p) : null;
    const seesRole = q => q === p || over || q.revealed || ghost || (p.role === 'wolf' && q.role === 'wolf' && this.wolvesMet);
    let step = null;
    if (st && st.type !== 'pause') {
      const mine = st.actors.includes(p.id);
      if (mine) step = { id: st.id, type: st.type, ends: st.ends, total: st.total, mine, ...(st.pub?.() || {}), ...st.data(p) };
      else if (!st.hidden) step = { id: st.id, type: st.type, ends: st.ends, total: st.total, mine, ...(st.pub?.() || {}) };
    }
    const lobby = this.phase === 'lobby';
    return {
      t: 'state', now: Date.now(), code: this.code, phase: this.phase, scene: this.scene, night: this.night, host: this.host, captain: this.captain,
      me: { id: p.id, name: p.name, role: p.role, alive: !p.revealed, ghost, lover: lover?.id || null, notes: p.notes, channel: this.channel(p),
        potions: p.role === 'witch' ? this.potions : null },
      players: this.players.map(q => ({ id: q.id, name: q.name, face: q.face, bot: q.bot, connected: q.connected, left: q.left, alive: !q.revealed,
        role: q.role && seesRole(q) ? q.role : null, inLove: !!((over || ghost) && this.lovers?.includes(q.id)) })),
      settings: this.settings, problem: lobby ? this.problem() : null,
      deck: (lobby ? this.buildDeck().deck : this.deck).reduce((o, r) => (o[r] = (o[r] || 0) + 1, o), {}),
      step, log: this.log.slice(-60), tally: this.tally, winner: this.winner, chron: over ? this.chron : null,
      chats: { village: this.chats.village, wolves: (p.role === 'wolf' && this.wolvesMet) || over ? this.chats.wolves : [], ghosts: ghost || over ? this.chats.ghosts : [] },
    };
  }
}

module.exports = { Game, ROLES, MIN_PLAYERS };
