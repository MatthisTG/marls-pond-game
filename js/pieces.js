// Clay pieces used on the table: the seven tokens and the pond mage. Everything is sculpted in code.
export function tokens({ THREE, kit }) {
  const { sd, op, piece, eye } = kit, fine = { detail: 58, floor: 0 };
  const G = (...m) => { const g = new THREE.Group(); g.add(...m); return g; };
  const ring = (n, f) => op.union(...Array.from({ length: n }, (_, i) => op.rotateY(f(i), (i / n) * Math.PI * 2)));
  const out = {};
  const stone = sd.ellipsoid(0, 0.13, 0, 0.3, 0.15, 0.24);
  out.A = G(piece(stone, [-0.36, 0, -0.3, 0.36, 0.33, 0.3], 0xefe8d8, { ...fine, seed: 3, flats: 4, dents: 3 }),
    piece(op.skin(stone, op.rotateY(sd.box(0.05, 0.1, 0, 0.035, 0.4, 0.5, 0.02), 0.5), 0.022, 0.01), [-0.36, 0.02, -0.32, 0.36, 0.36, 0.32], 0xbfae90, { ...fine, seed: 4, dents: 0, lumps: 0.3 }));
  out.B = G(piece(op.blend(0.05, sd.ellipsoid(0, 0.16, 0.04, 0.23, 0.17, 0.22), sd.capsule([0, 0.18, -0.08], [0, 0.26, -0.34], 0.13, 0.025)), [-0.3, 0, -0.42, 0.3, 0.38, 0.32], 0x3a93cc, { ...fine, seed: 5, dents: 1, lumps: 0.5, material: { shine: 0.95, detail: 0.5 } }),
    piece(sd.ellipsoid(-0.08, 0.3, 0.08, 0.06, 0.025, 0.04), [-0.16, 0.25, 0, 0.0, 0.35, 0.14], 0xd8f1f7, { detail: 110, dents: 0, floor: null, material: { shine: 0.9 } }));
  const blade = op.intersect(sd.ellipsoid(0.16, 0.1, 0, 0.36, 0.06, 0.4), sd.ellipsoid(-0.16, 0.1, 0, 0.36, 0.06, 0.4));
  const veins = op.union(sd.capsule([0, 0.16, -0.3], [0, 0.16, 0.3], 0.02), ...[-0.14, 0, 0.14].flatMap((z) => [-1, 1].map((s) => sd.capsule([0, 0.16, z + 0.05], [s * 0.13, 0.15, z - 0.06], 0.014))));
  out.C = G(piece(op.blend(0.03, op.carve(0.02, op.scale(blade, 1.35, 1, 1), veins), sd.capsule([0, 0.09, 0.3], [0.05, 0.06, 0.44], 0.035, 0.03)), [-0.36, 0, -0.46, 0.36, 0.24, 0.52], 0x62ab3c, { ...fine, seed: 6, dents: 1, lumps: 0.7 }));
  const lobes = op.blend(0.05, sd.ellipsoid(0, 0.1, 0.02, 0.15, 0.06, 0.15), ...[[-90, 0.36], [-38, 0.33], [-142, 0.33], [8, 0.27], [172, 0.27]].map(([a, r]) => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); return sd.capsule([c * 0.07, 0.1, s * 0.07], [c * r, 0.1, s * r], 0.125, 0.03); }), sd.capsule([0, 0.09, 0.1], [0.03, 0.07, 0.36], 0.03, 0.026));
  out.D = G(piece(op.carve(0.015, lobes, op.union(...[-90, -38, -142].map((a) => sd.capsule([0, 0.18, 0.02], [Math.cos(a * Math.PI / 180) * 0.25, 0.165, Math.sin(a * Math.PI / 180) * 0.25], 0.013)))), [-0.42, 0, -0.44, 0.42, 0.24, 0.44], 0xd84a2c, { ...fine, seed: 7, dents: 0, lumps: 0.6 }));
  out.E = G(piece(op.union(op.rotateY(sd.box(0, 0.07, 0, 0.28, 0.07, 0.2, 0.04), 0.2), op.rotateY(sd.box(0.02, 0.19, 0, 0.2, 0.055, 0.17, 0.04), -0.35), op.rotateY(sd.box(-0.02, 0.29, 0.01, 0.12, 0.05, 0.1, 0.035), 0.5)), [-0.38, 0, -0.32, 0.38, 0.4, 0.32], 0x43475a, { ...fine, seed: 8, lumps: 1.2, dents: 2 }));
  const petal = (r, up, w) => sd.ellipsoid(r, up, 0, 0.13, 0.045, w);
  out.R = G(piece(ring(8, () => petal(0.2, 0.07, 0.085)), [-0.38, 0, -0.38, 0.38, 0.16, 0.38], 0xf2a9c4, { ...fine, seed: 9, dents: 0, lumps: 0.4 }),
    piece(op.rotateY(ring(6, () => op.rotateZ(petal(0.14, 0.09, 0.075), 0.55)), 0.3), [-0.3, 0, -0.3, 0.3, 0.32, 0.3], 0xee7fa8, { ...fine, seed: 10, dents: 0, lumps: 0.3 }),
    piece(sd.ellipsoid(0, 0.17, 0, 0.08, 0.06, 0.08), [-0.12, 0.08, -0.12, 0.12, 0.26, 0.12], 0xf6cf4a, { ...fine, detail: 110, dents: 0, floor: null }));
  const fish = op.blend(0.04, sd.ellipsoid(0, 0.15, 0.06, 0.15, 0.14, 0.25), sd.capsule([0, 0.14, -0.15], [-0.13, 0.13, -0.36], 0.05, 0.035), sd.capsule([0, 0.14, -0.15], [0.13, 0.13, -0.36], 0.05, 0.035), sd.capsule([0.1, 0.1, 0.1], [0.27, 0.07, 0], 0.04, 0.03), sd.capsule([-0.1, 0.1, 0.1], [-0.27, 0.07, 0], 0.04, 0.03));
  out.W = G(piece(fish, [-0.34, 0, -0.46, 0.34, 0.36, 0.38], 0xf5ae1c, { ...fine, seed: 11, dents: 1, lumps: 0.5, material: { shine: 0.7 } }),
    piece(op.skin(sd.ellipsoid(0, 0.15, 0.06, 0.15, 0.14, 0.25), op.union(sd.ellipsoid(0.03, 0.3, 0.16, 0.09, 0.12, 0.06), sd.ellipsoid(-0.04, 0.3, -0.04, 0.08, 0.12, 0.05)), 0.025, 0.02), [-0.2, 0.1, -0.2, 0.2, 0.36, 0.34], 0xfff3dd, { ...fine, seed: 12, dents: 0, lumps: 0.2, floor: null }));
  for (const s of [-1, 1]) { const e = eye(0.035); e.position.set(s * 0.115, 0.2, 0.2); e.rotation.y = s * 1; out.W.add(e); }
  out.W.children.forEach((m) => { const h = new THREE.Vector3(0, 1, 0); m.position.applyAxisAngle(h, 2.3); m.rotation.y += 2.3; });
  for (const k in out) out[k].userData.kind = k;
  return out;
}

