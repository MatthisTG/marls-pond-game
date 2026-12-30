// The mage: tries every move on a copy of the game and keeps the position it likes best.
// It never looks at hidden cards: in its copies the decks are empty.
import { CARDS, ELDERS, BASIC, KINDS } from './cards.js';
import { Game, LINES, total } from './logic.js';

const worth = (g, p, id) => { const c = CARDS[id]; return c.pts * 3 + c.paws * 3.4 + c.n * 3 + c.ab.length * 1.5 + (BASIC.includes(c.bonus) ? g.colour(p, c.bonus) * 0.25 : 0); };
const TOK = { A: 0.5, B: 0.5, C: 0.5, D: 0.5, E: 0.5, R: 1, W: 1.2 };
function side(g, p) {
  const q = g.players[p], pts = g.points(p), paws = g.paws(p), col = g.best(p);
  let v = pts * 3 + paws * 3.2 + col * 0.8 + q.fav * 1.1 + 34 * Math.max(pts / 20, paws / 10, col / 10) ** 3;
  for (const c of BASIC) { const n = g.bonus(p, c); v += n ? 3.6 + Math.min(n - 1, 3) * 1.8 : 0; }
  for (const k of KINDS) v += TOK[k] * Math.min(q.tok[k], 4);
  const goals = [...g.onOffer(), ...q.reserved].map((id) => (CARDS[id].bonus === 'copy' && !g.copyColours(p).length ? 0 : worth(g, p, id) / (1 + 0.75 * g.price(p, id).short))).sort((a, b) => b - a);
  return v + (goals[0] ?? 0) * 0.5 + (goals[1] ?? 0) * 0.25 + (goals[2] ?? 0) * 0.12 - q.reserved.length * 0.4;
}
function value(g, p) {
  if (g.winner != null) return g.winner === p ? 1e4 : -1e4;
  let v = side(g, p) - 0.75 * side(g, 1 - p) + (g.turn === p ? 6 : 0);
  if (g.turn !== p) for (const id of g.onOffer()) if (g.canBuy(id, 1 - p)) {   // would the rival win with it?
    const c = CARDS[id]; if (g.points(1 - p) + c.pts >= 20 || g.paws(1 - p) + c.paws >= 10 || (BASIC.includes(c.bonus) && g.colour(1 - p, c.bonus) + c.pts >= 10)) { v -= 200; break; }
  }
  return v;
}
const copy = (g) => { const c = new Game(0, g); c.decks = { 1: [], 2: [], 3: [] }; return c; };
export function moves(g) {
  const out = [];
  if (g.phase === 'elder') return g.elders.map((e) => ['elder', e]);
  if (g.phase === 'steal') return KINDS.filter((k) => k !== 'W' && g.rival.tok[k]).map((k) => ['steal', k]);
  if (g.phase === 'match') return [['match', g.board.indexOf(g.pending[0].col)]];
  if (g.phase === 'discard') return KINDS.filter((k) => g.me.tok[k]).map((k) => ['discard', k]);
  for (const l of LINES) if (g.canTake(l)) out.push(['take', l]);
  for (const id of new Set([...g.onOffer(), ...g.me.reserved])) if (g.canBuy(id)) for (const c of CARDS[id].bonus === 'copy' ? g.copyColours(g.turn) : [null]) out.push(['buy', id, c]);
  if (g.canReserve()) { const w = g.board.indexOf('W'); for (const id of g.onOffer()) out.push(['reserve', id, w]); }
  return out;
}
function settle(g, p) {                       // play out the follow-up choices greedily
  while (g.winner == null && g.turn === p && g.phase !== 'main') { let best = null, bv = -1e9; for (const m of moves(g)) { const c = copy(g); c[m[0]](...m.slice(1)); const v = side(c, p); if (v > bv) { bv = v; best = m; } } g[best[0]](...best.slice(1)); }
  return g;
}
function pick(g, noise) {
  const p = g.turn; let best = null, bv = -1e9;
  for (const m of moves(g)) { const c = copy(g); c[m[0]](...m.slice(1)); settle(c, p); const v = value(c, p) + (noise ? (Math.random() - 0.5) * noise : 0); if (v > bv) { bv = v; best = m; } }
  return { m: best, v: bv };
}
// The next single step the mage wants: ['take', cells], ['buy', id, colour], ['refill'], ...
export function think(g, noise = 0) {
  if (g.phase !== 'main') return pick(g, 0).m;
  const now = pick(g, noise); let best = now.m ?? (g.refilled || !g.bag.length ? ['pass'] : ['refill']), bv = now.m ? now.v : -1e9;
  if (!now.m) return best;
  if (g.me.fav && !g.refilled) {
    const seen = new Set();
    g.board.forEach((t, i) => { if (!t || t === 'W' || seen.has(t)) return; seen.add(t); const c = copy(g); c.spendFavour(i); const v = pick(c, 0).v - 0.4; if (v > bv + 0.6) { bv = v; best = ['spendFavour', i]; } });
  }
  if (!g.refilled && g.bag.length > 5) {
    let v = 0; for (let k = 0; k < 2; k++) { const c = copy(g); c.rand = Math.random; c.refill(); v += pick(c, 0).v / 2; }
    if (v > bv + 1.5) best = ['refill'];
  }
  return best;
}
