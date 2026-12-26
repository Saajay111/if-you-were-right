import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/** Small models built from simple shapes. Each is one mesh about 1 unit tall standing on y = 0, so hundreds are cheap. */
const cache = new Map<string, THREE.BufferGeometry>(), INK = '#0c0e24', WHITE = '#ffffff';
type P = [THREE.BufferGeometry, string, [number, number, number], ([number, number, number] | number)?, [number, number, number]?];
function join(parts: P[]) {
  return mergeGeometries(parts.map(([g0, c, p, s = 1, r = [0, 0, 0]]) => {
    const g = (g0.index ? g0.toNonIndexed() : g0.clone()); g.deleteAttribute('uv'); const S = typeof s === 'number' ? [s, s, s] : s;
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(S[0], S[1], S[2])));
    const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
  }));
}
const ball = (r = 1, d = 20) => new THREE.SphereGeometry(r, d, Math.round(d * 0.7)), rod = (a: number, b: number, h: number, n = 20) => new THREE.CylinderGeometry(a, b, h, n), box = (x: number, y: number, z: number, r = 0.06) => new RoundedBoxGeometry(x, y, z, 2, r), pill = (r: number, h: number) => new THREE.CapsuleGeometry(r, h, 6, 16);
const pale = (c: string, k = 0.55) => `#${new THREE.Color(c).lerp(new THREE.Color('#fff'), k).getHexString()}`, dark = (c: string, k = 0.35) => `#${new THREE.Color(c).lerp(new THREE.Color(INK), k).getHexString()}`;
const MAKE: Record<string, (c: string) => P[]> = {
  animal: c => [[pill(0.24, 0.36), c, [0, 0.42, 0], 1, [0, 0, Math.PI / 2]], [ball(0.21), c, [0.42, 0.66, 0]], [ball(0.1), pale(c), [0.6, 0.61, 0]], [ball(0.04, 8), INK, [0.55, 0.73, 0.12]], [ball(0.04, 8), INK, [0.55, 0.73, -0.12]], [new THREE.ConeGeometry(0.08, 0.24, 10), dark(c), [0.36, 0.9, 0.1]], [new THREE.ConeGeometry(0.08, 0.24, 10), dark(c), [0.36, 0.9, -0.1]], [ball(0.1), pale(c), [-0.44, 0.54, 0]], ...[[0.2, 0.12], [0.2, -0.12], [-0.2, 0.12], [-0.2, -0.12]].map(([x, z]): P => [rod(0.06, 0.055, 0.28, 10), dark(c), [x, 0.14, z]])],
  person: c => [[pill(0.2, 0.32), c, [0, 0.36, 0]], [ball(0.19), WHITE, [0, 0.86, 0]], [new THREE.SphereGeometry(0.205, 18, 10, 0, 6.3, 0, 1.45), dark(c, 0.6), [0, 0.88, -0.02], 1, [-0.25, 0, 0]], [ball(0.026, 8), INK, [0.07, 0.86, 0.175]], [ball(0.026, 8), INK, [-0.07, 0.86, 0.175]], [pill(0.06, 0.2), dark(c, 0.15), [0.25, 0.42, 0], 1, [0, 0, 0.25]], [pill(0.06, 0.2), dark(c, 0.15), [-0.25, 0.42, 0], 1, [0, 0, -0.25]]],
  plant: c => [[rod(0.05, 0.08, 0.5, 10), INK, [0, 0.25, 0]], [ball(0.3), c, [0, 0.68, 0]], [ball(0.2), pale(c, 0.3), [0.2, 0.52, 0.08]], [ball(0.18), dark(c, 0.2), [-0.2, 0.55, -0.05]]],
  coin: c => [[rod(0.36, 0.36, 0.09, 32), c, [0, 0.42, 0], 1, [Math.PI / 2, 0, 0.15]], [new THREE.TorusGeometry(0.33, 0.035, 8, 32), pale(c, 0.4), [0, 0.42, 0.045]], [box(0.07, 0.34, 0.03, 0.01), pale(c, 0.7), [0, 0.42, 0.05]]],
  building: c => [[box(0.56, 0.95, 0.5), c, [0, 0.475, 0]], [box(0.62, 0.07, 0.56, 0.02), INK, [0, 0.96, 0]], ...[0.22, 0.46, 0.7].flatMap(y => [-0.15, 0.15].map((x): P => [box(0.13, 0.13, 0.02, 0.01), WHITE, [x, y, 0.255]]))],
  ship: c => [[new THREE.CylinderGeometry(0.5, 0.32, 0.26, 24, 1), c, [0, 0.16, 0], [1.05, 1, 0.45]], [rod(0.025, 0.025, 0.72, 8), INK, [0, 0.62, 0]], [new THREE.ConeGeometry(0.3, 0.6, 3), WHITE, [0.02, 0.66, 0], [1, 1, 0.12], [0, 0.52, 0]], [box(0.18, 0.09, 0.02, 0.01), '#e10600', [0.08, 0.99, 0]]],
  cell: c => [[ball(0.4, 26), pale(c, 0.35), [0, 0.42, 0], [1, 0.92, 1]], [ball(0.16), dark(c, 0.2), [0.12, 0.62, 0.22]], ...[[0.36, 0.3, 0.1], [-0.35, 0.5, 0.1], [0, 0.2, 0.36], [-0.12, 0.72, 0.2]].map(([x, y, z]): P => [ball(0.07, 10), c, [x, y, z]])],
  block: c => [[box(0.62, 0.62, 0.62, 0.09), c, [0, 0.31, 0]]],
  machine: c => [[box(0.7, 0.5, 0.5), c, [0, 0.27, 0]], [rod(0.17, 0.17, 0.08, 10), WHITE, [0.12, 0.3, 0.27], 1, [Math.PI / 2, 0, 0]], [rod(0.06, 0.06, 0.1, 10), INK, [0.12, 0.3, 0.29], 1, [Math.PI / 2, 0, 0]], [rod(0.07, 0.09, 0.4, 14), INK, [-0.2, 0.7, 0]], [ball(0.06), '#ff1e8a', [0.22, 0.58, 0]]],
  tower: c => [0, 1, 2, 3].map((i): P => [rod(0.4 - i * 0.06, 0.43 - i * 0.06, 0.24, 28), i % 2 ? pale(c, 0.45) : c, [0, 0.12 + i * 0.25, 0]]),
  orb: c => [[ball(0.46, 32), c, [0, 0.5, 0]], [new THREE.TorusGeometry(0.62, 0.035, 10, 48), INK, [0, 0.5, 0], 1, [1.25, 0.3, 0]]],
  light: c => [[ball(0.36, 28), pale(c, 0.25), [0, 0.62, 0]], [rod(0.17, 0.13, 0.22, 18), INK, [0, 0.18, 0]], ...Array.from({ length: 8 }, (_, i): P => [pill(0.025, 0.12), c, [Math.cos(i * 0.785) * 0.56, 0.62 + Math.sin(i * 0.785) * 0.56, 0], 1, [0, 0, i * 0.785 + 1.57]])],
  fire: c => [[new THREE.ConeGeometry(0.36, 0.95, 20), '#e10600', [0, 0.52, 0]], [ball(0.36), '#e10600', [0, 0.32, 0], [1, 0.85, 1]], [new THREE.ConeGeometry(0.22, 0.6, 16), '#ff1e8a', [0.12, 0.42, 0.2]], [new THREE.ConeGeometry(0.13, 0.4, 12), WHITE, [0.02, 0.3, 0.34]], [ball(0.05), c, [0.3, 0.8, 0]]],
  cloud: c => [[ball(0.32), pale(c, 0.5), [0, 0.6, 0]], [ball(0.25), pale(c, 0.7), [0.32, 0.54, 0.05]], [ball(0.24), pale(c, 0.6), [-0.32, 0.53, 0]], [ball(0.2), WHITE, [0.1, 0.75, 0.15]]],
};
MAKE.crowd = MAKE.person; MAKE.liquid = MAKE.tower;
export const SWARM = new Set(['animal', 'person', 'crowd', 'plant', 'coin', 'ship', 'cell', 'building', 'block', 'machine']);
export function model(look: string, color: string) { const key = `${look}${color}`; if (!cache.has(key)) cache.set(key, join((MAKE[look] ?? MAKE.orb)(color))!); return cache.get(key)!; }
export const matte = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.04 });
