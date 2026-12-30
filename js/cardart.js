// Draws card faces and backs on a canvas. The same picture goes on the clay cards and in the dialogs.
import { CARDS, ELDERS, TOKEN, NAMES } from './cards.js';
const F = '"Grandstander", "Trebuchet MS", sans-serif', INK = '#33261f', pics = {};
export async function loadArt() {
  const names = [...Object.keys(NAMES), ...Object.keys(TOKEN).map((k) => 'tok' + k)];
  await Promise.all([...names.map(async (n) => { const i = new Image(); i.src = `img/${n}.webp`; try { await i.decode(); pics[n] = i; } catch { /* the card still shows its numbers */ } }),
    document.fonts.load(`800 40px ${F}`).catch(() => {}), document.fonts.load(`700 40px ${F}`).catch(() => {})]);
}
const BAND = { A: '#d3c5a4', B: '#5aa9d2', C: '#7fb956', D: '#de6a4c', E: '#5d6072', copy: '#a184c4', none: '#e9b440' };
const box = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const text = (g, s, x, y, size, fill = INK, align = 'center', weight = 800) => { g.font = `${weight} ${size}px ${F}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = fill; g.fillText(s, x, y); };
const token = (g, k, x, y, s) => pics['tok' + k] && g.drawImage(pics['tok' + k], x - s / 2, y - s / 2, s, s);
export function paw(g, x, y, s, fill = INK) {
  g.fillStyle = fill; const e = (a, b, r, q) => { g.beginPath(); g.ellipse(x + a * s, y + b * s, r * s, q * s, 0, 0, 7); g.fill(); };
  e(0, 0.18, 0.3, 0.25); e(-0.36, -0.08, 0.11, 0.15); e(-0.13, -0.32, 0.12, 0.16); e(0.13, -0.32, 0.12, 0.16); e(0.36, -0.08, 0.11, 0.15);
}
// Ability signs: a circling arrow, a mask of dots, a plus, an acorn, a grabbing arrow.
export function sign(g, a, x, y, r) {
  g.fillStyle = '#fff7e4'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.lineWidth = r * 0.12; g.strokeStyle = INK; g.stroke();
  g.save(); g.translate(x, y); g.scale(r, r); g.lineWidth = 0.18; g.lineCap = g.lineJoin = 'round'; g.fillStyle = INK; g.beginPath();
  if (a === 'TURN') { g.arc(0, 0, 0.46, -0.6, 4.2); g.stroke(); g.beginPath(); g.moveTo(-0.02, -0.12); g.lineTo(0.72, 0.02); g.lineTo(0.56, -0.7); g.fill(); }
  if (a === 'COPY') ['#de6a4c', '#e9b440', '#7fb956', '#5aa9d2'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 0.66, i * Math.PI / 2, (i + 1) * Math.PI / 2); g.fill(); });
  if (a === 'MATCH') { g.moveTo(-0.45, 0); g.lineTo(0.45, 0); g.moveTo(0, -0.45); g.lineTo(0, 0.45); g.stroke(); }
  if (a === 'FAVOUR') { g.fillStyle = '#c98a3d'; g.ellipse(0, 0.16, 0.34, 0.44, 0, 0, 7); g.fill(); g.fillStyle = '#6b4527'; g.beginPath(); g.ellipse(0, -0.2, 0.46, 0.24, 0, 0, 7); g.fill(); g.fillRect(-0.06, -0.66, 0.12, 0.3); }
  if (a === 'STEAL') { g.moveTo(0.5, -0.36); g.lineTo(-0.4, -0.36); g.moveTo(-0.12, -0.6); g.lineTo(-0.42, -0.36); g.lineTo(-0.12, -0.12); g.moveTo(-0.45, 0.4); g.lineTo(0.5, 0.4); g.stroke(); }
  g.restore();
}
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; c.style.aspectRatio = `${w} / ${h}`; return c; }
const cache = {};
export function face(id) {
  if (cache[id]) return cache[id];
  const W = 360, H = 500, c = canvas(W, H), g = c.getContext('2d'), elder = ELDERS[id], d = elder ?? CARDS[id], col = elder ? '#c9a3d9' : BAND[d.bonus];
  g.fillStyle = '#f6ead0'; g.fillRect(0, 0, W, H);
  const im = pics[d.animal]; g.save(); box(g, 14, 98, W - 28, elder ? 300 : 388, 26); g.clip(); g.fillStyle = col; g.fillRect(0, 0, W, H);
  if (im) { const h = elder ? 300 : 388, s = h / im.height, w = im.width * s; if (!elder && +id.slice(2) % 2 === 0) { g.translate(W, 0); g.scale(-1, 1); } g.drawImage(im, (W - w) / 2, 98, w, h); }
  g.restore();
  g.fillStyle = col; box(g, 0, 0, W, 112, 0); g.fill();
  const light = !elder && ['E'].includes(d.bonus) ? '#fff7e4' : INK;
  if (d.pts) text(g, d.pts, 48, 64, 96, light);
  let x = d.pts ? 118 : 48; for (let i = 0; i < (d.paws ?? 0); i++, x += 56) paw(g, x, 60, 58, light);
  if (!elder) {
    if (d.bonus === 'copy') sign(g, 'COPY', W - 56, 58, 42);
    else for (let i = 0; i < d.n; i++) { const bx = W - 56 - i * 78; g.fillStyle = '#fff7e4'; g.beginPath(); g.arc(bx, 58, 45, 0, 7); g.fill(); token(g, d.bonus, bx, 58, 68); }
  }
  d.ab.filter((a) => a !== 'COPY').forEach((a, i) => sign(g, a, elder ? W - 58 : W - 56, elder ? 58 : 164 + i * 90, elder ? 44 : 38));
  if (elder) text(g, NAMES[d.animal], W / 2, 448, 58);
  else {
    const list = Object.entries(d.cost), n = list.length;
    list.forEach(([k, q], i) => { const y = H - 58 - (n - 1 - i) * 88; g.fillStyle = 'rgba(255,247,228,.95)'; box(g, 16, y - 42, 156, 84, 42); g.fill(); text(g, q, 54, y + 6, 78); token(g, k, 121, y, 78); });
  }
  return (cache[id] = c);
}
export function back(level) {
  const k = 'b' + level; if (cache[k]) return cache[k];
  const W = 360, H = 500, c = canvas(W, H), g = c.getContext('2d');
  g.fillStyle = ['', '#6f9a4f', '#d2933a', '#3f7f9c'][level]; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(255,247,228,.55)'; g.lineWidth = 8; box(g, 24, 24, W - 48, H - 48, 28); g.stroke();
  paw(g, W / 2, H / 2 - 10, 190, '#fff7e4'); for (let i = 0; i < level; i++) { g.fillStyle = '#fff7e4'; g.beginPath(); g.arc(W / 2 + (i - (level - 1) / 2) * 50, H - 84, 16, 0, 7); g.fill(); }
  return (cache[k] = c);
}
