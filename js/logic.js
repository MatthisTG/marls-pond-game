// The rules. No graphics, no timers: every method changes the state at once and returns nothing.
import { CARDS, ELDERS, BASIC, KINDS } from './cards.js';

export const SPIRAL = (() => {           // centre, then outwards
  const out = [], seen = new Set(); let x = 2, y = 2, dx = 0, dy = 1, run = 1;
  const put = () => { const i = y * 5 + x; if (x >= 0 && x < 5 && y >= 0 && y < 5 && !seen.has(i)) { seen.add(i); out.push(i); } };
  put();
  while (out.length < 25) for (let k = 0; k < 2; k++) { for (let s = 0; s < run; s++) { x += dx; y += dy; put(); } [dx, dy] = [dy, -dx]; if (k) run++; }
  return out;
})();
export const LINES = (() => {            // every straight run of 1 to 3 cells
  const out = [];
  for (let i = 0; i < 25; i++) {
    out.push([i]);
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
      const c = [i]; let x = i % 5, y = (i / 5) | 0;
      for (let k = 0; k < 2; k++) { x += dx; y += dy; if (x < 0 || x > 4 || y < 0 || y > 4) break; c.push(y * 5 + x); out.push([...c]); }
    }
  }
  return out;
})();
const key = (cells) => [...cells].sort((a, b) => a - b).join();
const LINE_SET = new Set(LINES.map(key));
export const isLine = (cells) => LINE_SET.has(key(cells));

export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const need = (ok, why) => { if (!ok) throw new Error(why); };
export const total = (t) => KINDS.reduce((s, k) => s + t[k], 0);

export class Game {
  constructor(seed = 1, from = null) {
    if (from) { Object.assign(this, JSON.parse(JSON.stringify(from))); this.rand = rng(this.seed + this.moves * 7919); return; }
    this.seed = seed; this.moves = 0; this.rand = rng(seed);
    this.decks = {}; this.market = {};
    for (const [l, n] of [[1, 5], [2, 4], [3, 3]]) {
      this.decks[l] = this.shuffle(Object.keys(CARDS).filter((id) => CARDS[id].level === l));
      this.market[l] = this.decks[l].splice(0, n);
    }
    this.bag = [...'AAAABBBBCCCCDDDDEEEERRWWW']; this.board = Array(25).fill(null); this.fill();
    this.favours = 3; this.elders = Object.keys(ELDERS);
    this.players = [0, 1].map(() => ({ tok: Object.fromEntries(KINDS.map((k) => [k, 0])), fav: 0, cards: [], reserved: [], elders: [] }));
    this.turn = this.rand() < 0.5 ? 0 : 1; this.first = this.turn;
    this.refilled = false; this.extra = false; this.pending = []; this.winner = null; this.why = ''; this.log = [];
    this.gain(1 - this.turn);
  }
  toJSON() { const { rand, ...s } = this; return s; }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  fill() { this.shuffle(this.bag); for (const i of SPIRAL) if (!this.board[i] && this.bag.length) this.board[i] = this.bag.pop(); }
  get me() { return this.players[this.turn]; }
  get rival() { return this.players[1 - this.turn]; }
  get phase() { return this.winner != null ? 'over' : this.pending[0]?.k ?? 'main'; }
  say(kind, data = {}) { this.log.push({ p: this.turn, kind, ...data }); if (this.log.length > 40) this.log.shift(); }

  // ---- reading the state
  bonus(p, col) { return this.players[p].cards.reduce((s, c) => s + (c.col === col ? CARDS[c.id].n : 0), 0); }
  points(p) { const q = this.players[p]; return q.cards.reduce((s, c) => s + CARDS[c.id].pts, 0) + q.elders.reduce((s, e) => s + ELDERS[e].pts, 0); }
  paws(p) { return this.players[p].cards.reduce((s, c) => s + CARDS[c.id].paws, 0); }
  colour(p, col) { return this.players[p].cards.reduce((s, c) => s + (c.col === col ? CARDS[c.id].pts : 0), 0); }
  best(p) { return Math.max(...BASIC.map((c) => this.colour(p, c))); }
  // what a card costs now: tokens to pay, koi needed for the gaps, and whether it can be paid
  price(p, id) {
    const q = this.players[p], pay = {}; let gap = 0;
    for (const [k, n] of Object.entries(CARDS[id].cost)) { const due = Math.max(0, n - (k === 'R' ? 0 : this.bonus(p, k))), t = Math.min(due, q.tok[k]); if (t) pay[k] = t; gap += due - t; }
    if (gap) pay.W = Math.min(gap, q.tok.W);
    return { pay, gap, short: Math.max(0, gap - q.tok.W), ok: gap <= q.tok.W };
  }
  copyColours(p) { return BASIC.filter((c) => this.bonus(p, c) > 0); }
  canBuy(id, p = this.turn) { return this.price(p, id).ok && (!CARDS[id].ab.includes('COPY') || this.copyColours(p).length > 0); }
  onOffer() { return [...this.market[1], ...this.market[2], ...this.market[3]].filter(Boolean); }
  canReserve() { return this.board.includes('W') && this.me.reserved.length < 3; }
  canTake(cells) {
    if (!cells.length || cells.length > 3 || !isLine(cells)) return false;
    return cells.every((i) => this.board[i] && this.board[i] !== 'W');
  }
  hasMove() { return this.board.some((t) => t && t !== 'W') || (this.canReserve() && (this.onOffer().length > 0 || [1, 2, 3].some((l) => this.decks[l].length))) || [...this.onOffer(), ...this.me.reserved].some((id) => this.canBuy(id)); }

