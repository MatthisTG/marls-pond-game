// The clay table: the pond board, three rows of animal cards on logs, and the mage on the far side.
// It draws whatever state it is given: sync(game) compares it with what is on the table and moves the difference.
import { tokens, mage } from './pieces.js';
import { CARDS } from './cards.js';
import { SPIRAL } from './logic.js';
import { layered, MOVES } from './layers.js';

const SKY = 0xa8d3c4;
export const meta = { size: [1280, 640], fps: 120, seconds: 6, loop: false, still: 0, light: 'morning',
  set: { backdrop: SKY, size: 10, back: 5.2, shadowSize: 7.6 }, fastClay: true,
  lens: false }      // no lens: the cards have to be read, and it costs a full screen of work per frame;

const PITCH = 0.82, CW = 0.98, CH = CW * 500 / 360, STEP = 1.1, ROWZ = { 3: -1.62, 2: 0, 1: 1.62 }, TILT = 0.5;

export function build(ctx) {
  const { THREE, kit, scene, camera, aspect, set, art } = { ...ctx, art: ctx.meta.art };
  const { sd, op, piece, clay, ease } = kit;
  const fast = (c, o = {}) => clay(c, { fast: true, vertexColors: true, ...o });
  const layers = layered({ THREE, renderer: ctx.renderer, scene, camera });
  // What is moving right now is drawn every frame; everything at rest is part of the still picture.
  const moves = (o) => { o.traverse((m) => { m.layers.set(MOVES); const u = m.material?.userData?.clay; if (u) u.uClayBoil.value = 0; }); return o; };
  const loose = (o, on, shade = !on) => { if (!!o.userData.loose === on) return; o.userData.loose = on; layers.refresh(); o.traverse((m) => { m.layers.set(on ? MOVES : 0); if (m.isMesh && m !== o.userData.rim && !m.userData.face) m.castShadow = shade; }); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---- the pond board
  const board = new THREE.Group(); scene.add(board);
  const half = PITCH * 2.5 + 0.12;
  board.add(piece(sd.box(0, 0.05, 0, half, 0.1, half, 0.09), [-half - 0.1, 0, -half - 0.1, half + 0.1, 0.22, half + 0.1], 0x2f7f92, { seed: 40, detail: 20, dents: 5, material: { shine: 0.85, scale: 2.2, fast: true } }));
  const rim = []; for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), r = (half + 0.1) / Math.max(Math.abs(c), Math.abs(s)) ** 0.86; rim.push([c * r, 0.15, s * r]); }
  board.add(piece(sd.coil(rim, 0.17), [-half - 0.5, 0, -half - 0.5, half + 0.5, 0.4, half + 0.5], 0x9a6f45, { seed: 41, detail: 26, lumps: 1.5, material: { fast: true } }));
  const pad = piece(op.carve(0.02, sd.cylinder(0, 0.02, 0, 0.36, 0.022, 0.02), sd.box(0.3, 0.02, 0, 0.16, 0.1, 0.03, 0.01)), [-0.42, -0.02, -0.42, 0.42, 0.07, 0.42], fast(0x5fb0a8, { shine: 0.5 }), { seed: 42, detail: 44, floor: null });
  const cell = (i) => V((i % 5 - 2) * PITCH, 0.17, (((i / 5) | 0) - 2) * PITCH);
  for (let i = 0; i < 25; i++) { const p = pad.clone(); p.position.copy(cell(i)); p.position.y = 0.14; p.rotation.y = i * 2.4; board.add(p); }
  const proto = tokens({ THREE, kit });

  // ---- cards: a clay slab, a printed face, and a gold rim for the ones you can afford
  const market = new THREE.Group(); scene.add(market);
  const slab = piece(sd.box(0, 0, 0, CW / 2 + 0.03, CH / 2 + 0.03, 0.035, 0.03), [-CW / 2 - 0.08, -CH / 2 - 0.08, -0.08, CW / 2 + 0.08, CH / 2 + 0.08, 0.08], fast(0xf3e4c4), { seed: 43, detail: 38, lumps: 0.5, dents: 0, floor: null });
  const goldMat = fast(0xffc21f, { shine: 0.8 }); goldMat.emissive = new THREE.Color(0xc98500); goldMat.emissiveIntensity = 0.55;
  const faceGeo = new THREE.PlaneGeometry(CW - 0.02, CH - 0.02), tex = {};
  const material = (key, make) => tex[key] ??= (() => { const t = new THREE.CanvasTexture(make()); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.16 }); })();
  const makeCard = (key, make) => {
    const g = new THREE.Group(), s = slab.clone(), f = new THREE.Mesh(faceGeo, material(key, make)); f.position.z = 0.047; f.receiveShadow = true; f.userData.face = true;
    const r = slab.clone(); r.material = goldMat; r.scale.set(1.075, 1.055, 0.8); r.position.z = -0.012; r.visible = false; r.castShadow = false;
    g.add(s, f, r); g.userData.rim = r; g.rotation.x = -Math.PI / 2 + TILT; return g;
  };
  const colX = (c) => (c - 2.5) * STEP;
  const rise = (l) => (l - 1) * 0.36, slot = (l, i) => V(colX(i + 1), 0.4 + rise(l), ROWZ[l]);
  const log = piece(op.carve(0.03, op.rotateZ(sd.cylinder(0, 0, 0, 0.19, 3.25, 0.08), Math.PI / 2), op.union(...[0, 1, 2, 3, 4].map((i) => sd.coil([[-3.1, 0.19 * Math.cos(i * 0.5 - 1), 0.19 * Math.sin(i * 0.5 - 1)], [0, 0.2 * Math.cos(i * 0.5 - 0.9), 0.2 * Math.sin(i * 0.5 - 0.9)], [3.1, 0.19 * Math.cos(i * 0.5 - 1), 0.19 * Math.sin(i * 0.5 - 1)]], 0.018)))), [-3.4, -0.24, -0.26, 3.4, 0.26, 0.26], 0x8a6242, { seed: 44, detail: 26, lumps: 1.5, floor: -0.2, material: { fast: true } });
  for (const l of [1, 2, 3]) { const m = log.clone(); m.position.set(0, 0.36 + rise(l), ROWZ[l] - 0.62); m.rotation.x = l; market.add(m); }
  const deckG = {};
  for (const l of [1, 2, 3]) { const g = new THREE.Group(); for (let k = 0; k < 3; k++) { const c = makeCard('b' + l, () => art.back(l)); c.position.set(k * -0.02, k * 0.07, k * 0.035); g.add(c); } g.position.copy(slot(l, -1)); market.add(g); deckG[l] = g; }

  // ---- the mage, his acorns, and the bank around the table
  const marl = mage({ THREE, kit }); scene.add(moves(marl.root)); marl.root.traverse((m) => { m.receiveShadow = false; });      // he moves, the stored shadows don't
  const nut = new THREE.Group();
  nut.add(piece(op.blend(0.02, sd.ellipsoid(0, 0.15, 0, 0.13, 0.15, 0.13), sd.drop(0, 0.07, 0, 0.03, 0.01, 0.01)), [-0.17, -0.02, -0.17, 0.17, 0.33, 0.17], 0xd39a4a, { seed: 45, detail: 70, dents: 0, material: { shine: 0.6 } }),
    piece(op.blend(0.02, sd.ellipsoid(0, 0.27, 0, 0.165, 0.085, 0.165), sd.capsule([0, 0.32, 0], [0.03, 0.42, 0], 0.025, 0.02)), [-0.2, 0.15, -0.2, 0.2, 0.47, 0.2], 0x6b4527, { seed: 46, detail: 70, dents: 2, floor: null }));
  const nuts = [0, 1, 2].map((i) => { const n = nut.clone(); n.rotation.y = i; n.scale.setScalar(1.05); scene.add(n); n.userData.at = null; return n; });
  const props = new THREE.Group(); scene.add(props);
  const tuft = piece(op.union(...[0, 1, 2, 3, 4, 5].map((k) => sd.drop(k * 0.09 - 0.22, 0, Math.sin(k * 2) * 0.07, 0.055, 0.012, 0.32 + (k % 3) * 0.14))), [-0.34, -0.02, -0.16, 0.34, 0.68, 0.16], 0x6da552, { seed: 47, detail: 40, dents: 0, material: { fast: true } });
  const reed = new THREE.Group(); reed.add(piece(sd.coil([[0, 0, 0], [0.05, 1.1, 0], [0.16, 2.2, 0.02]], 0.055, 0.035), [-0.12, -0.05, -0.12, 0.3, 2.3, 0.14], 0x5f9a45, { seed: 48, detail: 30, dents: 0, material: { fast: true } }), piece(sd.capsule([0.12, 1.65, 0.01], [0.17, 2.15, 0.02], 0.11, 0.1), [-0.05, 1.45, -0.15, 0.34, 2.32, 0.18], 0x7a4b2e, { seed: 49, detail: 36, floor: null, material: { fast: true } }));
  const rock = piece(sd.ellipsoid(0, 0.16, 0, 0.42, 0.26, 0.32), [-0.5, 0, -0.4, 0.5, 0.5, 0.4], 0xa9a294, { seed: 50, detail: 26, flats: 8, material: { fast: true } });
  const lily = piece(op.carve(0.03, sd.cylinder(0, 0.03, 0, 0.55, 0.03, 0.03), sd.box(0.45, 0, 0, 0.3, 0.2, 0.05, 0.02)), [-0.62, -0.02, -0.62, 0.62, 0.1, 0.62], 0x7cb556, { seed: 51, detail: 26, material: { fast: true } });
  const scatter = (list) => { props.clear(); for (const [m, x, z, s, r = 0] of list) { const c = m.clone(); c.position.set(x, 0, z); c.scale.setScalar(s); c.rotation.y = r; props.add(c); } };

  // ---- layout: side by side on a wide screen, stacked on a phone
  let tall = null, home = [];
  const nutSpot = (who, i) => who === 0 ? V(board.position.x - 1.2 + i * 0.5, 0, board.position.z + half + 0.62) : who === 1 ? V(marl.root.position.x - 1.95 + i * 0.42, 0, marl.root.position.z + 0.95) : home[i].clone();
  const layout = (a) => {
    tall = a < 1;
    if (tall) {
      market.position.set(0, 0, -0.9); board.position.set(0, 0, 4.0); marl.root.position.set(0, 0, -4.1); marl.root.scale.setScalar(1);
      home = [0, 1, 2].map((i) => V(2.85, 0, 3.2 + i * 0.6));
      kit.frame(camera, a, { tallDir: [0, 1.35, 1], tallTarget: [0, 0, 0.62], tallWidth: 7, tallHeight: 10.4, tallFov: 26 });
      scatter([[reed, -2.6, -4.5, 1.1], [reed, 2.5, -4.6, 1.2, 1], [reed, -3.1, -4.2, 0.9, 2], [rock, 2.4, -3.8, 1, 1], [tuft, -2.3, -3.7, 1.2], [lily, -2.9, 3.4, 0.7, 1], [rock, -2.95, 5.2, 0.7, 2], [tuft, 2.9, 5.8, 1]]);
    } else {
      market.position.set(-2.72, 0, 0.25); board.position.set(3.42, 0, 0.35); marl.root.position.set(0.55, 0, -3.35); marl.root.scale.setScalar(1.12);
      home = [0, 1, 2].map((i) => V(3.0 + i * 0.5, 0, -2.45));
      kit.frame(camera, a, { target: [0.1, 0.8, -0.62], dir: [0, 0.98, 1], width: 13.4, height: 6.9, fov: 26 });
      scatter([[reed, -4.9, -4.1, 1.2], [reed, -5.6, -3.7, 0.95, 2], [reed, -4.2, -4.6, 1.35, 1], [rock, -3.4, -3.9, 1.2, 1], [tuft, -2.6, -3.7, 1.4], [tuft, -5.2, -3.2, 1.2, 1], [reed, 5.4, -4.2, 1.3, 1], [reed, 6.1, -3.8, 1, 2], [rock, 4.6, -3.7, 1.3, 2], [lily, 5.7, -2.9, 1, 1], [tuft, 3.5, -4, 1.3], [tuft, 6.4, 1.2, 1.3], [rock, 6.6, 2.6, 0.9], [lily, -6.7, 2.4, 0.9, 2], [tuft, -6.6, 1.2, 1.2, 2], [lily, 0.55, 2.7, 0.75, 4], [rock, 0.6, 1.7, 0.45], [tuft, -7.1, -2, 1.3], [rock, 7.3, -1, 1.1]]);
    }
    nuts.forEach((n, i) => { if (n.userData.at != null) n.position.copy(nutSpot(n.userData.at, n.userData.i ?? i)); });
    camera.updateMatrixWorld(); scene.updateMatrixWorld(true); layers.refresh();
  };

  // ---- moving things, one pose at a time
  let now = 0, landed = [], anims = [], mood = 'idle', castAt = -9, chosen = new Set(), gold = new Set();
  const fly = (o, to, { dur = 0.6, wait = 0, arc = 1.1, shrink = false, then = null, from = null } = {}) => { anims = anims.filter((a) => a.o !== o); if (from) o.position.copy(from); loose(o, true); anims.push({ o, from: o.position.clone(), to, t0: now + wait, dur, arc, shrink, s: o.userData.size ?? 1, then }); };
  const seat = (who, parent) => { const p = who === 0 ? V(0, 1.6, tall ? 7.4 : 4.6) : marl.root.position.clone().add(V(0, 1.9, 0.8)); return parent.worldToLocal(p); };
  const onBoard = Array(25).fill(null), onMarket = { 1: [], 2: [], 3: [] };
  const sync = (g, who = null, instant = false) => {
    if (who === 1) castAt = now; layers.refresh();
    let n = 0;
    for (const i of SPIRAL) {
      const k = g.board[i], old = onBoard[i];
      if (old && old.userData.kind !== k) { onBoard[i] = null; if (who != null && !instant) fly(old, seat(who, board), { wait: (who === 1 ? 0.3 : 0) + n++ * 0.12, shrink: true, then: () => board.remove(old) }); else board.remove(old); }
      if (k && !onBoard[i]) { const t = proto[k].clone(); t.userData.kind = k; t.userData.size = 0.98; t.scale.setScalar(0.98); t.rotation.y = ((i * 37) % 7 - 3) * 0.09; board.add(t); onBoard[i] = t; t.position.copy(cell(i)); if (!instant) { fly(t, cell(i), { from: cell(i).add(V(0, 3.4, -1)), wait: 0.1 + n++ * 0.05, dur: 0.45, arc: 0 }); } }
    }
    for (const l of [1, 2, 3]) {
      for (let i = 0; i < { 1: 5, 2: 4, 3: 3 }[l]; i++) {
        const id = g.market[l][i], old = onMarket[l][i];
        if (old && old.userData.id !== id) { onMarket[l][i] = null; if (who != null && !instant) fly(old, seat(who, market), { wait: who === 1 ? 0.3 : 0, dur: 0.75, shrink: true, then: () => market.remove(old) }); else market.remove(old); }
        if (id && !onMarket[l][i]) { const c = makeCard(id, () => art.face(id)); c.userData.id = id; market.add(c); onMarket[l][i] = c; c.position.copy(slot(l, i)); if (!instant) fly(c, slot(l, i), { from: slot(l, -1).add(V(0, 0.2, 0)), wait: 0.45, dur: 0.6, arc: 0.7 }); }
      }
      deckG[l].children.forEach((c, k) => { c.visible = g.decks[l].length > k * 4; });
    }
    const want = [...Array(g.players[0].fav).fill(0), ...Array(g.players[1].fav).fill(1), ...Array(g.favours).fill(2)], free = [...nuts], used = [0, 0, 0], place = [];
    for (const w of want) { const k = free.findIndex((x) => x.userData.at === w); place.push(k >= 0 ? free.splice(k, 1)[0] : null); }
    want.forEach((w, i) => { const o = place[i] ?? free.shift(), s = nutSpot(w, used[w]); o.userData.i = used[w]++; if (o.userData.at !== w || o.position.distanceTo(s) > 0.02) { if (instant || o.userData.at == null) o.position.copy(s); else fly(o, s, { wait: 0.3, dur: 0.8, arc: 1.4 }); o.userData.at = w; } });
  };

  // ---- where things are on screen, as fractions of the canvas, for the buttons laid over them
  const spots = () => {
    camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
    const rect = (parent, pts) => { const r = [9, 9, -9, -9]; for (const p of pts) { const q = parent.localToWorld(p.clone()).project(camera), x = (q.x + 1) / 2, y = (1 - q.y) / 2; r[0] = Math.min(r[0], x); r[1] = Math.min(r[1], y); r[2] = Math.max(r[2], x); r[3] = Math.max(r[3], y); } return r; };
    const out = {}, e = PITCH / 2, dy = CH / 2 * Math.sin(TILT), dz = CH / 2 * Math.cos(TILT);
    for (let i = 0; i < 25; i++) { const c = cell(i); out['t' + i] = rect(board, [V(c.x - e, 0.25, c.z - e), V(c.x + e, 0.25, c.z + e), V(c.x + e, 0.25, c.z - e), V(c.x - e, 0.25, c.z + e)]); }
    const card = (p) => rect(market, [-1, 1].flatMap((s) => [V(p.x + s * CW / 2, p.y + dy, p.z - dz), V(p.x + s * CW / 2, p.y - dy, p.z + dz)]));
    for (const l of [1, 2, 3]) { out['d' + l] = card(slot(l, -1)); for (let i = 0; i < { 1: 5, 2: 4, 3: 3 }[l]; i++) out[`m${l}${i}`] = card(slot(l, i)); }
    { const a = card(slot(3, 3)), b = card(slot(3, 4)); out.elders = [a[0], Math.min(a[1], b[1]), b[2], Math.max(a[3], b[3])]; } const m = marl.root.position; out.mage = rect(scene, [V(m.x - 0.9, m.y + 1.4, m.z), V(m.x + 0.9, m.y + 3, m.z)]);
    return out;
  };
  // the four elders stand as one small fan of cards at the end of the top row
  const elders = new THREE.Group(); elders.position.copy(slot(3, 3)); elders.position.x += STEP / 2; market.add(elders);
  let shown = ''; const showElders = (ids) => { if (shown === ids.join()) return; shown = ids.join(); layers.refresh(); elders.clear(); ids.forEach((id, i) => { const c = makeCard(id, () => art.face(id)), n = i - (ids.length - 1) / 2; c.scale.setScalar(0.6); c.position.set(n * 0.5 + 0.05, i * 0.035 + 0.02, Math.abs(n) * 0.07); c.rotation.z = -n * 0.13; elders.add(c); }); };

  set.exposure = 1.14; ctx.renderer.toneMappingExposure = 1.14;
  layout(aspect);
  const update = (t) => {
    now = t;
    for (const a of [...anims]) {
      const p = Math.min(1, Math.max(0, (t - a.t0) / a.dur)); if (t < a.t0 && a.arc === 0) { a.o.visible = false; continue; } a.o.visible = true;
      const q = a.arc === 0 ? p * p : ease.inOut(p); a.o.position.lerpVectors(a.from, a.to, q); a.o.position.y += Math.sin(q * Math.PI) * a.arc; if (a.shrink) a.o.scale.setScalar(a.s * (1 - 0.75 * q));
      if (p >= 1) { anims.splice(anims.indexOf(a), 1); a.then?.(); landed.push(a.o); if (!anims.length) { for (const o of landed) loose(o, false); landed = []; layers.refresh(); } }
    }
    const busy = new Set([...anims.map((a) => a.o), ...landed]);
    onBoard.forEach((o, i) => { if (!o || busy.has(o)) return; const up = chosen.has(i) ? 0.42 + Math.sin(t * 7 + i) * 0.03 : 0; loose(o, chosen.has(i), true); o.position.y = 0.17 + up; o.scale.setScalar(0.98 * (chosen.has(i) ? 1.14 : 1)); });
    for (const l of [1, 2, 3]) onMarket[l].forEach((o, i) => { if (!o || busy.has(o)) return; const s = slot(l, i), can = gold.has(o.userData.id); o.position.copy(s); if (o.userData.rim.visible !== can) { o.userData.rim.visible = can; layers.refresh(); } });
    const k = (t - castAt) / 1.1; marl.pose(t, mood === 'glad' || mood === 'sad' ? mood : k < 1 ? 'cast' : mood, k);
  };
  // Nothing flying? Then 30 drawings a second are plenty for a breathing mage.
  let drawn = -9; const draw = (t) => { if (!anims.length && t - drawn < 0.03 && t >= drawn && !force) return; force = false; drawn = t; layers.draw(); };
  let force = true; const wake = () => { force = true; };
  return { update, draw, wake, layers, resize: (a) => { layout(a); wake(); }, sync, spots, showElders, mood: (m) => { mood = m; }, choose: (s) => { wake(); chosen = new Set(s); }, afford: (s) => { gold = new Set(s); }, busy: () => anims.length > 0 };
}
