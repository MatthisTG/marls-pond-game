// Input, panels and turns. The rules are in logic.js, the clay in scene.js, the mage's thinking in ai.js.
import { mountStage } from '../clay/stage/stage.js';
import * as table from './scene.js';
import * as art from './cardart.js';
import { CARDS, ELDERS, TOKEN, KINDS, BASIC, NAMES, ABILITY } from './cards.js';
import { Game, SPIRAL, total } from './logic.js';
import { think } from './ai.js';
import { flip, clean, newCode, link } from './net.js';

const $ = (s) => document.querySelector(s), dlg = $('#dlg'), KEY = 'marls-pond-1', wait = (ms) => new Promise((r) => setTimeout(r, ms));
const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private window */ } } };
const img = (k) => `<img src="img/tok${k}.webp" alt="${TOKEN[k].name}">`;
const ICON = {
  star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3 6.6 7 .8-5.200 4.800 1.500 7L12 17.600 5.700 21.200l1.500-7L2 9.400l7-.8z"/></svg>',
  paw: '<svg viewBox="0 0 24 24" fill="currentColor"><ellipse cx="12" cy="16" rx="6" ry="5"/><ellipse cx="4.500" cy="10.500" rx="2.200" ry="3"/><ellipse cx="9.300" cy="5.500" rx="2.300" ry="3.200"/><ellipse cx="14.700" cy="5.500" rx="2.300" ry="3.200"/><ellipse cx="19.500" cy="10.500" rx="2.200" ry="3"/></svg>',
  one: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="12" height="16" rx="2.500" opacity=".5"/><rect x="9" y="6" width="12" height="16" rx="2.500"/></svg>',
  nut: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11 1h2v4h-2z"/><path d="M3 10c0-4 4-6 9-6s9 2 9 6z"/><path d="M5 12h14c0 6-4 9-7 11-3-2-7-5-7-11z" opacity=".7"/></svg>' };
let g, stage, view, sel = [], mode = null, held = null, busy = false, level = 'sly', muted = false, run = 0, hits = {}, started = false;
let card = null, zoomed = null, touch = false;      // the card in your hand right now, the part of the table you zoomed in on, and whether you use a finger
// Who sits across the table: 'ai' (Marl), 'net' (a friend online) or 'pass' (a friend on this device)
let vs = 'ai', seat = 0, net = null, wire = null;
const ONLINE = !self.claude && !/claude/.test(location.hostname);      // claude.ai pages may not open direct links
const foe = () => (vs === 'ai' ? 'Marl' : vs === 'net' ? 'Friend' : `Player ${seat ? 1 : 2}`), me0 = () => (vs === 'pass' ? `Player ${seat + 1}` : 'You');
const save = () => store.set({ g, level, muted, vs, seat, net });

// ---- sound: soft clay plops
let ac; const plop = (f = 300, n = 1) => { if (muted) return; try { ac ??= new (self.AudioContext || self.webkitAudioContext)(); ac.resume(); for (let i = 0; i < n; i++) { const t = ac.currentTime + i * 0.11, o = ac.createOscillator(), v = ac.createGain(); o.frequency.setValueAtTime(f * (1 + i * 0.12), t); o.frequency.exponentialRampToValueAtTime(f * 0.45, t + 0.12); v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(0.16, t + 0.012); v.gain.exponentialRampToValueAtTime(0.0001, t + 0.16); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + 0.18); } } catch { /* no sound */ } };

// ---- panels
const goals = (p) => { const best = BASIC.reduce((a, c) => (g.colour(p, c) > g.colour(p, a) ? c : a), 'A'), b = g.best(p);
  return `<div class="goals"><span class="goal" title="Points">${ICON.star}<span class="n">${g.points(p)}</span>/20</span><span class="goal" title="Paw prints">${ICON.paw}<span class="n">${g.paws(p)}</span>/10</span><span class="goal" title="Points in one colour${b ? ': ' + TOKEN[best].name : ''}">${ICON.one}<span class="n">${b}</span>/10</span><span class="goal" title="Acorns">${ICON.nut}<span class="n">${g.players[p].fav}</span></span></div>`; };
