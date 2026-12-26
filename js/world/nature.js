// 自然環境：天空、光線、地形、河川、樹木、飄落粒子
import * as THREE from 'three';
import { U, rng, lerp, clamp, smooth, patch, texture, mat, cv, tex, glowMats } from '../kit.js';

export const riverX = z => -124 + 9 * Math.sin(z / 130) + 4 * Math.sin(z / 47 + 1);
export const bankX = z => riverX(z) + 31;
export const HILL = { x: 6, z: -238, h: 58 };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
const fbm = (x, y) => vnoise(x, y) * .55 + vnoise(x * 2.1, y * 2.1) * .28 + vnoise(x * 4.3, y * 4.3) * .17;

export function heightAt(x, z, bank = true) {
  let y = 0; const dh = Math.hypot((x - HILL.x) / 1.25, z - HILL.z);
  if (dh < 96) { const t = 1 - smooth(13, 96, dh); y += HILL.h * t * (1 - .2 * (1 - t) * fbm(x / 22, z / 22) * 1.6); }
  const r = Math.hypot(x, (z + 20) * .92); if (r > 330) y += smooth(330, 760, r) * (70 + 210 * fbm(x / 210 + 9, z / 210 + 4)) * (.75 + .5 * vnoise(x / 70, z / 70));
  const rv = Math.abs(x - riverX(z)); if (rv < 26 && r < 640) y = Math.min(y, lerp(-3.4, y, smooth(12, 26, rv)));
  if (bank) { const b = Math.abs(x - bankX(z)); if (b < 9 && z > -230 && z < 330) y = Math.max(y, 2.6 * (1 - smooth(3.4, 9, b))); }
  return y;
}

/* ---------- 季節配色 ---------- */
export const SEASON = {
  spring: { grass: 0x7d9853, forest: 0x7c9a55, forest2: 0xa9ad72, paddy: 0x8b8a70, paddyWet: .75, somei: 0xffdfe8, weep: 0xffb0bd, maple: 0xa9c25a, broad: 0x9cbc58, ginkgo: 0xb3ca62, leaf: { somei: 1, weep: 1, maple: .85, broad: .85, ginkgo: .7 } },
  summer: { grass: 0x5f8f3c, forest: 0x3f6b34, forest2: 0x55823d, paddy: 0x6fae3d, paddyWet: 0, somei: 0x4c7a34, weep: 0x4f8038, maple: 0x4d8436, broad: 0x447530, ginkgo: 0x64963c, leaf: { somei: 1, weep: .95, maple: 1, broad: 1, ginkgo: 1 } },
  autumn: { grass: 0x9a9550, forest: 0x9a6b32, forest2: 0xbd4f27, paddy: 0xd2ab4b, paddyWet: 0, somei: 0xb8623a, weep: 0xc98a3f, maple: 0xcf3a22, broad: 0xc98432, ginkgo: 0xf0bf2c, leaf: { somei: .72, weep: .65, maple: 1, broad: .9, ginkgo: 1 } },
  winter: { grass: 0x8d8765, forest: 0x6b6658, forest2: 0x7e7666, paddy: 0x978b68, paddyWet: 0, somei: 0xe6e9ee, weep: 0xe6e9ee, maple: 0x9d7a5c, broad: 0x8a7860, ginkgo: 0xa89868, leaf: { somei: 0, weep: 0, maple: 0, broad: 0, ginkgo: 0 } },
};