// Marl, an axolotl who keeps the pond: a leaf-collared robe, a lotus for a crown and a driftwood staff.
// Origin on the ground, facing +z, about 2.9 tall.
export function mage({ THREE, kit }) {
  const { sd, op, piece, eye } = kit, SKIN = 0xf0a5b0, ROBE = 0x7d3f58;
  const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(); root.add(body);
  const robe = op.blend(0.15, sd.cone(0, 0, 0, 0.95, 0.42, 1.45, 0.14), sd.ellipsoid(0, 1.32, 0, 0.52, 0.28, 0.42));
  body.add(piece(op.folds(robe, [1, 0, 0.35], 0.26, 0.035), [-1.1, -0.02, -1.1, 1.1, 1.72, 1.1], ROBE, { seed: 21, detail: 27, dents: 4 }));
  const trim = op.union(...Array.from({ length: 11 }, (_, i) => { const a = -1.5 + i * 0.3; return op.move(op.rotateY(op.rotateX(sd.ellipsoid(0, 0, 0.17, 0.13, 0.04, 0.24), 0.55), a), Math.sin(a) * 0.32, 1.52, Math.cos(a) * 0.24); }));
  body.add(piece(trim, [-0.95, 1.1, -0.45, 0.95, 1.72, 0.85], 0x6fa544, { seed: 22, detail: 38, dents: 0, floor: null }));
  const clasp = kit.bead(0xf2b632); const cl = new THREE.Mesh(new THREE.SphereGeometry(0.085, 20, 14), clasp); cl.position.set(0, 1.4, 0.66); body.add(cl);
  // head
  const skull = op.blend(0.12, sd.ellipsoid(0, 0.36, 0, 0.72, 0.46, 0.5), sd.ellipsoid(0, 0.24, 0.24, 0.52, 0.28, 0.36));
  const smile = sd.coil([[-0.34, 0.24, 0.52], [-0.18, 0.165, 0.6], [0, 0.145, 0.63], [0.18, 0.165, 0.6], [0.34, 0.24, 0.52]], 0.02);
  head.add(piece(op.carve(0.025, skull, smile), [-0.8, -0.14, -0.56, 0.8, 0.9, 0.72], SKIN, { seed: 23, detail: 42, dents: 2, lumps: 0.7, floor: null }));
  head.add(piece(op.skin(skull, op.union(sd.ellipsoid(-0.46, 0.24, 0.42, 0.11, 0.07, 0.2), sd.ellipsoid(0.46, 0.24, 0.42, 0.11, 0.07, 0.2)), 0.025, 0.02), [-0.72, 0.1, 0.1, 0.72, 0.4, 0.66], 0xe56f83, { seed: 24, detail: 51, dents: 0, lumps: 0.2, floor: null }));
  const lids = [];
  for (const s of [-1, 1]) {
    const e = eye(0.125, { pupilSize: 0.66 }); e.position.set(s * 0.33, 0.44, 0.4); e.rotation.set(-0.05, s * 0.3, 0); head.add(e);
    const lid = piece(sd.ellipsoid(0, 0, 0, 0.145, 0.15, 0.13), [-0.18, -0.18, -0.16, 0.18, 0.18, 0.16], SKIN, { seed: 25, detail: 48, dents: 0, floor: null }); lid.position.set(s * 0.335, 0.44, 0.42); lid.visible = false; head.add(lid); lids.push(lid);
  }
  // gills: three feathery stalks a side
  const stalk = [[0, 0, 0], [0.22, 0.08, -0.02], [0.44, 0.24, -0.04]];
  const gill = op.union(sd.coil(stalk, 0.06, 0.03), ...[0.12, 0.2, 0.28, 0.36, 0.43].flatMap((x, i) => [-1, 1].map((d) => sd.capsule([x, 0.02 + x * 0.42 * (0.5 + i * 0.12), -0.03], [x + 0.06, 0.02 + x * 0.42 * (0.5 + i * 0.12) + d * (0.15 - i * 0.015), -0.05], 0.028, 0.02))));
  const gillPiece = piece(gill, [-0.08, -0.2, -0.12, 0.6, 0.44, 0.08], 0xc93a52, { seed: 26, detail: 56, dents: 0, lumps: 0.4, floor: null });
  const gills = [];
  for (const s of [-1, 1]) [0.62, 0.08, -0.42].forEach((r, i) => { const h = new THREE.Group(), g = gillPiece.clone(); h.add(g); h.position.set(s * (0.6 - Math.abs(i - 1) * 0.05), 0.42 + (1 - i) * 0.2, -0.05); if (s < 0) h.rotation.y = Math.PI; h.rotation.z = r; h.userData = { r, i }; head.add(h); gills.push(h); });
  // a lotus for a crown
  const ring = (n, r, y, tilt, w) => op.union(...Array.from({ length: n }, (_, i) => op.rotateY(op.move(op.rotateZ(sd.ellipsoid(0.1, 0, 0, 0.17, 0.05, w), tilt), r, y, 0), (i / n) * Math.PI * 2)));
  const crown = new THREE.Group(); crown.position.set(0.12, 0.79, -0.02); crown.rotation.z = -0.14; head.add(crown);
  crown.add(piece(ring(9, 0.13, 0.04, 0.2, 0.1), [-0.48, -0.08, -0.48, 0.48, 0.22, 0.48], 0xfbe3ea, { seed: 27, detail: 45, dents: 0, lumps: 0.3, floor: null }),
    piece(ring(6, 0.05, 0.08, 0.75, 0.085), [-0.34, -0.06, -0.34, 0.34, 0.4, 0.34], 0xf7bfd0, { seed: 28, detail: 48, dents: 0, lumps: 0.3, floor: null }),
    piece(sd.ellipsoid(0, 0.13, 0, 0.08, 0.07, 0.08), [-0.12, 0.02, -0.12, 0.12, 0.24, 0.12], 0xf4c63d, { seed: 29, detail: 72, dents: 0, floor: null }));
  head.position.set(0, 1.62, 0.12); body.add(head);
  // arms: sleeve and hand, each pivoting at the shoulder
  const sleeve = piece(op.carve(0.03, sd.cone(0, -0.78, 0, 0.27, 0.14, 0.82, 0.06), sd.cylinder(0, -0.8, 0, 0.18, 0.08, 0.02)), [-0.34, -0.84, -0.34, 0.34, 0.1, 0.34], ROBE, { seed: 30, detail: 35, dents: 2, floor: null });
  const hand = piece(op.blend(0.04, sd.ellipsoid(0, -0.88, 0, 0.13, 0.13, 0.11), ...[-0.09, -0.03, 0.03, 0.09].map((x) => sd.capsule([x * 0.8, -0.95, 0.03], [x * 1.5, -1.06, 0.06], 0.04, 0.035))), [-0.24, -1.14, -0.16, 0.24, -0.7, 0.18], SKIN, { seed: 31, detail: 58, dents: 0, floor: null });
  const arm = (s) => { const a = new THREE.Group(); a.add(sleeve.clone(), hand.clone()); a.position.set(s * 0.44, 1.42, 0.12); body.add(a); return a; };
  const armL = arm(-1), armR = arm(1);
  // the staff stands in his hand
  const staff = new THREE.Group();
  staff.add(piece(op.blend(0.05, sd.coil([[0, 0, 0], [0.05, 0.6, 0.02], [-0.03, 1.2, 0], [0.03, 1.8, 0], [0.02, 2.2, 0]], 0.07, 0.055), sd.coil([[0.02, 2.1, 0], [0.24, 2.3, 0], [0.27, 2.58, 0], [0.08, 2.78, 0], [-0.13, 2.68, 0]], 0.055, 0.03), sd.coil([[0.02, 2.05, 0], [-0.17, 2.22, 0], [-0.22, 2.42, 0]], 0.045, 0.025)), [-0.34, -0.06, -0.14, 0.4, 2.9, 0.14], 0x8a5f3c, { seed: 32, detail: 43, dents: 2 }));
  const orbMat = kit.bead(0x8fe6dc); orbMat.emissive = new THREE.Color(0x39b8b0); orbMat.emissiveIntensity = 0.5;
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.135, 28, 20), orbMat); orb.position.set(0.03, 2.47, 0); staff.add(orb);
  staff.position.set(1.02, 0, 0.42); body.add(staff);
  // Pose it. talk: 'idle' | 'think' | 'cast' | 'glad' | 'sad'
  const pose = (t, mood = 'idle', k = 0) => {
    const w = Math.sin(t * 1.6);
    body.scale.set(1 - w * 0.006, 1 + w * 0.01, 1 - w * 0.006); body.rotation.z = Math.sin(t * 0.8) * 0.015;
    head.rotation.set(0, Math.sin(t * 0.5) * 0.12, Math.sin(t * 0.9) * 0.03);
    armL.rotation.set(-0.35, 0, -0.42); armL.position.z = 0.12; armR.rotation.set(-0.75, 0, 0.62); staff.rotation.set(0, 0, -0.03 + w * 0.01); staff.position.y = 0;
    let glow = 0.45 + 0.15 * w;
    if (mood === 'think') { armL.rotation.set(-1.55, 0, 0.45); armL.position.z = 0.34; head.rotation.set(0.12, 0.05, Math.sin(t * 2.2) * 0.09); glow = 0.8 + 0.4 * Math.sin(t * 5); }
    if (mood === 'cast') { const s = Math.sin(Math.min(1, k) * Math.PI); armL.rotation.set(-0.5 - 1.1 * s, 0, -0.5); armR.rotation.x = -0.75 - 0.5 * s; staff.position.y = 0.28 * s; head.rotation.x = 0.16 * s; glow = 0.6 + 2.6 * s; }
    if (mood === 'glad') { const j = Math.abs(Math.sin(t * 6)); body.position.y = j * 0.16; armL.rotation.set(-2.7, 0, -0.5); staff.position.y = 0.2 * j; glow = 1.8; } else body.position.y = 0;
    if (mood === 'sad') { head.rotation.set(0.38, 0, 0.1); armL.rotation.set(-0.1, 0, -0.15); glow = 0.1; }
    orbMat.emissiveIntensity = glow;
    gills.forEach((g) => { g.rotation.z = g.userData.r + Math.sin(t * 2.4 + g.userData.i * 0.8) * 0.07 * (mood === 'sad' ? 0.3 : 1) - (mood === 'sad' ? 0.35 : 0); });
    const shut = t % 4.3 < 0.17 || mood === 'glad'; for (const l of lids) l.visible = shut;
  };
  pose(0);
  return { root, pose };
}
