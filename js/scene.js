// The clay table: the pond board, three rows of animal cards on logs, and the mage on the far side.
// It draws whatever state it is given: sync(game) compares it with what is on the table and moves the difference.
import { tokens, mage } from './pieces.js';
import { CARDS, KINDS, TOKEN } from './cards.js';
import { SPIRAL } from './logic.js';
import { layered, MOVES } from './layers.js';

const SKY = 0xa8d3c4;
export const meta = { size: [1280, 640], fps: 120, seconds: 6, loop: false, still: 0, light: 'morning',
  set: { backdrop: SKY, size: 10, back: 5.2, shadowSize: 7.6 }, fastClay: true,
  lens: false }      // no lens: the cards have to be read, and it costs a full screen of work per frame;

const PITCH = 0.82, CW = 0.98, CH = CW * 500 / 360, STEP = 1.1, ROWZ = { 3: -1.62, 2: 0, 1: 1.62 }, TILT = 0.5;

export function build(ctx) {
  const { THREE, kit, scene, camera, aspect, art } = { ...ctx, art: ctx.meta.art };
  const { sd, op, piece, clay, ease } = kit;
  const fast = (c, o = {}) => clay(c, { fast: true, vertexColors: true, ...o });
  const layers = layered({ THREE, renderer: ctx.renderer, scene, camera });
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
    const g = new THREE.Group(), s = slab.clone(), f = new THREE.Mesh(faceGeo, material(key, make)); f.position.z = 0.047; f.receiveShadow = true; 
    const r = slab.clone(); r.material = goldMat; r.scale.set(1.075, 1.055, 0.8); r.position.z = -0.012; r.visible = false; r.castShadow = false;
    g.add(s, f, r); g.userData.rim = r; g.userData.face = f; g.rotation.x = -Math.PI / 2 + TILT; return g;
  };
  const colX = (c) => (c - 2.5) * STEP;
  const rise = (l) => (l - 1) * 0.36, slot = (l, i) => V(colX(i + 1), 0.4 + rise(l), ROWZ[l]);
  const log = piece(op.carve(0.03, op.rotateZ(sd.cylinder(0, 0, 0, 0.19, 3.25, 0.08), Math.PI / 2), op.union(...[0, 1, 2, 3, 4].map((i) => sd.coil([[-3.1, 0.19 * Math.cos(i * 0.5 - 1), 0.19 * Math.sin(i * 0.5 - 1)], [0, 0.2 * Math.cos(i * 0.5 - 0.9), 0.2 * Math.sin(i * 0.5 - 0.9)], [3.1, 0.19 * Math.cos(i * 0.5 - 1), 0.19 * Math.sin(i * 0.5 - 1)]], 0.018)))), [-3.4, -0.24, -0.26, 3.4, 0.26, 0.26], 0x8a6242, { seed: 44, detail: 26, lumps: 1.5, floor: -0.2, material: { fast: true } });
  for (const l of [1, 2, 3]) { const m = log.clone(); m.position.set(0, 0.36 + rise(l), ROWZ[l] - 0.62); m.rotation.x = l; market.add(m); }
  const deckG = {};
  for (const l of [1, 2, 3]) { const g = new THREE.Group(); for (let k = 0; k < 3; k++) { const c = makeCard('b' + l, () => art.back(l)); c.position.set(k * -0.02, k * 0.07, k * 0.035); g.add(c); } g.position.copy(slot(l, -1)); market.add(g); deckG[l] = g; }

  // ---- the mage, his acorns, and the bank around the table
  const marl = mage({ THREE, kit }); scene.add(marl.root); marl.root.traverse((m) => m.layers.set(MOVES)); marl.root.traverse((m) => { m.receiveShadow = false; });      // he moves, the stored shadows don't
  const nut = new THREE.Group();
  nut.add(piece(op.blend(0.02, sd.ellipsoid(0, 0.15, 0, 0.13, 0.15, 0.13), sd.drop(0, 0.07, 0, 0.03, 0.01, 0.01)), [-0.17, -0.02, -0.17, 0.17, 0.33, 0.17], 0xd39a4a, { seed: 45, detail: 70, dents: 0, material: { shine: 0.6 } }),
    piece(op.blend(0.02, sd.ellipsoid(0, 0.27, 0, 0.165, 0.085, 0.165), sd.capsule([0, 0.32, 0], [0.03, 0.42, 0], 0.025, 0.02)), [-0.2, 0.15, -0.2, 0.2, 0.47, 0.2], 0x6b4527, { seed: 46, detail: 70, dents: 2, floor: null }));
  
  const props = new THREE.Group(); scene.add(props);
  const tuft = piece(op.union(...[0, 1, 2, 3, 4, 5].map((k) => sd.drop(k * 0.09 - 0.22, 0, Math.sin(k * 2) * 0.07, 0.055, 0.012, 0.32 + (k % 3) * 0.14))), [-0.34, -0.02, -0.16, 0.34, 0.68, 0.16], 0x6da552, { seed: 47, detail: 40, dents: 0, material: { fast: true } });
  const reed = new THREE.Group(); reed.add(piece(sd.coil([[0, 0, 0], [0.05, 1.1, 0], [0.16, 2.2, 0.02]], 0.055, 0.035), [-0.12, -0.05, -0.12, 0.3, 2.3, 0.14], 0x5f9a45, { seed: 48, detail: 30, dents: 0, material: { fast: true } }), piece(sd.capsule([0.12, 1.65, 0.01], [0.17, 2.15, 0.02], 0.11, 0.1), [-0.05, 1.45, -0.15, 0.34, 2.32, 0.18], 0x7a4b2e, { seed: 49, detail: 36, floor: null, material: { fast: true } }));
  const rock = piece(sd.ellipsoid(0, 0.16, 0, 0.42, 0.26, 0.32), [-0.5, 0, -0.4, 0.5, 0.5, 0.4], 0xa9a294, { seed: 50, detail: 26, flats: 8, material: { fast: true } });
  const lily = piece(op.carve(0.03, sd.cylinder(0, 0.03, 0, 0.55, 0.03, 0.03), sd.box(0.45, 0, 0, 0.3, 0.2, 0.05, 0.02)), [-0.62, -0.02, -0.62, 0.62, 0.1, 0.62], 0x7cb556, { seed: 51, detail: 26, material: { fast: true } });
  const scatter = (list) => { props.clear(); for (const [m, x, z, s, r = 0] of list) { const c = m.clone(); c.position.set(x, 0, z); c.scale.setScalar(s); c.rotation.y = r; props.add(c); } };


  // ---- what each player keeps: a tray with a lane per token, a rail for reserved cards, a mat for bought ones; and the bag
  const LANE = 0.6, blend = (c, d, t) => new THREE.Color(c).lerp(new THREE.Color(d), t).getHex();
  const base = (c, seed) => piece(op.carve(0.03, sd.box(0, 0.06, 0, 2.22, 0.1, 0.78, 0.1), sd.box(0, 0.17, 0, 2.1, 0.05, 0.66, 0.05)), [-2.35, 0, -0.9, 2.35, 0.24, 0.9], c, { seed, detail: 24, dents: 4, material: { fast: true } });
  const lane = Object.fromEntries(KINDS.map((k, i) => [k, piece(sd.box(0, 0, 0, 0.25, 0.025, 0.6, 0.024), [-0.3, -0.05, -0.66, 0.3, 0.06, 0.66], blend(TOKEN[k].col, 0x8a7a60, 0.35), { seed: 60 + i, detail: 26, dents: 1, floor: null, material: { fast: true } })]));
  const rail = piece(op.rotateZ(sd.cylinder(0, 0, 0, 0.13, 1.2, 0.06), Math.PI / 2), [-1.3, -0.16, -0.18, 1.3, 0.16, 0.18], 0x8a6242, { seed: 70, detail: 30, lumps: 1.4, floor: null, material: { fast: true } });
  const mat = piece(sd.box(0, 0.03, 0, 0.5, 0.035, 0.66, 0.03), [-0.58, 0, -0.74, 0.58, 0.1, 0.74], 0x6fa544, { seed: 71, detail: 26, dents: 2, material: { fast: true } });
  const trays = [0xd9b077, 0x9a5a70].map((c, p) => {
    const t = { tok: new THREE.Group(), hand: new THREE.Group(), den: new THREE.Group() };
    t.tok.add(base(c, 72 + p)); KINDS.forEach((k, i) => { const m = lane[k].clone(); m.position.set((i - 3) * LANE, 0.125, 0); t.tok.add(m); });
    const l = rail.clone(); l.position.set(0, 0.2, -0.36); t.hand.add(l); t.den.add(mat.clone()); scene.add(t.tok, t.hand, t.den); return t;
  });
  const sack = piece(op.blend(0.1, sd.ellipsoid(0, 0.34, 0, 0.42, 0.36, 0.4), sd.cone(0, 0.6, 0, 0.2, 0.3, 0.32, 0.05)), [-0.55, 0, -0.55, 0.55, 1.02, 0.55], 0xb9824d, { seed: 74, detail: 40, dents: 5, lumps: 1.4, material: { fast: true } });
  const cord = piece(sd.coil(Array.from({ length: 17 }, (_, i) => [Math.cos(i * Math.PI / 8) * 0.24, 0.66, Math.sin(i * Math.PI / 8) * 0.24]), 0.04), [-0.34, 0.58, -0.34, 0.34, 0.74, 0.34], 0x7d3f58, { seed: 75, detail: 50, dents: 0, floor: null, material: { fast: true } });
  const bag = new THREE.Group(); bag.add(sack, cord); scene.add(bag);

  // ---- layout: side by side on a wide screen, stacked on a phone. A pose is a place, a size and a turn.
  const LEAN = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + TILT, 0, 0)), LOW = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + 0.22, 0, 0)), UP = new THREE.Quaternion();
  const pose = (p, s = 1, q = UP) => ({ p, s, q });
  let tall = null, nutAt = [[], [], []];
  const turn = (i) => new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ((i * 37) % 7 - 3) * 0.09);
  const boardPose = (i) => pose(cell(i).add(board.position), 0.98, turn(i));
  const lanePose = (p, k, j) => { const t = trays[p].tok, s = t.scale.x; return pose(V((KINDS.indexOf(k) - 3) * LANE * s, (0.15 + j * 0.03) * s, (0.2 - j * 0.24) * s).add(t.position), 0.58 * s, turn(j + 3)); };
  const slotPose = (l, i) => pose(slot(l, i).add(market.position), 1, LEAN);
  const handPose = (p, i) => { const h = trays[p].hand, s = h.scale.x * 0.72; return pose(V((i - 1) * s * 1.1, 0.4 * s + 0.03, 0).add(h.position), s, LEAN); };
  const denPose = (p, i) => { const d = trays[p].den, s = d.scale.x; return pose(V(i * 0.02, (0.2 + i * 0.09) * s, i * 0.02).add(d.position), 0.8 * s, LOW); };
  const nutPose = (w, i) => pose(nutAt[w][i].clone(), 0.95, new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), i));
  const bagPose = () => pose(bag.position.clone().add(V(0, 0.75 * bag.scale.x, 0)), 0.3);
  const put = (g, x, z, s = 1) => { g.position.set(x, 0, z); g.scale.setScalar(s); };
  const layout = (a) => {
    tall = a < 1;
    if (tall) {
      put(market, 0, -0.9); put(board, 0, 4); put(marl.root, -2.05, -5.3, 0.95); put(bag, 2.98, 2.4, 0.85);
      put(trays[0].tok, -1.12, 7.35, 0.73); put(trays[0].hand, 1.38, 7.3, 0.74); put(trays[0].den, 2.55, 7.3, 0.62);
      put(trays[1].tok, 1.35, -4.85, 0.8); put(trays[1].hand, 0.95, -6.35, 0.8); put(trays[1].den, 2.45, -6.25, 0.72);
      nutAt = [[0, 1, 2].map((i) => V(-2.95, 0, 3.7 + i * 0.5)), [0, 1, 2].map((i) => V(-0.85, 0, -4.4 - i * 0.42)), [0, 1, 2].map((i) => V(2.95, 0, 3.4 + i * 0.5))];
      kit.frame(camera, a, { tallDir: [0, 1.35, 1], tallTarget: [0, 0, 0.72], tallWidth: 7, tallHeight: 13.9, tallFov: 26 });
      scatter([[reed, -3.1, -6, 1], [reed, 3.25, -6.9, 1, 1], [reed, -0.6, -7, 1.1, 2], [tuft, -3.1, -4.3, 1], [lily, -2.95, 2.4, 0.6, 1], [rock, -2.95, 5.6, 0.55, 2], [tuft, 3, 5.6, 0.9]]);
    } else {
      put(market, -2.9, 0.1); put(board, 3.42, 0.2); put(marl.root, 0.55, -3.5, 1.08); put(bag, 6.75, -1.2);
      put(trays[0].tok, -0.95, 3.6); put(trays[0].hand, 2.75, 3.6); put(trays[0].den, -3.95, 3.6);
      put(trays[1].tok, 4.0, -3.05, 0.82); put(trays[1].hand, 4.1, -4.5, 0.82); put(trays[1].den, 5.75, -4.45, 0.82);
      nutAt = [[0, 1, 2].map((i) => V(4.55, 0, 3.1 + i * 0.45)), [0, 1, 2].map((i) => V(2.25 + i * 0.36, 0, -4.35)), [0, 1, 2].map((i) => V(6.65 + (i % 2) * 0.35, 0, 0.1 + i * 0.42))];
      kit.frame(camera, a, { target: [0.1, 0.4, -0.22], dir: [0, 1.06, 1], width: 14.2, height: 8.75, fov: 26 });
      scatter([[reed, -4.9, -4.3, 1.2], [reed, -5.7, -3.9, 0.95, 2], [reed, -4.2, -4.8, 1.35, 1], [rock, -3.4, -4.1, 1.2, 1], [tuft, -2.6, -3.9, 1.4], [tuft, -5.2, -3.4, 1.2, 1], [reed, 6.9, -4.6, 1.2, 1], [reed, 7.5, -4, 1, 2], [rock, 6.9, -3, 0.9, 2], [lily, -6.4, 3.5, 1, 2], [tuft, -5.6, 4.2, 1.2, 2], [lily, 6.1, 3.7, 1, 4], [rock, 5.5, 4.2, 0.6], [tuft, 6.9, 2.9, 1.2], [tuft, -7.3, -2, 1.3], [rock, 7.6, 1.8, 0.8]]);
    }
    settleAll(); camera.updateMatrixWorld(); scene.updateMatrixWorld(true); layers.refresh();
  };

  // ---- every token, card and acorn is one object that travels. It joins the still picture when it comes to rest.
  let last = 0, anims = [], landed = [], mood = 'idle', castAt = -9, chosen = new Set(), gold = new Set(), covered = false, picked = null, force = true, drawn = -9;
  const toks = [], cards = new Map(), nuts = [0, 1, 2].map(() => { const o = nut.clone(); scene.add(o); return { o, at: null, home: null }; });
  const everything = () => [...toks, ...cards.values(), ...nuts];
  const rectOf = (pts) => { const r = [9, 9, -9, -9]; for (const p of pts) { const q = p.clone().project(camera), x = (q.x + 1) / 2, y = (1 - q.y) / 2; r[0] = Math.min(r[0], x); r[1] = Math.min(r[1], y); r[2] = Math.max(r[2], x); r[3] = Math.max(r[3], y); } return r; };
  const box = new THREE.Box3(), boxOf = (o) => { o.updateWorldMatrix(true, true); box.setFromObject(o); const a = box.min, b = box.max; return rectOf([0, 1, 2, 3, 4, 5, 6, 7].map((i) => V(i & 1 ? a.x : b.x, i & 2 ? a.y : b.y, i & 4 ? a.z : b.z))); };
  const loose = (o, on) => { if (!!o.userData.loose === on) return; layers.touch(boxOf(o)); o.userData.loose = on; o.traverse((m) => { m.layers.set(on ? MOVES : 0); }); };
  const set = (o, h) => { o.position.copy(h.p); o.scale.setScalar(h.s); o.quaternion.copy(h.q); };
  const now = (o) => pose(o.position.clone(), o.scale.x, o.quaternion.clone());
  const fly = (it, to, { dur = 0.6, wait = 0, arc = 1, then = null } = {}) => { anims = anims.filter((a) => a.it !== it); landed = landed.filter((x) => x !== it); loose(it.o, true); it.lift = 0; it.home = to; anims.push({ it, from: now(it.o), to, e: -wait, dur, arc, then }); };
  const rest = (it, to) => { anims = anims.filter((a) => a.it !== it); it.lift = 0; it.home = to; set(it.o, to); loose(it.o, false); };
  function settleAll() { for (const it of everything()) if (it.where && !inSpread(it)) rest(it, it.where()); anims = []; landed = []; }
  const go = (it, at, where, o) => { const same = it.at === at; it.at = at; it.where = where; if (same && o !== null) return; if (o === null) rest(it, where()); else fly(it, where(), o); };
  const showFace = (it, key) => { if (it.key === key) return; it.key = key; it.o.userData.face.material = key[0] === 'b' ? material(key, () => art.back(+key[1])) : material(key, () => art.face(key)); if (!it.o.userData.loose) layers.touch(boxOf(it.o)); };
  const newCard = (id, key, from) => { const o = makeCard(key, () => (key[0] === 'b' ? art.back(+key[1]) : art.face(key))); scene.add(o); set(o, from); const it = { o, id, key, at: null, home: from, lift: 0 }; cards.set(id, it); return it; };

  const sync = (g, who = null, instant = false) => {
    if (who === 1) castAt = last;
    if (instant && picked) { if (picked.deck) { cards.delete(picked.it.id); scene.remove(picked.it.o); } picked = null; }
    if (instant) spread = null;
    let n = 0; const step = (d = 0.09) => (instant ? null : { wait: n++ * d + (who === 1 ? 0.25 : 0) });
    // tokens: match what should be there with what is; the rest goes to the bag or comes out of it
    const want = [];
    g.players.forEach((q, p) => KINDS.forEach((k) => { for (let j = 0; j < q.tok[k]; j++) want.push({ at: `${p}${k}${j}`, k, where: () => lanePose(p, k, j) }); }));
    for (const i of SPIRAL) if (g.board[i]) want.push({ at: 'b' + i, k: g.board[i], where: () => boardPose(i) });
    const spare = new Set(toks), open = want.filter((w) => { const t = toks.find((x) => spare.has(x) && x.at === w.at && x.k === w.k); if (t) spare.delete(t); return !t; });
    for (const w of open.filter((x) => x.at[0] !== 'b')) { const c = [...spare].filter((t) => t.k === w.k), t = c.find((x) => x.at[0] === 'b') ?? c[0]; if (t) { spare.delete(t); w.t = t; } }
    for (const t of spare) { toks.splice(toks.indexOf(t), 1); if (instant) { loose(t.o, true); scene.remove(t.o); } else { t.at = null; fly(t, bagPose(), { ...step(0.07), dur: 0.7, then: () => scene.remove(t.o) }); } }
    for (const w of open) { let t = w.t; if (!t) { t = { o: proto[w.k].clone(), k: w.k, at: null, lift: 0 }; scene.add(t.o); set(t.o, bagPose()); t.o.userData.loose = false; toks.push(t); loose(t.o, true); } go(t, w.at, w.where, step(w.t ? 0.11 : 0.05)); }
    // cards: one object per card on show, wherever it is
    const show = [];
    for (const l of [1, 2, 3]) g.market[l].forEach((id, i) => id && show.push({ id, at: `m${l}${i}`, key: id, where: () => slotPose(l, i) }));
    g.players.forEach((q, p) => {
      q.reserved.forEach((id, i) => show.push({ id, at: `${p}h${i}`, key: p || covered ? 'b' + CARDS[id].level : id, where: () => handPose(p, i) }));
      const l = q.cards.slice(-3); l.forEach((c, i) => show.push({ id: c.id, at: `${p}c${i}`, key: c.id, where: () => denPose(p, i) }));
    });
    const keep = new Set(show.map((s) => s.id)), fresh = show.filter((s) => !cards.has(s.id) && s.at[1] === 'h' && !instant)[0];
    if (picked?.deck) { const it = picked.it; if (fresh && CARDS[fresh.id].level === picked.deck) { cards.delete(it.id); it.id = fresh.id; it.at = null; cards.set(fresh.id, it); picked = null; } }
    for (const [id, it] of cards) if (!keep.has(id) && picked?.it !== it && !inSpread(it)) { cards.delete(id); anims = anims.filter((a) => a.it !== it); loose(it.o, true); scene.remove(it.o); }
    for (const s of show) {
      const it = cards.get(s.id) ?? newCard(s.id, s.key, instant ? s.where() : slotPose(CARDS[s.id].level, -1));
      if (it.at !== s.at && picked?.it === it) picked = null;
      if (inSpread(it)) { it.at = s.at; it.where = s.where; continue; }
      showFace(it, s.key); go(it, s.at, s.where, instant ? null : { wait: (s.at[0] === 'm' ? 0.45 : who === 1 ? 0.25 : 0), dur: 0.75, arc: 0.8 });
    }
    for (const l of [1, 2, 3]) deckG[l].children.forEach((c, k) => { const v = g.decks[l].length > k * 4; if (c.visible !== v) { c.visible = v; layers.refresh(); } });
    const wn = [...Array(g.players[0].fav).fill(0), ...Array(g.players[1].fav).fill(1), ...Array(g.favours).fill(2)].map((w, i, a) => ({ w, i: a.slice(0, i).filter((x) => x === w).length }));
    const freeN = new Set(nuts), openN = wn.filter((w) => { const t = nuts.find((x) => freeN.has(x) && x.at === `${w.w}n${w.i}`); if (t) freeN.delete(t); return !t; });
    for (const w of openN) { const t = [...freeN][0]; freeN.delete(t); go(t, `${w.w}n${w.i}`, () => nutPose(w.w, w.i), instant ? null : { wait: 0.3, dur: 0.8, arc: 1.4 }); }
    if (instant) { anims = []; landed = []; layers.refresh(); }
    force = true;
  };

  // ---- picking a card: it comes up to you, and goes back where it was
  const near = () => {
    const D = 3, at = tall ? [0, 0.42] : [-0.3, 0.02], share = tall ? 0.32 : 0.42, h = 2 * D * Math.tan(camera.fov * Math.PI / 360), w = h * camera.aspect;
    const dir = V(at[0], at[1], 0.5).unproject(camera).sub(camera.position).normalize(), f = V(0, 0, -1).applyQuaternion(camera.quaternion);
    return pose(camera.position.clone().addScaledVector(dir, D / dir.dot(f)), Math.min(share * h / CH, (tall ? 0.5 : 0.22) * w / CW), camera.quaternion.clone());
  };
  const pick = (id) => {
    if (picked && picked.id !== id) { const p = picked; picked = null; if (p.deck) fly(p.it, slotPose(p.deck, -1), { dur: 0.35, arc: 0, then: () => { cards.delete(p.it.id); scene.remove(p.it.o); } }); else fly(p.it, p.it.where(), { dur: 0.4, arc: 0 }); }
    if (id && picked?.id !== id) { const deck = id.startsWith('deck') ? +id[4] : 0; const it = deck ? newCard(id, 'b' + deck, slotPose(deck, -1)) : cards.get(id); if (it) { picked = { id, it, deck }; fly(it, near(), { dur: 0.4, arc: 0 }); it.home = null; } }
    force = true;
  };

  // ---- looking through bought cards: the whole pile comes up to you in columns by colour, and goes back on its mat.
  // list: [{ ids, ... }], one entry per column. Returns where each column stands, as fractions of the picture.
  let spread = null, dark = 0;
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x0c2422, transparent: true, opacity: 0, depthWrite: false })); veil.layers.set(MOVES); veil.visible = false; scene.add(veil);
  const inSpread = (it) => !!spread?.items.has(it);
  const arrange = (cols) => {
    const D = 3, h = 2 * D * Math.tan(camera.fov * Math.PI / 360), w = h * camera.aspect, per = tall ? 4 : 7, bands = Math.ceil(cols.length / per), STEPY = 0.25, top = tall ? 0.22 : 0.2, room = (0.96 - top) / bands, deep = Math.max(...cols.map((c) => c.length));
    const ch = Math.min(0.44 * h, (room - (tall ? 0.075 : 0.09)) * h / (1 + STEPY * (deep - 1)), 0.94 * w / Math.min(per, cols.length) / 1.12 * CH / CW), k = ch / CH, cw = CW * k, f = V(0, 0, -1).applyQuaternion(camera.quaternion), right = V(1, 0, 0).applyQuaternion(camera.quaternion), up = V(0, 1, 0).applyQuaternion(camera.quaternion), poses = [], heads = [];
    cols.forEach((c, i) => {
      const b = (i / per) | 0, n = Math.min(per, cols.length - b * per), x = (i % per - (n - 1) / 2) * cw * 1.12, y0 = (0.5 - top - b * room) * h;
      heads.push({ x: 0.5 + x / w, y: 0.5 - y0 / h, w: cw / w });
      c.forEach((_, j) => { const near = j * 0.1 * k, z = 1 - near / D; poses.push(pose(camera.position.clone().addScaledVector(f, D - near).addScaledVector(right, x * z).addScaledVector(up, (y0 - ch / 2 - j * STEPY * ch) * z), k * z, camera.quaternion.clone())); });
    });
    veil.position.copy(camera.position).addScaledVector(f, D + 0.4); veil.quaternion.copy(camera.quaternion); veil.scale.set(w * 1.3, h * 1.3, 1);
    return { poses, heads };
  };
  const look = (p, cols) => {
    if (spread) { const old = spread; spread = null; let n = 0; for (const it of old.items) { const back = it.at && cards.get(it.id) === it, o = { wait: n++ * 0.015, dur: 0.4, arc: 0 }; if (back) fly(it, it.where(), o); else fly(it, denPose(old.p, 0), { ...o, then: () => { if (cards.get(it.id) === it) cards.delete(it.id); scene.remove(it.o); } }); } }
    if (p == null || !cols?.length) { force = true; return null; }
    const a = arrange(cols), items = cols.flat().map((id) => cards.get(id) ?? newCard(id, id, denPose(p, 0))); spread = { p, cols, items: new Set(items) };
    items.forEach((it, i) => { showFace(it, it.id); fly(it, a.poses[i], { wait: i * 0.02, dur: 0.45, arc: 0 }); }); force = true; return a.heads;
  };
  // where things are on screen, as fractions of the picture, for the buttons laid over them
  const spots = () => {
    camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
    const out = {}, e = PITCH / 2, B = board.position, flat = (x0, x1, z0, z1, y = 0.2) => rectOf([V(x0, y, z0), V(x1, y, z0), V(x0, y, z1), V(x1, y, z1)]);
    const card = (h) => rectOf([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => V(x * CW / 2, y * CH / 2, 0).multiplyScalar(h.s).applyQuaternion(h.q).add(h.p)));
    const join = (...r) => [Math.min(...r.map((x) => x[0])), Math.min(...r.map((x) => x[1])), Math.max(...r.map((x) => x[2])), Math.max(...r.map((x) => x[3]))];
    for (let i = 0; i < 25; i++) { const c = cell(i).add(B); out['t' + i] = flat(c.x - e, c.x + e, c.z - e, c.z + e, 0.25); }
    for (const l of [1, 2, 3]) { out['d' + l] = card(slotPose(l, -1)); for (let i = 0; i < { 1: 5, 2: 4, 3: 3 }[l]; i++) out[`m${l}${i}`] = card(slotPose(l, i)); }
    out.elders = join(card(slotPose(3, 3)), card(slotPose(3, 4)));
    for (const p of [0, 1]) {
      const t = trays[p].tok, s = t.scale.x, T = t.position;
      KINDS.forEach((k, i) => { const x = T.x + (i - 3) * LANE * s; out[p + k] = flat(x - LANE / 2 * s, x + LANE / 2 * s, T.z - 0.74 * s, T.z + 0.78 * s); });
      for (const i of [0, 1, 2]) out[`${p}h${i}`] = card(handPose(p, i));
      out[p + 'den'] = card(denPose(p, 1)); 
    }
    
    const m = marl.root.position, k = marl.root.scale.x; out.zmage = rectOf([V(m.x - 1.1 * k, 0.9 * k, m.z), V(m.x + 1.1 * k, 2.95 * k, m.z)]);
    return out;
  };

  // the elders stand as one small fan of cards at the end of the top row
  const elders = new THREE.Group(); elders.position.copy(slot(3, 3)); elders.position.x += STEP / 2; market.add(elders);
  let shown = ''; const showElders = (ids) => { if (shown === ids.join()) return; shown = ids.join(); layers.refresh(); elders.clear(); ids.forEach((id, i) => { const c = makeCard(id, () => art.face(id)), n = i - (ids.length - 1) / 2; c.scale.setScalar(0.6); c.position.set(n * 0.5 + 0.05, i * 0.035 + 0.02, Math.abs(n) * 0.07); c.rotation.z = -n * 0.13; elders.add(c); }); };

  scene.traverse((m) => { const u = m.material?.userData?.clay; if (u) u.uClayBoil.value = 0; });
  for (const k in proto) proto[k].traverse((m) => { const u = m.material?.userData?.clay; if (u) u.uClayBoil.value = 0; });
  ctx.renderer.toneMappingExposure = 1.14; ctx.set.exposure = 1.14;
  layout(aspect);

  let lifting = false, fading = false;
  const update = (t) => {
    const real = Math.max(0, t - last), dt = Math.min(real, 0.034); last = t;      // a slow frame must not skip a movement
    for (const a of [...anims]) {
      a.e += dt; const p = Math.min(1, Math.max(0, a.e / a.dur)), q = ease.inOut(p), o = a.it.o;
      if (picked?.it === a.it) a.to = near();
      o.position.lerpVectors(a.from.p, a.to.p, q); o.position.y += Math.sin(q * Math.PI) * a.arc; o.scale.setScalar(a.from.s + (a.to.s - a.from.s) * q); o.quaternion.slerpQuaternions(a.from.q, a.to.q, q);
      if (p >= 1) { anims.splice(anims.indexOf(a), 1); if (a.then) a.then(); else if (picked?.it !== a.it && !inSpread(a.it)) landed.push(a.it); if (!anims.length && landed.length) { for (const it of landed) loose(it.o, false); landed = []; layers.refresh(); } }
    }
    const wantDark = spread ? 0.62 : 0; fading = Math.abs(wantDark - dark) > 0.004; dark = fading ? dark + (wantDark - dark) * (1 - Math.exp(-9 * dt)) : wantDark; veil.material.opacity = dark; veil.visible = dark > 0;
    // chosen tokens rise on a soft spring and sink back
    lifting = false; const busy = new Set([...anims.map((a) => a.it), ...landed]);
    for (const it of toks) {
      const want = it.at?.[0] === 'b' && chosen.has(+it.at.slice(1)) ? 1 : 0; if (busy.has(it) || (!want && !it.lift)) continue;
      loose(it.o, true); it.v = ((it.v ?? 0) + (want - it.lift) * 190 * dt) * Math.exp(-15 * dt); it.lift += it.v * dt;
      if (Math.abs(want - it.lift) < 0.004 && Math.abs(it.v) < 0.03) { it.lift = want; it.v = 0; } else lifting = true;
      it.o.position.copy(it.home.p); it.o.position.y += it.lift * 0.42; it.o.scale.setScalar(it.home.s * (1 + it.lift * 0.14));
      if (!want && !it.lift) { set(it.o, it.home); loose(it.o, false); }
    }
    const k = (t - castAt) / 1.1; marl.pose(t, mood === 'glad' || mood === 'sad' ? mood : k < 1 ? 'cast' : mood, k);
  };
  // Nothing moving? Then 30 drawings a second are plenty for a breathing mage.
  const draw = (t) => { if (!anims.length && !lifting && !fading && !force && t - drawn < 0.03 && t >= drawn) return; force = false; drawn = t; layers.draw(); };
  const afford = (s) => { gold = new Set(s); for (const it of cards.values()) { const r = it.o.userData.rim, v = gold.has(it.id); if (r.visible !== v) { r.visible = v; if (!it.o.userData.loose) layers.touch(boxOf(it.o)); } } force = true; };
  return { update, draw, wake: () => { force = true; }, layers, resize: (a) => { layout(a); if (spread) { const q = arrange(spread.cols).poses; [...spread.items].forEach((it, i) => { loose(it.o, true); set(it.o, q[i]); }); } if (picked) set(picked.it.o, near()); force = true; }, sync, spots, showElders, afford, pick, look, looking: () => spread?.items.size ?? 0, heads: () => (spread ? arrange(spread.cols).heads : []), picked: () => picked?.id ?? null, tall: () => tall, cover: (v) => { covered = v; }, mood: (m) => { mood = m; }, choose: (s) => { chosen = new Set(s); force = true; }, busy: () => anims.length > 0 || lifting,
    count: () => ({ tokens: toks.length, board: toks.filter((x) => x.at?.[0] === 'b').length, mine: toks.filter((x) => x.at?.[0] === '0').length, theirs: toks.filter((x) => x.at?.[0] === '1').length, market: [...cards.values()].filter((x) => x.at?.[0] === 'm').length, hands: [...cards.values()].filter((x) => x.at?.[1] === 'h').length }) };
}
