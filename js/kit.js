// 共用工具：亂數、程式材質、幾何批次合併、屋頂與構件
import * as THREE from 'three';

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* 全域環境參數（所有材質共用） */
export const U = {
  uTime: { value: 0 }, uSnow: { value: 0 }, uWet: { value: 0 }, uWind: { value: 1 }, uNight: { value: 0 },
};

/* ---------- 程式材質 ---------- */
function cv(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d', { willReadFrequently: w === 256 && h === 256 }), w, h); return c; }
function tex(c, srgb = true) {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
function normalFrom(c, k = 2) {
  const w = c.width, h = c.height, s = c.getContext('2d').getImageData(0, 0, w, h).data, o = document.createElement('canvas'); o.width = w; o.height = h;
  const g = o.getContext('2d'), im = g.createImageData(w, h), L = (x, y) => s[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (L(x - 1, y) - L(x + 1, y)) * k, dy = (L(x, y + 1) - L(x, y - 1)) * k, n = 1 / Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    im.data[i] = (dx * n * .5 + .5) * 255; im.data[i + 1] = (-dy * n * .5 + .5) * 255; im.data[i + 2] = (n * .5 + .5) * 255; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); return tex(o, false);
}
const R = rng(7);
const gray = (v, a = 1) => `rgba(${v | 0},${v | 0},${v | 0},${a})`;
function noiseFill(g, w, h, base, amp, n = 6000, s = 2) {
  g.fillStyle = gray(base); g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { g.fillStyle = gray(base + (R() - .5) * amp * 2, .5); g.fillRect(R() * w, R() * h, R() * s + 1, R() * s + 1); }
}
// 各種表面的灰階圖，實際顏色由頂點色或材質色決定
const PAINT = {
  thatch: (g, w, h) => { noiseFill(g, w, h, 190, 30); for (let i = 0; i < 5200; i++) { const x = R() * w, y = R() * h, l = 12 + R() * 34; g.strokeStyle = gray(105 + R() * 150, .5); g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 5, y + l); g.stroke(); } for (let y = 0; y < h; y += 64) { g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(0, y, w, 5); } },
  shingle: (g, w, h) => { g.fillStyle = gray(120); g.fillRect(0, 0, w, h); const rh = 16; for (let y = 0; y < h; y += rh) { let x = -R() * 20; while (x < w) { const ww = 12 + R() * 18; g.fillStyle = gray(150 + R() * 80); g.fillRect(x, y, ww - 1.5, rh - 2.5); for (let k = 0; k < 3; k++) { g.fillStyle = gray(120 + R() * 60, .4); g.fillRect(x + R() * ww, y, 1, rh - 3); } x += ww; } } },
  tile: (g, w, h) => { const n = 8, cw = w / n, rh = h / 8; for (let j = 0; j < 8; j++) for (let i = 0; i < n; i++) { const v = 165 + R() * 45; for (let x = 0; x < cw; x++) { const c = Math.sin(x / cw * Math.PI); g.fillStyle = gray(v * (.45 + .55 * c)); g.fillRect(i * cw + x, j * rh, 1, rh); } g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(i * cw, j * rh + rh - 4, cw, 4); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(i * cw, j * rh + rh - 7, cw, 2); } },
  metal: (g, w, h) => { noiseFill(g, w, h, 200, 12); for (let x = 0; x < w; x += 32) { g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x, 0, 4, h); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 4, 0, 3, h); } },
  board: (g, w, h) => { const n = 8, bw = w / n; for (let i = 0; i < n; i++) { g.fillStyle = gray(185 + R() * 45); g.fillRect(i * bw, 0, bw, h); for (let k = 0; k < 46; k++) { g.strokeStyle = gray(120 + R() * 110, .28); g.beginPath(); const x = i * bw + R() * bw; g.moveTo(x, 0); g.bezierCurveTo(x + R() * 6 - 3, h * .3, x + R() * 6 - 3, h * .7, x, h); g.stroke(); } g.fillStyle = 'rgba(0,0,0,.72)'; g.fillRect(i * bw, 0, 3, h); } },
  wood: (g, w, h) => { noiseFill(g, w, h, 205, 14); for (let k = 0; k < 220; k++) { g.strokeStyle = gray(130 + R() * 90, .3); g.lineWidth = .6 + R() * 1.4; const x = R() * w; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + R() * 10 - 5, h * .3, x + R() * 10 - 5, h * .7, x, h); g.stroke(); } },
  plaster: (g, w, h) => { noiseFill(g, w, h, 232, 12, 9000, 3); for (let i = 0; i < 24; i++) { const x = R() * w, y = R() * h, r = 20 + R() * 50, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(120,110,95,.07)'); q.addColorStop(1, 'rgba(120,110,95,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); } },
  brick: (g, w, h) => { g.fillStyle = gray(205); g.fillRect(0, 0, w, h); const bh = h / 16, bw = w / 8; for (let j = 0; j < 16; j++) for (let i = -1; i < 9; i++) { g.fillStyle = gray(118 + R() * 62); g.fillRect(i * bw + (j % 2 ? bw / 2 : 0) + 1.5, j * bh + 1.5, bw - 3, bh - 3); } },
  stone: (g, w, h) => { g.fillStyle = gray(70); g.fillRect(0, 0, w, h); const pts = []; const n = 7; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) pts.push([(i + .5 + (R() - .5) * .5) * w / n, (j + .5 + (R() - .5) * .5) * h / n, 130 + R() * 90]); const im = g.getImageData(0, 0, w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let a = 1e9, b = 1e9, v = 0; for (const p of pts) { let dx = Math.abs(p[0] - x), dy = Math.abs(p[1] - y); dx = Math.min(dx, w - dx); dy = Math.min(dy, h - dy); const d = dx * dx + dy * dy; if (d < a) { b = a; a = d; v = p[2]; } else if (d < b) b = d; } const e = Math.sqrt(b) - Math.sqrt(a), c = e < 4 ? 62 : v * (.86 + .14 * Math.min(1, e / 16)) + (R() - .5) * 18, k = (y * w + x) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = c; } g.putImageData(im, 0, 0); },
  gravel: (g, w, h) => { noiseFill(g, w, h, 205, 26, 16000, 2.4); for (let i = 0; i < 700; i++) { g.fillStyle = gray(150 + R() * 95, .5); g.beginPath(); g.arc(R() * w, R() * h, .8 + R() * 1.8, 0, 7); g.fill(); } },
  grass: (g, w, h) => { noiseFill(g, w, h, 198, 38, 14000, 3); for (let i = 0; i < 5000; i++) { const x = R() * w, y = R() * h; g.strokeStyle = gray(140 + R() * 115, .5); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 5, y - 3 - R() * 7); g.stroke(); } },
  bark: (g, w, h) => { noiseFill(g, w, h, 175, 30); for (let i = 0; i < 260; i++) { g.strokeStyle = gray(80 + R() * 130, .5); g.lineWidth = 1 + R() * 2; const y = R() * h, x = R() * w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 12 + R() * 46, y + (R() - .5) * 5); g.stroke(); } },
  tatami: (g, w, h) => { noiseFill(g, w, h, 215, 10); for (let y = 0; y < h; y += 3) { g.fillStyle = gray(180 + R() * 30, .5); g.fillRect(0, y, w, 1); } g.fillStyle = 'rgba(0,0,0,.72)'; g.fillRect(0, 0, 9, h); g.fillRect(w / 2 - 5, 0, 10, h); g.fillRect(w - 9, 0, 9, h); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, h - 2, w, 2); },
  shoji: (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = gray(225 + R() * 30, .5); g.fillRect(R() * w, R() * h, 8, 1); } g.fillStyle = '#4a3423'; for (let i = 0; i <= 4; i++) g.fillRect(i * (w - 5) / 4, 0, 5, h); for (let j = 0; j <= 6; j++) g.fillRect(0, j * (h - 5) / 6, w, 5); g.fillRect(0, 0, 9, h); g.fillRect(w - 9, 0, 9, h); g.fillRect(0, 0, w, 9); g.fillStyle = '#5b4029'; g.fillRect(0, h * .8, w, h * .2); },
  lattice: (g, w, h) => { g.fillStyle = '#d9b98a'; g.fillRect(0, 0, w, h); g.fillStyle = '#2d2017'; for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 9, h); g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10); g.fillRect(0, h * .5, w, 8); },
  glass: (g, w, h) => { const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#9db4bd'); q.addColorStop(.5, '#5d7480'); q.addColorStop(1, '#87a0aa'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#2b2421'; g.fillRect(0, 0, w, 8); g.fillRect(0, h - 8, w, 8); g.fillRect(0, 0, 8, h); g.fillRect(w - 8, 0, 8, h); g.fillRect(w / 2 - 4, 0, 8, h); g.fillRect(0, h * .62, w, 6); },
  namako: (g, w, h) => { g.fillStyle = '#e9e6df'; g.fillRect(0, 0, w, h); g.fillStyle = '#34383d'; const s = w / 4; for (let i = -1; i < 5; i++) for (let j = -1; j < 5; j++) { g.save(); g.translate(i * s + s / 2, j * s + s / 2); g.rotate(Math.PI / 4); g.fillRect(-s * .29, -s * .29, s * .58, s * .58); g.restore(); g.save(); g.translate(i * s + s, j * s + s); g.rotate(Math.PI / 4); g.fillRect(-s * .29, -s * .29, s * .58, s * .58); g.restore(); } },
  asphalt: (g, w, h) => noiseFill(g, w, h, 205, 34, 26000, 1.6),
  plain: (g, w, h) => noiseFill(g, w, h, 246, 6, 1500, 3),
};
// 名稱: [貼圖, 每張涵蓋公尺寬, 高, 粗糙度, 法線強度, 其他]
const SPEC = {
  thatch: ['thatch', 3, 3, 1, 2.2], shingle: ['shingle', 2.4, 2.4, .95, 2], tile: ['tile', 2.2, 2.2, .55, 3], metal: ['metal', 3, 3, .5, 1.5, { metalness: .25 }],
  board: ['board', 1.8, 2.6, .85, 1.6], wood: ['wood', 1, 1.6, .8, .8], plaster: ['plaster', 4, 4, .95, .3], brick: ['brick', 1.9, 1.15, .9, 1.4],
  stone: ['stone', 3.2, 3.2, .95, 2.2], gravel: ['gravel', 3, 3, 1, 1.1], grass: ['grass', 5, 5, 1, 1.4], bark: ['bark', 1.4, 1.4, .95, 2],
  tatami: ['tatami', 1.82, 1.82, .95, .5], namako: ['namako', 2, 2, .8, .5], asphalt: ['asphalt', 3, 3, .95, .5], plain: ['plain', 3, 3, .7, 0], lacquer: ['plain', 3, 3, .25, 0], gold: ['plain', 3, 3, .32, 0, { metalness: .85 }],
  shoji: ['shoji', 0, 0, .9, 0, { glow: 0xffc27a, k: .95 }], lattice: ['lattice', 0, 0, .85, .5, { glow: 0xffa44e, k: .6 }], glass: ['glass', 0, 0, .15, 0, { glow: 0xffd9a0, k: .55, metalness: .2 }],
  lantern: ['plain', 3, 3, .8, 0, { glow: 0xff9a3c, k: 1.7, base: .25 }], lampwhite: ['plain', 3, 3, .8, 0, { glow: 0xffe2b0, k: 1.8, base: .15 }],
};
export function patch(m, { snow = true, extra } = {}) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'varying vec3 vWp;varying vec3 vWn;\n' + s.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>
      vec4 wpp=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      wpp=instanceMatrix*wpp;
      #endif
      vWp=(modelMatrix*wpp).xyz; vWn=normalize((vec4(transformedNormal,0.)*viewMatrix).xyz);`);
    s.fragmentShader = 'uniform float uSnow;uniform float uWet;uniform float uTime;varying vec3 vWp;varying vec3 vWn;float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}\n' + s.fragmentShader;
    if (snow) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float up=normalize(vWn).y*(gl_FrontFacing?1.:-1.);
      float sn=uSnow*smoothstep(.28,.62,up+(vn(vWp.xz*1.7)-.5)*.35)*smoothstep(0.,.35,uSnow*1.35-vn(vWp.xz*.55)*.45);
      float wetK=uWet*smoothstep(-.2,.6,up);
      diffuseColor.rgb*=1.-.34*wetK; roughnessFactor=mix(roughnessFactor,.22,wetK*.75);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.96)*(.94+.06*vn(vWp.xz*6.)),sn); roughnessFactor=mix(roughnessFactor,.88,sn);`);
    extra && extra(s);
  };
  m.customProgramCacheKey = () => 'kn' + snow + (extra ? extra.toString().length : '');
  return m;
}
const texCache = {};
export function texture(name) {
  if (!texCache[name]) { const c = cv(256, 256, PAINT[name]); texCache[name] = { c, map: tex(c) }; }
  return texCache[name];
}
const mats = {}; export const glowMats = [];
export function mat(name) {
  if (mats[name]) return mats[name];
  const [p, w, h, rough, nk, o = {}] = SPEC[name], t = texture(p);
  const m = new THREE.MeshStandardMaterial({ map: t.map, roughness: rough, metalness: o.metalness || 0, vertexColors: true });
  if (nk) { t.n = t.n || normalFrom(t.c, nk); m.normalMap = t.n; }
  if (o.glow) { m.emissive.set(o.glow); m.emissiveMap = t.map; m.userData = { k: o.k, base: o.base || 0 }; m.emissiveIntensity = o.base || 0; glowMats.push(m); }
  m.userData.uv = w ? [1 / w, 1 / h] : null; m.name = name;
  return mats[name] = patch(m);
}
const _c = new THREE.Color(), _v = new THREE.Vector3(), _m3 = new THREE.Matrix3();

