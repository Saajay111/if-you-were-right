import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import skyUrl from '../assets/sky.jpg';

/** The opening shot: someone on a cliff above the clouds, working on a laptop. The camera flies into the screen.
    Everything is modelled here in code; only the cloudscape is a picture, and that was painted by our own shader. */
export type Cliff = { ready: Promise<void>; zoom: (k: number) => void; dispose: () => void };

const SUN = new THREE.Vector3(0.86, 0.36, -0.42).normalize();
/* ---- small seeded noise, so the island is the same every time ---- */
const hash = (x: number, y: number, z: number) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483647 - 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x: number, y: number, z = 0) => { const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), s = (t: number) => t * t * (3 - 2 * t), u = s(x - a), v = s(y - b), w = s(z - c), m = (p: number, q: number, t: number) => p + (q - p) * t; const f = (k: number) => m(m(hash(a, b, c + k), hash(a + 1, b, c + k), u), m(hash(a, b + 1, c + k), hash(a + 1, b + 1, c + k), u), v); return m(f(0), f(1), w); };
const fbm = (x: number, y: number, z = 0, n = 4) => { let s = 0, a = 0.5, t = 0; for (let i = 0; i < n; i++) { s += a * noise(x, y, z); t += a; x = x * 2.03 + 5.1; y = y * 2.03 + 1.7; z = z * 2.03 + 9.2; a *= 0.5; } return s / t; };
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), step = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
let seed = 7; const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* ---- the island ---- */
const C = { x: -4.5, z: -1.5, a: 7.0, b: 3.9 };
const edge = (th: number) => 0.9 + 0.22 * fbm(Math.cos(th) * 2.2 + 9, Math.sin(th) * 2.2 + 4) + 0.07 * noise(Math.cos(th) * 9, Math.sin(th) * 9);
const inland = (x: number, z: number) => { const u = (x - C.x) / C.a, v = (z - C.z) / C.b; return 1 - Math.hypot(u, v) / edge(Math.atan2(v, u)); };
const ground = (x: number, z: number) => { const seat = step(0.45, 1.7, Math.hypot(x, z)), hill = 1.15 * step(1.2, 5.5, Math.hypot(x * 0.8, z)) * step(0.5, -3.2, z + x * 0.25); return seat * (hill + 0.42 * (fbm(x * 0.55 + 3, z * 0.55, 0) - 0.45) + 0.07 * (fbm(x * 2.6, z * 2.6, 3) - 0.5)) - 0.35 * step(0.09, 0, inland(x, z)); };
const path = (x: number, z: number) => { const line = Math.abs(z + 0.1 - 0.55 * Math.sin(x * 0.75 + 0.4) + 0.16 * x) + 0.9 * (fbm(x * 1.6, z * 1.6, 7) - 0.5), near = Math.hypot(x - 0.15, z - 0.1) + 0.5 * (fbm(x * 2.4, z * 2.4, 2) - 0.5); return Math.max(step(0.75, 0.3, line) * step(-7.5, -5, x) * step(1.6, 0.6, x), step(1.0, 0.6, near)); };