  // ---- optional actions
  spendFavour(i) {
    need(this.phase === 'main' && !this.refilled, 'Acorns come before refilling.'); need(this.me.fav > 0, 'You have no acorn.');
    need(this.board[i] && this.board[i] !== 'W', 'An acorn cannot fetch a koi.');
    const t = this.board[i]; this.board[i] = null; this.me.tok[t]++; this.me.fav--; this.favours++; this.moves++; this.say('spend', { t });
  }
  refill() { need(this.phase === 'main' && !this.refilled && this.bag.length, 'The bag is empty.'); this.fill(); this.refilled = true; this.moves++; this.say('refill'); this.gain(1 - this.turn); }
  // ---- the one main action
  take(cells) {
    need(this.phase === 'main' && this.canTake(cells), 'Pick up to 3 neighbours in a straight line.');
    const got = cells.map((i) => this.board[i]);
    for (const i of cells) { this.me.tok[this.board[i]]++; this.board[i] = null; }
    this.say('take', { got });
    if ((got.length === 3 && got.every((t) => t === got[0])) || got.filter((t) => t === 'R').length === 2) this.gain(1 - this.turn);
    this.settle();
  }
  // src: a card id on offer, or 'deck1' to 'deck3'; cell: which koi to take
  reserve(src, cell) {
    need(this.phase === 'main' && this.canReserve() && this.board[cell] === 'W', 'Reserving needs a koi in the pond and a free slot.');
    let id, hidden = src.startsWith('deck');
    if (hidden) { id = this.decks[+src[4]].shift(); need(id, 'That deck is empty.'); } else id = this.draw(src);
    this.board[cell] = null; this.me.tok.W++; this.me.reserved.push(id); this.say('reserve', hidden ? { deck: +src[4] } : { id }); this.settle();
  }
  draw(id) { const row = this.market[CARDS[id].level], s = row.indexOf(id); need(s >= 0, 'That card is gone.'); row[s] = this.decks[CARDS[id].level].shift() ?? null; return id; }
  buy(id, col = null) {
    const c = CARDS[id], me = this.me, held = me.reserved.indexOf(id);
    need(this.phase === 'main' && this.canBuy(id), 'You cannot afford that yet.'); need(held >= 0 || this.onOffer().includes(id), 'That card is gone.');
    if (c.bonus === 'copy') need(this.copyColours(this.turn).includes(col), 'Choose one of your colours.'); else col = c.bonus;
    const before = this.paws(this.turn);
    for (const [k, n] of Object.entries(this.price(this.turn, id).pay)) { me.tok[k] -= n; for (let i = 0; i < n; i++) this.bag.push(k); }
    if (held >= 0) me.reserved.splice(held, 1); else this.draw(id);
    me.cards.push({ id, col }); this.say('buy', { id }); this.abilities(c.ab, col);
    for (const m of [3, 6]) if (before < m && this.paws(this.turn) >= m && this.elders.length) this.pending.push({ k: 'elder' });
    this.settle();
  }
  pass() { need(this.phase === 'main' && !this.hasMove() && (this.refilled || !this.bag.length), 'You still have a move.'); this.say('pass'); this.settle(); }
  // ---- choices that follow
  abilities(list, col) {
    for (const a of list) {
      if (a === 'TURN') this.extra = true;
      if (a === 'FAVOUR') this.gain(this.turn);
      if (a === 'MATCH' && this.board.includes(col)) this.pending.push({ k: 'match', col });
      if (a === 'STEAL') this.pending.push({ k: 'steal' });
    }
  }
  match(i) { const q = this.pending[0]; need(q?.k === 'match' && this.board[i] === q.col, 'Pick a matching token.'); this.board[i] = null; this.me.tok[q.col]++; this.say('match', { t: q.col }); this.pending.shift(); this.settle(); }
  steal(t) { need(this.pending[0]?.k === 'steal' && t !== 'W' && this.rival.tok[t] > 0, 'Nothing to take.'); this.rival.tok[t]--; this.me.tok[t]++; this.say('steal', { t }); this.pending.shift(); this.settle(); }
  elder(id) { need(this.pending[0]?.k === 'elder' && this.elders.includes(id), 'Pick an elder.'); this.pending.shift(); this.elders.splice(this.elders.indexOf(id), 1); this.me.elders.push(id); this.say('elder', { id }); this.abilities(ELDERS[id].ab, null); this.settle(); }
  discard(t) { need(this.pending[0]?.k === 'discard' && this.me.tok[t] > 0, 'Pick a token you hold.'); this.me.tok[t]--; this.bag.push(t); this.pending.shift(); this.settle(); }
  gain(p) { if (this.favours > 0) { this.favours--; this.players[p].fav++; } else if (this.players[1 - p].fav > 0) { this.players[1 - p].fav--; this.players[p].fav++; } }
  settle() {
    this.moves++;
    while (this.pending[0]?.k === 'steal' && !KINDS.some((k) => k !== 'W' && this.rival.tok[k])) this.pending.shift();
    if (this.pending.length) return;
    if (total(this.me.tok) > 10) { this.pending.push({ k: 'discard' }); return; }
    const p = this.turn, col = BASIC.find((c) => this.colour(p, c) >= 10);
    this.why = this.points(p) >= 20 ? 'points' : this.paws(p) >= 10 ? 'paws' : col ? 'colour' : '';
    if (this.why) { this.winner = p; this.wonBy = col ?? null; return; }
    if (this.extra) this.say('again'); else this.turn = 1 - p;
    this.extra = false; this.refilled = false;
  }
}
