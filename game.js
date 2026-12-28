'use strict';
// The narrator. All secrets live here; view(p) decides what each player may know.
const crypto = require('crypto');

const { ROLES, say, ERR } = require('./lang');
const SPECIALS = Object.keys(ROLES).filter(r => r !== 'villager' && r !== 'wolf');
const COPIES = { sister: 2 };
const isWolf = p => ['wolf', 'bigbad', 'white'].includes(typeof p === 'string' ? p : p.role);
// Powers the village loses when it kills its own Elder.
const VILLAGE_POWERS = ['seer', 'witch', 'hunter', 'girl', 'guard', 'idiot', 'scapegoat', 'fox', 'bear', 'raven'];
// Rough strength of each card: positive helps the village, negative helps the wolves (or a lone winner).
const WEIGHT = { villager: 1, wolf: -6, seer: 7, witch: 4, hunter: 3, cupid: -3, girl: 1, thief: 0, guard: 3, elder: 3, idiot: 2, scapegoat: 1, sister: 2, fox: 4, bear: 4, raven: 2, bigbad: -9, white: -7 };
const SPEED = { fast: 0.65, normal: 1, relaxed: 1.7 };
const MIN_PLAYERS = 4, MAX_PLAYERS = 24, FACES = 24;
const ABORT = Symbol('abort');

const rnd = n => crypto.randomInt(n);
const pick = a => a[rnd(a.length)];
const pickOr = a => a.length ? pick(a) : null;
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function suggest(n) {
  return {
    wolves: n < 7 ? 1 : n < 11 ? 2 : n < 15 ? 3 : n < 17 ? 2 : n < 19 ? 3 : n < 23 ? 4 : 5, // from 15 on, the Big Bad Wolf joins them
    seer: true, witch: n >= 7, hunter: n >= 7, cupid: n >= 8, girl: n >= 9, thief: false,
    guard: n >= 10, elder: n >= 11, idiot: n >= 13, raven: n >= 15, bigbad: n >= 15, bear: n >= 17, fox: n >= 19, scapegoat: n >= 20, sister: n >= 23, white: false,
  };
}

class Game {
  constructor(code, { scale = 1, onChange = () => {} } = {}) {
    Object.assign(this, { code, scale, onChange, players: [], phase: 'lobby', ids: 0 });
    this.settings = { auto: true, captain: true, reveal: true, speed: 'normal', debate: 180, size: 8, ...suggest(8) };
    this.chats = { village: [], wolves: [], ghosts: [] };
    this.reset();
  }

  reset() {
    Object.assign(this, {
      step: null, night: 0, log: [], chron: [], scene: 'lobby', captain: null, lovers: null, loversMet: false, wolvesMet: false,
      potions: { heal: true, poison: true }, tally: null, winner: null, deck: [], centre: [],
      powerless: false, sistersMet: false, foxOut: false, guarded: null, elderLives: 1, mark: null, electors: null, calm: 0,
    });
    this.chats.wolves = []; this.chats.ghosts = [];
    this.players = this.players.filter(p => !p.left);
    for (const p of this.players) Object.assign(p, { role: null, alive: true, revealed: false, pending: false, shot: false, known: false, silent: false, notes: [] });
    this.retune();
  }

  // ---------- players ----------
  get(id) { return this.players.find(p => p.id === id); }
  alive() { return this.players.filter(p => p.alive); }
  holders(role) { return this.alive().filter(p => p.role === role); }

