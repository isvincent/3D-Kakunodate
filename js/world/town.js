// 角館町：武家屋敷（內町）、火除、外町、車站、神社、古城山
import * as THREE from 'three';
import { Batch, roof, walls, sign, rng, mat, U, patch, lerp, texture, textCanvas, glowSprite } from '../kit.js';
import { heightAt, riverX, bankX, HILL } from './nature.js';

const BLACK = 0x2a2624, POST = 0x43301f;
export function buildTown(scene, nature, Q) {
  const G = new THREE.Group(); scene.add(G); const B = new Batch(120), r = rng(21), T = nature.tree;
  const api = { group: G, lifts: {}, lamps: [], hits: [], gizmo: {}, gates: [] };
  const lamp = (x, y, z, s = 1) => { const p = B.world(x, y, z); p.s = s; api.lamps.push(p); };
  const hit = (id, x, y, z, w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d)); m.position.set(x, y + h / 2, z); m.visible = false; m.userData.spot = id; scene.add(m); m.updateMatrixWorld(); api.hits.push(m); };
  const shadowless = new Batch(160);

  /* ---------- 道路 ---------- */
  const road = (x, z, w, d, name = 'asphalt', c = 0x8a867f, y = .02) => shadowless.box(name, w, .06, d, x, y - .02, z, c);
  road(0, -47, 10, 178, 'gravel', 0xb0a591);               // 武家屋敷通
  for (const s of [-1, 1]) { road(s * 5.35, -47, .7, 178, 'stone', 0x8d8a83, .05); }
  road(0, 56, 96, 30, 'gravel', 0xc3bbab, .03);               // 火除廣場
  road(5, 78, 20, 14, 'asphalt', 0x7f7c78); road(10, 132, 9, 108, 'asphalt', 0x7f7c78, .035);
  road(-48, -18, 6, 116, 'gravel', 0xa79d8a); road(-34, -30, 60, 6, 'gravel', 0xa79d8a, .025); road(-60, 56, 26, 9); road(20, -139, 170, 7);
  road(-30, 112, 72, 8, 'asphalt', 0x7f7c78, .03); road(48, 112, 70, 8, 'asphalt', 0x7f7c78, .03); road(64, 158, 100, 11, 'asphalt', 0x7f7c78, .04); road(84, 20, 8, 270, 'asphalt', 0x7f7c78, .025); road(42, -30, 78, 6, 'gravel', 0xa79d8a, .022);
  road(116, 158, 24, 46, 'gravel', 0xccc6ba, .03);
  for (let z = -120; z < 34; z += 14) shadowless.box('stone', 10, .05, .5, 0, .03, z, 0x99958c);

  /* ---------- 共用構件 ---------- */
  const fence = (x1, z1, x2, z2, h = 1.85) => {
    const L = Math.hypot(x2 - x1, z2 - z1), ry = -Math.atan2(z2 - z1, x2 - x1);
    B.at((x1 + x2) / 2, 0, (z1 + z2) / 2, ry, () => {
      B.box('stone', L, .28, .34, 0, 0, 0, 0x8c887e); B.box('board', L, h - .72, .07, 0, .28, 0, BLACK); B.box('wood', L, .1, .14, 0, h - .46, 0, 0x171412); B.box('wood', L, .1, .14, 0, h - .06, 0, 0x171412);
      const n = Math.max(1, Math.round(L / 1.9)); for (let i = 0; i <= n; i++) B.box('wood', .15, h + .02, .15, -L / 2 + i * L / n, 0, 0, 0x1a1614);
      const k = Math.round(L / .22); for (let i = 0; i < k; i++) B.box('wood', .07, .32, .04, -L / 2 + (i + .5) * L / k, h - .37, 0, BLACK);
      for (const q of [1, -1]) B.box('shingle', L + .1, .05, .52, 0, h + .13, q * .2, 0x4a4540, q * .5); B.box('wood', L + .1, .1, .14, 0, h + .25, 0, 0x221d1a);
    });
  };
  const gate = (x, z, ry, { w = 3, h = 3.1, rn = 'shingle', rc = 0x5b544d, grand } = {}) => B.at(x, 0, z, ry, () => { // 藥醫門
    for (const s of [-1, 1]) { B.box('wood', .3, h, .34, s * w / 2, 0, .3, 0x2f241c); B.box('wood', .2, h - .4, .2, s * w / 2, 0, -1.1, 0x2f241c); B.box('wood', .14, .18, 1.6, s * w / 2, h - .7, -.4, 0x2f241c); }
    B.box('wood', w + 1, .3, .3, 0, h - .35, .3, 0x2f241c); B.box('wood', w + .4, .18, .2, 0, h - .5, -1.1, 0x2f241c);
    for (let k = -2; k <= 2; k++) B.box('wood', .12, .14, 2.6, k * w / 4, h, -.35, 0x3a2d22);
    B.at(0, 0, -.35, 0, () => roof(B, { w: w + .6, d: 1.9, h: 1.05, y: h + .12, name: rn, color: rc, over: .55, gable: 'wood', gcol: 0x46362a, thick: .14 }));
    if (grand) { B.box('wood', w - .4, .34, .16, 0, h - .82, .3, 0x54402e); for (const s of [-1, 0, 1]) B.ball('gold', .11, s * .8, h - .2, .48, 0xc9a24a); }
    for (const s of [-1, 1]) B.box('board', .08, h - .7, w / 2 - .2, s * (w / 2 - .12), .1, -.45, 0x3b2e24);
    B.box('stone', w + 1.2, .12, 3, 0, 0, -.3, 0xa09c92); const g = B.world(0, 0, -.3); api.gates.push(g);
  });
  const stoneLantern = (x, z, s = 1) => B.at(x, 0, z, 0, () => { B.cyl('stone', .34, .4, .2, 0, 0, 0, 0xa8a598, 6); B.cyl('stone', .13, .16, .95, 0, .2, 0, 0xa8a598, 8); B.cyl('stone', .32, .2, .18, 0, 1.15, 0, 0xa8a598, 6); B.box('lampwhite', .3, .3, .3, 0, 1.33, 0, 0xcfc8b4); B.cyl('stone', .08, .5, .28, 0, 1.63, 0, 0x98958a, 6); B.ball('stone', .1, 0, 1.97, 0, 0x98958a, 1, 1.2, 1, 6); lamp(0, 1.5, 0, .7); }, s);
  const rock = (x, z, s) => B.ball('stone', s, x, s * .3, z, 0x9a978d, 1 + r() * .5, .65 + r() * .3, 1, 7);
  const shrub = (x, z, s, c = 0x4f7038) => B.ball('grass', s, x, s * .5, z, c, 1.15, .8, 1.1, 9);
  const streetLamp = (x, z) => B.at(x, 0, z, 0, () => { B.box('wood', .14, 2.3, .14, 0, 0, 0, 0x1c1714); B.box('lampwhite', .34, .46, .34, 0, 2.3, 0, 0xf0e4c8); for (const a of [-1, 1]) for (const b of [-1, 1]) B.box('wood', .05, .5, .05, a * .17, 2.28, b * .17, 0x1c1714); B.at(0, 0, 0, 0, () => roof(B, { w: .4, d: .4, h: .22, y: 2.8, name: 'shingle', color: 0x2a2624, over: .16, hip: 1, thick: .04, ridge: false })); lamp(0, 2.5, 0, 1.2); });
  const engawa = (w, z, y = .5, d = 1.1) => { B.box('wood', w, .08, d, 0, y - .04, z, 0x9a7a56); const n = Math.round(w / 1.9); for (let i = 0; i <= n; i++) B.box('wood', .12, y, .12, -w / 2 + .1 + i * (w - .2) / n, 0, z + d / 2 - .12, POST); B.box('stone', 1.4, .24, .6, 0, 0, z + d / 2 + .5, 0xa09c92); };
  const kura = (x, z, ry, w = 5, d = 7, h = 4.6, black) => B.at(x, 0, z, ry, () => {
    B.box('stone', w + .3, .5, d + .3, 0, 0, 0, 0x9c988d); B.box('plaster', w, h, d, 0, .5, 0, black ? 0x35343a : 0xf3efe6); if (!black) B.box('namako', w + .06, 1.4, d + .06, 0, .5, 0, 0xffffff);
    B.box('wood', w + .5, .14, d + .5, 0, h + .4, 0, 0x33291f); B.at(0, 0, 0, Math.PI / 2, () => roof(B, { w: d, d: w, h: 1.9, y: h + .7, name: 'metal', color: 0x4a4e55, over: .8, gcol: black ? 0x35343a : 0xf3efe6 }));
    for (const s of [-1, 1]) B.box('plaster', .75, 2.3, .22, s * .95, .5, d / 2 + .1, black ? 0x222125 : 0xfaf7f0, 0, s * -.5); B.box('board', 1.3, 2.2, .1, 0, .5, d / 2 + .03, 0x4b3626); B.box('plaster', .8, .8, .14, 0, 3.6, d / 2 + .05, black ? 0x222125 : 0xfaf7f0); B.box('lattice', .5, .5, .16, 0, 3.75, d / 2 + .05); B.cyl('gold', .28, .28, .06, 0, h + 1, d / 2 + .05, 0x2b2a2e, 16, Math.PI / 2);
  });

  // 主屋：可掀開屋頂的獨立批次
  const mansion = (key, x, z, ry, o) => {
    const { w, d, h = 3, rh = 3.6, rn = 'thatch', rc = 0x8d7a5c, hip = .6, thick = .55, over = 1.1, front, back, left, right, inside, floor = 'tatami', wall = 'plaster', wc, ko, rstyle } = o;
    const lg = new THREE.Group(); G.add(lg); const RB = new Batch(0); RB.stack = B.stack;
    B.at(x, 0, z, ry, () => {
      walls(B, { w, d, h, front, back, left, right, floor, wall, wc, ceil: RB }); engawa(w * .92, d / 2 + .62);
      roof(RB, { w, d, h: rh, y: h + .5, name: rn, color: rc, over, hip, thick, gcol: 0xe9dfca, style: rstyle, ridge: true, sag: rn === 'thatch' ? .12 : .2 });
      if (o.porch) RB.at(o.porch, 0, d / 2 + 1.5, Math.PI / 2, () => roof(RB, { w: 3.4, d: 3.4, h: 1.5, y: h + .35, name: rn === 'thatch' ? 'shingle' : rn, color: rn === 'thatch' ? 0x6d6459 : rc, over: .5, hip: 0, thick: .16 }));
      if (ko) for (const s of [1]) { const L = w * .94; RB.box('shingle', L, .08, 1.7, 0, h + .12, d / 2 + .75, 0x6d6459, .22); }
      if (o.porch) { for (const s of [-1, 1]) B.box('wood', .2, h, .2, o.porch + s * 1.6, 0, d / 2 + 2.9, POST); B.box('stone', 3.6, .3, 2.4, o.porch, 0, d / 2 + 1.9, 0xa7a49a); }
      inside && inside(B); lamp(0, 2.2, d / 2 + .3, 1.6); lamp(-w * .3, 2, d / 2, 1.2);
    });
    RB.build(lg); api.lifts[key] = lg; return lg;
  };

  /* ---------- 室內家具 ---------- */
  const irori = (x, z) => { B.box('wood', 1.7, .1, 1.7, x, .52, z, 0x3d2c1f); B.box('gravel', 1.35, .06, 1.35, x, .59, z, 0x8f8c86); B.box('lantern', .3, .12, .3, x, .62, z, 0xd0572a); B.cyl('wood', .025, .025, 1.7, x, 1.25, z, 0x2a2119, 6); B.cyl('plain', .22, .17, .24, x, 1, z, 0x24211f, 12); for (const s of [-1, 1]) B.box('plain', .6, .1, .6, x + s * 1.35, .56, z, 0x5a3a52); };
  const tokonoma = (x, z, txtc = 0xf3ead2) => { B.box('wood', 2, .14, .9, x, .55, z, 0x4b3322); B.box('plaster', 1.9, 2, .05, x, .6, z - .42, 0xd9cda8); B.box('plain', .62, 1.4, .03, x - .3, 1.1, z - .38, txtc); B.box('plain', .4, .8, .035, x - .3, 1.4, z - .37, 0x8f8a7c); B.cyl('plain', .1, .13, .26, x + .55, .69, z - .1, 0x5c7f8c, 10); shr(x + .55, 1.08, z - .1); };
  const shr = (x, y, z) => B.ball('grass', .19, x, y, z, 0xd98ba0, 1, 1, 1, 7);
  const armor = (x, y, z, ry = 0, c = 0x7e1f1c) => B.at(x, y, z, ry, () => { // 具足
    B.box('wood', .62, .5, .5, 0, 0, 0, 0x2a1a12); B.box('lacquer', .5, .56, .32, 0, .72, 0, 0x1d1c20); for (let k = 0; k < 4; k++) B.box('lacquer', .54, .1, .34, 0, .74 + k * .13, 0, k % 2 ? c : 0x1d1c20); for (const s of [-1, 1]) { for (let k = 0; k < 4; k++) B.box('lacquer', .22, .1, .3, s * .38, .92 + k * .1, 0, k % 2 ? c : 0x1d1c20); B.box('lacquer', .16, .4, .18, s * .4, .5, .04, 0x26242a); } for (let k = -2; k <= 2; k++) B.box('lacquer', .12, .28, .05, k * .13, .46, .14, k % 2 ? c : 0x26242a);
    B.ball('lacquer', .17, 0, 1.5, 0, 0x1a191c, 1, .9, 1.05); B.box('plain', .2, .16, .05, 0, 1.33, .14, 0x4d1512); B.cyl('lacquer', .2, .29, .14, 0, 1.36, -.03, 0x1a191c, 14); for (const s of [-1, 1]) B.box('gold', .035, .38, .03, s * .12, 1.56, .15, 0xd8ae4c, 0, 0, -s * .5);
  });
  const chest = (x, z, c = 0x4a2d1c, ry = 0) => B.at(x, .55, z, ry, () => { B.box('wood', 1.1, 1.15, .5, 0, 0, 0, c); for (let k = 0; k < 3; k++) { B.box('wood', 1, .3, .03, 0, .08 + k * .36, .26, 0x6b4327); for (const s of [-1, 1]) B.box('gold', .16, .06, .04, s * .28, .2 + k * .36, .28, 0x4a4238); } });
  const lowTable = (x, z) => { B.box('wood', 1.2, .06, .65, x, .86, z, 0x5b3520); for (const a of [-1, 1]) for (const b of [-1, 1]) B.box('wood', .06, .3, .06, x + a * .5, .55, z + b * .25, 0x44281a); B.box('plain', .4, .02, .28, x, .92, z, 0xf2ead8); B.cyl('wood', .012, .012, .24, x + .36, .92, z, 0x201510, 5); B.box('stone', .16, .04, .24, x + .42, .92, z, 0x2a2a2c); };

  /* ---------- 石黑家（東側北段） ---------- */
  mansion('ishiguro', 25, -112, -Math.PI / 2, {
    w: 17, d: 10, h: 3, rh: 5, hip: .62, front: 'soossd'.replace('d', 's'), back: 'wwswww', left: 'wsw', right: 'wpw', porch: -5.6, inside: () => {
      tokonoma(3.5, -4.3); armor(6, .55, -3.9, 0, 0x2f4d6b); irori(-3.4, -.4); chest(-.2, -4.4); lowTable(3.4, -1.2); B.box('wood', .1, 2.4, 9.4, .9, .55, 0, 0x4a3526); B.box('shoji', 2.6, 2, .05, 1.0, .6, 3, 0xffffff, 0, Math.PI / 2);
      for (let k = 0; k < 3; k++) B.box('wood', 16.6, .2, .22, 0, 3.05, -3 + k * 3, 0x4b3828); B.box('plain', .7, .1, .7, 3.4, .56, -.4, 0x3f5470);
      // 欄間龜影雕刻
      B.box('wood', 2.6, .42, .05, 2.4, 2.45, .1, 0x7a5636); for (const s of [-.6, .6]) { const X = 2.4 + s, c = 0x3a2719; B.ball('wood', .15, X, 2.66, .14, c, 1.25, .85, .3, 10); B.ball('wood', .05, X + .23, 2.7, .14, c, 1.2, 1, .5, 7); for (const a of [-1, 1]) for (const b of [-1, 1]) B.ball('wood', .05, X + a * .14, 2.66 + b * .11, .14, c, 1.3, .8, .4, 6); }
    }
  });
  gate(6.8, -119, -Math.PI / 2, { w: 3.1, rn: 'shingle' }); fence(6.4, -134, 6.4, -121.6); fence(6.4, -116.4, 6.4, -97); fence(6.4, -134, 44, -134); fence(6.4, -97, 44, -97);
  kura(39, -124, -Math.PI / 2, 5, 7, 4.4, true); kura(40, -104, -Math.PI / 2, 4.6, 6, 4);
  for (let k = 0; k < 7; k++) B.box('stone', .8, .1, .6, 8.8 + k * 1.35, 0, -119 + Math.sin(k) * .4, 0xa09c92, 0, r());
  T('weep', 10.5, -125, 1.15); T('weep', 9.6, -106, 1.2); T('maple', 12, -101, 1); T('cedar', 41, -112, 1.25); T('broad', 33, -130, 1.3); T('pine', 14, -129.5, 1); stoneLantern(12, -113); rock(11, -110, .6); rock(12.4, -109, .4); shrub(13, -115.5, .7); shrub(11, -122, .6);
  hit('ishiguro', 24, 0, -114, 34, 10, 36);

  /* ---------- 青柳家（東側，佔地最廣） ---------- */
  gate(6.9, -70, -Math.PI / 2, { w: 3.6, h: 3.5, grand: true, rn: 'metal', rc: 0x4e4a46 }); fence(6.4, -96, 6.4, -73); fence(6.4, -67, 6.4, -36); fence(6.4, -36, 62, -36); fence(62, -36, 62, -96);
  mansion('aoyagi', 28, -72, -Math.PI / 2, {
    w: 16, d: 10, h: 3, rh: 4.9, hip: .62, front: 'dsosss', back: 'wwwwww', left: 'wsw', right: 'wwp', porch: 5.4, inside: () => { tokonoma(-.5, -4.3); lowTable(-1.5, -.8); irori(4, -.8); chest(-5.5, -4.4); chest(-6.8, -4.4, 0x5a1f1a); armor(2, .55, -3.9, 0, 0x7e1f1c); }
  });
  // 武器藏：開放陳列
  B.at(47, 0, -84, -Math.PI / 2, () => { walls(B, { w: 12, d: 7, h: 3.4, front: 'poop', back: 'wwww', left: 'ww', right: 'ww', wc: 0xf3efe6 }); roof(B, { w: 12, d: 7, h: 2.3, y: 3.9, name: 'metal', color: 0x4a4e55, gcol: 0xf3efe6 }); for (let k = -2; k <= 2; k++) armor(k * 1.7, .55, -2.4, 0, [0x7e1f1c, 0x2f4d6b, 0x355a3c, 0x6b4a20, 0x4f2a5a][k + 2]); for (let k = 0; k < 4; k++) { B.box('wood', 1.8, .05, .06, 0, 1.2 + k * .3, 1.2, 0x2c1c12); B.box('gold', 1.5, .04, .05, .1, 1.28 + k * .3, 1.2, 0x8b9096); } B.box('wood', 2.2, .7, .5, 0, .55, 1.2, 0x5b3a24); lamp(0, 3, 0, 1.4); });
  // 解體新書紀念館、鄉土館、茶寮
  B.at(47, 0, -50, -Math.PI / 2, () => { walls(B, { w: 11, d: 7, h: 3.2, front: 'gkkg', back: 'wwww', left: 'ww', right: 'ww' }); roof(B, { w: 11, d: 7, h: 2.6, y: 3.7, name: 'metal', color: 0x57453a, hip: .5 }); });
  B.at(20, 0, -45, 0, () => { walls(B, { w: 10, d: 6.4, h: 3, front: 'ksok', back: 'wwww', left: 'ww', right: 'sw', floor: 'wood' }); roof(B, { w: 10, d: 6.4, h: 2.4, y: 3.5, name: 'shingle', color: 0x6d6459 }); lowTable(1, 0); engawa(9, 3.8); });
  T('weep', 10, -78, 1.25); T('weep', 9.6, -60, 1.15); T('weep', 10.4, -50, 1.1); T('weep', 10, -89, 1.15); T('maple', 14.5, -84, 1.15); T('maple', 15, -58, 1.05); T('maple', 36, -58, 1.2); T('maple', 34, -90, 1.1); T('ginkgo', 57, -66, 1.2); T('cedar', 58, -92, 1.2); T('pine', 16.5, -63.5, 1.05); T('broad', 57, -40, 1.1);
  stoneLantern(13, -66); stoneLantern(33, -61, 1.2); [[14, -75.5, .7], [15.4, -76.4, .45], [34, -64, .8], [35.6, -63, .5]].forEach(a => rock(...a)); for (let k = 0; k < 9; k++) shrub(12 + r() * 6, -88 + r() * 48, .4 + r() * .4);
  // 井
  B.at(17, 0, -53, 0, () => { B.box('wood', 1.3, .8, 1.3, 0, 0, 0, 0x5c4632); B.box('lacquer', 1, .05, 1, 0, .78, 0, 0x1a2a2e); for (const s of [-1, 1]) B.box('wood', .12, 2.2, .12, s * .8, 0, 0, POST); roof(B, { w: 1.7, d: 1.4, h: .7, y: 2.2, name: 'shingle', color: 0x5b544d, over: .3, thick: .08 }); });
  for (let k = 0; k < 12; k++) B.box('stone', .85, .1, .65, 9 + k * 1.15, 0, -70 + Math.sin(k * .9) * .35, 0xa09c92, 0, r());
  hit('aoyagi', 34, 0, -66, 55, 10, 58);

  /* ---------- 樺細工傳承館（西側） ---------- */
  mansion('denshokan', -24, -74, Math.PI / 2, { w: 24, d: 11, h: 4, rh: 4.4, rn: 'metal', rc: 0x4b4744, hip: .55, thick: .22, front: 'gwgoogwg', back: 'wwwwwwww', left: 'wgw', right: 'wgw', floor: 'wood', wc: 0xf0ebe0, inside: () => {
    for (const s of [-7.5, 7.5]) { B.box('wood', 4, .8, 1.3, s, .55, -1.5, 0x4b3322); B.box('glass', 3.8, .7, 1.1, s, 1.35, -1.5, 0xdfeef2); for (let k = 0; k < 6; k++) B.cyl('lacquer', .13, .13, .32, s - 1.4 + k * .56, 1.36, -1.5, 0x6e2f1d, 14); }
    B.box('tatami', 4.4, .3, 3, 0, .55, -2.4, 0xb9b878); B.box('wood', 1.4, .28, .7, 0, .85, -1.6, 0x6b4327); for (let k = 0; k < 4; k++) B.cyl('lacquer', .1, .1, .26, -.5 + k * .3, 1.13, -1.6, [0x6e2f1d, 0x8a3e24, 0x53200f, 0x7a3a22][k], 14);
  } });
  // 拱廊迴廊
  B.at(-15.4, 0, -74, Math.PI / 2, () => { for (let k = -5; k <= 5; k++) { if (!k) continue; B.box('brick', .55, 2.9, .55, k * 2.2, 0, 0, 0x9c5b43); B.box('plaster', 1.66, .5, .4, k * 2.2 + (k < 0 ? 1.1 : -1.1), 2.6, 0, 0xf0ebe0); } B.box('plaster', 24.5, .6, .6, 0, 2.95, 0, 0xf0ebe0); B.box('metal', 25, .12, 2.2, 0, 3.55, -.4, 0x4b4744, .12); });
  sign(G, '角館樺細工伝承館', -14.9, 3.25, -74, Math.PI / 2, 5, .62, { bg: '#2b1c14', fg: '#f7ecd2' });
  T('weep', -9.4, -90, 1.1); T('weep', -9.2, -60, 1.1); T('maple', -10, -64, .95); T('ginkgo', -34, -58, 1.15); T('broad', -38, -88, 1.1); fence(-6.4, -96, -6.4, -87.5); fence(-6.4, -60.5, -6.4, -52);
  road(-11, -74, 9, 26, 'stone', 0xb8b1a3, .035); hit('denshokan', -23, 0, -74, 24, 9, 30);

  /* ---------- 平福紀念美術館（西側北端） ---------- */
  B.at(-30, 0, -117, Math.PI / 2, () => {
    B.box('plaster', 22, 5, 10, 0, 0, 0, 0xeee9de); B.box('stone', 22.6, .7, 10.6, 0, 0, 0, 0x8f8b82); roof(B, { w: 22, d: 10, h: 2.8, y: 5, name: 'metal', color: 0x55504c, hip: .8, thick: .25 });
    for (let k = -4; k <= 4; k++) { if (Math.abs(k) < 1) continue; B.box('glass', 1.1, 2.6, .1, k * 2.3, 1.5, 5.03); B.cyl('glass', .55, .55, .1, k * 2.3, 3.62, 5.03, 0xffffff, 16, Math.PI / 2); }
    for (const s of [-1, 1]) B.cyl('stone', .32, .36, 3.6, s * 1.9, 0, 7.4, 0xc9c3b5, 14); B.at(0, 0, 6.2, Math.PI / 2, () => roof(B, { w: 3.4, d: 5, h: 1.6, y: 3.6, name: 'metal', color: 0x55504c, over: .5 })); B.box('glass', 2.6, 2.9, .12, 0, .2, 5.06); B.box('stone', 6, .2, 4, 0, 0, 7.4, 0xb8b1a3); lamp(0, 3, 6, 1.6);
  });
  sign(G, '平福記念美術館', -20.6, 3.35, -117, Math.PI / 2, 3.2, .5, { bg: '#2b1c14', fg: '#f7ecd2' });
  T('somei', -13, -128, 1.1); T('maple', -14, -108, 1); T('pine', -12, -122, 1); T('broad', -44, -128, 1.2); T('ginkgo', -42, -104, 1.1); B.cyl('stone', .9, 1.1, .5, -14, 0, -115, 0x9c988d, 14); B.ball('gold', .5, -14, 1.2, -115, 0x5d6a5c, .7, 1.3, .7); hit('museum', -28, 0, -117, 24, 9, 26); fence(-6.4, -132, -6.4, -122); fence(-6.4, -111, -6.4, -98);

  /* ---------- 河原田家（東側南段）、小田野家、岩橋家 ---------- */
  mansion('kawarada', 23, -13, -Math.PI / 2, { w: 14, d: 8.6, h: 3, rh: 3, rn: 'metal', rc: 0x5a4a40, hip: .55, thick: .2, front: 'ssosg', back: 'wwwww', left: 'wsw', right: 'www', porch: 4.6, inside: () => { tokonoma(-3.4, -3.6); lowTable(-3.4, -.6); chest(.4, -3.8); armor(2.4, .55, -3.4, 0, 0x355a3c); } });
  gate(6.8, -18, -Math.PI / 2); fence(6.4, -35, 6.4, -20.6); fence(6.4, -15.4, 6.4, 5); fence(6.4, 5, 40, 5); T('weep', 10, -24, 1.1); T('weep', 9.8, -6, 1.15); T('maple', 13, -3, 1.05); T('maple', 12.4, -27.5, .9); T('pine', 13.6, -11, .9); stoneLantern(11.4, -14); rock(12, -9, .6); kura(37, -5, -Math.PI / 2, 4.6, 6, 4); shrub(12, -21, .6); hit('kawarada', 24, 0, -14, 34, 8, 36);
  mansion('odano', 21, 21, -Math.PI / 2, { w: 11, d: 7.4, h: 2.8, rh: 2.7, rn: 'shingle', rc: 0x776d60, hip: 0, thick: .16, rstyle: 'stone', front: 'dsos', back: 'wwww', left: 'ww', right: 'pw', inside: () => { lowTable(1.4, -.8); tokonoma(1.2, -3.1, 0xe8e0cc); B.box('wood', .9, 1.2, .05, -.6, 1, -2.8, 0x3d2c20, -.15); B.box('plain', .75, 1, .05, -.6, 1.1, -2.75, 0xd7cba9, -.15); chest(4.4, -3.1); } });
  gate(6.8, 16, -Math.PI / 2, { w: 2.6, h: 2.7 }); fence(6.4, 5, 6.4, 13.8); fence(6.4, 18.2, 6.4, 38); fence(6.4, 38, 36, 38); T('weep', 10, 27, 1.1); T('weep', 9.8, 9.5, 1); T('maple', 13, 32, 1); T('broad', 31, 32, 1); for (let k = 0; k < 16; k++) shrub(9 + r() * 5, 10 + r() * 24, .3 + r() * .35, 0x5e7a3c); hit('odano', 21, 0, 21, 30, 8, 30);
  mansion('iwahashi', -23, 6, Math.PI / 2, { w: 12, d: 8, h: 2.8, rh: 2.9, rn: 'shingle', rc: 0x7a7063, hip: 0, thick: .16, rstyle: 'stone', front: 'dooss'.slice(0, 5), back: 'wwwww', left: 'ww', right: 'pw', inside: () => { irori(-1.2, -.6); tokonoma(3.6, -3.4); lowTable(3.5, -.8); chest(-4.8, -3.4); B.box('wood', .1, 2.2, 7.4, 1.4, .55, 0, 0x4a3526); } });
  gate(-6.8, 1, Math.PI / 2, { w: 2.7, h: 2.8 }); fence(-6.4, -51, -6.4, -33); fence(-6.4, -27, -6.4, -1.4); fence(-6.4, 3.4, -6.4, 38); fence(-6.4, -51, -40, -51); fence(-6.4, 38, -38, 38);
  T('weep', -10, 12, 1.15); T('weep', -10, -9, 1.1); T('weep', -9.8, 26, 1.1); T('weep', -9.6, -20, 1.05); T('weep', -9.7, -40, 1.1); T('broad', -14, 17, 1.35); T('maple', -13.4, -5, 1); T('maple', -12.5, 31, 1); T('maple', -13, -44, 1.05); stoneLantern(-12, 6); rock(-13, 9.5, .55); hit('iwahashi', -22, 0, 6, 28, 8, 26);
  B.at(-22, 0, -42, Math.PI / 2, () => { walls(B, { w: 10, d: 7, h: 2.9, front: 'sksk', back: 'wwww', left: 'ww', right: 'ww' }); roof(B, { w: 10, d: 7, h: 2.4, y: 3.4, name: 'metal', color: 0x4e453f, hip: .4 }); }); B.at(-22, 0, 28, Math.PI / 2, () => { walls(B, { w: 11, d: 7, h: 2.9, front: 'kskk', back: 'wwww', left: 'ww', right: 'ww' }); roof(B, { w: 11, d: 7, h: 2.5, y: 3.4, name: 'metal', color: 0x57453a }); });

  /* ---------- 松本家（小人町，柴垣） ---------- */
  mansion('matsumoto', -66, 0, Math.PI / 2, { w: 9.6, d: 7, h: 2.6, rh: 4, rn: 'thatch', hip: .7, thick: .5, over: .9, front: 'doss', back: 'wwww', left: 'bb', right: 'bb', wall: 'plaster', wc: 0xd9c8a4, floor: 'wood', inside: () => { irori(-1.6, -.5); lowTable(2.6, -.6); for (let k = 0; k < 5; k++) B.ball('wood', .16, 1.4 + k * .4, .7, 1.6, 0xd9bd86, 1.3, .7, 1, 8); } });
  // 柴垣：成束枝條
  const brush = (x1, z1, x2, z2) => { const L = Math.hypot(x2 - x1, z2 - z1), n = Math.round(L / .16); for (let i = 0; i < n; i++) { const t = i / n; B.cyl('bark', .03, .1, 1.5 + r() * .35, lerp(x1, x2, t), 0, lerp(z1, z2, t) + (r() - .5) * .08, 0x6d543c, 5, (r() - .5) * .1, (r() - .5) * .1); } B.at((x1 + x2) / 2, 0, (z1 + z2) / 2, -Math.atan2(z2 - z1, x2 - x1), () => { for (const y of [.45, 1.1]) for (const s of [-1, 1]) B.cyl('wood', .035, .035, L, 0, y - L / 2, s * .11, 0xa08b5a, 6, 0, Math.PI / 2); }); };
  brush(-52.4, -13, -52.4, -2); brush(-52.4, 2.2, -52.4, 13); brush(-52.4, 13, -76, 13); for (const s of [-1, 1]) B.box('wood', .22, 2.3, .22, -52.4, 0, s * 1.9 + .1, POST); B.box('wood', .16, .16, 4.4, -52.4, 2.15, .1, POST);
  T('weep', -55.5, 8, 1); T('maple', -56, -9, 1); T('broad', -76, -10, 1.1); T('ginkgo', -74, 9, .9); shrub(-57, 4, .5); hit('matsumoto', -64, 0, 0, 24, 8, 26);

  /* ---------- 火除廣場 ---------- */
  B.at(-30, 0, 47.5, 0, () => { B.box('grass', 30, 1.1, 4.4, 0, 0, 0, 0x7d9a52); B.box('grass', 27, .8, 2.6, 0, 1.1, 0, 0x7d9a52); B.box('stone', 1.2, 1.7, .4, 13, 0, 4, 0x77746d); }); sign(G, '火除跡', -17, .95, 51.75, 0, .9, 1.3, { vertical: true, bg: '#77746d', fg: '#f7f3e8' });
  for (let k = 0; k < 4; k++) T('somei', -42 + k * 8, 47.5, .9, 1.7); T('weep', 30, 46, 1.15); T('weep', 40, 48, 1.05); T('ginkgo', 46, 66, 1.2);
  // 市公所角館廳舍
  B.at(34, 0, 78, Math.PI, () => { B.box('plaster', 26, 9, 11, 0, 0, 0, 0xe6dfd0); for (let f = 0; f < 2; f++) for (let k = 0; k < 9; k++) B.box('glass', 2, 1.9, .1, -10.8 + k * 2.7, 1.3 + f * 4, 5.53); roof(B, { w: 26, d: 11, h: 3, y: 9, name: 'metal', color: 0x4b4744, hip: .7, thick: .25 }); B.box('board', 5, .3, 3, 0, 3.4, 6.6, BLACK); });
  // 導覽大螢幕（資料由 main 更新）
  B.at(17, 0, 45.4, 0, () => { for (const s of [-1, 1]) B.box('wood', .22, 3.9, .3, s * 2.75, 0, 0, 0x1c1714); B.box('wood', 5.6, 3, .24, 0, .8, 0, 0x1c1714); roof(B, { w: 5.7, d: .6, h: .5, y: 3.95, name: 'metal', color: BLACK, over: .4, thick: .1 }); }); lamp(17, 2.5, 46.4, 1.4); hit('hiyoke', 0, 0, 56, 60, 1, 26);
  for (const [x, z] of [[-22, 62], [22, 66], [-6, 44], [28, 58]]) { B.box('wood', 2.2, .12, .55, x, .42, z, 0x7a5a3c); for (const s of [-1, 1]) B.box('stone', .2, .42, .5, x + s * .8, 0, z, 0x8c887e); }

  /* ---------- 外町：店家 ---------- */
  const shop = (x, z, ry, { w = 8, d = 9, h = 3.1, rn = 'metal', rc = 0x4e4a46, front = 'kgok', two = true, name, noren = 0x2c3e5c, gc }) => B.at(x, 0, z, ry, () => {
    walls(B, { w, d, h, y: .25, front, back: 'wwww', left: 'www', right: 'www', wc: 0xefe6d3, floor: 'wood' }); const T0 = h + .25;
    if (two) { B.box('plaster', w, 2.3, d - 1.4, 0, T0, -.7, 0xefe6d3); for (let k = 0; k < 3; k++) B.box('lattice', w / 3 - .5, 1.2, .1, (k - 1) * w / 3, T0 + .7, d / 2 - 1.37); B.box('shingle', w + .5, .1, 2.2, 0, T0 + .12, d / 2 + .1, 0x5f564d, .28); B.at(0, 0, -.7, 0, () => roof(B, { w, d: d - 1.4, h: 2.4, y: T0 + 2.3, name: rn, color: rc, gcol: gc || 0xefe6d3 })); }
    else roof(B, { w, d, h: 2.6, y: T0, name: rn, color: rc });
    const nx = front.indexOf('o') >= 0 ? -w / 2 + (front.indexOf('o') + .5) * w / front.length : 0; for (let k = 0; k < 3; k++) B.box('plain', w / front.length / 3 - .06, .8, .03, nx + (k - 1) * w / front.length / 3, 1.6, d / 2 + .16, noren);
    B.box('wood', w * .5, .75, .12, 0, T0 + .02, d / 2 + 1.15, 0x2b1c14); lamp(nx, 2.3, d / 2 + .6, 1.3); B.cyl('lantern', .2, .2, .5, nx + w / front.length / 2 + .1, 1.75, d / 2 + .5, 0xe9c98f, 12); if (r() > .4) B.box('wood', 1.1, .4, .4, -w / 2 + 1, 0, d / 2 + .6, 0x6b4a30);
    if (name) { const p = B.world(0, T0 + .4, d / 2 + 1.23); sign(G, name, p.x, p.y, p.z, B.stack.length ? ry : 0, w * .48, .66, { bg: '#2b1c14', fg: '#f0e3c4' }); }
  });
  const WEST = [[84, '酒肆'], [94, '食事処 桜の里'], [122, '陶器'], [132.5, '菓子舗'], [143, '呉服'], [172, '荒物']], nc = [0x2c3e5c, 0x7e2b26, 0x365c46, 0x6d4a78, 0x9a6a22, 0x3a3230];
  WEST.forEach(([z, n], i) => shop(.4, z, Math.PI / 2, { name: n, noren: nc[i], w: 8.6, two: i % 3 !== 2, rc: [0x4e4a46, 0x5a3b32, 0x3d4a52][i % 3], front: i % 2 ? 'gokg' : 'kgok' }));
  [[88, '樺細工店'], [98, '茶舗'], [144, '酒蔵'], [172, '旅館']].forEach(([z, n], i) => shop(19.6, z, -Math.PI / 2, { name: n, noren: nc[i + 2], w: 8.6, two: i !== 1, rc: [0x3d4a52, 0x4e4a46, 0x5a3b32][i % 3], front: 'kogk' }));
  hit('food', 0, 0, 94, 13, 8, 11);
  // 店內：炭火味噌烤米棒台
  B.at(6.2, 0, 98.6, Math.PI / 2, () => { B.box('stone', 1.9, .75, .7, 0, 0, 0, 0x6f6a62); B.box('lantern', 1.6, .06, .4, 0, .74, 0, 0xd0572a); B.box('wood', 2.3, .06, .3, 0, .9, .46, 0x7a5a3c); for (const s of [-1, 1]) B.box('wood', .08, 2.2, .08, s * 1.15, 0, -.3, POST); B.box('plain', 2.5, .05, 1.3, 0, 2.2, .1, 0x9e2f2a, .15); }); lamp(6.6, 1.2, 98.6, 1.3);
  api.gizmo.grill = new THREE.Vector3(6.2, .95, 98.6);

  /* ---------- 安藤釀造 ---------- */
  B.at(21, 0, 128, -Math.PI / 2, () => { // 煉瓦藏座敷
    B.box('stone', 8.4, .6, 12.4, 0, 0, 0, 0x8c887e); B.box('brick', 8, 6.2, 12, 0, .6, 0, 0x9a4b36); for (let k = 0; k < 2; k++) B.box('brick', 8.2, .24, 12.2, 0, 3.4 + k * 2.9, 0, 0x7d3a2a); B.at(0, 0, 0, Math.PI / 2, () => roof(B, { w: 12, d: 8, h: 2.7, y: 6.8, name: 'tile', color: 0x4a4d55, gable: 'brick', gcol: 0x9a4b36, over: .7 }));
    for (const s of [-1, 1]) { B.box('plaster', .5, 2.5, .3, s * 1.4, .6, 6.1, 0x2a282a); B.box('lattice', 1.2, 1.3, .12, s * 2.2, 4.4, 6.04); B.box('plaster', .2, 1.6, .2, s * 2.2 - .75, 4.25, 6.1, 0x2a282a); B.box('plaster', .2, 1.6, .2, s * 2.2 + .75, 4.25, 6.1, 0x2a282a); } B.box('board', 2.3, 2.4, .1, 0, .6, 6.04, 0x3b2a1e); B.box('plaster', 3.4, .34, .4, 0, 3.05, 6.1, 0x2a282a);
  });
  shop(20, 117.6, -Math.PI / 2, { name: '安藤醸造', noren: 0x2c3e5c, w: 9.6, d: 10, rn: 'tile', rc: 0x4a4d55, front: 'kook' });
  const BAR = (x, z, s = 1) => { B.cyl('board', 1.15 * s, 1.02 * s, 1.9 * s, x, 0, z, 0x8a6a48, 20); for (const y of [.3, 1, 1.6]) B.cyl('wood', 1.14 * s + .02, 1.1 * s + .02, .09, x, y * s, z, 0xb39a5e, 20); B.cyl('lacquer', 1.04 * s, 1.04 * s, .06, x, 1.78 * s, z, 0x3a1710, 20); };
  [[33, 121], [36.5, 121], [33, 125], [36.5, 125]].forEach(([x, z]) => BAR(x, z)); B.at(35, 0, 123, 0, () => { for (const a of [-1, 1]) for (const b of [-1, 1]) B.box('wood', .24, 3.6, .24, a * 3.8, 0, b * 4, POST); roof(B, { w: 8, d: 8.4, h: 2.2, y: 3.6, name: 'metal', color: 0x4e4a46, over: .6 }); }); lamp(35, 3, 123, 1.5);
  api.gizmo.barrel = new THREE.Vector3(33, 1.82, 121); road(31, 128, 14, 5, 'stone', 0xb0aa9d, .03); kura(35, 137, 0, 6, 8, 5); hit('ando', 26, 0, 124, 24, 9, 22);

  /* ---------- 新潮社記念文學館（田町） ---------- */
  B.at(52, 0, 96, 0, () => { B.box('plaster', 14, 5.4, 9, 0, 0, 0, 0xf5f1e8); B.box('namako', 14.1, 1.7, 9.1, 0, 0, 0, 0xffffff); roof(B, { w: 14, d: 9, h: 2.8, y: 5.4, name: 'tile', color: 0x4a4d55, gcol: 0xf5f1e8 }); B.box('glass', 3, 2.6, .12, 3.5, .1, 4.56); B.box('plain', 2.6, 3.7, .5, -3, .9, 4.9, 0x8f1f24); B.box('plain', 2.5, 3.5, .1, -3, 1, 5.2, 0xf4ecd6); }); sign(G, '雪国', 49, 3, 101.27, 0, 1, 2, { vertical: true, bg: '#f4ecd6', fg: '#2a1c14' });

  /* ---------- 角館站 ---------- */
  B.at(131, 0, 158, -Math.PI / 2, () => {
    walls(B, { w: 34, d: 9, h: 3.9, y: .2, front: 'pppkgoogkppp', back: 'pppggoogggpp', left: 'wpw', right: 'wpw', wc: 0xf3eee2, floor: 'stone' }); roof(B, { w: 34, d: 9, h: 3.4, y: 4.1, name: 'tile', color: 0x474b52, hip: .5, over: 1.2, thick: .22 });
    B.at(0, 0, 6, Math.PI / 2, () => roof(B, { w: 6, d: 8, h: 2.6, y: 4.2, name: 'tile', color: 0x474b52, over: .8, gable: 'plaster', gcol: 0xf3eee2 })); for (const s of [-1, 1]) { B.box('wood', .42, 4.2, .42, s * 3.6, 0, 8.5, 0x2f241c); B.box('wood', .3, 4.2, .3, s * 3.6, 0, 5.4, 0x2f241c); } B.box('wood', 8.4, .42, .42, 0, 3.9, 8.5, 0x2f241c);
    B.at(-20.4, 0, -.6, 0, () => { B.box('plaster', 6, 5, 7, 0, 0, 0, 0xf5f1e8); B.box('namako', 6.08, 1.7, 7.08, 0, 0, 0, 0xffffff); B.box('board', 2, 2.4, .12, 0, .1, 3.55, 0x4b3626); B.at(0, 0, 0, Math.PI / 2, () => roof(B, { w: 7, d: 6, h: 2.2, y: 5, name: 'tile', color: 0x474b52, gcol: 0xf5f1e8 })); }); lamp(0, 3.4, 7, 2); lamp(-10, 3, 5.2, 1.4); lamp(10, 3, 5.2, 1.4);
  });
  sign(G, '角館駅', 121.95, 5.15, 158, -Math.PI / 2, 3, .95, { bg: '#2b1c14', fg: '#fff5dc', border: '#c9a24a' }); sign(G, '駅前蔵', 126.55, 3.6, 137.6, -Math.PI / 2, 1.8, .6, { bg: '#f5f1e8', fg: '#2a1c14' });
  hit('station', 128, 0, 156, 22, 9, 46);
  // 月台、軌道
  shadowless.box('gravel', 24, .3, 760, 151, 0, 0, 0x8d877d); for (const x of [146, 156.4]) { for (const s of [-.72, .72]) shadowless.box('gold', .09, .16, 760, x + s, .42, 0, 0x8f8a86); for (let z = -300; z < 330; z += Q ? 1.3 : 2.4) shadowless.box('wood', 2.5, .14, .26, x, .3, z, 0x6a645c); }
  B.box('stone', 4, 1.35, 90, 142, 0, 158, 0xb3ada1); B.box('stone', 5, 1.35, 90, 151.2, 0, 158, 0xb3ada1); for (const x of [143.6, 149.1, 153.2]) B.box('plain', .3, .02, 90, x, 1.36, 158, 0xe2b93b);
  B.at(151.2, 0, 158, 0, () => { for (let k = -4; k <= 4; k++) { B.box('wood', .2, 3, .2, 0, 1.35, k * 7, 0x4b3a2e); lamp(0, 3.9, k * 7, .9); } B.box('metal', 5, .14, 62, 0, 4.4, 0, 0x5b5f66); }); B.at(141.6, 0, 158, 0, () => { for (let k = -4; k <= 4; k++) B.box('wood', .2, 3, .2, .6, 1.35, k * 7, 0x4b3a2e); B.box('metal', 4, .14, 62, .2, 4.4, 0, 0x5b5f66); });
  B.box('metal', 14, 2.6, 2.6, 147, 6.4, 178, 0xcfd2d2); for (const x of [141.4, 151.4]) B.box('metal', 2.2, 5.4, 2.6, x, 1.3, 178, 0xcfd2d2); for (let z = -280; z < 320; z += 45) { B.cyl('metal', .14, .18, 7.4, 160.4, 0, z, 0x8d9296, 8); B.box('metal', 15.6, .12, .12, 153, 6.9, z, 0x8d9296); } for (const x of [146, 156.4]) shadowless.box('plain', .03, .03, 640, x, 6, 20, 0x3a3a3a);

  /* ---------- 神明社 ---------- */
  B.at(108, 0, 44, -Math.PI / 2, () => {
    const torii = (z, s) => B.at(0, 0, z, 0, () => { for (const q of [-1, 1]) B.cyl('stone', .24, .29, 5, q * 2.2, 0, 0, 0xb5b1a6, 14, 0, q * .04); B.box('stone', 6.6, .4, .5, 0, 4.95, 0, 0xb5b1a6); B.box('stone', 7, .2, .66, 0, 5.32, 0, 0x9a968b); B.box('stone', 5.2, .34, .34, 0, 4, 0, 0xb5b1a6); B.box('wood', .5, .7, .1, 0, 4.3, .1, 0x2b1c14); }, s);
    torii(19, 1); torii(9, .8); for (let k = 0; k < 13; k++) shadowless.at(0, 0, 0, 0, () => 0); B.box('stone', 3.2, .08, 30, 0, 0, 8, 0xaeaa9e);
    B.at(0, 0, -9, 0, () => { walls(B, { w: 10, d: 7, h: 3.2, y: 1, front: 'soos', back: 'bbbb', left: 'bb', right: 'bb', post: 0x5b4029 }); roof(B, { w: 10, d: 7, h: 3.6, y: 4.2, name: 'metal', color: 0x45665a, hip: .5, over: 1.4, thick: .24 }); B.at(0, 0, 4.8, Math.PI / 2, () => roof(B, { w: 3, d: 4.4, h: 1.5, y: 3.8, name: 'metal', color: 0x45665a, over: .6 })); for (const s of [-1, 1]) B.box('wood', .26, 3.8, .26, s * 1.9, 0, 6, 0x5b4029); for (let k = 0; k < 4; k++) B.box('stone', 4, .25, .4, 0, k * .25, 6.6 - k * .4, 0xaeaa9e); B.cyl('plain', .16, .16, 3.4, 0, 3.6 - 1.7, 6, 0xe8dcb8, 10, 0, Math.PI / 2); B.box('wood', 1.5, .7, .7, 0, 1, 4.4, 0x6b4a30); });
    for (const s of [-1, 1]) { stoneLantern(s * 3, 4, 1.2); stoneLantern(s * 3, 13, 1.2); for (let k = 0; k < 6; k++) { const p = B.world(s * (7 + (k % 2) * 3), 0, 16 - k * 5.5); T('cedar', p.x, p.z, 1.3 + r() * .4); } }
  });
  hit('festival', 104, 0, 44, 36, 9, 18);

  /* ---------- 古城山：遺跡、步道、展望亭 ---------- */
  const hy = (x, z) => heightAt(x, z, false);
  B.at(HILL.x, hy(HILL.x, HILL.z), HILL.z, 0, () => {
    B.box('stone', 1.1, 2.4, .5, -3, 0, -2, 0x77746d); B.at(5, 0, 6, 0, () => { for (const a of [-1, 1]) for (const b of [-1, 1]) B.box('wood', .2, 2.7, .2, a * 2, 0, b * 1.6, POST); roof(B, { w: 4.4, d: 3.6, h: 1.5, y: 2.7, name: 'shingle', color: 0x5b544d, hip: 1, over: .6 }); B.box('wood', 3.2, .1, .5, 0, .45, -.9, 0x7a5a3c); }); for (let k = -5; k <= 5; k++) { B.box('wood', .12, 1.1, .12, k * 1.8, 0, 11.4, 0x5b4029); } B.box('wood', 18, .1, .1, 0, 1, 11.4, 0x5b4029); B.box('wood', 18, .08, .08, 0, .55, 11.4, 0x5b4029);
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) B.box('stone', 2.2, 1.1, 1.2, s * 9 + k * .3 - .6, -.4, -6 + k * 2, 0x8d8a80, 0, r() * .4);
  });
  sign(G, '角館城跡', HILL.x - 3, hy(HILL.x, HILL.z) + 1.2, HILL.z - 1.73, 0, .8, 2, { vertical: true, bg: '#77746d', fg: '#f7f3e8' });
  api.trail = []; for (let k = 0; k <= 60; k++) { const t = k / 60, a = Math.PI * .5 + t * Math.PI * 2.3, R1 = lerp(92, 12, t), x = HILL.x + Math.cos(a) * R1 * 1.2, z = HILL.z + Math.sin(a) * R1; api.trail.push(new THREE.Vector3(x, hy(x, z), z)); }
  const tc = new THREE.CatmullRomCurve3(api.trail); for (let k = 0; k < 190; k++) { const p = tc.getPointAt(k / 190), q = tc.getTangentAt(k / 190); B.box('wood', 2.2, .24, .5, p.x, hy(p.x, p.z) - .06, p.z, 0x8b7757, 0, Math.atan2(q.x, q.z)); }
  hit('castle', HILL.x, 20, HILL.z, 90, 45, 80);
  for (let k = 0; k < [260, 460, 700][Q]; k++) { const a = r() * 6.28, d = 20 + Math.sqrt(r()) * 80, x = HILL.x + Math.cos(a) * d * 1.2, z = HILL.z + Math.sin(a) * d; if (api.trail.some(p => Math.hypot(p.x - x, p.z - z) < 4)) continue; T(['cedar', 'broad', 'somei', 'maple', 'cedar', 'broad'][k % 6], x, z, 1 + r() * .55, undefined, 1); }
  for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28 + .3; if (Math.sin(a) > .5) continue; T(k % 2 ? 'somei' : 'maple', HILL.x + Math.cos(a) * 14, HILL.z + Math.sin(a) * 12, .95); }

  /* ---------- 檜木內川堤 ---------- */
  const rib = (off, w, y, name, c, z0, z1) => { const g = { p: [], n: [], u: [], i: [] }; let k = 0; for (let z = z0; z <= z1; z += 4, k++) { const x = bankX(z) + off; g.p.push(x - w / 2, y, z, x + w / 2, y, z); g.n.push(0, 1, 0, 0, 1, 0); g.u.push(0, z, w, z); if (k) { const a = k * 2; g.i.push(a - 2, a, a - 1, a - 1, a, a + 1); } } shadowless.add(name, g, c); };
  rib(0, 4.2, 2.66, 'gravel', 0xb5aa95, -226, 322);
  for (let z = -214; z < 312; z += 7.6) { T('somei', bankX(z) - 5.7, z, 1.16 + r() * .2, 1.7); T('somei', bankX(z + 3.5) + 5.9, z + 3.5, 1.12 + r() * .2, 1.6); }
  // 堤防燈籠串
  for (let z = -60; z < 110; z += 7.6) for (const s of [-1, 1]) { const x = bankX(z) + s * 2.6; B.cyl('wood', .04, .05, 2.5, x, 2.6, z, 0x2b211a, 6); B.cyl('lantern', .17, .17, .42, x, 4.75, z, s > 0 ? 0xf3b9c6 : 0xf6ead2, 10); if (Math.round(z) % 3 === 0 || s > 0) lamp(x, 4.9, z, 1); }
  // 橋
  const bridge = (z, w, c) => { const x = riverX(z); B.box('stone', 74, .7, w, x, 2.1, z, 0xb3ada1); for (const q of [-16, 0, 16]) B.box('stone', 1.6, 6, w - 1, x + q, -3.8, z, 0x9c978b); for (const s of [-1, 1]) { B.box('metal', 74, .12, .12, x, 3.8, z + s * (w / 2 - .2), c); B.box('metal', 74, .08, .08, x, 3.35, z + s * (w / 2 - .2), c); for (let k = -18; k <= 18; k++) B.box('metal', .1, 1.1, .1, x + k * 2, 2.8, z + s * (w / 2 - .2), c); } road(x, z, 74, w - 1, 'asphalt', 0x7f7c78, 2.8); }; bridge(56, 9, 0x8c3a34); bridge(-139, 8, 0x4d6b60);
  // 河岸芒草與石
  const sg = new THREE.BufferGeometry(), sp = [], sn = [], sc = []; for (let k = 0; k < 9; k++) { const a = k * .7, x = Math.cos(a) * .18, z = Math.sin(a) * .18, h = 1.1 + (k % 3) * .25; sp.push(x, 0, z, x + .05, 0, z + .03, x * 3.4, h, z * 3.4); sn.push(0, 1, 0, 0, 1, 0, 0, 1, 0); sc.push(.35, .33, .2, .35, .33, .2, 1, .95, .82); } sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('normal', new THREE.Float32BufferAttribute(sn, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
  const nS = [350, 700, 1200][Q], sus = new THREE.InstancedMesh(sg, patch(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 })), nS), m4 = new THREE.Matrix4(); for (let i = 0; i < nS; i++) { const z = -210 + r() * 520, s = r() > .5 ? 1 : -1, x = riverX(z) + s * (18 + r() * 5); m4.makeRotationY(r() * 6); m4.scale(new THREE.Vector3(1, .7 + r() * .6, 1)); m4.setPosition(x, heightAt(x, z, false) - .1, z); sus.setMatrixAt(i, m4); } G.add(sus); api.susuki = sus;
  for (let k = 0; k < 130; k++) { const z = -210 + r() * 520, s = r() > .5 ? 1 : -1, x = riverX(z) + s * (11 + r() * 7), q = .3 + r() * .7; B.ball('stone', q, x, heightAt(x, z, false) + q * .15, z, 0x9b988e, 1.2, .6, 1, 6); }
  hit('river', -92, 0, 0, 12, 7, 120);

  /* ---------- 民家填充 ---------- */
  const occupied = [[6, -139, 62, -30], [-78, -139, 0, 45], [-52, 30, 62, 88], [-16, 60, 46, 180], [98, 20, 170, 200], [84, 34, 128, 56], [-86, 74, -36, 150]];
  const rcs = [0x4b5b6b, 0x7a3a30, 0x3f5a4a, 0x57504a, 0x4a4e55, 0x6a4a38, 0x3d4652];
  const homes = []; for (let gx = -68; gx <= 124; gx += 15.5) for (let gz = -128; gz <= 200; gz += 15.5) { const x = gx + (r() - .5) * 3, z = gz + (r() - .5) * 3; if (x < bankX(z) + 17 || Math.abs(x - 84) < 10 || Math.abs(z - 112) < 9.5 || Math.abs(z - 158) < 11 || Math.abs(x + 48) < 8 || (Math.abs(z + 30) < 8 && x < 82) || Math.abs(x - 10) < 14 || Math.hypot((x - HILL.x) / 1.25, z - HILL.z) < 100 || occupied.some(o => x > o[0] - 5 && x < o[2] + 5 && z > o[1] - 5 && z < o[3] + 5)) continue; homes.push([x, z]); }
  homes.forEach(([x, z], i) => B.at(x, 0, z, Math.floor(r() * 4) * Math.PI / 2, () => {
    const w = 8 + r() * 2.5, d = 7 + r() * 2, two = r() > .45, h = two ? 5.4 : 3.1, wc = [0xe8e0d0, 0xd8cdb8, 0xb9ab95, 0xf0ece2, 0x8d7a64][i % 5]; B.box('plaster', w, h, d, 0, 0, 0, wc); B.box('stone', w + .1, .4, d + .1, 0, 0, 0, 0x9c988d); roof(B, { w, d, h: 2 + r(), y: h, name: 'metal', color: rcs[i % 7], hip: [0, 0, .5, 1][i % 4], over: .7, gcol: wc });
    for (let f = 0; f < (two ? 2 : 1); f++) for (const s of [-1, 1]) { B.box('glass', 1.7, 1.2, .08, s * w * .26, .95 + f * 2.6, d / 2 + .03); B.box('glass', .08, 1, 1.4, s * (w / 2 + .03), 1.1 + f * 2.6, 0); } B.box('board', 1, 2, .1, 0, .15, d / 2 + .04, 0x54402f); B.box('metal', 2, .1, 1.1, 0, 2.3, d / 2 + .5, rcs[i % 7]);
    if (r() > .5) { const p = B.world(w / 2 + 1.8, 0, d / 2 + 1); T(['maple', 'pine', 'broad', 'somei'][i % 4], p.x, p.z, .65 + r() * .3); }
  }));
  api.homes = homes.length;
  for (let z = -118; z < 38; z += 15.6) { streetLamp(-5.1, z); streetLamp(5.1, z + 7.8); } for (let z = 82; z < 180; z += 14) { streetLamp(5.6, z); streetLamp(14.4, z + 6); } for (let x = 30; x < 110; x += 16) { streetLamp(x, 152); streetLamp(x + 8, 164); T(x % 32 ? 'weep' : 'maple', x + 4, 151, .85); T('weep', x + 11, 165.4, .85); }
  // 遠景林木
  for (let k = 0; k < [140, 260, 420][Q]; k++) { const a = r() * 6.28, d = 290 + r() * 190, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x - riverX(z)) < 40 || Math.abs(x - 151) < 18) continue; T(['cedar', 'cedar', 'broad'][k % 3], x, z, 1.3 + r() * .8, undefined, 1); }

  B.build(G); shadowless.build(G, { shadow: false });
  /* ---------- 燈光光暈 ---------- */
  const lp = new Float32Array(api.lamps.length * 3), ls = new Float32Array(api.lamps.length); api.lamps.forEach((p, i) => { lp.set([p.x, p.y, p.z], i * 3); ls[i] = p.s; });
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('s', new THREE.BufferAttribute(ls, 1));
  api.glow = new THREE.Points(lg, new THREE.ShaderMaterial({ uniforms: { m: { value: glowSprite() }, n: U.uNight, t: U.uTime }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float s;varying float k;uniform float n,t;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(s*1500./-mv.z,2.,170.);k=smoothstep(.3,.95,n)*(.82+.18*sin(t*3.+position.x+position.z));}', fragmentShader: 'uniform sampler2D m;varying float k;void main(){if(k<.01)discard;vec4 q=texture2D(m,gl_PointCoord);gl_FragColor=vec4(q.rgb*q.a*k*.55,1.);}' })); api.glow.frustumCulled = false; G.add(api.glow);
  api.sign = (...a) => sign(G, ...a);
  return api;
}