const copyOf = (c) => { const n = document.createElement('canvas'); n.width = c.width; n.height = c.height; n.getContext('2d').drawImage(c, 0, 0); return n; };
const label = (k, text, on = true) => { hits[k].setAttribute('aria-label', text); hits[k].disabled = !on; };
function paint() {
  $('#rival').innerHTML = `<div class="who">${foe()}</div>${goals(1)}`; $('#you').innerHTML = `<div class="who">${me0()}</div>${goals(0)}`;
  const me = g.players[0], all = [...g.onOffer(), ...me.reserved], covered = document.body.classList.contains('hide');
  if (card && !(card.startsWith('deck') ? g.decks[card[4]].length : all.includes(card))) card = null;
  view.choose(sel); view.afford(covered ? [] : all.filter((id) => g.canBuy(id, 0))); view.showElders(g.elders);
  const mine = g.turn === 0 && !busy && g.winner == null;
  for (let i = 0; i < 25; i++) { const t = g.board[i]; label('t' + i, t ? `${TOKEN[t].name}, row ${((i / 5) | 0) + 1}, column ${i % 5 + 1}${sel.includes(i) ? ', chosen' : ''}` : 'Empty', t && mine); }
  for (const l of [1, 2, 3]) { g.market[l].forEach((id, i) => label(`m${l}${i}`, id ? words(id) : 'Empty', id)); label('d' + l, `Level ${l} deck, ${g.decks[l].length} cards`, g.decks[l].length); }
  for (const p of [0, 1]) {
    const q = g.players[p], whose = p ? `${foe()}'s` : 'Your';
    for (const k of KINDS) {
      const n = q.tok[k], b = BASIC.includes(k) ? g.bonus(p, k) : 0, on = mine && n > 0 && (p ? g.phase === 'steal' && k !== 'W' : g.phase === 'discard');
      label(p + k, `${whose} ${TOKEN[k].many}: ${n}${b ? `, and ${b} off every price` : ''}`, on); hits[p + k].innerHTML = (n ? `<b>${n}</b>` : '') + (b ? `<i>+${b}</i>` : ''); hits[p + k].title = `${TOKEN[k].name}: ${n}${b ? `, +${b} from cards` : ''}`;
    }
    for (const i of [0, 1, 2]) label(`${p}h${i}`, p || covered ? 'Hidden reserved card' : q.reserved[i] ? `Reserved: ${words(q.reserved[i])}` : 'Empty', !p && !covered && q.reserved[i] && zoomed === 'z0hand');
    label(p + 'den', `${whose} bought cards: ${q.cards.length}`, true); hits[p + 'den'].innerHTML = q.cards.length ? `<b>${q.cards.length}</b>` : '';
  }
  $('#back').hidden = !canBack(); $('#hits').classList.toggle('dim', !!card); sheet(); bar();
}
const costWords = (c) => Object.entries(c).map(([k, n]) => `${n} ${n > 1 ? TOKEN[k].many : TOKEN[k].name.toLowerCase()}`).join(', ');
const words = (id) => { const c = CARDS[id]; return `${NAMES[c.animal]}, ${c.pts} points${c.paws ? `, ${c.paws} paw prints` : ''}, costs ${costWords(c.cost)}${g.canBuy(id, 0) ? ', you can buy it' : ''}`; };
function bar(msg) {
  const el = $('#bar'), out = [], add = (label, fn, cls = '') => out.push([label, fn, cls]); let say = msg;
  if (g.winner != null) { say ??= g.winner === 0 ? `${me0()} win${vs === 'pass' ? 's' : ''}!` : `${foe()} wins.`; add('Play again', () => start(true), 'go'); }
  else if (g.turn === 1) say ??= vs === 'ai' ? 'Marl is thinking…' : vs === 'net' ? (wire?.up() ? 'Your friend is choosing…' : 'Your friend is offline. Waiting for them…') : '';
  else if (busy) say ??= '';
  else if (g.phase === 'match') say ??= `Forage: pick one ${TOKEN[g.pending[0].col].name.toLowerCase()} from the pond.`;
  else if (g.phase === 'discard') say ??= `You hold ${total(g.me.tok)} tokens and can keep 10. Pick one to put back.`;
  else if (g.phase === 'steal') say ??= `Pilfer: pick one of ${vs === 'net' ? "your friend's" : foe() + "'s"} tokens.`;
  else if (g.phase !== 'main') { say ??= 'You have a choice to make.'; add('Choose', ask, 'go'); }
  else if (mode === 'nut') { say ??= 'Acorn: pick any token except a koi.'; add('Cancel', back); }
  else if (mode === 'koi') { say ??= 'Pick the koi you want to keep.'; add('Cancel', back); }
  else {
    if (sel.length) {
      const got = sel.map((i) => g.board[i]), gift = (got.length === 3 && new Set(got).size === 1) || got.filter((t) => t === 'R').length === 2;
      say ??= gift ? `Taking these gives ${vs === 'net' ? 'your friend' : foe()} an acorn.` : sel.length < 3 ? 'Add a neighbour in line, or take these.' : 'Three in a row.';
      add(`Take ${sel.length}`, takeSel, 'go'); add('Put back', () => { sel = []; paint(); });
    } else say ??= g.hasMove() ? !g.board.some((t) => t && t !== 'W') ? (g.bag.length && !g.refilled ? 'Nothing to gather: refill the pond or pick a card.' : 'Nothing to gather: pick a card.') : 'Pick up to 3 tokens in a line, or pick a card.' : g.bag.length && !g.refilled ? 'No moves left: refill the pond.' : 'No moves left.';
    if (g.me.fav && !g.refilled && !sel.length) add(`Use acorn (${g.me.fav})`, () => { mode = 'nut'; paint(); });
    if (g.bag.length && !g.refilled && !sel.length) add('Refill pond', () => act('refill'));
    if (!g.hasMove() && (g.refilled || !g.bag.length)) add('Pass', () => act('pass'));
  }
  el.replaceChildren(); if (say) { const s = document.createElement('span'); s.textContent = say; el.append(s); }
  for (const [l, f, c] of out) { const b = document.createElement('button'); b.className = 'btn ' + c; b.textContent = l; b.onclick = f; el.append(b); }
}
let quiet; function speak(s, ms = 3200) { const b = $('#bubble'); b.textContent = s; b.hidden = !s; clearTimeout(quiet); if (ms) quiet = setTimeout(() => { b.hidden = true; }, ms); }