  addPlayer(name, bot = false, face) {
    name = String(name || '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
    if (!name) throw Error(ERR.name);
    if (this.phase !== 'lobby') throw Error(ERR.started);
    if (this.players.length >= MAX_PLAYERS) throw Error(ERR.full);
    if (this.players.some(p => p.name.toLowerCase() === name.toLowerCase())) throw Error(ERR.taken);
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
    if (this.players.some(q => q.face === face)) throw Error(ERR.face);
    p.face = face; this.push();
  }

  passHost() {
    const next = this.players.find(p => !p.bot && p.connected && p.id !== this.host);
    if (next) this.host = next.id;
  }

  retune() {
    if (this.phase !== 'lobby') return;
    const s = this.settings; s.size = Math.max(s.size, this.players.length);
    if (s.auto) Object.assign(s, suggest(s.size));
  }

  configure(s) {
    const t = this.settings;
    if (typeof s.auto === 'boolean') t.auto = s.auto;
    for (const k of SPECIALS) if (typeof s[k] === 'boolean') { t[k] = s[k]; t.auto = false; }
    if (Number.isInteger(s.wolves)) { t.wolves = Math.max(1, Math.min(6, s.wolves)); t.auto = false; }
    if (Number.isInteger(s.size)) t.size = Math.max(MIN_PLAYERS, this.players.length, Math.min(MAX_PLAYERS, s.size));
    for (const k of ['captain', 'reveal']) if (typeof s[k] === 'boolean') t[k] = s[k];
    if (Object.hasOwn(SPEED, s.speed)) t.speed = s.speed;
    if ([60, 120, 180, 300, 480].includes(s.debate)) t.debate = s.debate;
    this.retune(); this.push();
  }

  buildDeck() {
    const s = this.settings, n = s.size;
    const deck = [...Array(s.wolves).fill('wolf'), ...SPECIALS.filter(k => s[k]).flatMap(k => Array(COPIES[k] || 1).fill(k))];
    const size = n + (s.thief ? 2 : 0);
    return { deck: [...deck, ...Array(Math.max(0, size - deck.length)).fill('villager')], size };
  }

  problem() {
    const n = this.settings.size, { deck, size } = this.buildDeck(), missing = n - this.players.length;
    if (deck.length > size) return ERR.cards(deck.length - (size - n), n);
    if (deck.filter(isWolf).length * 2 >= n) return ERR.wolves;
    if (missing > 0) return ERR.missing(missing);
    return null;
  }

  balance() { return this.buildDeck().deck.reduce((n, r) => n + WEIGHT[r], 0) - (this.settings.thief ? 2 : 0); }

  // Seats go round in the order players are listed; the dead leave the circle.
  neighbours(p) {
    const a = this.alive(), i = a.indexOf(p);
    return [...new Set([a[(i + a.length - 1) % a.length], a[(i + 1) % a.length]])].filter(q => q !== p);
  }

  // ---------- plumbing ----------
  push() { this.onChange(this); }

  // Messages come from lang.js as { k: key, text }.
  say(m, tone = 'info') {
    this.spoken = Math.max(Date.now(), this.spoken || 0) + m.secs * 1000 * this.scale; // when the narrator finishes this line
    this.log.push({ id: ++this.ids, ...m, tone }); this.push();
  }
  // Seconds until the narrator has finished everything said so far.
  talk() { return Math.max(0, (this.spoken || 0) - Date.now()) / 1000 / (this.scale || 1); }
  secret(m) { this.chron.push({ night: this.night, ...m }); }
  note(p, m) { p.notes.push({ night: this.night, ...m }); }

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
  async tell(m, tone) { const left = this.talk(); if (left) await this.wait(left);
    this.say(m, tone); await this.wait(Math.max(3, m.secs + .4)); }

  // Wake one role. If nobody holds the card (it is in the centre, or the player left) pretend, so nothing leaks.
  async wake(role, opts) {
    const p = this.holders(role).find(x => !x.left);
    if (!p || opts.skip) { await this.wait(6 + rnd(7)); return null; }
    return { p, v: await this.ask({ ...opts, hidden: true, actors: [p], data: () => opts.data?.(p) || {}, handler: m => opts.handler(m, p) }) };
  }

  // Is this card possibly still in play, as far as the village knows? When the cards of the dead stay hidden,
  // dead roles are still called every night, because silence would reveal that they died.
  called(role) { return !(this.powerless && VILLAGE_POWERS.includes(role)) && this.deck.filter(r => r === role).length > this.players.filter(p => this.settings.reveal && p.revealed && p.role === role).length; }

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
    return this.scene === 'wolves' && isWolf(p) ? 'wolves' : null;
  }