/* ---------- 批次：同材質、同區塊合併成單一網格 ---------- */
export class Batch {
  constructor(cell = 110) { this.cell = cell; this.map = new Map(); this.stack = [new THREE.Matrix4()]; }
  get m() { return this.stack[this.stack.length - 1]; }
  at(x, y, z, ry, fn, s = 1) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry || 0), new THREE.Vector3(s, s, s));
    this.stack.push(this.m.clone().multiply(m)); const r = fn(this); this.stack.pop(); return r;
  }
  world(x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(this.m); }
  // g: {p:[],n:[],u:[],i:[]}（uv 已是公尺）或 BufferGeometry
  add(name, g, color = 0xffffff, local) {
    const M = local ? this.m.clone().multiply(local) : this.m, uvS = mat(name).userData.uv;
    if (g.isBufferGeometry) g = fromBG(g);
    const e = M.elements, key = this.cell ? name + '|' + Math.floor(e[12] / this.cell) + '|' + Math.floor(e[14] / this.cell) : name;
    let b = this.map.get(key); if (!b) this.map.set(key, b = { name, p: [], n: [], u: [], c: [], i: [] });
    const off = b.p.length / 3; _m3.getNormalMatrix(M); _c.set(color);
    for (let k = 0; k < g.p.length; k += 3) {
      _v.set(g.p[k], g.p[k + 1], g.p[k + 2]).applyMatrix4(M); b.p.push(_v.x, _v.y, _v.z);
      _v.set(g.n[k], g.n[k + 1], g.n[k + 2]).applyMatrix3(_m3).normalize(); b.n.push(_v.x, _v.y, _v.z);
      const ao = g.ao ? g.ao[k / 3] : 1; b.c.push(_c.r * ao, _c.g * ao, _c.b * ao);
    }
    for (let k = 0; k < g.u.length; k += 2) uvS ? b.u.push(g.u[k] * uvS[0], g.u[k + 1] * uvS[1]) : b.u.push(g.u[k], g.u[k + 1]);
    for (const q of g.i) b.i.push(q + off);
    return this;
  }
  box(name, w, h, d, x = 0, y = 0, z = 0, color, rx = 0, ry = 0, rz = 0) { // y 為底部
    const l = new THREE.Matrix4().compose(new THREE.Vector3(x, y + h / 2, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
    return this.add(name, boxG(w, h, d, !mat(name).userData.uv), color, l);
  }
  cyl(name, r1, r2, h, x = 0, y = 0, z = 0, color, seg = 12, rx = 0, rz = 0) {
    const l = new THREE.Matrix4().compose(new THREE.Vector3(x, y + h / 2, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), new THREE.Vector3(1, 1, 1));
    const g = new THREE.CylinderGeometry(r1, r2, h, seg), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 6.28 * Math.max(r1, r2), u.getY(i) * h);
    return this.add(name, g, color, l);
  }
  ball(name, r, x = 0, y = 0, z = 0, color, sx = 1, sy = 1, sz = 1, seg = 12) {
    return this.add(name, new THREE.SphereGeometry(r, seg, Math.ceil(seg * .7)), color, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(sx, sy, sz)));
  }
  build(parent, { shadow = true } = {}) {
    const out = [];
    for (const b of this.map.values()) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.setIndex(b.i);
      const o = new THREE.Mesh(g, mat(b.name)); o.castShadow = shadow; o.receiveShadow = true; o.matrixAutoUpdate = false; parent.add(o); out.push(o);
    }
    this.map.clear(); return out;
  }
}
function fromBG(g) {
  const A = (n) => g.attributes[n] ? Array.from(g.attributes[n].array) : [], p = A('position');
  let i = g.index ? Array.from(g.index.array) : p.slice(0, p.length / 3).map((_, k) => k); const u = A('uv');
  return { p, n: A('normal'), u: u.length ? u : new Array(p.length / 3 * 2).fill(0), i };
}
export function boxG(w, h, d, unit) {
  const x = w / 2, y = h / 2, z = d / 2, o = { p: [], n: [], u: [], i: [] };
  const f = (a, b, c, e, n, uw, uh) => { const k = o.p.length / 3; o.p.push(...a, ...b, ...c, ...e); for (let q = 0; q < 4; q++) o.n.push(...n); if (unit) uw = uh = 1; o.u.push(0, 0, uw, 0, uw, uh, 0, uh); o.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  // 長條構件讓木紋沿長邊
  f([-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z], [0, 0, 1], w, h); f([x, -y, -z], [-x, -y, -z], [-x, y, -z], [x, y, -z], [0, 0, -1], w, h);
  f([x, -y, z], [x, -y, -z], [x, y, -z], [x, y, z], [1, 0, 0], d, h); f([-x, -y, -z], [-x, -y, z], [-x, y, z], [-x, y, -z], [-1, 0, 0], d, h);
  f([-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z], [0, 1, 0], w, d); f([-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z], [0, -1, 0], w, d);
  return o;
}

/* ---------- 屋頂：hip=0 切妻、0.5 入母屋、1 寄棟 ---------- */
export function roof(B, o) {
  const { w, d, h, y = 0, name = 'tile', color = 0x4a4f55, over = .9, hip = 0, thick = .18, sag = .25, gable = 'plaster', gcol = 0xe9dfca, ridge = true, style } = o;
  const W = w / 2 + over, D = d / 2 + over, rl = hip > 0 ? Math.max(.6, W - D * hip * .95) : W, N = 7;
  const Y = t => y + h * (t - sag * t * (1 - t)) - over * .25, X = t => hip > 0 ? lerp(W, rl, Math.min(1, t / hip)) : W, Z = t => D * (1 - t);
  const g = { p: [], n: [], u: [], i: [], ao: [] };
  const quad = (a, b, c, e, ua, ub) => { const k = g.p.length / 3, n = new THREE.Vector3().subVectors(new THREE.Vector3(...b), new THREE.Vector3(...a)).cross(new THREE.Vector3().subVectors(new THREE.Vector3(...e), new THREE.Vector3(...a))).normalize(); g.p.push(...a, ...b, ...c, ...e); for (let q = 0; q < 4; q++) g.n.push(n.x, n.y, n.z); g.u.push(ua[0], ua[1], ua[2], ua[1], ub[2], ub[1], ub[0], ub[1]); g.i.push(k, k + 1, k + 2, k, k + 2, k + 3); g.ao.push(1, 1, 1, 1); };
  const L = Math.hypot(D, h);
  for (let j = 0; j < N; j++) {
    const t0 = j / N, t1 = (j + 1) / N, a = X(t0), b = X(t1), z0 = Z(t0), z1 = Z(t1), y0 = Y(t0) + thick, y1 = Y(t1) + thick;
    quad([-a, y0, z0], [a, y0, z0], [b, y1, z1], [-b, y1, z1], [-a, t0 * L, a], [-b, t1 * L, b]);
    quad([a, y0, -z0], [-a, y0, -z0], [-b, y1, -z1], [b, y1, -z1], [-a, t0 * L, a], [-b, t1 * L, b]);
    if (t0 < hip - .001) { quad([a, y0, z0], [a, y0, -z0], [b, y1, -z1], [b, y1, z1], [-z0, t0 * L, z0], [-z1, t1 * L, z1]); quad([-a, y0, -z0], [-a, y0, z0], [-b, y1, z1], [-b, y1, -z1], [-z0, t0 * L, z0], [-z1, t1 * L, z1]); }
    else { // 山牆側封邊
      for (const s of [1, -1]) { const q = [[s * a, y0 - thick * 1.1, z0], [s * a, y0, z0], [s * b, y1, z1], [s * b, y1 - thick * 1.1, z1]], q2 = q.map(v => [v[0], v[1], -v[2]]); if (s > 0) { quad(q[1], q[0], q[3], q[2], [0, 0, thick], [0, .3, thick]); quad(q2[0], q2[1], q2[2], q2[3], [0, 0, thick], [0, .3, thick]); } else { quad(q[0], q[1], q[2], q[3], [0, 0, thick], [0, .3, thick]); quad(q2[1], q2[0], q2[3], q2[2], [0, 0, thick], [0, .3, thick]); } }
    }
  }
  // 屋簷厚度與底面
  const e = Y(0), T = e + thick;
  quad([-W, e, D], [W, e, D], [W, T, D], [-W, T, D], [-W, 0, W], [-W, thick, W]); quad([W, e, -D], [-W, e, -D], [-W, T, -D], [W, T, -D], [-W, 0, W], [-W, thick, W]);
  if (hip > 0) { quad([W, e, D], [W, e, -D], [W, T, -D], [W, T, D], [-D, 0, D], [-D, thick, D]); quad([-W, e, -D], [-W, e, D], [-W, T, D], [-W, T, -D], [-D, 0, D], [-D, thick, D]); }
  B.add(name, g, color);
  // 簷底
  const s = { p: [], n: [], u: [], i: [] }, sq = (a, b, c, q) => { const k = s.p.length / 3; s.p.push(...a, ...b, ...c, ...q); for (let r = 0; r < 4; r++) s.n.push(0, -1, 0); s.u.push(a[0], a[2], b[0], b[2], c[0], c[2], q[0], q[2]); s.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  if (hip > 0) sq([-W, e, -D], [W, e, -D], [W, e, D], [-W, e, D]);
  else { const yt = Y(1); sq([-W, e, 0 + D], [-W, yt, 0], [W, yt, 0], [W, e, D]); sq([-W, yt, 0], [-W, e, -D], [W, e, -D], [W, yt, 0]); }
  B.add('wood', s, 0x5a4331);
  // 山牆三角
  const gt = hip > 0 ? Math.min(hip, .999) : 0; if (gt < .95) {
    const gx = hip > 0 ? rl - .22 : w / 2, base = hip > 0 ? Y(gt) + thick * .5 : y, half = hip > 0 ? Z(gt) - .1 : d / 2, top = Y(1) + thick * .4;
    const tg = { p: [gx, base, half, gx, base, -half, gx, top, 0, -gx, base, -half, -gx, base, half, -gx, top, 0], n: [1, 0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0], u: [half, 0, -half, 0, 0, top - base, -half, 0, half, 0, 0, top - base], i: [0, 1, 2, 3, 4, 5] };
    B.add(gable, tg, gcol);
    for (const q of [1, -1]) { B.box('wood', .12, .16, half * 2, q * (gx + .05), base + .05, 0, 0x3d2c20); B.box('wood', .12, top - base - .1, .16, q * (gx + .05), base, 0, 0x3d2c20); if (half > 1.6) for (const zz of [-half * .45, half * .45]) B.box('wood', .1, (top - base) * .5, .12, q * (gx + .05), base, zz, 0x3d2c20); }
  }
  const ry = Y(1) + thick, rr = hip > 0 ? rl : W;
  if (ridge) {
    if (name === 'thatch') {
      B.box('bark', rr * 2 - .3, .42, .95, 0, ry - .22, 0, 0x6a5238); B.box('wood', rr * 2 + .1, .16, .22, 0, ry + .2, 0, 0x4b3827);
      const n = Math.max(3, Math.round(rr * 2 / 1.7)); for (let k = 0; k < n; k++) { const x = lerp(-rr + .6, rr - .6, k / (n - 1)); for (const q of [1, -1]) B.box('wood', .15, 1.75, .15, x, ry - .52, q * .42, 0x5b4632, -q * .72); }
    } else if (name === 'tile') {
      B.box('tile', rr * 2 + .1, .34, .34, 0, ry - .08, 0, color); B.cyl('tile', .15, .15, rr * 2 + .2, 0, ry + .28 - rr, 0, color, 8, 0, Math.PI / 2);
      for (const q of [1, -1]) B.box('tile', .16, .62, .56, q * (rr + .06), ry - .1, 0, color);
    } else { B.box(name, rr * 2 + .1, .14, .5, 0, ry - .06, 0, color); if (style === 'stone') for (let x = -rr + 1; x < rr; x += 1.6) B.ball('stone', .17, x, ry + .13, .1, 0x9a9890, 1.2, .8, 1, 6); }
  }
  return { ridgeY: ry, eave: e };
}

/* ---------- 建築主體：以「間」為單位描述四面 ----------
   s 障子  o 開放  w 牆  b 板壁  k 格子  g 玻璃  d 板門  p 上白牆下腰板  */
export function walls(B, { w, d, h, y = .5, front = 'ssss', back = 'wwww', left = 'www', right = 'www', wall = 'plaster', wc = 0xeee4d0, post = 0x4a3526, base = true, floor, ceil }) {
  const side = (str, len, tx, tz, ry) => B.at(tx, y, tz, ry, () => {
    const n = str.length, bw = len / n;
    for (let i = 0; i <= n; i++) B.box('wood', .17, h, .17, -len / 2 + i * bw, 0, 0, post);
    B.box('wood', len, .2, .2, 0, h - .2, 0, post); B.box('wood', len, .14, .2, 0, 0, 0, post);
    [...str].forEach((c, i) => {
      const x = -len / 2 + (i + .5) * bw, iw = bw - .16, dh = Math.min(h - .3, 2.05), up = h - .2 - dh;
      if (up > .25 && c !== 'w' && c !== 'b' && c !== 'p') { B.box(wall, iw, up - .1, .08, x, dh + .1, 0, wc); B.box('wood', bw, .12, .18, x, dh, 0, post); }
      if (c === 's' || c === 'g' || c === 'k') { const nm = { s: 'shoji', g: 'glass', k: 'lattice' }[c]; for (const q of [-1, 1]) B.box(nm, iw / 2, dh - .12, .05, x + q * iw / 4, .12, q * .03, 0xffffff); }
      else if (c === 'w') { B.box(wall, iw, h - .3, .1, x, .12, 0, wc); B.box('wood', iw, .1, .14, x, h * .5, 0, post); }
      else if (c === 'b') B.box('board', iw, h - .3, .1, x, .12, 0, 0x6b4e37);
      else if (c === 'p') { B.box(wall, iw, h * .5, .1, x, h * .45, 0, wc); B.box('board', iw, h * .42, .14, x, .1, 0, 0x5a402d); }
      else if (c === 'd') { B.box('board', iw, dh - .1, .08, x, .1, 0, 0x54402f); }
    });
  });
  side(front, w, 0, d / 2, 0); side(back, w, 0, -d / 2, Math.PI); side(right, d, w / 2, 0, Math.PI / 2); side(left, d, -w / 2, 0, -Math.PI / 2);
  if (base) B.box('stone', w + .5, y, d + .5, 0, 0, 0, 0xa7a49a);
  B.box(floor || 'wood', w - .1, .06, d - .1, 0, y + .02, 0, floor === 'tatami' ? 0xb9b878 : 0x7d6248);
  if (/o/.test(front + back + left + right)) (ceil || B).box('wood', w - .2, .08, d - .2, 0, y + h - .06, 0, 0x6b5140);
}

/* 薄片植物、招牌用文字貼圖 */
export function textCanvas(txt, { w = 256, h = 128, bg = '#2b1c14', fg = '#f2e7cf', font = '600 64px "KN Serif","Noto Serif TC",serif', vertical = false, border } = {}) {
  return cv(w, h, (g) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } if (border) { g.strokeStyle = border; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12); }
    g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (vertical) { const s = h / (txt.length + .3); [...txt].forEach((c, i) => g.fillText(c, w / 2, s * (i + .65))); } else g.fillText(txt, w / 2, h / 2, w * .92);
  });
}
export function sign(parent, txt, x, y, z, ry, w, h, o = {}) {
  const px = o.vertical ? { w: 96, h: Math.round(96 * h / w) } : { w: Math.round(128 * w / h), h: 128 };
  const c = textCanvas(txt, { ...px, font: `600 ${o.vertical ? Math.min(72, px.h / (txt.length + .3) * .85) | 0 : 74}px "KN Serif","Noto Serif TC","Yu Mincho",serif`, ...o });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .8, side: o.double ? THREE.DoubleSide : THREE.FrontSide, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .06, transparent: !o.bg && o.bg !== undefined }));
  m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m;
}
export function glowSprite() {
  const c = cv(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,220,160,1)'); q.addColorStop(.25, 'rgba(255,170,80,.45)'); q.addColorStop(1, 'rgba(255,140,50,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
  return tex(c);
}
export { cv, tex };
