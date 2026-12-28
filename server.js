'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { WebSocketServer } = require('ws');
const { Game } = require('./game');
const { decide } = require('./bots');

const PORT = process.env.PORT || 3000, SCALE = +process.env.TIME_SCALE || 1;
const PUB = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml' };
const FILES = new Map(fs.readdirSync(PUB).map(f => ['/' + f, { type: TYPES[path.extname(f)] || 'application/octet-stream', file: path.join(PUB, f) }]));
FILES.set('/', FILES.get('/index.html'));

const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/health') return res.end('ok');
  const f = FILES.get(url);
  if (!f) { res.writeHead(404); return res.end('Not found'); }
  res.writeHead(200, { 'content-type': f.type, 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' });
  fs.createReadStream(f.file).pipe(res);
});

// ---------- rooms ----------
const rooms = new Map(), BOTS = ['Margot', 'Basile', 'Odette', 'Firmin', 'Colette', 'Gaspard', 'Lucie', 'Anselme', 'Berthe', 'Clovis', 'Diane', 'Ernest'];
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

function newRoom() {
  if (rooms.size >= 500) throw Error('Too many villages are open right now. Try again later.');
  let code; do code = Array.from({ length: 4 }, () => LETTERS[crypto.randomInt(LETTERS.length)]).join(''); while (rooms.has(code));
  const room = { code, socks: new Map(), seen: Date.now(), queued: false, bots: new Set() };
  room.game = new Game(code, { scale: SCALE, onChange: () => {
    if (room.queued) return; room.queued = true;
    setImmediate(() => { room.queued = false; broadcast(room); });
  } });
  rooms.set(code, room);
  return room;
}

function broadcast(room) {
  const g = room.game;
  for (const [id, ws] of room.socks) { const p = g.get(id); if (p) send(ws, g.view(p)); }
  for (const p of g.players) {
    if (!p.bot || !g.step?.actors.includes(p.id) || room.bots.has(p.id)) continue;
    room.bots.add(p.id);
    setTimeout(() => { room.bots.delete(p.id); if (!g.get(p.id)) return; const m = decide(g.view(p)); if (m) g.act(p, m); }, (1500 + Math.random() * 3500) * SCALE);
  }
}
const send = (ws, o) => ws.readyState === 1 && ws.send(JSON.stringify(o));

setInterval(() => {
  for (const [code, r] of rooms) {
    if (r.socks.size) { r.seen = Date.now(); continue; }
    if (Date.now() - r.seen > 30 * 60e3) { r.game.step?.abort(); rooms.delete(code); }
  }
}, 60e3).unref();

// ---------- connections ----------
const wss = new WebSocketServer({ server, maxPayload: 4096 });
wss.on('connection', ws => {
  let room = null, me = null, budget = 40;
  ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('error', () => {});
  const refill = setInterval(() => { budget = 40; }, 5000);

  function enter(r, p) {
    leaveSocket();
    room = r; me = p;
    const old = r.socks.get(p.id);
    r.socks.set(p.id, ws);
    if (old && old !== ws) { send(old, { t: 'replaced' }); old.close(); }
    p.connected = true; p.left = false;
    if (!r.game.get(r.game.host)?.connected) r.game.host = p.id;
    send(ws, { t: 'joined', code: r.code, token: p.token });
    r.game.push();
  }
  function leaveSocket() {
    if (!room) return;
    const r = room, p = me; room = me = null;
    if (r.socks.get(p.id) !== ws) return;
    r.socks.delete(p.id); p.connected = false; r.game.push();
    // Phones drop the connection when the screen locks, so give the host time to come back.
    setTimeout(() => { const g = r.game; if (g.host === p.id && !p.connected) { g.passHost(); g.push(); } }, 45e3).unref();
  }

  ws.on('message', raw => {
    if (--budget < 0) return;
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    try {
      if (m.t === 'ping') return send(ws, { t: 'pong' });
      const find = () => { const r = rooms.get(String(m.code || '').toUpperCase()); if (!r) throw Error('No village has that code.'); return r; };
      if (!me) {
        if (m.t === 'create') { const r = newRoom(); try { enter(r, r.game.addPlayer(m.name, false, m.face)); } catch (e) { rooms.delete(r.code); throw e; } }
        else if (m.t === 'join') { const r = find(); enter(r, r.game.addPlayer(m.name, false, m.face)); }
        else if (m.t === 'resume') {
          const r = rooms.get(String(m.code)), p = r?.game.players.find(x => !x.bot && x.token === m.token);
          p ? enter(r, p) : send(ws, { t: 'gone' });
        }
        return;
      }
      const g = room.game, host = g.host === me.id;
      switch (m.t) {
        case 'act': return g.act(me, m);
        case 'face': return g.setFace(me, m.face);
        case 'chat': return g.chat(me, m.text);
        case 'leave': { const id = me.id; room.socks.delete(id); room = null; me = null; g.removePlayer(id); return send(ws, { t: 'left' }); }
      }
      if (!host) return;
      switch (m.t) {
        case 'settings': return g.phase === 'lobby' && g.configure(m.set || {});
        case 'start': return g.start();
        case 'again': return g.toLobby();
        case 'skip': return g.hostSkip();
        case 'extend': return g.hostExtend();
        case 'bot': { const free = BOTS.filter(n => !g.players.some(p => p.name === n)); if (free.length) g.addPlayer(free[crypto.randomInt(free.length)], true); return; }
        case 'kick': {
          const p = g.get(m.id);
          if (!p || p === me || (g.phase !== 'lobby' && p.connected && !p.bot)) return;
          const s = room.socks.get(p.id); room.socks.delete(p.id); g.removePlayer(p.id);
          if (s) { send(s, { t: 'left', why: 'The host removed you from the village.' }); s.close(); }
        }
      }
    } catch (e) { send(ws, { t: 'error', text: e.message }); }
  });
  ws.on('close', () => { clearInterval(refill); leaveSocket(); });
});
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 30e3).unref();

server.listen(PORT, () => {
  console.log(`\n  Loup Garou is running.\n\n  On this computer:   http://localhost:${PORT}`);
  for (const list of Object.values(require('os').networkInterfaces())) for (const a of list) if (a.family === 'IPv4' && !a.internal) console.log(`  Same Wi-Fi:         http://${a.address}:${PORT}`);
  console.log('');
});