  // ---------- the game ----------
  start() {
    if (this.phase !== 'lobby') return;
    const bad = this.problem(); if (bad) throw Error(bad);
    this.reset();
    this.deck = this.buildDeck().deck;
    const n = this.players.length;
    let cards;
    do cards = shuffle(this.deck); while (!cards.slice(0, n).some(isWolf));
    this.players.forEach((p, i) => { p.role = cards[i]; this.note(p, say.nDealt(cards[i])); });
    this.centre = cards.slice(n);
    this.phase = 'night'; this.scene = 'deal';
    this.running = this.run().catch(e => { if (e !== ABORT) { console.error(e); this.say(say.broken()); } });
  }

  toLobby() { this.step?.abort(); this.phase = 'lobby'; this.reset(); this.push(); }

  async run() {
    const ready = new Set();
    const all = () => this.players.every(p => p.left || ready.has(p.id)) ? true : undefined;
    this.say(say.deal(), 'night');
    await this.ask({ type: 'deal', secs: 30, actors: this.players, data: p => ({ ready: ready.has(p.id) }), recheck: all,
      handler: (m, p) => { ready.add(p.id); return all(); } });
    for (;;) {
      const before = this.alive().length;
      if (await this.nightfall()) return;
      if (await this.day()) return;
      this.calm = this.alive().length === before ? this.calm + 1 : 0;
      if (this.calm >= 5) return this.finish('nobody', say.calm());
    }
  }

  async nightfall() {
    this.night++; this.phase = 'night'; this.scene = 'night'; this.tally = null;
    await this.tell(say.night(), 'night');
    if (this.night === 1) {
      if (this.called('thief')) await this.thief();
      if (this.called('cupid')) { await this.cupid(); await this.meetLovers(); }
      if (this.called('sister')) await this.sisters();
    }
    if (this.called('seer')) await this.seer();
    if (this.called('fox')) await this.fox();
    const shield = this.called('guard') ? await this.guard() : null;
    const victim = await this.wolves();
    const packIntact = !this.players.some(p => isWolf(p) && !p.alive);
    const second = this.called('bigbad') && (packIntact || !this.settings.reveal) ? await this.bigbad(victim, !packIntact) : null;
    const betrayed = this.called('white') && this.night % 2 === 0 ? await this.white() : null;
    const bitten = [victim, second].filter(Boolean);
    let healed = null, poisoned = null;
    if (this.called('witch')) ({ healed, poisoned } = await this.witch(bitten));
    this.mark = this.called('raven') ? await this.raven() : null;

    this.phase = 'day'; this.scene = 'dawn';
    const dead = new Set();
    for (const v of bitten) {
      if (v === healed) continue;
      if (v === shield && v.role !== 'girl') { this.secret(say.sGuard(v)); continue; }
      if (v.role === 'elder' && this.elderLives > 0) { this.elderLives--; this.secret(say.sElder(v)); continue; }
      dead.add(v);
    }
    if (betrayed) dead.add(betrayed);
    if (poisoned) dead.add(poisoned);
    await this.tell(say.sunrise(), 'day');
    if (!dead.size) await this.tell(say.nobodyDied(), 'day');
    else {
      if (dead.size > 1) await this.tell(say.manyDied(dead.size), 'death');
      await this.kill(shuffle([...dead]), 'night', poisoned);
    }
    return this.settle();
  }