const NOISE_GLSL = `float hh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float nn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
/** Rough stone and soil: adds grain and bumps in the shader, so no texture files are needed. */
function earth(m: THREE.MeshStandardMaterial, bump: number) {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;\n${NOISE_GLSL}\nfloat bb(vec3 p){return nn(p*vec3(3.,7.,3.))*.55+nn(p*vec3(9.,14.,9.))*.3+nn(p*31.)*.15;}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat gr=bb(vW);diffuseColor.rgb*=.45+1.1*gr;')
      .replace('#include <normal_fragment_maps>', `vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);float hx=dFdx(gr),hy=dFdy(gr);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);normal=normalize(abs(dt)*normal-sign(dt)*(hx*r1+hy*r2)*${bump.toFixed(3)});`);
  };
  return m;
}
function island() {
  const N = 380, T = 64, S = 74, pos: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color(), grass = new THREE.Color(0.13, 0.125, 0.04), dirt = new THREE.Color(0.40, 0.25, 0.145), rock = new THREE.Color(0.15, 0.108, 0.078), pale = new THREE.Color(0.31, 0.225, 0.155);
  for (let j = 0; j <= T + S; j++) for (let i = 0; i <= N; i++) {
    const th = (i / N) * Math.PI * 2, cs = Math.cos(th), sn = Math.sin(th), e = edge(th);
    if (j <= T) { const r = e * Math.pow(j / T, 0.8), x = C.x + C.a * r * cs, z = C.z + C.b * r * sn; pos.push(x, ground(x, z), z); c.copy(grass).lerp(dirt, path(x, z)).lerp(rock, step(0.07, 0.0, inland(x, z)) * 0.8); }
    else {
      const k = (j - T) / S, y = -k * 11, ridge = Math.abs(fbm(cs * 5 + 2, y * 0.35, sn * 5) - 0.5) * 2, ledge = fbm(cs * 2.5, y * 1.5, sn * 2.5 + 8), out = 1 - 0.42 * Math.pow(k, 0.75) + (0.2 * ledge - 0.13 * ridge - 0.02) * step(0, 0.06, k), x0 = C.x + C.a * e * cs, z0 = C.z + C.b * e * sn;
      pos.push(C.x + (x0 - C.x) * out, ground(x0, z0) + y, C.z + (z0 - C.z) * out); c.copy(rock).lerp(pale, clamp(ledge * 1.7 - 0.6)).multiplyScalar(1 - 0.55 * k).lerp(grass, step(0.05, 0, k) * 0.7);
    }
    col.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < T + S; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, earth(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), 0.075)); m.castShadow = m.receiveShadow = true; return m;
}
function meadow(time: { value: number }) {
  const g = new THREE.BufferGeometry(), w = 0.011; g.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, 0, w, 0, 0, -w * 0.75, 0.5, 0.05, w * 0.75, 0.5, 0.05, 0, 1, 0.2], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array(5).fill([0, 1, 0]).flat(), 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), list: [THREE.Matrix4, THREE.Color][] = [], o = new THREE.Object3D(), dark = new THREE.Color(0.12, 0.145, 0.035), gold = new THREE.Color(0.58, 0.44, 0.13);
  for (let i = 0; i < 260000 && list.length < 62000; i++) {
    const x = C.x + (rnd() * 2 - 1) * C.a * 1.1, z = C.z + (rnd() * 2 - 1) * C.b * 1.1, e = inland(x, z); if (e < 0.004 || x < -9.5) continue;
    const p = path(x, z), clump = fbm(x * 1.5 + 20, z * 1.5, 5), patch = fbm(x * 0.6, z * 0.6, 11); if (rnd() < p * 1.04 || rnd() > 0.25 + clump * 1.1 || Math.hypot(x, z) < 0.55) continue;
    const tall = 0.05 + 0.17 * step(0.42, 0.72, clump) + rnd() * 0.06 + 0.05 * step(0.12, 0.02, e);
    o.position.set(x, ground(x, z) - 0.012, z); o.rotation.set((rnd() - 0.5) * 0.7, rnd() * 6.283, (rnd() - 0.5) * 0.7); o.scale.set(0.8 + rnd() * 0.8, tall, tall * 1.6 + 0.02); o.updateMatrix(); list.push([o.matrix.clone(), dark.clone().lerp(gold, clamp(patch * 1.5 - 0.5 + (rnd() - 0.5) * 0.5))]);
  }
  m.onBeforeCompile = s => {
    s.uniforms.uT = time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;varying float vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH=position.y;').replace('#include <project_vertex>', 'vec4 mvPosition=vec4(transformed,1.);mvPosition=instanceMatrix*mvPosition;float g1=sin(mvPosition.x*1.3-uT*1.7+mvPosition.z*.8)+.5*sin(mvPosition.x*4.1-uT*3.3);mvPosition.xz+=vec2(-.028,.012)*g1*vH*vH;mvPosition=modelViewMatrix*mvPosition;gl_Position=projectionMatrix*mvPosition;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=.25+1.35*vH;');
  };
  const mesh = new THREE.InstancedMesh(g, m, list.length); list.forEach(([a, c], i) => { mesh.setMatrixAt(i, a); mesh.setColorAt(i, c); }); mesh.receiveShadow = true; mesh.frustumCulled = false; return mesh;
}
const shade = (o: THREE.Object3D) => { o.traverse(x => { if ((x as THREE.Mesh).isMesh) x.castShadow = x.receiveShadow = true; }); return o; };
const mat = (c: number, roughness = 0.9) => new THREE.MeshStandardMaterial({ color: c, roughness });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, p: number[] = [0, 0, 0], s?: number[], r?: number[]) => { const x = new THREE.Mesh(g, m); x.position.set(p[0], p[1], p[2]); if (s) x.scale.set(s[0], s[1], s[2]); if (r) x.rotation.set(r[0], r[1], r[2]); return x; };
/** A rod between two points, thicker at one end if asked. */
const rod = (a: number[], b: number[], r0: number, m: THREE.Material, r1 = r0, round = true) => { const A = new THREE.Vector3(...a as [number, number, number]), B = new THREE.Vector3(...b as [number, number, number]), g = new THREE.Group(), l = A.distanceTo(B), c = mesh(new THREE.CylinderGeometry(r1, r0, l, 18), m); c.position.copy(A).lerp(B, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); g.add(c); if (round) g.add(mesh(new THREE.SphereGeometry(r0, 18, 14), m, a), mesh(new THREE.SphereGeometry(r1, 18, 14), m, b)); return g; };
function rocks() {
  const g = new THREE.Group(), m = earth(new THREE.MeshStandardMaterial({ color: 0x746452, roughness: 1 }), 0.05);
  for (const [x, z, s, h] of [[-1.55, -3.3, 0.95, 0.8], [-0.75, -3.45, 0.62, 0.62], [-2.3, -3.0, 0.5, 0.6], [-1.2, -2.7, 0.3, 0.6], [1.75, -1.1, 0.26, 0.55], [1.45, -1.45, 0.17, 0.6], [-1.9, 0.95, 0.2, 0.55], [-5.4, 0.6, 0.5, 0.6], [1.0, 0.75, 0.11, 0.6], [-3.0, 0.75, 0.13, 0.6]]) {
    const raw = new THREE.IcosahedronGeometry(1, 22); raw.deleteAttribute('normal'); raw.deleteAttribute('uv'); const q = mergeVertices(raw, 1e-4), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), k = 0.72 + 0.62 * fbm(a * 1.3 + x * 5, b * 1.3, c * 1.3 + z * 5) - 0.25 * Math.abs(fbm(a * 3 + x, b * 3, c * 3) - 0.5); p.setXYZ(i, a * k, b * k, c * k); }
    q.computeVertexNormals(); g.add(mesh(q, m, [x, ground(x, z) + s * h * 0.25, z], [s, s * h, s], [0, x * 3, 0]));
  }
  return g;
}
function poles() {
  const g = new THREE.Group(), wood = mat(0x4a2f20), dark = mat(0x140f0d, 0.6), at = [[-3.35, -1.55, 4.7, 0.25], [-2.35, -3.75, 3.6, 0.5], [-15, 1.9, 5.6, 0.1]].map(([x, z, h, r]) => ({ x, z, h, r, y: x < -10 ? 0 : ground(x, z) })), tips: THREE.Vector3[][] = [];
  for (const p of at) {
    const o = new THREE.Group(); o.position.set(p.x, p.y - 0.1, p.z); o.rotation.y = p.r; o.add(rod([0, 0, 0], [0.05, p.h, 0], 0.062, wood, 0.045, false)); const tip: THREE.Vector3[] = [];
    [[p.h - 0.28, 0.62], [p.h - 0.72, 0.5]].forEach(([y, w]) => { o.add(mesh(new THREE.BoxGeometry(0.055, 0.075, w * 2), wood, [0.09, y, 0])); for (const z of [-w * 0.88, -w * 0.4, w * 0.4, w * 0.88]) { o.add(mesh(new THREE.CylinderGeometry(0.014, 0.024, 0.085, 8), dark, [0.09, y + 0.075, z])); tip.push(new THREE.Vector3(0.09, y + 0.115, z)); } });
    o.updateMatrixWorld(true); tips.push(tip.map(t => t.applyMatrix4(o.matrixWorld))); g.add(o);
  }
  const wire = (a: THREE.Vector3, b: THREE.Vector3, sag: number) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 15 }, (_, i) => { const k = i / 14, q = a.clone().lerp(b, k); q.y -= sag * 4 * k * (1 - k); return q; })), 40, 0.0065, 4), dark);
  tips[0].forEach((t, i) => g.add(wire(t, tips[1][i], 0.16), wire(t, tips[2][i], 0.75))); return g;
}
function cabin() {
  const g = new THREE.Group(), plank = mat(0x35231a), roof = mat(0x231813), glow = new THREE.MeshBasicMaterial({ color: 0xffb765 }), w = 0.62, h = 1.05, d = 0.72;
  const front = new THREE.Shape([new THREE.Vector2(-w, 0), new THREE.Vector2(w, 0), new THREE.Vector2(0, h)]); for (const z of [d, -d]) g.add(mesh(new THREE.ShapeGeometry(front), Object.assign(plank.clone(), { side: THREE.DoubleSide }), [0, 0, z]));
  const slope = Math.atan2(h, w), len = Math.hypot(w, h) + 0.16; for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const k = (i + 0.4) / 7, b = mesh(new THREE.BoxGeometry(len / 6.4, 0.035, d * 2 + 0.3 + rnd() * 0.08), roof, [s * w * (1 - k) * 1.05, h * k * 1.02, 0], undefined, [0, 0, -s * (slope - 0.07)]); g.add(b); }
  g.add(mesh(new THREE.PlaneGeometry(0.27, 0.46), glow, [0, 0.27, d + 0.012]), mesh(new THREE.BoxGeometry(0.02, 0.48, 0.02), plank, [0, 0.26, d + 0.02]), mesh(new THREE.BoxGeometry(0.3, 0.02, 0.02), plank, [0, 0.3, d + 0.02]));
  const l = new THREE.PointLight(0xff9a45, 2.6, 3.2, 1.8); l.position.set(0, 0.35, d + 0.35); g.add(l); g.position.set(-4.55, ground(-4.55, -1.9) - 0.06, -1.9); g.rotation.y = 0.62; return g;
}
function telescope() { const g = new THREE.Group(), brass = new THREE.MeshStandardMaterial({ color: 0xb98a4a, roughness: 0.35, metalness: 0.75 }), leg = mat(0x2a1b13); for (const a of [0.3, 2.4, 4.5]) g.add(rod([0, 0.62, 0], [Math.cos(a) * 0.26, 0, Math.sin(a) * 0.26], 0.013, leg, 0.011)); g.add(rod([-0.2, 0.55, 0.08], [0.3, 0.86, -0.14], 0.036, brass, 0.05, false), mesh(new THREE.SphereGeometry(0.035, 12, 10), leg, [0, 0.63, 0])); g.position.set(1.05, ground(1.05, -1.35), -1.35); return g; }

/** Seen from behind and to the right: hoodie, headphones, legs crossed, laptop resting on the shins. Local +z is where they look. */
function person() {
  const g = new THREE.Group(), cloth = mat(0x59603a), clothD = mat(0x3f4529), jean = mat(0x26303c), skin = mat(0x9c6448, 0.7), hair = mat(0x17100d, 0.75), cream = mat(0xd9d5bd, 0.5), S = (r: number) => new THREE.SphereGeometry(r, 28, 20);
  const trunk = new THREE.LatheGeometry([[0, 0], [0.15, 0.01], [0.168, 0.07], [0.152, 0.17], [0.156, 0.29], [0.165, 0.37], [0.135, 0.44], [0.075, 0.485], [0, 0.495]].map(([x, y]) => new THREE.Vector2(x, y)), 36);
  g.add(mesh(trunk, cloth, [0, 0.03, -0.03], [1.16, 1, 0.8], [0.13, 0, 0]), mesh(S(0.165), jean, [0, 0.085, -0.01], [1.12, 0.55, 0.95]), mesh(new THREE.TorusGeometry(0.078, 0.034, 12, 28), clothD, [0, 0.505, 0.022], [1.1, 1, 1], [1.75, 0, 0]), mesh(S(0.085), clothD, [0, 0.465, -0.075], [1.15, 1, 0.62]));
  g.add(rod([0, 0.49, 0.035], [0, 0.58, 0.06], 0.045, skin), mesh(S(0.09), skin, [0, 0.655, 0.085], [0.9, 1.14, 1]), mesh(S(0.099), hair, [0, 0.678, 0.066], [0.95, 1.08, 1.02]), mesh(S(0.05), hair, [0, 0.60, 0.018], [1.25, 1, 0.8]), mesh(S(0.02), skin, [0.083, 0.645, 0.085], [0.5, 1.2, 0.8]));
  for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, b = rnd() * 1.25; g.add(mesh(S(0.026 + rnd() * 0.016), hair, [Math.sin(b) * Math.cos(a) * 0.082, 0.69 + Math.cos(b) * 0.083, 0.062 + Math.sin(b) * Math.sin(a) * 0.086])); }
  g.add(mesh(new THREE.TorusGeometry(0.107, 0.0085, 10, 40, Math.PI), cream, [0, 0.672, 0.075])); for (const s of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 24), cream, [s * 0.1, 0.655, 0.08], undefined, [0, 0, Math.PI / 2]));
  for (const s of [-1, 1]) g.add(rod([s * 0.165, 0.42, -0.005], [s * 0.235, 0.235, 0.13], 0.056, cloth, 0.046), rod([s * 0.235, 0.235, 0.13], [s * 0.115, 0.185, 0.325], 0.045, cloth, 0.032), mesh(S(0.031), skin, [s * 0.1, 0.182, 0.36], [0.95, 0.55, 1.45]), rod([s * 0.09, 0.08, 0.03], [s * 0.315, 0.10, 0.27], 0.078, jean, 0.062), rod([s * 0.315, 0.09, 0.27], [-s * 0.02, 0.055, 0.41 + s * 0.03], 0.058, jean, 0.044), mesh(S(0.052), cream, [-s * 0.075, 0.045, 0.43 + s * 0.03], [1.5, 0.75, 0.85]));
  return g;
}
const OVER = new THREE.Vector3(0.62, 0.5, 0.6).normalize();
function laptop(aspect: number, tex: THREE.Texture) {
  const g = new THREE.Group(), body = new THREE.MeshStandardMaterial({ color: 0x9a968c, roughness: 0.35, metalness: 0.65 }), key = mat(0x1a1917), H = 0.2025, LW = H * aspect,  bz = 0.012, D = 0.235, lid = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(LW + bz * 2, 0.012, D), body), mesh(new THREE.BoxGeometry(LW * 0.9, 0.002, D * 0.46), key, [0, 0.007, 0.035]), mesh(new THREE.BoxGeometry(0.11, 0.0015, 0.065), mat(0x7f7b72, 0.5), [0, 0.0068, -0.07]));
  lid.position.set(0, 0.006, D / 2); lid.rotation.x = 0.33; const face = mesh(new THREE.PlaneGeometry(LW, H), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), [0, H / 2 + bz, -0.0062], undefined, [0, Math.PI, 0]);
  lid.add(mesh(new THREE.BoxGeometry(LW + bz * 2, H + bz * 2, 0.008), body, [0, H / 2 + bz, 0]), mesh(new THREE.BoxGeometry(LW + bz * 1.7, H + bz * 1.7, 0.002), key, [0, H / 2 + bz, -0.0045]), face); g.add(lid); g.position.set(0, 0.145, 0.42); return { g, face, H };
}

/** `paint` draws the page the laptop is showing, so the flight ends on exactly what the browser shows next. */
export function cliff(canvas: HTMLCanvasElement, paint: (g: CanvasRenderingContext2D, w: number, h: number) => void): Cliff {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); gl.setPixelRatio(Math.min(devicePixelRatio, 1.5)); gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.0; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(33, 1, 0.02, 400), time = { value: 0 }, FOV = Math.tan((33 * Math.PI) / 360); scene.fog = new THREE.FogExp2(0x5a3a28, 0.012);
  const sun = new THREE.DirectionalLight(0xffbe88, 7.5); sun.position.copy(SUN).multiplyScalar(16); sun.target.position.set(-2, 0, -1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 7, bottom: -7, near: 1, far: 36 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3;
  scene.add(sun, sun.target, new THREE.HemisphereLight(0x8b97a8, 0x4a3322, 1.5)); const back = new THREE.DirectionalLight(0xa9b4c6, 0.9); back.position.set(-3, 4, 8); scene.add(back);

  const sky = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { map: { value: null }, uT: time }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform sampler2D map;uniform float uT;${NOISE_GLSL}
void main(){vec3 n=normalize(d);float az=atan(n.x,-n.z),el=asin(n.y);vec2 u=vec2((az+1.0471976)/2.7052603,(el+.7330383)/1.3962634);
vec2 fl=vec2(-1.,.25)+1.6*(vec2(nn(vec3(u*7.,1.)),nn(vec3(u*7.,5.)))-.5);fl*=.02*smoothstep(.62,.3,u.y)+.006;float a=fract(uT*.035),b=fract(uT*.035+.5);
vec3 c=mix(texture2D(map,u+fl*(a-.5)).rgb,texture2D(map,u+fl*(b-.5)).rgb,abs(a*2.-1.));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.16);c=mix(c,c*c*(3.-2.*c),.62);gl_FragColor=vec4(c,1.);}` });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(200, 48, 32), sky); dome.renderOrder = -1; dome.frustumCulled = false; scene.add(dome);
  const land = island(), who = person(), seat = new THREE.Group(); scene.add(land, meadow(time), shade(rocks()), shade(poles()), shade(cabin()), shade(telescope()));

  let W = 1, H = 1, A = 1.6; const size = () => { W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; gl.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }; size(); A = clamp(W / H, 1.4, 1.9);
  const page = document.createElement('canvas'), va = W / H, seenW = va > A ? 1 : va / A, seenH = va > A ? A / va : 1, tw = Math.min(2880, Math.round((W / seenW) * Math.min(2, devicePixelRatio))); page.width = tw; page.height = Math.round(tw / A);
  const tex = new THREE.CanvasTexture(page); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const draw = () => { const g = page.getContext('2d')!, k = (tw * seenW) / W; g.setTransform(k, 0, 0, k, (tw * (1 - seenW)) / 2, (page.height * (1 - seenH)) / 2); paint(g, W, H); g.setTransform(1, 0, 0, 1, 0, 0); tex.needsUpdate = true; };
  const lap = laptop(A, tex); who.add(lap.g); shade(who); lap.face.castShadow = false; seat.add(who); seat.rotation.y = Math.PI - 0.78; scene.add(seat); const glow = new THREE.PointLight(0xf1ecd2, 0.5, 1.4, 1.6); seat.add(glow); glow.position.set(0, 0.32, 0.4);
  scene.updateMatrixWorld(true); const mid = lap.face.getWorldPosition(new THREE.Vector3()), q = lap.face.getWorldQuaternion(new THREE.Quaternion()), nor = new THREE.Vector3(0, 0, 1).applyQuaternion(q), endUp = new THREE.Vector3(0, 1, 0).applyQuaternion(q);

  const d1 = (lap.H * seenH) / 2 / FOV, from = new THREE.Vector3(0.2, 0.225, 0.95).normalize(), offset = new THREE.Vector3(), dir = new THREE.Vector3(), look = new THREE.Vector3(), up = new THREE.Vector3(); let k = 0, mx = 0, my = 0, px = 0, py = 0;
  const far = () => 11.6 * Math.max(1, 1.25 / cam.aspect);
  const place = () => {
    const t = time.value, D = (far() + 0.7 * Math.exp(-t * 0.5)) , dist = D * Math.pow(d1 / D, k), swing = step(7, 1.5, dist), turn = step(0.62, d1, dist), calm = Math.pow(1 - k, 2);
    dir.copy(from); dir.x += (px * 0.05 + Math.sin(t * 0.25) * 0.012) * calm; dir.y += py * 0.03 * calm; dir.normalize().lerp(OVER, swing).normalize().lerp(nor, turn).normalize(); /* round the right shoulder, never through it */ offset.set(-1.5 * clamp(cam.aspect - 0.6), 0.95, 0).multiplyScalar(calm * calm);
    cam.position.copy(mid).addScaledVector(dir, dist); look.copy(mid).add(offset); up.set(0, 1, 0).lerp(endUp, turn).normalize(); cam.up.copy(up); cam.lookAt(look);
  };
  const move = (e: PointerEvent) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }; addEventListener('pointermove', move); addEventListener('resize', size);
  let raf = 0, last = performance.now(), dead = false, n = 0, spent = 0; const head = who;
  const frame = (ms: number) => { const dt = Math.min(0.1, (ms - last) / 1000); last = ms; time.value += dt; if (++n > 8 && n <= 38 && (spent += dt) && n === 38 && spent / 30 > 0.027) { gl.setPixelRatio(1); size(); } /* slower machine: fewer pixels */ px += (mx - px) * Math.min(1, dt * 3); py += (my - py) * Math.min(1, dt * 3); head.scale.y = 1 + 0.004 * Math.sin(time.value * 1.6) * (1 - k); place(); gl.render(scene, cam); raf = requestAnimationFrame(frame); };
  const ready = Promise.all([new THREE.TextureLoader().loadAsync(skyUrl), document.fonts.load('900 100px "Anybody Variable"')]).then(([t]) => { if (dead) return; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; sky.uniforms.map.value = t; draw(); place(); gl.render(scene, cam); gl.shadowMap.autoUpdate = false; last = performance.now(); raf = requestAnimationFrame(frame); });
  return { ready, zoom: x => { k = x; }, dispose: () => { dead = true; cancelAnimationFrame(raf); removeEventListener('pointermove', move); removeEventListener('resize', size); scene.traverse(o => { const m = o as THREE.Mesh; m.geometry?.dispose(); (Array.isArray(m.material) ? m.material : m.material ? [m.material] : []).forEach(x => x.dispose()); }); sky.uniforms.map.value?.dispose(); tex.dispose(); gl.dispose(); gl.forceContextLoss(); } };
}