// ---- your moves
async function act(name, ...args) {
  if (busy) return;
  const fav = g.players[1].fav, was = g.turn;
  try { g[name](...args); } catch (e) { bar(e.message); return; }
  sel = []; mode = held = card = null; busy = true; if (zoomed && !(g.phase === 'discard' && g.turn === 0)) zoom(null); plop(name === 'refill' ? 220 : name === 'buy' ? 420 : 320, name === 'refill' ? 5 : 2);
  view.sync(g, name === 'refill' || name === 'discard' ? null : was); view.pick(null); save(); paint(); tell(name);
  if (g.players[1].fav > fav) speak('An acorn for me? Lovely.');
  const me = run; await wait(name === 'spendFavour' || name === 'discard' ? 300 : 900); if (me !== run) return;
  busy = false; next();
}
function next() {
  paint();
  if (g.winner != null) return finish();
  if (g.turn === 1) return vs === 'ai' ? mageTurn() : vs === 'pass' ? handOver() : undefined;
  if (g.phase === 'discard') return zoom('z0tok'); if (g.phase === 'steal') return zoom('z1tok');
  if (g.phase === 'elder') return ask();
  if (g.log.at(-1)?.kind === 'again' && g.log.at(-1).p === 0) bar('Extra turn! Go again.');
}
function takeSel() { act('take', sel); }
function tapToken(i) {
  if (busy || g.turn !== 0 || !g.board[i]) return;
  if (g.phase === 'match') return act('match', i);
  if (g.phase !== 'main') return next();
  if (mode === 'nut') return act('spendFavour', i);
  if (mode === 'koi') return g.board[i] === 'W' ? act('reserve', held, i) : bar('That one is no koi. Pick a golden fish.');
  if (g.board[i] === 'W') return bar('Koi only come with a reserved card. Pick a card to reserve it.');
  if (sel.includes(i)) return touch ? putBack(i) : undefined;      // a mouse puts back with the right button
  const more = [...sel, i], mid = sel.length === 1 ? (sel[0] + i) / 2 : NaN;
  sel = g.canTake(more) ? more : Number.isInteger(mid) && g.canTake([...more, mid]) ? [...more, mid] : [i];
  plop(500); paint();
}
function putBack(i) { const rest = sel.filter((x) => x !== i); sel = rest.length === 2 && !g.canTake(rest) ? [rest[0]] : rest; plop(300); paint(); }
function reserve(src) { const k = g.board.flatMap((t, i) => (t === 'W' ? [i] : [])); if (k.length === 1) return act('reserve', src, k[0]); drop(); if (zoomed) zoom(null); mode = 'koi'; held = src; sel = []; paint(); }

// ---- left goes in, right goes back: the same everywhere
function pickCard(id) { if (dlg.open) return; card = id; sel = []; view.pick(id); plop(420); paint(); }
function drop() { if (!card) return; card = null; view.pick(null); paint(); }
const canBack = () => !!(card || zoomed || sel.length || mode);
function back(e) {
  if (dlg.open) { if (dlg.dataset.shut) dlg.close(); return; }
  const at = e?.target?.closest?.('[data-k]')?.dataset.k, i = at?.[0] === 't' ? +at.slice(1) : -1;
  if (card) { plop(300); return drop(); }
  if (mode) { mode = held = null; plop(300); return paint(); }
  if (sel.length) return putBack(sel.includes(i) ? i : sel.at(-1));
  if (zoomed) zoom(null);
}
addEventListener('pointerdown', (e) => { touch = e.pointerType === 'touch'; }, true);
addEventListener('contextmenu', (e) => { if (e.target.closest?.('input')) return; e.preventDefault(); back(e); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !dlg.open) back(); });