  async thief() {
    this.scene = 'thief';
    await this.tell(say.thiefWakes(), 'night');
    const [a, b] = this.centre, must = isWolf(a) && isWolf(b);
    const r = await this.wake('thief', { type: 'thief', secs: 35, data: () => ({ cards: this.centre, must }),
      handler: m => m.card === 0 || m.card === 1 ? m.card : (m.card === -1 && !must ? -1 : undefined) });
    const p = r?.p || this.holders('thief')[0];
    if (p) {
      const i = r?.v ?? (must ? 0 : -1);
      if (i >= 0) {
        p.role = this.centre[i]; this.centre[i] = 'thief';
        this.note(p, say.nSwapped(p.role));
        this.secret(say.sThief(p, p.role));
      } else this.secret(say.sThiefKept(p));
    }
    this.say(say.thiefSleeps(), 'night');
    await this.wait(2);
  }

  async cupid() {
    this.scene = 'cupid';
    await this.tell(say.cupidWakes(), 'night');
    const r = await this.wake('cupid', { type: 'cupid', secs: 45, data: () => ({ targets: this.alive().map(p => p.id), count: 2 }),
      handler: m => { const t = [...new Set(Array.isArray(m.targets) ? m.targets : [])].filter(id => this.get(id)?.alive); return t.length === 2 ? t : undefined; } });
    const p = r?.p || this.holders('cupid')[0];
    if (p) {
      this.lovers = r?.v || shuffle(this.alive()).slice(0, 2).map(x => x.id);
      const [a, b] = this.lovers.map(id => this.get(id));
      this.note(p, say.nMatched(a, b));
      this.note(a, say.nLove(b)); this.note(b, say.nLove(a));
      this.secret(say.sMatched(p, a, b));
    }
  }

  async meetLovers() {
    this.scene = 'lovers';
    this.say(say.loversWake(), 'night');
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
    await this.tell(say.seerWakes(), 'night');
    const r = await this.wake('seer', { type: 'seer', secs: 45, data: p => ({ targets: this.alive().filter(x => x !== p).map(x => x.id), count: 1 }),
      handler: (m, p) => { const t = this.get(m.target); return t?.alive && t !== p ? t : undefined; } });
    if (r?.v) {
      const t = r.v;
      this.note(r.p, say.nSaw(t, t.role));
      this.secret(say.sSaw(r.p, t, t.role));
      await this.ask({ type: 'seen', secs: 12, hidden: true, actors: [r.p], data: () => ({ target: t.id, role: t.role }), handler: () => true });
    }
    this.say(say.seerSleeps(), 'night');
    await this.wait(2);
  }

  // One role wakes, may point at one player, and sleeps again. Returns that player or null.
  async point(role, targets, { pass = false, skip = false, outro } = {}) {
    this.scene = role;
    await this.tell(say[role + 'Wakes'](), 'night');
    const r = await this.wake(role, { type: role, secs: 40, skip, data: p => ({ targets: targets(p).map(x => x.id), count: 1, pass }),
      handler: (m, p) => m.target === null && pass ? { t: null } : targets(p).some(x => x.id === m.target) ? { t: this.get(m.target) } : undefined });
    const t = r?.v?.t || null;
    if (outro) await outro(t, r?.p);
    this.say(say[role + 'Sleeps'](), 'night');
    await this.wait(2);
    return t;
  }

  async sisters() {
    this.scene = 'sister';
    this.say(say.sistersWake(), 'night');
    const ls = this.holders('sister'), ok = new Set(), all = () => ls.every(p => p.left || ok.has(p.id)) ? true : undefined;
    if (!ls.length) return void await this.wait(8);
    this.sistersMet = true;
    const other = p => ls.find(q => q !== p);
    for (const p of ls) this.note(p, other(p) ? say.nSister(other(p)) : say.nNoSister());
    await this.ask({ type: 'sister', secs: 15, hidden: true, actors: ls, data: p => ({ sister: other(p)?.id || null, ready: ok.has(p.id) }), recheck: all,
      handler: (m, p) => { ok.add(p.id); return all(); } });
    await this.wait(2);
  }

