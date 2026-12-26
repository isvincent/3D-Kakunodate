// 火除廣場的物理玩具箱（Rapier）：拖曳、丟擲、堆疊
import * as THREE from 'three';
import { Batch, rng } from './kit.js';

export async function createToys(scene, onHit) {
  const R = (await import('../vendor/rapier.js')).default; await R.init();
  const W = new R.World({ x: 0, y: -9.81, z: 0 }), C = new THREE.Vector3(-6, 0, 58), g = new THREE.Group(); scene.add(g); const items = [], r = rng(4);
  W.createCollider(R.ColliderDesc.cuboid(60, .5, 60).setTranslation(C.x, -.43, C.z).setFriction(.9));
  for (const [x, z, w, d] of [[0, 11, 14, .2], [0, -9, 14, .2], [14, 1, .2, 11], [-14, 1, .2, 11]]) W.createCollider(R.ColliderDesc.cuboid(w, 5, d).setTranslation(C.x + x, 4, C.z + z));
  const add = (kind, x, y, z) => {
    const o = new THREE.Group(), B = new Batch(0); let c, den = .6;
    if (kind === 'can') { B.cyl('bark', .32, .32, .9, 0, -.45, 0, 0x8a3a22, 22); B.cyl('bark', .335, .335, .38, 0, .1, 0, 0x6e2b18, 22); c = R.ColliderDesc.cylinder(.45, .33); }
    if (kind === 'barrel') { B.cyl('wood', .5, .5, 1, 0, -.5, 0, 0xd9b98a, 20); for (const q of [-.4, 0, .32]) B.cyl('wood', .52, .52, .08, 0, q, 0, 0x8c6a3a, 20); B.box('plain', .6, .5, .03, 0, -.24, .5, 0xb5232c); c = R.ColliderDesc.cylinder(.5, .52); den = .9; }
    if (kind === 'temari') { B.ball('plain', .34, 0, 0, 0, 0xc8283c, 1, 1, 1, 20); for (let k = 0; k < 3; k++) { const t = new THREE.TorusGeometry(.337, .022, 6, 30); B.add('plain', t, [0xf0c64c, 0xffffff, 0x3f8f6a][k], new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(k * 1.05, k * 2, 0))); } c = R.ColliderDesc.ball(.34).setRestitution(.72); den = .3; }
    if (kind === 'box') { B.box('wood', .9, .9, .9, 0, -.45, 0, 0xb48a5a); for (const s of [-1, 1]) for (const a of [-1, 1]) B.box('wood', .1, .92, .1, s * .42, -.46, a * .42, 0x5b3d26); c = R.ColliderDesc.cuboid(.46, .46, .46); }
    if (kind === 'daruma') { B.ball('lacquer', .42, 0, 0, 0, 0xb5202a, 1, 1, 1, 18); B.ball('plain', .3, 0, .08, .2, 0xf4e6d0, 1, .8, .8); for (const s of [-1, 1]) B.ball('plain', .05, s * .11, .13, .43, 0x15110f); B.box('gold', .2, .12, .03, 0, -.28, .33, 0xe0b04c, -.5); c = R.ColliderDesc.ball(.42); den = 1; }
    if (kind === 'snow') { B.ball('plain', .45, 0, 0, 0, 0xf4f8ff, 1, 1, 1, 16); c = R.ColliderDesc.ball(.45); }
    B.build(o); g.add(o); const b = W.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, y, z).setLinearDamping(.25).setAngularDamping(.5)); W.createCollider(c.setDensity(den).setFriction(.8), b); o.userData.toy = b; items.push({ o, b, kind, home: [x, y, z] });
  };
  for (let l = 0; l < 4; l++) for (let k = 0; k < 4 - l; k++) add('barrel', C.x - 5 + (k + l * .5) * 1.08, .6 + l * 1.05, C.z + 2); for (let l = 0; l < 4; l++) for (let k = 0; k < 4 - l; k++) add('can', C.x + 3 + (k + l * .5) * .7, .5 + l * .93, C.z + 3); for (let k = 0; k < 5; k++) add('temari', C.x - 2 + k * 1.1, .6, C.z - 2 + r()); for (let k = 0; k < 4; k++) add('box', C.x + 7 + (k % 2), .6 + Math.floor(k / 2) * .95, C.z - 1); add('daruma', C.x, .6, C.z + 1); add('daruma', C.x + 1.4, .6, C.z); for (let k = 0; k < 3; k++) add('snow', C.x - 8 + k, .6, C.z - 3);
  let held = null, target = new THREE.Vector3(), acc = 0, lastHit = 0; const plane = new THREE.Plane(), v = new THREE.Vector3();
  return {
    group: g, center: C, items,
    grab(ray, cam) { const h = ray.intersectObjects(g.children, true)[0]; if (!h) return false; let o = h.object; while (o && !o.userData.toy) o = o.parent; if (!o) return false; held = o.userData.toy; held.wakeUp(); held.setAngularDamping(4); cam.getWorldDirection(v).negate(); plane.setFromNormalAndCoplanarPoint(v, h.point); target.copy(h.point); return true; },
    move(ray) { if (held && ray.ray.intersectPlane(plane, v)) { target.copy(v); target.y = Math.max(.6, target.y); target.x = Math.max(C.x - 13, Math.min(C.x + 13, target.x)); target.z = Math.max(C.z - 8, Math.min(C.z + 10, target.z)); } },
    drop() { if (held) held.setAngularDamping(.5); held = null; }, get holding() { return !!held; },
    reset() { for (const i of items) { i.b.setTranslation({ x: i.home[0], y: i.home[1], z: i.home[2] }, true); i.b.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true); i.b.setLinvel({ x: 0, y: 0, z: 0 }, true); i.b.setAngvel({ x: 0, y: 0, z: 0 }, true); } },
    count() { return items.filter(i => i.kind === 'barrel' && i.o.position.y > 1.2).length; },
    update(dt) { acc = Math.min(acc + dt, .1); while (acc > 1 / 60) { if (held) { const p = held.translation(); held.setLinvel({ x: (target.x - p.x) * 11, y: (target.y - p.y) * 11, z: (target.z - p.z) * 11 }, true); } W.step(); acc -= 1 / 60; } for (const i of items) { const p = i.b.translation(), q = i.b.rotation(); i.o.position.set(p.x, p.y, p.z); i.o.quaternion.set(q.x, q.y, q.z, q.w); const lv = i.b.linvel(), s = Math.hypot(lv.x, lv.y, lv.z); if (i.s - s > 2.4 && performance.now() - lastHit > 90) { lastHit = performance.now(); onHit && onHit(); } i.s = s; } },
  };
}