export function buildNature(scene, Q) {
  const G = new THREE.Group(); scene.add(G); const api = { group: G };

  /* ---------- 天空 ---------- */
  const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sunD: { value: new THREE.Vector3(0, 1, 0) }, cloud: { value: .4 }, night: { value: 0 }, uTime: U.uTime };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 20), new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `uniform vec3 top,hor,sunC,sunD;uniform float cloud,night,uTime;varying vec3 d;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.;a*=.5;}return s;}
      void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.62,y),.62));
        float s=max(dot(v,sunD),0.);c+=sunC*(pow(s,700.)*3.+pow(s,28.)*.22+pow(s,5.)*.1);
        if(night>.05&&v.y>.02){vec2 g=v.xz/(v.y+.25)*90.;float st=step(.985,h(floor(g)))*smoothstep(.45,.05,length(fract(g)-.5));c+=st*night*(1.-cloud)*vec3(.9,.95,1.);
          float m=smoothstep(.9993,.9996,dot(v,normalize(vec3(-.45,.5,-.62))));c=mix(c,vec3(1.,.97,.88),m*night*(1.-cloud*.8));}
        if(v.y>.01){vec2 p=v.xz/(v.y+.12)*1.15+uTime*.004;float q=fb(p+fb(p*1.7)*.35);float k=smoothstep(.72-cloud*.5,1.02-cloud*.42,q)*smoothstep(.01,.2,v.y);
          vec3 cc=mix(hor*1.12+sunC*.12,vec3(1.)*dot(hor,vec3(.34))*1.35,.45);cc*=1.-.35*smoothstep(.5,.9,q)*cloud;c=mix(c,cc,k*.92);}
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
  const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = Q > 0 || true; sun.shadow.mapSize.setScalar(Q > 1 ? 3072 : Q ? 2048 : 1024);
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .06; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x887766, 1); scene.add(hemi);
  scene.fog = new THREE.Fog(0xffffff, 160, 900);
  Object.assign(api, { sky, skyU, sun, hemi });

  /* ---------- 地形 ---------- */
  const axis = (cuts) => { const a = []; for (const [s, e, st] of cuts) for (let v = s; v < e - .01; v += st) a.push(v); a.push(cuts[cuts.length - 1][1]); return a; };
  const xs = axis([[-900, -300, 50], [-300, -160, 10], [-160, -72, 2.2], [-72, 160, 8], [160, 300, 14], [300, 900, 50]]), zs = axis([[-900, -340, 40], [-340, -130, 6], [-130, 200, 8], [200, 340, 14], [340, 900, 50]]);
  const P = [], C = [], UV = [], I = [], nx = xs.length;
  for (const z of zs) for (const x of xs) {
    const y = heightAt(x, z); P.push(x, y - .02, z); UV.push(x / 5, z / 5);
    const r = Math.hypot(x, z + 20), hill = Math.hypot((x - HILL.x) / 1.25, z - HILL.z) < 92, forest = hill ? smooth(1.5, 7, y) : smooth(5, 26, y);
    const field = (x < riverX(z) - 32 || x > 172 || z > 212 || (z < -165 && Math.abs(x) > 128)) && y < 5 && r < 640 ? 1 : 0;
    const bed = y < -1.2 ? 1 : 0; C.push(forest, field, bed);
  }
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; I.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1); }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); tg.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); tg.setAttribute('mask', new THREE.Float32BufferAttribute(C, 3)); tg.setIndex(I); tg.computeVertexNormals();
  const gU = { uGrass: { value: new THREE.Color() }, uForest: { value: new THREE.Color() }, uForest2: { value: new THREE.Color() }, uPaddy: { value: new THREE.Color() }, uPW: { value: 0 } };
  const gm = new THREE.MeshStandardMaterial({ map: texture('grass').map, roughness: 1 });
  patch(gm, {
    extra: s => {
      Object.assign(s.uniforms, gU); s.vertexShader = 'attribute vec3 mask;varying vec3 vK;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=mask;');
      s.fragmentShader = 'uniform vec3 uGrass,uForest,uForest2,uPaddy;uniform float uPW;varying vec3 vK;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        float n1=vn(vWp.xz*.045),n2=vn(vWp.xz*.33);vec3 gc=uGrass*(.78+.4*n1)*(.9+.2*n2);
        vec3 fc=mix(uForest,uForest2,smoothstep(.45,.75,vn(vWp.xz*.11)*.6+vn(vWp.xz*.4)*.4))*(.6+.6*vn(vWp.xz*.5));
        vec2 pc=vWp.xz/vec2(46.,24.);vec2 pf=abs(fract(pc)-.5)*vec2(46.,24.);float inP=step(pf.x,21.6)*step(pf.y,10.8)*vK.g;
        vec3 pc3=uPaddy*(.84+.3*h21(floor(pc)))*(uPW>.1?1.:(.82+.3*step(.5,fract(vWp.z*.9))));
        gc=mix(gc,pc3,inP); gc=mix(gc,fc,vK.r); gc=mix(gc,vec3(.42,.4,.36),step(.5,vK.b)*.9);
        diffuseColor.rgb=gc*(.55+.6*diffuseColor.rgb);`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.12,step(.5,vK.g)*uPW*step(abs(fract(vWp.x/46.)-.5)*46.,21.6)*step(abs(fract(vWp.z/24.)-.5)*24.,10.8));');
    }
  });
  // 先套積雪再做田地粗糙度：replace 會保留 include 字串，順序由 patch 決定
  const ground = new THREE.Mesh(tg, gm); ground.receiveShadow = true; ground.name = 'ground'; G.add(ground); api.ground = ground;

  /* ---------- 河 ---------- */
  const wp = [], wu = [], wi = []; for (let k = 0; k <= 90; k++) { const z = -640 + k * 14.4, x = riverX(z); wp.push(x - 21, -1.15, z, x + 21, -1.15, z); wu.push(0, z / 14, 3, z / 14); if (k) { const a = k * 2; wi.push(a - 2, a, a - 1, a - 1, a, a + 1); } }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.setAttribute('uv', new THREE.Float32BufferAttribute(wu, 2)); wg.setIndex(wi); wg.computeVertexNormals();
  const wm = new THREE.MeshStandardMaterial({ color: 0x35606a, roughness: .1, metalness: .1, transparent: true, opacity: .9 });
  patch(wm, { snow: false, extra: s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `vec2 q=vWp.xz;float t=uTime;
      float a1=vn(q*.8+vec2(0.,-t*1.5)),a2=vn(q*.8+vec2(.15,-t*1.5)),a3=vn(q*.8+vec2(0.,-t*1.5+.15));float b1=vn(q*2.7+vec2(t*.3,-t*2.6)),b2=vn(q*2.7+vec2(t*.3+.2,-t*2.6)),b3=vn(q*2.7+vec2(t*.3,-t*2.6+.2));
      vec3 wn=normalize(vec3((a1-a2)*1.1+(b1-b2)*.5,1.,(a1-a3)*1.1+(b1-b3)*.5));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);
      float foam=smoothstep(.74,.92,vn(vec2(q.x*.9,q.y*.24-t*.75))*.6+b1*.42);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.88,.9),foam*.55);`); } });
  const water = new THREE.Mesh(wg, wm); water.receiveShadow = true; G.add(water); api.water = water;

  /* ---------- 樹木 ---------- */
  const leafTex = (kind) => tex(cv(128, 128, (g) => {
    const r = rng(kind.length * 91 + 3); g.clearRect(0, 0, 128, 128);
    const blossom = (x, y, s) => { const v = 226 + r() * 29; for (let k = 0; k < 5; k++) { const a = k * 1.2566 + r() * .3; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(x + Math.cos(a) * s * .5, y + Math.sin(a) * s * .5, s * .5, s * .36, a, 0, 7); g.fill(); } g.fillStyle = 'rgb(222,130,140)'; g.beginPath(); g.arc(x, y, s * .16, 0, 7); g.fill(); };
    const leaf = (x, y, s, w) => { const a = r() * 6.28, v = 165 + r() * 90; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(x, y, s, s * w, a, 0, 7); g.fill(); };
    const maple = (x, y, s) => { const a = r() * 6.28, v = 175 + r() * 80; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); for (let k = 0; k <= 14; k++) { const q = a + k / 14 * 6.28, l = k % 2 ? s : s * .34; g.lineTo(x + Math.cos(q) * l, y + Math.sin(q) * l); } g.fill(); };
    const n = { blossom: 17, leaf: 30, maple: 20, needle: 1 }[kind];
    if (kind === 'needle') { for (let i = 0; i < 260; i++) { const x = 8 + r() * 112, y = 8 + r() * 112, v = 120 + r() * 120; if (Math.hypot(x - 64, y - 64) > 58) continue; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 26, y + 6 + r() * 14); g.stroke(); } return; }
    for (let i = 0; i < n; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 48, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d; kind === 'blossom' ? blossom(x, y, 12 + r() * 4) : kind === 'maple' ? maple(x, y, 15 + r() * 4) : leaf(x, y, 11 + r() * 5, .45); }
  }));
  const LT = { blossom: leafTex('blossom'), leaf: leafTex('leaf'), maple: leafTex('maple'), needle: leafTex('needle') };
  const leafMats = {};
  const leafMat = (kind) => {
    if (leafMats[kind]) return leafMats[kind];
    const u = { uCol: { value: new THREE.Color(1, 1, 1) }, uLeaf: { value: 1 }, uSeas: { value: 0 } };
    const m = new THREE.MeshStandardMaterial({ map: LT.leaf, alphaTest: .42, side: THREE.DoubleSide, roughness: .95 }); m.userData = u;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u, { uTime: U.uTime, uWind: U.uWind, uSnow: U.uSnow, uNight: U.uNight });
      const wind = `vec3 ctr=center;vec3 lp=ctr+(position-ctr)*uLeaf*(hashv(ctr)>uLeaf*1.25?0.:1.);
        #ifdef USE_INSTANCING
        float ph=instanceMatrix[3].x*.13+instanceMatrix[3].z*.17;
        #else
        float ph=0.;
        #endif
        float am=uWind*(.04+.05*droop)*max(0.,ctr.y-.8)*.35;lp.x+=sin(uTime*1.3+ph+ctr.y*.5)*am;lp.z+=cos(uTime*1.05+ph*1.3+ctr.x*.6)*am*.8;`;
      s.vertexShader = 'attribute vec3 center;attribute float droop;attribute float shade;varying float vS;uniform float uTime,uWind,uLeaf;float hashv(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}\n' + s.vertexShader.replace('#include <begin_vertex>', wind + 'vec3 transformed=lp;vS=shade;');
      s.fragmentShader = 'uniform vec3 uCol;uniform float uSnow,uNight;varying float vS;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb/=max(diffuseColor.a,.25);vec2 dxu=dFdx(vMapUv*128.),dyu=dFdy(vMapUv*128.);diffuseColor.a*=1.+.34*max(0.,.5*log2(max(dot(dxu,dxu),dot(dyu,dyu))));diffuseColor.rgb=diffuseColor.rgb*uCol*vS;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.2,.17,.16)*(1.-uNight*.8);');
      if (kind === 'conifer') s.fragmentShader = s.fragmentShader.replace('diffuseColor.rgb=diffuseColor.rgb*uCol*vS;', 'diffuseColor.rgb=mix(diffuseColor.rgb*uCol*vS,vec3(.88,.92,.97),uSnow*.72*smoothstep(.55,1.1,vS));');
    };
    m.customProgramCacheKey = () => 'leaf' + (kind === 'conifer'); return leafMats[kind] = m;
  };
  const D = new THREE.MeshDepthMaterial(); D.dispose();
  // 骨架：分枝管狀幾何；葉片：面向外的薄片
  function proto(kind, seed, dens, cs = 1) {
    const r = rng(seed), W = { p: [], n: [], u: [], i: [] }, L = { p: [], n: [], u: [], i: [], c: [], d: [], s: [] };
    const tube = (pts, r0, r1, seg) => { const rows = pts.length, off = W.p.length / 3; for (let k = 0; k < rows; k++) { const t = k / (rows - 1), rad = lerp(r0, r1, t), a = pts[Math.max(0, k - 1)], b = pts[Math.min(rows - 1, k + 1)], dir = b.clone().sub(a).normalize(), s = Math.abs(dir.y) > .95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), x = s.cross(dir).normalize(), y = dir.clone().cross(x); for (let q = 0; q <= seg; q++) { const an = q / seg * 6.283, n = x.clone().multiplyScalar(Math.cos(an)).addScaledVector(y, Math.sin(an)); W.p.push(pts[k].x + n.x * rad, pts[k].y + n.y * rad, pts[k].z + n.z * rad); W.n.push(n.x, n.y, n.z); W.u.push(q / seg * Math.max(1, rad * 5), k * .6); if (k && q) { const o = off + k * (seg + 1) + q; W.i.push(o - seg - 2, o - seg - 1, o - 1, o - seg - 1, o, o - 1); } } } };
    let mid = new THREE.Vector3(0, 4, 0);
    const card = (c, s, dr = 0, sh = 1) => { s *= cs; const a = r() * 6.28, b = (r() - .5) * 1.6, X = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), Y = new THREE.Vector3(-Math.sin(a) * Math.sin(b), Math.cos(b), Math.cos(a) * Math.sin(b)), n = c.clone().sub(mid).normalize(); n.y = n.y * .7 + .42; n.normalize(); const o = L.p.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { L.p.push(c.x + (X.x * u + Y.x * v) * s, c.y + (X.y * u + Y.y * v) * s, c.z + (X.z * u + Y.z * v) * s); L.n.push(n.x, n.y, n.z); L.u.push(u * .5 + .5, v * .5 + .5); L.c.push(c.x, c.y, c.z); L.d.push(dr); L.s.push(sh); } L.i.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    if (kind === 'weep') { // 枝垂櫻
      const H = 7.2; mid = V(0, 4.6, 0); const lean = (r() - .5) * .9, top = V(lean, H * .62, (r() - .5) * .8); tube([V(0, -.2, 0), V(lean * .2, H * .2, 0), V(lean * .7, H * .42, top.z * .5), top], .36, .2, 8);
      const nb = 10; for (let k = 0; k < nb; k++) {
        const a = k / nb * 6.28 + r() * .5, R1 = 1.7 + r() * 2.1, s0 = top.clone().multiplyScalar(.7 + r() * .3), up = H * (.86 + r() * .26), pts = [s0]; for (let q = 1; q <= 5; q++) { const t = q / 5; pts.push(V(s0.x + Math.cos(a) * R1 * t, lerp(s0.y, up, Math.sin(t * 1.9)) - t * t * .9, s0.z + Math.sin(a) * R1 * t)); } tube(pts, .13, .035, 5);
        const ns = 9; for (let q = 0; q < ns; q++) { const t = .22 + .78 * q / (ns - 1), i0 = Math.min(4, Math.floor(t * 5)), b = pts[i0].clone().lerp(pts[i0 + 1], t * 5 - i0), aa = a + (r() - .5) * 2.3, len = Math.min(b.y - 1.05, 2.1 + r() * 3.3), out = .35 + r() * .75, sp = []; for (let e = 0; e <= 4; e++) { const f = e / 4; sp.push(V(b.x + Math.cos(aa) * out * Math.sqrt(f), b.y + .14 * Math.sin(f * 3.1) - len * f * f * (.45 + .55 * f), b.z + Math.sin(aa) * out * Math.sqrt(f))); } tube(sp, .018, .007, 3); const nc = Math.round((5 + len * 2.5) * dens); for (let e = 0; e < nc; e++) { const f = .06 + .94 * e / nc * 4, ii = Math.min(3, Math.floor(f)), c = sp[ii].clone().lerp(sp[Math.min(4, ii + 1)], Math.min(1, f - ii)); c.x += (r() - .5) * .16; c.z += (r() - .5) * .16; card(c, .2 + r() * .1, 1 - c.y / 8, .74 + .34 * (c.y / 8) + r() * .1); } }
      }
    } else if (kind === 'cedar' || kind === 'pine') {
      const H = kind === 'cedar' ? 11 : 5.6; mid = V(0, H * .3, 0);
      if (kind === 'cedar') { tube([V(0, -.3, 0), V(0, H * .5, 0), V(0, H, 0)], .3, .03, 6); const n = Math.round(150 * dens); for (let k = 0; k < n; k++) { const t = k / n, y = H * (.14 + .86 * t), R1 = (1 - t) * 2.1 + .12, a = r() * 6.28, d = R1 * (.45 + r() * .6); card(V(Math.cos(a) * d, y - d * .32, Math.sin(a) * d), .62 * (1.15 - t * .55), 0, .55 + .5 * (d / 2.2) + r() * .15); } }
      else { const tw = [V(0, -.2, 0), V(.35, 1.4, .1), V(-.15, 2.8, .25), V(.35, 4.1, -.1), V(.2, 4.9, 0)]; tube(tw, .23, .05, 7); for (let l = 0; l < 6; l++) { const t = .38 + l * .12, b = tw[Math.floor(t * 4)].clone().lerp(tw[Math.min(4, Math.floor(t * 4) + 1)], t * 4 % 1), a = l * 2.3 + r(), len = 2.1 * (1.25 - t), e = V(b.x + Math.cos(a) * len, b.y + .15, b.z + Math.sin(a) * len); tube([b, b.clone().lerp(e, .5).add(V(0, .22, 0)), e], .07, .03, 5); const n = Math.round(30 * dens); for (let k = 0; k < n; k++) { const q = Math.sqrt(r()) * 1.15, an = r() * 6.28; card(V(e.x + Math.cos(an) * q - Math.cos(a) * .4, e.y + .12 + r() * .34 * (1.2 - q), e.z + Math.sin(an) * q - Math.sin(a) * .4), .34, 0, .6 + r() * .5); } } }
    } else { // 染井吉野、楓、闊葉、銀杏
      const K = { somei: [6.6, 4.3, .34, .5, 5], maple: [5.4, 2.9, .19, .75, 4], broad: [8, 3.1, .28, .8, 5], ginkgo: [9.5, 2.3, .3, 1.5, 6] }[kind], [H, S, tr, up, nb] = K; mid = V(0, H * .5, 0);
      const fork = H * (kind === 'somei' ? .3 : .3); tube([V(0, -.2, 0), V((r() - .5) * .2, fork * .5, 0), V((r() - .5) * .3, fork, (r() - .5) * .2)], tr * 1.25, tr, 8); const tips = [];
      if (kind === 'ginkgo') tube([V(0, fork, 0), V(.1, H * .6, 0), V(0, H, 0)], tr, .04, 6);
      for (let k = 0; k < nb; k++) { const a = k / nb * 6.28 + r() * .6, y0 = kind === 'ginkgo' ? fork + k / nb * H * .5 : fork, len = S * (.62 + r() * .4) * (kind === 'ginkgo' ? 1 - k / nb * .5 : 1), e = V(Math.cos(a) * len, y0 + len * up + r() * .7 + (kind === 'somei' ? 1.6 : 0), Math.sin(a) * len), b = V(0, y0, 0), m = b.clone().lerp(e, .5); m.y += kind === 'somei' ? .8 : .3; tube([b, b.clone().lerp(m, .5).add(V(0, .15, 0)), m, m.clone().lerp(e, .5).add(V(0, .15, 0)), e], tr * .62, .06, 6); tips.push(e, m); for (let q = 0; q < 4; q++) { const aa = a + (r() - .5) * 2.4, l2 = len * (.35 + r() * .35), s = m.clone().lerp(e, r() * .9), f = V(s.x + Math.cos(aa) * l2, s.y + l2 * (.15 + r() * up * .7), s.z + Math.sin(aa) * l2); tube([s, s.clone().lerp(f, .5).add(V(0, .12, 0)), f], .06, .02, 4); tips.push(f, s.clone().lerp(f, .5)); } }
      if (kind === 'ginkgo') for (let k = 0; k < 8; k++) tips.push(V((r() - .5) * .8, H * (.65 + k * .05), (r() - .5) * .8));
      const n = Math.round({ somei: 620, maple: 430, broad: 480, ginkgo: 420 }[kind] * dens), size = { somei: .33, maple: .3, broad: .36, ginkgo: .3 }[kind], spread = { somei: 1.15, maple: .95, broad: 1.35, ginkgo: 1.05 }[kind];
      for (let k = 0; k < n; k++) { const t = tips[k % tips.length], q = Math.cbrt(r()) * spread, a = r() * 6.28, b = Math.acos(2 * r() - 1), c = V(t.x + Math.sin(b) * Math.cos(a) * q, t.y + Math.cos(b) * q * .6, t.z + Math.sin(b) * Math.sin(a) * q); card(c, size * (.8 + r() * .5), .2, .66 + .4 * smooth(H * .35, H, c.y) + r() * .12); }
    }
    const wg2 = new THREE.BufferGeometry(); wg2.setAttribute('position', new THREE.Float32BufferAttribute(W.p, 3)); wg2.setAttribute('normal', new THREE.Float32BufferAttribute(W.n, 3)); wg2.setAttribute('uv', new THREE.Float32BufferAttribute(W.u, 2)); wg2.setIndex(W.i);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(L.p, 3)); lg.setAttribute('normal', new THREE.Float32BufferAttribute(L.n, 3)); lg.setAttribute('uv', new THREE.Float32BufferAttribute(L.u, 2)); lg.setAttribute('center', new THREE.Float32BufferAttribute(L.c, 3)); lg.setAttribute('droop', new THREE.Float32BufferAttribute(L.d, 1)); lg.setAttribute('shade', new THREE.Float32BufferAttribute(L.s, 1)); lg.setIndex(L.i);
    return { wood: wg2, leaf: lg };
  }
  const woodM = patch(new THREE.MeshStandardMaterial({ map: texture('bark').map, color: 0x5c4a40, roughness: 1 })), spots = [];
  const pool = {}, dens = [.5, .8, 1.15][Q], tr = rng(99);
  api.tree = (kind, x, z, s = 1, y, lo = 0) => { spots.push({ kind, x, z, s, lo, y: y ?? heightAt(x, z) }); };
  api.flushTrees = () => {
    const groups = {}; for (const t of spots) { const v = Math.floor(tr() * (t.lo ? 1 : t.kind === 'weep' || t.kind === 'somei' ? 3 : 2)), k = `${t.kind}|${v}|${t.lo}|${Math.floor((t.x + 60) / 130)}|${Math.floor(t.z / 130)}`; (groups[k] = groups[k] || []).push(t); }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    for (const k in groups) {
      const [kind, v, lo] = k.split('|'), pk = kind + v + lo; pool[pk] = pool[pk] || proto(kind, 100 + v * 37 + kind.length * 11, dens * (+lo ? .36 : kind === 'cedar' && Q < 2 ? .75 : 1), +lo ? 1.55 : 1); const L = groups[k];
      const con = kind === 'cedar' || kind === 'pine', lm = leafMat(con ? 'conifer' : kind), far = L[0].z < -330 || L[0].z > 260;
      const a = new THREE.InstancedMesh(pool[pk].wood, woodM, L.length), b = new THREE.InstancedMesh(pool[pk].leaf, lm, L.length);
      L.forEach((t, i) => { const sc = t.s * (.88 + tr() * .24); m4.compose(new THREE.Vector3(t.x, t.y, t.z), q.setFromAxisAngle(up, tr() * 6.28), new THREE.Vector3(sc, sc * (.94 + tr() * .12), sc)); a.setMatrixAt(i, m4); b.setMatrixAt(i, m4); });
      a.castShadow = b.castShadow = !far && !+lo; b.receiveShadow = Q > 0; a.userData.kind = b.userData.kind = kind; if (!con) b.userData.leaf = kind; b.customDepthMaterial = depthLeaf(con ? null : lm, lm); G.add(a, b);
    }
    leafMats.conifer && (leafMats.conifer.map = LT.needle, leafMats.conifer.userData.uCol.value.set(0x35563a)); api.treeCount = spots.length;
  };
  function depthLeaf(m, any) { const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: LT.leaf, alphaTest: .42, side: THREE.DoubleSide }); d.onBeforeCompile = s => { s.uniforms.uLeaf = any.userData.uLeaf; s.vertexShader = 'attribute vec3 center;uniform float uLeaf;float hashv(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=center+(position-center)*uLeaf*(hashv(center)>uLeaf*1.25?0.:1.);'); }; d.customProgramCacheKey = () => 'ld'; return d; }

  /* ---------- 飄落粒子（花瓣、落葉、雪、雨、螢火蟲） ---------- */
  const N = [1200, 2200, 3600][Q], seeds = new Float32Array(N * 3), sr = rng(5), rnd = new Float32Array(N); for (let i = 0; i < N; i++) { seeds.set([sr(), sr(), sr()], i * 3); rnd[i] = sr(); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(seeds, 3)); pg.setAttribute('rnd', new THREE.BufferAttribute(rnd, 1));
  const pu = { uTime: U.uTime, cam: { value: new THREE.Vector3() }, box: { value: new THREE.Vector3(70, 30, 70) }, vel: { value: new THREE.Vector3(.5, -1, .2) }, col: { value: new THREE.Color() }, col2: { value: new THREE.Color() }, size: { value: 10 }, kind: { value: 0 }, amt: { value: 0 }, bri: { value: 1 } };
  const pts = new THREE.Points(pg, new THREE.ShaderMaterial({
    uniforms: pu, transparent: true, depthWrite: false,
    vertexShader: `attribute float rnd;uniform float uTime,size,kind,amt;uniform vec3 cam,box,vel;varying float vr,va;varying float vt;
      void main(){vec3 p=position*box+vel*uTime*(.6+.8*rnd);float w=kind==3.?0.:1.;p.x+=sin(uTime*(.8+rnd)+rnd*40.)*.9*w;p.z+=cos(uTime*(.6+rnd)+rnd*20.)*.7*w;
      vec3 o=cam-box*.5;p=mod(p-o,box)+o;vr=rnd;vt=uTime;vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(size*(.6+.7*rnd)*120./-mv.z,1.,kind==3.?40.:15.);
      va=step(rnd,amt)*smoothstep(2.,7.,-mv.z)*smoothstep(-1.,.6,p.y);if(kind==4.)va*=smoothstep(4.,1.,p.y)*max(0.,sin(uTime*1.7+rnd*60.));}`,
    fragmentShader: `uniform vec3 col,col2;uniform float kind,bri;varying float vr,va,vt;void main(){if(va<.02)discard;vec2 q=gl_PointCoord-.5;float a=vt*(1.+vr*2.)+vr*30.;float c=cos(a),s=sin(a);float al;
      if(kind==3.){al=smoothstep(.06,.0,abs(q.x))*smoothstep(.5,.1,abs(q.y))*.4;}
      else if(kind==2.||kind==4.){al=smoothstep(.5,kind==4.?.0:.18,length(q));}
      else{q=mat2(c,-s,s,c)*q;q.y*=1.5+1.2*abs(sin(a*1.7));al=smoothstep(.5,.4,length(q));}
      gl_FragColor=vec4(mix(col,col2,fract(vr*7.))*(kind==4.?1.:bri),al*va);
      #include <colorspace_fragment>
      }` })); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts); api.pts = pts;
  api.fall = (kind, amt, bri) => { // 0 無 1 花瓣 2 雪 3 雨 4 螢 5 落葉
    pts.visible = !!kind && amt > 0; if (!kind) return; const v = { 1: [[1.1, -1.1, .5], 5.2, 0xffe3ec, 0xf7b8cc, [70, 26, 70]], 5: [[.9, -1.3, .4], 7, 0xcf4a26, 0xe2a636, [70, 26, 70]], 2: [[.6, -2.1, .4], 5.4, 0xffffff, 0xe8f0fa, [64, 34, 64]], 3: [[1, -24, .5], 20, 0xc9d8e4, 0xaebfcc, [50, 30, 50]], 4: [[.12, .03, .1], 7, 0xd6ff70, 0xe9ff9c, [80, 5, 80]] }[kind];
    pu.kind.value = kind === 5 ? 1 : kind; pu.vel.value.set(...v[0]); pu.size.value = v[1]; pu.col.value.set(v[2]); pu.col2.value.set(v[3]); pu.box.value.set(...v[4]); pu.amt.value = amt; pu.bri.value = bri; pts.material.blending = kind === 4 ? THREE.AdditiveBlending : THREE.NormalBlending;
  };

  /* ---------- 環境套用 ---------- */
  const cols = {}; let cur = null;
  api.blendSeason = (name, k = 1) => {
    const s = SEASON[name], set = (u, c) => u.value.lerp(cols[c] || (cols[c] = new THREE.Color(c)), k);
    set(gU.uGrass, s.grass); set(gU.uForest, s.forest); set(gU.uForest2, s.forest2); set(gU.uPaddy, s.paddy); gU.uPW.value = lerp(gU.uPW.value, s.paddyWet, k);
    for (const t of ['somei', 'weep', 'maple', 'broad', 'ginkgo']) { const m = leafMats[t]; if (!m) continue; set(m.userData.uCol, s[t]); m.userData.uLeaf.value = lerp(m.userData.uLeaf.value, s.leaf[t], k); if (k === 1 || cur !== name) m.map = (t === 'weep' || t === 'somei') && name === 'spring' ? LT.blossom : t === 'maple' ? LT.maple : LT.leaf; }
    if (cur !== name) { cur = name; G.traverse(o => { if (o.userData.leaf && o.customDepthMaterial) o.customDepthMaterial.map = leafMats[o.userData.leaf].map; }); }
    G.traverse(o => { if (o.userData.leaf) o.visible = leafMats[o.userData.leaf].userData.uLeaf.value > .03; });
  };
  const A = new THREE.Color(), B2 = new THREE.Color();
  const K = [ // 太陽高度角(sin)、天頂、地平、陽光、強度、半球
    [-.3, 0x0e1933, 0x2a3a5e, 0x93aee6, 1.15, .8], [-.06, 0x1d2b50, 0x6a5f7c, 0x9fb0e2, 1., .85], [.06, 0x47649a, 0xf0a878, 0xffa566, 1.5, .8], [.24, 0x4a80bd, 0xe9d6bd, 0xffdcae, 2.9, 1.05], [.6, 0x3f7fc6, 0xc7dfee, 0xfff3e0, 3.5, 1.2], [1, 0x3a78c2, 0xc3dcee, 0xffffff, 3.6, 1.25]];
  api.applyTime = (hour, season, weather) => {
    const lat = 39.6 * Math.PI / 180, dec = { spring: 13, summer: 20, autumn: -8, winter: -20 }[season] * Math.PI / 180, H = (hour - 12) * Math.PI / 12;
    const sinA = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H), cosA = Math.sqrt(1 - sinA * sinA), az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(lat) - Math.tan(dec) * Math.cos(lat)); // 由南起算，西為正
    const dir = new THREE.Vector3(-Math.sin(az) * cosA, sinA, Math.cos(az) * cosA), night = 1 - smooth(-.08, .1, sinA);
    let i = 0; while (i < K.length - 2 && sinA > K[i + 1][0]) i++; const t = clamp((sinA - K[i][0]) / (K[i + 1][0] - K[i][0]), 0, 1), mix = (n, o) => o.set(K[i][n]).lerp(B2.set(K[i + 1][n]), t);
    const cloud = { clear: .22, cloud: .72, rain: 1, snow: .9, mist: .8 }[weather], ov = smooth(.4, 1, cloud), grayC = A.set(0xaeb7c0).clone().multiplyScalar(lerp(.95, .2, night));
    mix(1, skyU.top.value).lerp(grayC, ov * .8); mix(2, skyU.hor.value).lerp(grayC, ov * .8); mix(3, skyU.sunC.value).multiplyScalar((1 - ov * .9) * (1 - night * .9)); skyU.sunD.value.copy(dir); skyU.cloud.value = cloud; skyU.night.value = night;
    mix(3, sun.color); sun.intensity = lerp(K[i][4], K[i + 1][4], t) * (1 - ov * lerp(.78, .35, night)); api.sunDir = night > .6 ? new THREE.Vector3(-.45, .62, -.5).normalize() : dir.clone().setY(Math.max(dir.y, .12)).normalize();
    hemi.color.copy(skyU.top.value).lerp(skyU.hor.value, .55); hemi.groundColor.set(season === 'winter' ? 0xb6bfcc : 0x8f7f63).multiplyScalar(lerp(1, .42, night)); hemi.intensity = lerp(K[i][5], K[i + 1][5], t) * lerp(1.25, 2.1, night);
    scene.fog.color.copy(skyU.hor.value); const f = { clear: [230, 1300], cloud: [170, 1000], rain: [70, 480], snow: [50, 390], mist: [12, 190] }[weather]; scene.fog.near = f[0]; scene.fog.far = f[1];
    U.uNight.value = night; U.uWind.value = { clear: 1, cloud: 1.3, rain: 1.9, snow: 1.2, mist: .4 }[weather]; for (const m of glowMats) m.emissiveIntensity = lerp(m.userData.base, m.userData.k, smooth(.25, .9, night + ov * .25)); return { night, sinA };
  };
  return api;
}