  fox() {
    return this.point('fox', () => this.alive(), { pass: true, skip: this.foxOut, outro: async (t, p) => {
      if (!t) return;
      const trio = [t, ...this.neighbours(t)], found = trio.some(isWolf);
      if (!found) this.foxOut = true;
      this.note(p, found ? say.nFoxYes(trio) : say.nFoxNo(trio));
      this.secret(say.sFox(p, trio, found));
      await this.ask({ type: 'sniff', secs: 12, hidden: true, actors: [p], data: () => ({ trio: trio.map(x => x.id), found }), handler: () => true });
    } });
  }

  guard() {
    return this.point('guard', () => this.alive().filter(x => x.id !== this.guarded), { outro: (t, p) => {
      this.guarded = t?.id || null;
      if (t) { this.note(p, say.nGuarded(t)); this.secret(say.sGuarded(p, t)); }
    } });
  }

  bigbad(first, skip) {
    return this.point('bigbad', p => this.alive().filter(x => !isWolf(x) && x !== first && x !== this.loverOf(p)), { skip, outro: (t, p) => {
      if (t) { this.note(p, say.nBigbad(t)); this.secret(say.sBigbad(p, t)); }
    } });
  }

  white() {
    return this.point('white', p => this.alive().filter(x => isWolf(x) && x !== p && x !== this.loverOf(p)), { pass: true, outro: (t, p) => {
      if (t) { this.note(p, say.nWhite(t)); this.secret(say.sWhite(p, t)); }
    } });
  }

  raven() {
    return this.point('raven', p => this.alive().filter(x => x !== p), { pass: true, outro: (t, p) => {
      if (t) { this.note(p, say.nRaven(t)); this.secret(say.sRaven(p, t)); }
    } });
  }