// Zoom: the picture is stretched while it moves, then drawn again sharp where it stops.
let gliding = null;
function zoom(name) {
  if (name === zoomed && name) return paint();
  const from = view.view(), to = view.focus(name), world = $('#world'), W = world.clientWidth, H = world.clientHeight;
  zoomed = name; gliding?.cancel(); gliding = null; if (name) plop(260);
  const x = Math.min(from[0], to[0]), y = Math.min(from[1], to[1]), s = Math.max(from[0] + from[2] - x, to[0] + to[2] - x, from[1] + from[3] - y, to[1] + to[3] - y), all = [x, y, s, s];
  const lens = (r) => { const k = s / r[2]; return `translate(${-(r[0] - x) / s * W * k}px, ${-(r[1] - y) / s * H * k}px) scale(${k})`; };
  const land = () => { gliding = null; world.classList.remove('gliding'); if (view.view().join() !== to.join()) view.setView(to); stage.redraw(); place(); };
  paint();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || from.join() === to.join()) return land();
  if (from.join() !== all.join()) view.setView(all); stage.redraw(); place(); world.classList.add('gliding');
  const a = gliding = world.animate([{ transform: lens(from) }, { transform: lens(to) }], { duration: 380, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
  a.onfinish = () => { if (gliding !== a) return; land(); a.cancel(); };
}

// ---- dialogs
const open = (html, shut = true) => { dlg.innerHTML = html; dlg.dataset.shut = shut ? '1' : ''; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; dlg.querySelectorAll('[data-x]').forEach((b) => { b.onclick = () => dlg.close(); }); };
dlg.addEventListener('cancel', (e) => { if (!dlg.dataset.shut) e.preventDefault(); });
dlg.addEventListener('click', (e) => { if (e.target === dlg && dlg.dataset.shut) dlg.close(); });
const why = () => (g.winner != null ? 'The game is over.' : g.turn !== 0 || busy ? 'Wait for your turn.' : g.phase !== 'main' ? 'Finish your choice first.' : '');
const reserveWhy = () => why() || (g.players[0].reserved.length >= 3 ? 'You already hold 3 reserved cards.' : !g.board.includes('W') ? 'There is no koi in the pond.' : '');
function sheet() {
  const el = $('#sheet'); el.hidden = !card; if (!card) return;
  const cant = reserveWhy(), done = '<button class="btn" data-back>Put back</button>', res = `<button class="btn" id="res" ${cant ? 'disabled' : ''}>Reserve, take a koi</button>`;
  if (card.startsWith('deck')) { const l = +card[4]; el.innerHTML = `<h2>Level ${l} deck</h2><p>${g.decks[l].length} cards left. Reserve the top one unseen and take a koi, a token that stands in for any other.</p>${cant ? `<p>${cant}</p>` : ''}<div class="row">${res}${done}</div>`; }
  else {
    const id = card, c = CARDS[id], pr = g.price(0, id), mine = g.players[0].reserved.includes(id), can = !why() && g.canBuy(id), cols = c.bonus === 'copy' ? g.copyColours(0) : [];
    const gives = [c.pts && `${c.pts} point${c.pts > 1 ? 's' : ''}`, c.paws && `${c.paws} paw print${c.paws > 1 ? 's' : ''}`, c.n && c.bonus !== 'copy' && `${c.n} ${TOKEN[c.bonus].name.toLowerCase()} off every later card`].filter(Boolean).join(', ');
    const pay = costWords(pr.pay), state = pr.ok ? (c.bonus === 'copy' && !cols.length ? 'You need a card with a colour first, so this one has something to mimic.' : pay ? `You would pay ${pay}.` : 'Free for you: your cards cover it all.') : `You are ${pr.short} token${pr.short > 1 ? 's' : ''} short.`;
    el.innerHTML = `<h2>${NAMES[c.animal]}</h2>${gives ? `<p>Gives ${gives}.</p>` : ''}${c.ab.map((a) => `<p><b>${ABILITY[a][0]}.</b> ${ABILITY[a][1]}</p>`).join('')}<p>Costs ${costWords(c.cost)}. ${state}</p>${why() ? `<p>${why()}</p>` : !mine && cant ? `<p>${cant}</p>` : ''}${can && cols.length ? '<p><b>Buy it as:</b></p>' : ''}<div class="row">${can ? (c.bonus === 'copy' ? cols.map((k) => `<button class="btn go" data-buy="${k}">${TOKEN[k].name}</button>`).join('') : '<button class="btn go" data-buy="">Buy</button>') : ''}${mine ? '' : res}${done}</div>`;
    el.querySelectorAll('[data-buy]').forEach((b) => { b.onclick = () => act('buy', id, b.dataset.buy || null); });
  }
  el.querySelector('[data-back]').onclick = back; if ($('#res')) $('#res').onclick = () => reserve(card);
}
const pickRow = (list, draw, fn) => { const r = document.createElement('div'); r.className = 'pick'; for (const k of list) { const b = document.createElement('button'); draw(b, k); b.onclick = () => { dlg.close(); fn(k); }; r.append(b); } dlg.append(r); };
const elderText = (e) => `${e.pts} points${e.ab.length ? `, ${ABILITY[e.ab[0]][0].toLowerCase()}` : ''}`;
function ask() {
  if (g.phase === 'elder') { open('<h2>An elder joins you</h2><p>Your paw prints caught their eye. Choose one.</p>', false); pickRow(g.elders, (b, id) => { b.append(copyOf(art.face(id)), elderText(ELDERS[id])); }, (id) => act('elder', id)); }
}
function collection(p) {
  const q = g.players[p]; open(`<h2>${p ? `${foe()}'s cards` : 'Your cards'}</h2>`);
  for (const c of [...BASIC, 'none']) { const l = q.cards.filter((x) => x.col === c); if (!l.length) continue; const h = document.createElement('p'), f = document.createElement('div'); h.innerHTML = c === 'none' ? '<b>No colour</b>' : `<b>${TOKEN[c].name}</b>: ${g.bonus(p, c)} off, ${g.colour(p, c)} of 10 points`; f.className = 'fan'; l.forEach((x) => f.append(copyOf(art.face(x.id)))); dlg.append(h, f); }
  if (q.elders.length) { const f = document.createElement('div'); f.className = 'fan'; q.elders.forEach((e) => f.append(copyOf(art.face(e)))); dlg.append('Elders', f); }
  if (!q.cards.length) dlg.append(p ? 'Nothing yet.' : 'Nothing yet. Buy a card and its colour makes later ones cheaper.');
  if (p && q.reserved.length) { const n = document.createElement('p'); n.textContent = `Also hiding ${q.reserved.length} reserved card${q.reserved.length > 1 ? 's' : ''}.`; dlg.append(n); }
  const r = document.createElement('div'); r.className = 'row'; r.innerHTML = '<button class="btn" data-x>Close</button>'; dlg.append(r); r.firstChild.onclick = () => dlg.close();
}
function elderSheet() { open('<h2>The elders</h2><p>Reach 3 paw prints and you choose one of these. Reach 6 and you choose another.</p>'); const f = document.createElement('div'); f.className = 'pick'; g.elders.forEach((id) => { const b = document.createElement('div'); b.append(copyOf(art.face(id)), elderText(ELDERS[id])); b.style.width = '108px'; f.append(b); }); dlg.append(f); const r = document.createElement('div'); r.className = 'row'; r.innerHTML = '<button class="btn">Close</button>'; r.firstChild.onclick = () => dlg.close(); dlg.append(r); }
const RULES = `<p><b>Left click goes in, right click goes back.</b> Left picks up a token or a card, or zooms in on a tray, the pond or the cards. Right puts it back, or zooms out. The Escape key does the same as a right click. On a touch screen, tap to go in and use the Back button.</p><p><b>Win</b> at the end of your turn with 20 points, 10 paw prints, or 10 points in one colour.</p><p><b>Each turn, do one of these:</b></p><ul><li><b>Gather</b> 1 to 3 tokens that touch in a straight line, with no gap or koi between them. Three alike, or both lotuses, gives your rival an acorn.</li><li><b>Reserve</b> a card and take a koi. A koi stands in for any token. Hold up to 3 reserved cards: they stand beside your tray.</li><li><b>Buy</b> a card. Its colour takes 1 off that token in every later price. A gold rim means you can afford it.</li></ul><p><b>Before that, if you like:</b> spend acorns to take any one token each, then refill the pond from the bag, which gives your rival an acorn.</p><p>Paw prints 3 and 6 each bring an elder. You can keep 10 tokens at the end of a turn.</p>
<p><b>Signs on cards</b></p><ul>${Object.values(ABILITY).map(([n, t], i) => `<li><canvas width="60" height="60" data-sign="${Object.keys(ABILITY)[i]}" style="width:26px;vertical-align:middle"></canvas> <b>${n}.</b> ${t}</li>`).join('')}</ul>`;
const signs = () => dlg.querySelectorAll('[data-sign]').forEach((c) => art.sign(c.getContext('2d'), c.dataset.sign, 30, 30, 26));
function rules() { open(`<h2>How to play</h2>${RULES}<div class="row"><button class="btn go" id="ok">Got it</button></div>`); signs(); $('#ok').onclick = () => dlg.close(); }
function menu() {
  open(`<h2>Marl's Pond</h2><div class="row"><button class="btn" id="how">How to play</button><button class="btn" id="snd">Sound: ${muted ? 'off' : 'on'}</button><button class="btn" id="new">New game</button><button class="btn" data-x>Close</button></div>`);
  $('#how').onclick = () => rules(); $('#snd').onclick = () => { muted = !muted; save(); menu(); }; $('#new').onclick = () => hello(g.winner == null);
}
function hello(saved) {
  open(`<h2>Marl's Pond</h2><p>Marl the axolotl keeps the pond. Gather pebbles, leaves and dew, win the animals to your side, and beat whoever sits across the table.</p>${saved ? `<div class="row"><button class="btn go" id="on">Carry on${vs === 'net' ? ' with your friend' : ''}</button></div>` : ''}<p style="margin-top:16px"><b>New game with a friend</b></p><div class="row" style="margin-top:8px">${ONLINE ? '<button class="btn" id="net">Online, by link</button>' : ''}<button class="btn" id="pass">On this device</button></div><p style="margin-top:16px"><b>New game against Marl</b></p><div class="row" style="margin-top:8px"><button class="btn" data-lv="gentle">Gentle</button><button class="btn" data-lv="sly">Sly</button></div><div class="row"><button class="btn" id="how">How to play</button></div>`, saved || started);
  if (saved) $('#on').onclick = () => { const go = !started; started = true; dlg.close(); if (go) { if (vs === 'net') connect(); next(); } }; $('#how').onclick = () => rules();
  if ($('#net')) $('#net').onclick = () => { solo('net'); net = { role: 'host', code: newCode(), epoch: 0 }; invite(); connect(); };
  $('#pass').onclick = () => { solo('pass'); seat = 0; start(true); }; dlg.querySelectorAll('[data-lv]').forEach((b) => { b.onclick = () => { solo('ai'); level = b.dataset.lv; start(true); }; });
}

// ---- a friend across the table
const solo = (mode) => { wire?.stop(); wire = null; net = null; vs = mode; if (location.hash.startsWith('#join-')) history.replaceState(null, '', location.pathname); };
const tell = (name, kind = 'move') => { if (vs === 'net') wire?.send({ t: kind, name, epoch: net.epoch, g: JSON.parse(JSON.stringify(g)) }); };
const RETRY = { 'peer-unavailable': 'Your friend is not there yet. Trying again…', 'unavailable-id': 'Reopening your table…', 'browser-incompatible': 'This browser cannot open a direct link.' };
function status(m) { const s = $('#net-say'); if (s && dlg.open) s.textContent = m; }
function invite() {
  const url = `${location.origin}${location.pathname}#join-${net.code}`; started = true; run++; busy = true; sel = [];
  open(`<h2>Invite your friend</h2><p>Send them this link and keep this page open. The game starts when they join.</p><p><input id="url" readonly value="${url}" aria-label="Invite link" style="width:100%;min-height:44px;font-size:16px;padding:8px;border:2px solid #b99a63;border-radius:12px;background:#fff7e4;color:inherit"></p><p id="net-say" aria-live="polite">Waiting for your friend…</p><div class="row"><button class="btn go" id="copy">Copy link</button><button class="btn" id="stop">Cancel</button></div>`, false);
  $('#copy').onclick = async () => { try { await navigator.clipboard.writeText(url); $('#copy').textContent = 'Copied'; } catch { $('#url').select(); } }; $('#stop').onclick = quit;
}
function quit() { solo('ai'); started = false; busy = false; dlg.close(); }
function join(code) {
  solo('net'); net = { role: 'guest', code, epoch: 0 }; started = true; busy = true;
  open('<h2>Joining your friend</h2><p id="net-say" aria-live="polite">Finding their table…</p><div class="row"><button class="btn" id="stop">Cancel</button></div>', false); $('#stop').onclick = quit; connect();
}
async function connect() {
  wire?.stop(); wire = null; const mine = net;
  try {
    const w = await link({ role: net.role, code: net.code,
      onOpen: () => { if (net !== mine) return; if (net.epoch) { tell('', 'sync'); paint(); } else if (net.role === 'host') start(true); else wire.send({ t: 'hello' }); },
      onMessage: (m) => { if (net === mine) hear(m); }, onDown: () => { if (net === mine) { status('The link dropped. Trying again…'); if (net.epoch) { paint(); speak('Where did you go?'); } } },
      onError: (type) => { if (net === mine) status(RETRY[type] ?? 'The connection had a hiccup. Trying again…'); } });
    if (net !== mine) return w.stop(); wire = w;
  } catch (e) { status(e.message); }
}
function hear(m) {
  if (m?.t === 'hello') { if (net.epoch) tell('', 'sync'); return; }
  let s; try { s = clean(flip(m.g)); if (!Number.isInteger(m.epoch) || !['move', 'new', 'sync'].includes(m.t)) return; } catch { return; }
  const newer = m.epoch > net.epoch || (m.epoch === net.epoch && s.moves > g.moves) || (m.epoch === net.epoch && s.seed !== g.seed && net.role === 'guest');
  if (!newer) { if (m.t === 'sync' && (m.epoch < net.epoch || s.moves < g.moves)) tell('', 'sync'); return; }
  const fresh = m.epoch !== net.epoch || s.seed !== g.seed, had = g.players[0].fav; net.epoch = m.epoch;
  if (fresh || m.t !== 'move') { start(false, s); if (fresh) speak(g.turn ? 'My pond, my first move.' : 'After you, guest.'); busy = false; return next(); }
  g = new Game(0, s); sel = []; mode = held = null; rivalMoved(m.name); if (g.players[0].fav > had) speak('An acorn for you.');
  busy = true; paint(); const id = run; setTimeout(() => { if (id !== run) return; busy = false; next(); }, 900);
}
function handOver() {
  g = new Game(0, flip(g.toJSON())); seat = 1 - seat; busy = true; card = null; if (zoomed) zoom(null); document.body.classList.add('hide'); view.cover(true); view.sync(g, null, true); save(); paint();
  open(`<h2>Pass to ${me0()}</h2><p>${foe()} has finished. Hand over the device when you're ready.</p><div class="row"><button class="btn go" id="go">I'm ${me0()}</button></div>`, false);
  $('#go').onclick = () => { document.body.classList.remove('hide'); view.cover(false); view.sync(g, null, true); busy = false; dlg.close(); next(); };
}
function finish() {
  view.mood(g.winner === 1 ? 'glad' : 'sad'); speak(g.winner ? 'The pond stays mine!' : 'Well played!', 0); plop(g.winner ? 200 : 440, 5);
  const p = g.winner, how = { points: `${g.points(p)} points`, paws: `${g.paws(p)} paw prints`, colour: `${g.wonBy ? g.colour(p, g.wonBy) : 10} points in ${g.wonBy ? TOKEN[g.wonBy].name.toLowerCase() : 'one colour'}` }[g.why];
  const me = run; setTimeout(() => { if (me !== run) return; open(`<h2>${p ? `${foe()} keeps the pond` : vs === 'pass' ? `The pond goes to ${me0()}!` : 'The pond is yours!'}</h2><p>${p ? foe() : me0()} got there with ${how}. Final points: ${me0()} ${g.points(0)}, ${foe()} ${g.points(1)}.</p><div class="row"><button class="btn go" id="again">Play again</button><button class="btn" data-x>Look at the table</button></div>`); $('#again').onclick = () => (vs === 'ai' ? hello(false) : start(true)); }, 1500);
}

// ---- the mage's turn, one step at a time so you can follow it
const LINE = { take: (l) => `I'll take ${l.got.length === 1 ? 'a ' + TOKEN[l.got[0]].name.toLowerCase() : 'these ' + l.got.length}.`, buy: (l) => `${NAMES[CARDS[l.id].animal]}, come to me.`, reserve: (l) => (l.id ? `I'm keeping that ${NAMES[CARDS[l.id].animal].toLowerCase()} for later.` : 'A little secret.'), refill: () => 'Let it rain! Have an acorn.', spend: (l) => `An acorn for a ${TOKEN[l.t].name.toLowerCase()}.`, steal: (l) => `Your ${TOKEN[l.t].name.toLowerCase()} is mine now.`, elder: (l) => `Welcome, old ${NAMES[ELDERS[l.id].animal].toLowerCase()}.`, match: (l) => `And one more ${TOKEN[l.t].name.toLowerCase()}.`, pass: () => 'Hm. I pass.' };
function rivalMoved(name) {
  const l = g.log.filter((x) => x.p === 1 && x.kind !== 'again').at(-1); if (l && !['discard', ''].includes(name)) speak(LINE[l.kind](l));
  view.sync(g, name === 'refill' || name === 'discard' ? null : 1); plop(name === 'refill' ? 220 : 260, name === 'refill' ? 5 : 2); save(); paint();
}
async function mageTurn() {
  const me = run; busy = true; if (zoomed === 'z0tok' || zoomed === 'z1tok') zoom(null); view.mood('think'); paint(); await wait(900);
  while (me === run && g.turn === 1 && g.winner == null) {
    const m = think(g, level === 'gentle' ? 11 : 0); g[m[0]](...m.slice(1)); rivalMoved(m[0]); await wait(m[0] === 'discard' ? 150 : 1700);
  }
  if (me !== run) return; view.mood('idle'); busy = false; next();
}

// ---- starting up
function start(fresh, saved) {
  run++; started = true; busy = false; sel = []; mode = held = null; if (dlg.open) dlg.close(); speak('', 0); g = fresh ? new Game((Math.random() * 2 ** 31) | 0) : new Game(0, saved);
  card = null; if (zoomed) zoom(null); view.mood('idle'); document.body.classList.remove('hide'); view.cover(false); view.pick(null); view.sync(g, null, !fresh); if (fresh && vs === 'net') { net.epoch++; tell('', 'new'); } save(); paint(); if (!fresh) return;
  busy = true; paint(); const me = run; speak(g.turn ? 'My pond, my first move.' : 'After you, guest.'); setTimeout(() => { if (me === run) { busy = false; next(); } }, 1700);
}
function place() {
  const s = view.spots(), W = $('#stage').clientWidth, H = $('#stage').clientHeight, tall = view.tall();
  for (const [k, r] of Object.entries(s)) { const b = hits[k]; if (!b) continue; Object.assign(b.style, { left: r[0] * W + 'px', top: r[1] * H + 'px', width: (r[2] - r[0]) * W + 'px', height: (r[3] - r[1]) * H + 'px' }); }
  const m = s.zmage, b = $('#bubble'), y = Math.min(H - 60, Math.max(tall ? 90 : 84, (m[1] * 0.65 + m[3] * 0.35) * H)); b.classList.toggle('left', !tall);
  Object.assign(b.style, tall ? { left: Math.max(8, Math.min(m[2] * W + 12, W - 180)) + 'px', right: 'auto', top: y + 'px' } : { right: Math.max(8, Math.min(W - m[0] * W + 14, W - 270)) + 'px', left: 'auto', top: y + 'px' });
}
async function boot() {
  const layer = $('#hits');
  const hit = (k, fn) => { const b = document.createElement('button'); b.dataset.k = k; b.onclick = fn; layer.append(b); hits[k] = b; };
  // whole areas first, so the things on them stay on top
  for (const [k, t] of [['zmarket', 'the cards'], ['zpond', 'the pond'], ['z1tok', "your rival's tokens"], ['z1hand', "your rival's reserved cards"], ['z0tok', 'your tokens'], ['z0hand', 'your reserved cards'], ['zmage', 'your rival']]) { hit(k, () => { if (card) return drop(); zoom(k); }); hits[k].setAttribute('aria-label', `Zoom in on ${t}`); hits[k].className = 'zone'; }
  for (const l of [3, 2, 1]) { hit('d' + l, () => pickCard('deck' + l)); for (let i = 0; i < { 1: 5, 2: 4, 3: 3 }[l]; i++) hit(`m${l}${i}`, () => { const id = g.market[l][i]; if (id) pickCard(id); }); }
  hit('elders', elderSheet); hits.elders.setAttribute('aria-label', 'The elders'); for (let i = 0; i < 25; i++) hit('t' + i, () => tapToken(i));
  for (const p of [1, 0]) { for (const k of KINDS) { hit(p + k, () => act(p ? 'steal' : 'discard', k)); hits[p + k].className = p ? 'lane far' : 'lane'; } for (const i of [0, 1, 2]) hit(`${p}h${i}`, () => pickCard(g.players[0].reserved[i])); hit(p + 'den', () => collection(p)); hits[p + 'den'].className = 'den'; }
  $('#back').onclick = () => back(); $('#menu').onclick = menu;
  const old = store.get(), hot = window.claude?.hot; if (old) { level = old.level ?? level; muted = !!old.muted; if (['net', 'pass'].includes(old.vs)) { vs = old.vs; seat = old.seat ? 1 : 0; net = old.net ?? null; } if (vs === 'net' && !(ONLINE && net?.epoch)) vs = 'ai'; }
  try {
    await art.loadArt();
    g = old?.g ? new Game(0, old.g) : new Game(7); view = { choose() {}, afford() {}, showElders() {}, pick() {} }; paint();
    stage = await mountStage({ scene: table, canvas: $('#clay'), overrides: { art }, maxPixels: 4.2e6, sharp: 0.75, antialias: true });
  } catch (e) { $('#note').textContent = `The 3D table could not start here (${e.message}). Try a browser with WebGL turned on.`; return; }
  view = stage.live; view.sync(g, null, true); stage.play(); $('#load').style.opacity = 0; setTimeout(() => $('#load').remove(), 450);
  place(); new ResizeObserver(() => requestAnimationFrame(() => { gliding?.cancel(); gliding = null; $('#world').classList.remove('gliding'); if (zoomed) { view.setView(view.focus(zoomed)); } place(); })).observe($('#stage')); hot?.snapshot?.(() => ({ g, level, muted, vs, seat, net }));
  const live = () => !!g && g.winner == null && (g.moves > 0 || !!net?.epoch); busy = true; paint(); busy = false; bar('Welcome to the pond.'); dlg.addEventListener('close', () => { if (!started) hello(live()); }); 
  const code = ONLINE && /^#join-([a-z0-9]{4,16})$/.exec(location.hash)?.[1];
  if (code && !(live() && vs === 'net' && net.code === code)) join(code); else hello(live());
  addEventListener('hashchange', () => { if (/^#join-/.test(location.hash)) location.reload(); });
  self.pond = { get net() { return net; }, get wire() { return wire; }, get g() { return g; }, set g(v) { g = v; }, stage, view, zoom, back, get zoomed() { return zoomed; }, get sel() { return sel; }, get card() { return card; }, paint, act, next, start };
}
boot();
