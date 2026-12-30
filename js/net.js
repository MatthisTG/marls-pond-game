// Playing a friend: a direct browser-to-browser link (PeerJS), with no server of our own.
// Both sides keep the whole game as they see it: you are always player 0, your friend is always player 1.
import { CARDS, ELDERS, KINDS, BASIC } from './cards.js';

export const flip = (s) => { const c = JSON.parse(JSON.stringify(s)), o = (p) => (p == null ? p : 1 - p); return { ...c, players: [c.players[1], c.players[0]], turn: o(c.turn), first: o(c.first), winner: o(c.winner), log: c.log.map((l) => ({ ...l, p: o(l.p) })) }; };

// What arrives from the other browser is rebuilt field by field, so nothing but a plain game gets through.
const bad = () => { throw new Error('That message was not a game.'); };
const int = (v, lo, hi) => (Number.isInteger(v) && v >= lo && v <= hi ? v : bad());
const one = (v, set) => (typeof v === 'string' && set.includes(v) ? v : bad());
const list = (v, max, fn) => (Array.isArray(v) && v.length <= max ? v.map(fn) : bad());
export function clean(s) {
  const card = (v) => one(v, Object.keys(CARDS)), elder = (v) => one(v, Object.keys(ELDERS)), tok = (v) => one(v, KINDS), COL = [...BASIC, 'none'];
  const rows = (o, max, nil) => Object.fromEntries([1, 2, 3].map((l) => [l, list(o?.[l], max, (v) => (nil && v === null ? null : card(v)))]));
  return {
    seed: int(s.seed, 0, 2 ** 32), moves: int(s.moves, 0, 1e6), decks: rows(s.decks, 30), market: rows(s.market, 5, true),
    bag: list(s.bag, 25, tok), board: list(s.board, 25, (v) => (v === null ? null : tok(v))), favours: int(s.favours, 0, 3), elders: list(s.elders, 4, elder),
    players: list(s.players, 2, (p) => ({ tok: Object.fromEntries(KINDS.map((k) => [k, int(p.tok?.[k], 0, 25)])), fav: int(p.fav, 0, 3), cards: list(p.cards, 67, (c) => ({ id: card(c.id), col: one(c.col, COL) })), reserved: list(p.reserved, 3, card), elders: list(p.elders, 4, elder) })),
    turn: int(s.turn, 0, 1), first: int(s.first, 0, 1), refilled: !!s.refilled, extra: !!s.extra, winner: s.winner == null ? null : int(s.winner, 0, 1),
    why: one(s.why, ['', 'points', 'paws', 'colour']), wonBy: s.wonBy == null ? null : one(s.wonBy, BASIC),
    pending: list(s.pending, 9, (q) => ({ k: one(q.k, ['elder', 'match', 'steal', 'discard']), ...(q.col ? { col: one(q.col, BASIC) } : {}) })),
    log: list(s.log, 40, (l) => ({ p: int(l.p, 0, 1), kind: one(l.kind, ['spend', 'refill', 'take', 'reserve', 'buy', 'pass', 'match', 'steal', 'elder', 'again']), ...(l.t ? { t: tok(l.t) } : {}), ...(l.id ? { id: one(l.id, [...Object.keys(CARDS), ...Object.keys(ELDERS)]) } : {}), ...(l.got ? { got: list(l.got, 3, tok) } : {}), ...(l.deck ? { deck: int(l.deck, 1, 3) } : {}) })),
  };
}
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), (n) => 'abcdefghjkmnpqrstuvwxyz23456789'[n % 31]).join('');

let lib; const load = () => (lib ??= new Promise((ok, no) => { if (self.Peer) return ok(); const s = document.createElement('script'); s.src = 'js/peerjs.min.js'; s.onload = ok; s.onerror = () => no(new Error('The link could not load.')); document.head.append(s); }));
// role: 'host' waits at the code, 'guest' calls it. Drops are retried until stop().
export async function link({ role, code, onOpen, onMessage, onDown, onError }) {
  await load();
  let peer, conn, dead = false, timer, seen = 0; const again = (ms) => { clearTimeout(timer); if (!dead) timer = setTimeout(go, ms); };
  const use = (c) => {
    c.on('open', () => { if (conn && conn !== c) conn.close(); conn = c; seen = Date.now(); onOpen(); });
    c.on('data', (m) => { if (conn !== c) return; seen = Date.now(); if (m?.t !== 'ping') onMessage(m); });
    c.on('close', () => { if (conn !== c) return; conn = null; onDown(); if (role === 'guest') again(1500); });
  };
  const go = () => {
    if (dead) return; peer?.destroy(); const p = (peer = role === 'host' ? new self.Peer('marls-pond-' + code, self.PEER_OPTS) : new self.Peer(self.PEER_OPTS));
    p.on('open', () => { if (role === 'guest') { use(p.connect('marls-pond-' + code, { reliable: true, serialization: 'json' })); clearTimeout(timer); timer = setTimeout(() => { if (!conn) again(0); }, 12000); } });
    p.on('connection', (c) => { if (conn?.open && Date.now() - seen < 9000) { c.on('open', () => c.close()); return; } use(c); });
    p.on('disconnected', () => { if (!dead && peer === p && !p.destroyed) setTimeout(() => { try { p.reconnect(); } catch { again(3000); } }, 2000); });
    p.on('error', (e) => { if (peer !== p) return; onError(e.type); if (['peer-unavailable', 'unavailable-id', 'network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type) && !conn) again(4000); });
  };
  const beat = setInterval(() => { if (!conn) return; if (Date.now() - seen > 15000) { const c = conn; conn = null; c.close(); onDown(); if (role === 'guest') again(500); return; } try { conn.send({ t: 'ping' }); } catch { /* closing */ } }, 3000);
  go();
  return { send: (m) => { if (conn?.open) conn.send(m); }, up: () => !!conn?.open, stop: () => { dead = true; clearInterval(beat); clearTimeout(timer); peer?.destroy(); } };
}