  async wolves() {
    this.scene = 'wolves'; this.wolvesMet = true;
    this.say(say.wolvesWake(), 'night');
    const pack = this.alive().filter(isWolf), girl = this.powerless ? null : this.holders('girl')[0], picks = {}, S = this.scale * 1000;
    const g = this.peek = { open: false, cool: 0, glimpse: null, look: 0, lookCool: 0 };
    const targets = w => this.alive().filter(p => !isWolf(p) && p !== this.loverOf(w)).map(p => p.id);
    if (pack.every(w => !targets(w).length)) { await this.wait(6); return null; }
    const agreed = () => {
      const need = pack.filter(w => !w.left), got = need.map(w => picks[w.id]);
      return need.length && got.every(x => x && x === got[0]) ? { target: got[0] } : undefined;
    };
    const caught = () => {
      clearTimeout(g.timer); g.open = false;
      this.note(girl, say.nCaughtMe());
      for (const w of pack) this.note(w, say.nCaught(girl));
      this.secret(say.sCaught(girl));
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
                const w = pick(pack), other = pickOr(this.alive().filter(x => !isWolf(x) && x !== girl));
                g.glimpse = other ? shuffle([w.id, other.id]) : [w.id];
                this.note(girl, say.nGlimpse(g.glimpse.map(id => this.get(id))));
                this.secret(say.sGlimpse(girl, g.glimpse.map(id => this.get(id))));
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
    this.secret(victim ? say.sAttack(victim) : say.sNoAttack());
    await this.wait(this.talk());
    this.say(say.wolvesSleep(), 'night');
    await this.wait(3);
    return victim;
  }

  async witch(bitten) {
    this.scene = 'witch';
    await this.tell(say.witchWakes(), 'night');
    const pot = this.potions;
    const r = await this.wake('witch', { type: 'witch', secs: 45, skip: !pot.heal && !pot.poison,
      data: p => ({ victims: pot.heal ? bitten.map(x => x.id) : [], quiet: !bitten.length, heal: pot.heal, poison: pot.poison,
        targets: pot.poison ? this.alive().filter(x => x !== p).map(x => x.id) : [], count: 1 }),
      handler: (m, p) => {
        const t = m.poison ? this.get(m.poison) : null;
        if (t && (!pot.poison || !t.alive || t === p)) return;
        return { heal: pot.heal && bitten.find(x => x.id === m.heal) || null, poison: t };
      } });
    const out = { healed: null, poisoned: null };
    if (r?.v?.heal) { pot.heal = false; out.healed = r.v.heal; this.note(r.p, say.nHealed(out.healed)); this.secret(say.sHealed(r.p, out.healed)); }
    if (r?.v?.poison) { pot.poison = false; out.poisoned = r.v.poison; this.note(r.p, say.nPoisoned(out.poisoned)); this.secret(say.sPoisoned(r.p, out.poisoned)); }
    this.say(say.witchSleeps(), 'night');
    await this.wait(2);
    return out;
  }

  async kill(list, cause, poisoned) {
    for (const p of list) { p.alive = false; p.pending = true; }
    for (const p of list) {
      p.revealed = true;
      const card = this.settings.reveal ? p.role : null;
      await this.tell({ night: say.diedNight, vote: say.diedVote, scape: say.diedScape, shot: say.diedShot, grief: say.diedGrief }[cause](p, card), 'death');
      if (p.role === 'elder' && !this.powerless && (cause === 'vote' || cause === 'shot' || p === poisoned)) {
        this.powerless = p.known = true; this.secret(say.sPowers(p));
        await this.tell(say.powersLost(), 'death');
      }
    }
    for (const p of list) { const l = this.loverOf(p); if (l?.alive) { this.secret(say.sGrief(l, p)); await this.kill([l], 'grief'); } }
  }

  // Last words: the Hunter's shot, then victory, then the Captain's successor.
  async settle() {
    let h;
    while (!this.powerless && (h = this.players.find(p => p.role === 'hunter' && p.pending && !p.shot))) {
      h.shot = true;
      const targets = this.alive().filter(p => p !== this.loverOf(h)).map(p => p.id);
      if (!targets.length) break;
      h.known = true; this.scene = 'hunter';
      await this.tell(say.hunterAims(h), 'death');
      const t = h.left ? null : await this.ask({ type: 'hunter', secs: 35, actors: [h], pub: () => ({ waiting: h.id }), data: () => ({ targets, count: 1 }),
        handler: m => targets.includes(m.target) ? this.get(m.target) : undefined });
      if (t) { this.secret(say.sShot(h, t)); await this.kill([t], 'shot'); }
      else await this.tell(say.hunterMissed(), 'death');
    }
    if (this.checkWin()) return true;
    const c = this.captain && this.get(this.captain);
    if (c && !c.alive) await this.succeed(c, say.captainDead(c));
    for (const p of this.players) p.pending = false;
    return false;
  }

  async succeed(c, m) {
    this.scene = 'captain';
    await this.tell(m, 'day');
    const targets = this.alive().filter(p => p !== c && !p.silent).map(p => p.id);
    if (!targets.length) { this.captain = null; return; }
    const id = c.left ? null : await this.ask({ type: 'successor', secs: 35, actors: [c], pub: () => ({ waiting: c.id }), data: () => ({ targets, count: 1 }),
      handler: m => targets.includes(m.target) ? m.target : undefined });
    this.captain = id || pick(targets);
    await this.tell(say.captainNew(this.get(this.captain)), 'day');
  }

  checkWin() {
    const a = this.alive(), w = a.filter(isWolf).length, white = a.find(p => p.role === 'white');
    const mixed = a.length === 2 && this.lovers && a.every(p => this.lovers.includes(p.id)) && w === 1;
    const inseparable = a.length === 2 && this.lovers && a.every(p => this.lovers.includes(p.id));
    let team, text;
    if (!a.length) { team = 'nobody'; text = say.winNobody(); }
    else if (mixed) { team = 'lovers'; text = say.winLovers(a[0], a[1]); }
    else if (!w) { team = 'village'; text = say.winVillage(); }
    else if (white && a.length === 1) { team = 'white'; text = say.winWhite(white); }
    else if (w === a.length && (!white || inseparable)) { team = 'wolves'; text = say.winWolves(); }
    else return false;
    return this.finish(team, text);
  }

  finish(team, text) {
    const won = p => team === 'lovers' ? this.lovers.includes(p.id) : team === 'white' ? p.role === 'white' : team === 'wolves' ? isWolf(p) && (p.role !== 'white' || p.alive) : team === 'village' && !isWolf(p);
    this.winner = { team, ids: this.players.filter(won).map(p => p.id) };
    this.phase = 'over'; this.scene = 'over';
    for (const p of this.players) { p.revealed = p.revealed || !p.alive; p.pending = false; }
    this.say(text, 'end');
    return true;
  }

  async day() {
    this.tally = null; this.scene = 'dawn';
    if (this.called('bear')) {
      const b = this.holders('bear')[0], growl = !!b && this.neighbours(b).some(isWolf);
      if (growl) this.secret(say.sDog(b));
      await this.tell(growl ? say.dogBarks() : say.dogCalm(), 'day');
    }
    if (this.mark && !this.mark.alive) this.mark = null;
    if (this.mark) await this.tell(say.feather(this.mark), 'day');
    if (this.settings.captain && !this.captain && this.night === 1) {
      this.scene = 'captain';
      await this.tell(say.needCaptain(), 'day');
      const id = await this.ballot('captain', this.alive().map(p => p.id));
      this.captain = id || pick(this.tied || this.alive().map(p => p.id));
      this.secret(say.sCaptain(this.get(this.captain)));
      await this.tell(say.captainElected(this.get(this.captain)), 'day');
      this.tally = null;
    }
    this.scene = 'debate';
    this.say(say.debate(this.alive().length), 'day');
    const ready = new Set(), all = () => this.alive().every(p => p.left || ready.has(p.id)) ? true : undefined;
    await this.ask({ type: 'debate', secs: this.settings.debate, fixed: true, actors: this.alive(), recheck: all,
      pub: () => ({ ready: [...ready] }), handler: (m, p) => { ready.has(p.id) ? ready.delete(p.id) : ready.add(p.id); return all(); } });
    this.scene = 'vote';
    await this.tell(say.voteNow(), 'day');
    if (this.electors) await this.tell(say.electorsOnly(), 'day');
    const id = await this.ballot('lynch', this.alive().filter(p => !p.known).map(p => p.id));
    this.electors = null; this.mark = null;
    if (id === 'scapegoat') {
      const s = this.holders('scapegoat')[0];
      this.secret(say.sGoat(s));
      s.known = true;
      await this.kill([s], 'scape');
      const targets = this.alive().filter(p => !p.silent).map(p => p.id);
      if (targets.length && !s.left) {
        this.scene = 'scapegoat';
        await this.tell(say.goatWish(s), 'day');
        const t = await this.ask({ type: 'scapegoat', secs: 40, actors: [s], pub: () => ({ waiting: s.id }), data: () => ({ targets, count: 99 }),
          handler: m => { const l = [...new Set(Array.isArray(m.targets) ? m.targets : [])].filter(x => targets.includes(x)); return l.length ? l : undefined; } });
        if (t) { this.electors = t; await this.tell(say.goatChose(t.map(x => this.get(x))), 'day'); }
      }
      return this.settle();
    }
    const fool = id && this.get(id);
    if (fool && fool.role === 'idiot' && !this.powerless) {
      fool.known = fool.silent = true;
      this.secret(say.sFool(fool));
      await this.tell(say.fool(fool), 'day');
      if (this.captain === fool.id) await this.succeed(fool, say.captainFool(fool));
      return this.settle();
    }
    if (!id) { this.secret(say.sNobody()); await this.tell(say.noVictim(), 'day'); }
    else { this.secret(say.sVoted(this.get(id))); await this.kill([this.get(id)], 'vote'); }
    return this.settle();
  }

  // Secret simultaneous vote. A tie gives one second round between the tied players.
  async ballot(kind, candidates) {
    for (let round = 1; round <= 2; round++) {
      const votes = {}, voters = this.alive().filter(p => !p.silent && (kind === 'captain' || !this.electors || this.electors.includes(p.id)));
      const can = p => candidates.filter(id => kind === 'captain' || (id !== p.id && id !== this.loverOf(p)?.id));
      const all = () => voters.every(p => p.left || votes[p.id] || !can(p).length) ? true : undefined;
      this.tally = null;
      if (voters.some(p => can(p).length)) await this.ask({ type: 'ballot', secs: 60, actors: voters, recheck: all, pub: () => ({ kind, voted: Object.keys(votes), total: voters.length }),
        data: p => ({ targets: can(p), count: 1, chose: votes[p.id] || null, round }),
        handler: (m, p) => { if (can(p).includes(m.target)) { votes[p.id] = m.target; return all(); } } });
      const score = {}, mark = kind === 'lynch' && round === 1 && this.mark && candidates.includes(this.mark.id) ? this.mark.id : null;
      if (mark) score[mark] = 2;
      for (const [v, t] of Object.entries(votes)) score[t] = (score[t] || 0) + (kind === 'lynch' && v === this.captain ? 2 : 1);
      this.tally = { kind, votes, score, mark };
      const max = Math.max(0, ...Object.values(score)), top = Object.keys(score).filter(id => score[id] === max);
      const names = top.map(id => this.get(id));
      this.tied = top.length ? top : null;
      if (!top.length) { await this.tell(say.nobodyVoted(), 'day'); return null; }
      if (top.length === 1) {
        await this.tell(kind === 'lynch' ? say.resultLynch(names[0], max) : say.resultCaptain(names[0], max), 'day');
        return top[0];
      }
      const goat = kind === 'lynch' && !this.powerless && this.holders('scapegoat')[0];
      if (goat) { await this.tell(say.tie(names), 'day'); return 'scapegoat'; }
      await this.tell(say.tie(names, round === 1), 'day');
      candidates = top;
    }
    return null;
  }

  // Host controls during the debate.
  hostSkip() { if (this.step?.type === 'debate') this.step.finish(null); }
  hostExtend() { const s = this.step; if (s?.type === 'debate') { s.arm(Math.min(900e3 * this.scale, s.ends - Date.now() + 60e3 * this.scale)); this.push(); } }

  // ---------- what one player is allowed to know ----------
  view(p) {
    const over = this.phase === 'over', ghost = p.revealed && !p.pending, open = this.settings.reveal, st = this.step, lover = this.loversMet && this.lovers ? this.loverOf(p) : null;
    // Pack members only see each other as "a Werewolf": nobody learns who the White Werewolf is.
    const roleOf = q => q === p || over || q.known || (open && q.revealed) || (this.sistersMet && p.role === 'sister' && q.role === 'sister') ? q.role
      : this.wolvesMet && isWolf(p) && isWolf(q) ? 'wolf' : null;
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
        role: q.role ? roleOf(q) : null, silent: q.silent, inLove: !!(over && this.lovers?.includes(q.id)) })),
      settings: this.settings, problem: lobby ? this.problem() : null, balance: lobby ? this.balance() : null, powerless: this.powerless,
      deck: (lobby ? this.buildDeck().deck : this.deck).reduce((o, r) => (o[r] = (o[r] || 0) + 1, o), {}),
      step, log: this.log.slice(-60), tally: this.tally, winner: this.winner, chron: over ? this.chron : null,
      chats: { village: this.chats.village, wolves: (isWolf(p) && this.wolvesMet) || over ? this.chats.wolves : [], ghosts: ghost || over ? this.chats.ghosts : [] },
    };
  }
}

module.exports = { Game, ROLES, isWolf, SPECIALS };
