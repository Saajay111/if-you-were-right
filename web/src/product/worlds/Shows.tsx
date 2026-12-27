import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { One, solid } from './bits';
import { matte } from './models';
import { useThing } from './things';

/** The tallest anything on a pad may be. Everything here is driven by `level`, from 0 (none) to 1 (the most in this run). */
export const H = 2.5, FLOOR = 0.07;
type Show = { look: string; color: string; level: () => number };
export type Spot = { x: number; y?: number; z: number; turn?: number; tilt?: number; size?: number; roll?: number };
const o = new THREE.Object3D(), GLASS = <meshPhysicalMaterial color="#d5d9ff" transparent opacity={0.24} roughness={0.05} side={THREE.DoubleSide} depthWrite={false} />;
export const spiral = (n: number, r: number, turn = 0.5): Spot[] => Array.from({ length: n }, (_, i) => { const d = r * Math.sqrt((i + 0.5) / n), a = i * 2.39996; return { x: Math.cos(a) * d, z: Math.sin(a) * d, turn: Math.sin(i * 7.3) * turn }; });
const rows = (cols: number, n: number, dx: number, dz: number): Spot[] => Array.from({ length: cols * n }, (_, i) => ({ x: ((i % cols) - (cols - 1) / 2) * dx, z: ((n - 1) / 2 - Math.floor(i / cols)) * dz }));
const grid = (cols: number, rows: number, dx: number, dz: number): Spot[] => Array.from({ length: cols * rows }, (_, i) => ({ x: ((i % cols) - (cols - 1) / 2) * dx + (Math.floor(i / cols) % 2 ? dx * 0.22 : -dx * 0.22), z: ((rows - 1) / 2 - Math.floor(i / cols)) * dz }));
/** Many copies of one thing. How many are showing follows the level. `move` adds life each frame. */
export function Many({ look, color, level, spots, size, move, grow, material = matte }: Show & { material?: THREE.Material; spots: Spot[]; size: number; grow?: boolean; move?: (o: THREE.Object3D, i: number, t: number, s: Spot) => void }) {
  const ref = useRef<THREE.InstancedMesh>(null), g = useThing(look, color, true), now = useRef<number[]>([]), n = spots.length;
  useFrame(({ clock }, dt) => { const m = ref.current!, l = Math.max(0, level()) * n, t = clock.elapsedTime, k = Math.min(1, dt * 9); spots.forEach((s, i) => { const want = Math.min(1, Math.max(0, l - i)), v = (now.current[i] = (now.current[i] ?? 0) + (want - (now.current[i] ?? 0)) * k), z = Math.max(1e-4, v * size * (s.size ?? 1)); o.position.set(s.x, FLOOR + (s.y ?? 0), s.z); o.rotation.set(s.tilt ?? 0, s.turn ?? 0, s.roll ?? 0); o.scale.set(grow ? Math.max(1e-4, Math.min(1, v * 3)) * size * (s.size ?? 1) : z, z, grow ? Math.max(1e-4, Math.min(1, v * 3)) * size : z); move?.(o, i, t, s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; });
  return <instancedMesh key={n} ref={ref} args={[undefined, undefined, n]} geometry={g} material={material} castShadow receiveShadow frustumCulled={false} />;
}
/** Runs a function every frame on one group. */
export function Live({ step, children, ...rest }: any) { const r = useRef<THREE.Group>(null); useFrame(({ clock }, dt) => step(r.current!, clock.elapsedTime, dt)); return <group ref={r} {...rest}>{children}</group>; }
export const Fill = ({ level, r, color, h = H, y = FLOOR, clear }: any) => <Live step={(g: THREE.Group) => { const l = Math.max(0.002, level()); g.scale.y = l; }} position-y={y}><mesh castShadow position-y={h / 2}><cylinderGeometry args={[r, r, h, 48]} />{solid(color, { roughness: 0.16, ...(clear && { transparent: true, opacity: 0.3, depthWrite: false }) })}</mesh></Live>;
export const Glass = ({ r, h = H }: any) => <><mesh position-y={FLOOR + h / 2}><cylinderGeometry args={[r, r, h, 48, 1, true]} />{GLASS}</mesh><mesh position-y={FLOOR + h} rotation-x={Math.PI / 2}><torusGeometry args={[r, 0.03, 10, 56]} />{solid('#0b0d17')}</mesh></>;

/** Counted things in even rows, like a pictogram. */
const Herd = (p: Show) => { const s = useMemo(() => rows(5, 5, 0.46, 0.44), []); return <Many {...p} spots={s} size={0.44} />; };
/** Wider rows: traffic, soldiers, ships. */
const Fleet = (p: Show) => { const s = useMemo(() => rows(4, 5, 0.54, 0.46), []); return <Many {...p} spots={s} size={0.48} />; };
/** Rows that sprout and grow taller. */
const Field = (p: Show) => { const s = useMemo(() => grid(5, 5, 0.42, 0.42), []); return <><mesh position-y={FLOOR} rotation-x={-Math.PI / 2}><circleGeometry args={[1.32, 48]} />{solid('#b3a89e')}</mesh><Many {...p} spots={s} size={0.62} grow /></>; };
/** Flat things in piles: coins, notes, books, letters. */
export const Pile = (p: Show) => { const s = useMemo(() => Array.from({ length: 50 }, (_, i): Spot => { const c = i % 5, a = c * 1.2566 + 0.3, up = Math.floor(i / 5); return { x: c === 4 ? 0 : Math.cos(a + 0.5) * 0.72, z: c === 4 ? 0 : Math.sin(a + 0.5) * 0.66, y: 0.08 + up * 0.17, tilt: -Math.PI / 2, roll: Math.sin(i * 5.1) * 0.5 }; }), []); return <Many {...p} spots={s} size={0.66} move={(o, _i, _t, s) => { o.position.z += 0.33 * Math.cos(o.rotation.z); o.position.x += 0.33 * Math.sin(o.rotation.z); o.scale.z *= 0.9; void s; }} />; };
/** Goods on three shelves, filled from the bottom. */
const Shelf = (p: Show) => { const s = useMemo(() => Array.from({ length: 30 }, (_, i): Spot => ({ x: ((i % 5) - 2) * 0.4, y: 0.06 + Math.floor(i / 10) * 0.8, z: 0.17 - Math.floor((i % 10) / 5) * 0.34 })), []); return <group>{[0, 1, 2].map(i => <mesh key={i} castShadow receiveShadow position-y={FLOOR + 0.03 + i * 0.8}><boxGeometry args={[2.16, 0.06, 0.86]} />{solid('#d3c6b9')}</mesh>)}{[-1.06, 1.06].map(x => <mesh key={x} castShadow position={[x, FLOOR + H / 2, -0.2]}><boxGeometry args={[0.07, H, 0.4]} />{solid('#1a1f3d')}</mesh>)}<Many {...p} spots={s} size={0.56} /></group>; };
/** Small things in a glass jar. */
const Jar = (p: Show) => { const s = useMemo(() => Array.from({ length: 49 }, (_, i): Spot => { const c = i % 7, a = c * 1.0472 + Math.floor(i / 7) * 0.5; return { x: c === 6 ? 0 : Math.cos(a) * 0.52, z: c === 6 ? 0.1 : Math.sin(a) * 0.52, y: Math.floor(i / 7) * 0.335 + (c % 2) * 0.05, turn: Math.sin(i * 3.7) * 0.8, roll: Math.sin(i * 9.1) * 0.35 }; }), []); return <><Many {...p} spots={s} size={0.4} /><Glass r={0.92} /></>; };
/** Liquid, with the thing itself bobbing on top. */
const Tank = (p: Show) => <><Fill level={p.level} r={0.86} color={p.color} /><Glass r={0.92} /><Live step={(g: THREE.Group, t: number) => { g.position.y = FLOOR + p.level() * H - 0.03; void t; }}><One look={p.look} color={p.color} scale={0.8} /></Live></>;
/** Water with swimmers in it. */
const Pool = (p: Show) => { const s = useMemo(() => Array.from({ length: 18 }, (_, i): Spot => ({ x: 0, z: 0, y: 0.15 + ((i * 0.618) % 1) * 1.75 })), []); return <><Many {...p} spots={s} size={0.42} move={(o, i, t) => { const a = t * (0.25 + (i % 4) * 0.05) * (i % 2 ? 1 : -1) + i * 2.4, r = 0.28 + (i % 3) * 0.2; o.position.x = Math.cos(a) * r; o.position.z = Math.sin(a) * r;  }} /><Fill level={() => 0.9} r={0.9} color="#7c86ff" clear /><Glass r={0.95} /></>; };
/** One big thing that swells and shrinks. */
const Grow = (p: Show) => <Live position-y={FLOOR} step={(g: THREE.Group, t: number) => { g.scale.setScalar(0.3 + 1.85 * p.level()); void t; }}><One look={p.look} color={p.color} /></Live>;
/** The thing stands on a plinth. The plinth's height is the amount. */
const Balloon = (p: Show) => <><Fill level={() => Math.max(0.04, p.level()) * 0.72} r={0.62} color={p.color} /><Live step={(g: THREE.Group) => { g.position.y = FLOOR + Math.max(0.04, p.level()) * 0.72 * H; }}><One look={p.look} color={p.color} scale={0.95} /></Live></>;
/** One in the middle and small ones circling it. More circling means more of it. */
const Orbit = (p: Show) => { const s = useMemo(() => Array.from({ length: 20 }, (): Spot => ({ x: 0, z: 0 })), []); return <><Live position-y={FLOOR + 0.55} step={(g: THREE.Group, t: number) => { void g; void t; }}><One look={p.look} color={p.color} scale={1.1} /></Live>{[0.95, 1.25].map((r, i) => <mesh key={r} position-y={FLOOR + 1.1} rotation={[Math.PI / 2 + (i ? -0.35 : 0.35), 0, 0]}><torusGeometry args={[r, 0.012, 6, 80]} />{solid('#8b8c9c')}</mesh>)}<Many {...p} spots={s} size={0.3} move={(o, i, t) => { const ring = i % 2, r = ring ? 1.25 : 0.95, a = i * 0.628 + t * (ring ? -0.3 : 0.42), tip = ring ? -0.35 : 0.35; o.position.set(Math.cos(a) * r, FLOOR + 0.96 - Math.sin(a) * r * Math.sin(tip), Math.sin(a) * r * Math.cos(tip)); }} /></>; };
/** A dial with a needle, for speeds, chances and percentages. */
export const Dial = (p: Show) => <group position={[0, FLOOR, -0.1]} rotation-x={-0.16}><mesh castShadow position-y={1.05}><cylinderGeometry args={[1.12, 1.12, 0.14, 56]} /><primitive attach="material" object={PLATE} /></mesh><group position={[0, 1.05, 0]}><mesh castShadow rotation-x={Math.PI / 2}><cylinderGeometry args={[1.14, 1.14, 0.12, 56]} />{solid('#fffaf5')}</mesh><mesh><torusGeometry args={[1.14, 0.06, 12, 64]} />{solid('#0b0d17')}</mesh>{Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (1.2 - i * 0.14); return <mesh key={i} position={[Math.cos(a) * 0.93, Math.sin(a) * 0.93, 0.08]} rotation-z={a}><boxGeometry args={[i % 5 ? 0.13 : 0.24, 0.035, 0.03]} />{solid(i > 7 ? '#2b24ff' : '#0b0d17')}</mesh>; })}<group position={[0, -0.88, 0.08]}><One look={p.look} color={p.color} scale={0.72} /></group><Live position-z={0.24} step={(g: THREE.Group, _t: number, dt: number) => { const a = Math.PI * (1.2 - 1.4 * Math.min(1, p.level())); g.rotation.z += (a - g.rotation.z) * Math.min(1, dt * 7); }}><mesh castShadow position-x={0.38}><boxGeometry args={[0.8, 0.06, 0.04]} />{solid(p.color)}</mesh><mesh rotation-x={Math.PI / 2}><cylinderGeometry args={[0.1, 0.1, 0.08, 20]} />{solid('#0b0d17')}</mesh></Live></group></group>;
const PLATE = new THREE.MeshBasicMaterial({ visible: false });
/** For heat: a tall tube with a bulb, and the hot or cold thing beside it. */
const Heat = (p: Show) => <><group position={[-0.5, 0, 0]}><mesh castShadow position-y={FLOOR + 0.3}><sphereGeometry args={[0.36, 28, 20]} />{solid('#2b24ff', { roughness: 0.2 })}</mesh><Fill level={p.level} r={0.15} color="#2b24ff" /><Glass r={0.22} /></group><group position={[0.52, FLOOR, 0.15]}><Live step={(g: THREE.Group, t: number) => { void t; g.scale.setScalar(0.75 + 0.55 * p.level()); }}><One look={p.look} color={p.color} /></Live></group></>;
/** Floating in the air: birds, gases, weather. */
const Aloft = (p: Show) => { const s = useMemo(() => spiral(18, 1.2, 0.4).map((x, i) => ({ ...x, y: 0.5 + ((i * 0.618) % 1) * 1.6 })), []); return <Many {...p} spots={s} size={0.6} move={(o, i, t) => { o.position.x += Math.sin(t * 0.25 + i * 1.3) * 0.06; }} />; };
/** A little town that rises. */
const Skyline = (p: Show) => { const s = useMemo(() => grid(4, 3, 0.62, 0.7).map((x, i) => ({ ...x, size: 0.85 + ((i * 0.618) % 1) * 0.45 })), []); return <Many {...p} spots={s} size={0.82} grow />; };

export const SHOWS: Record<string, (p: Show) => any> = { herd: Herd, fleet: Fleet, field: Field, pile: Pile, shelf: Shelf, jar: Jar, tank: Tank, pool: Pool, grow: Grow, balloon: Balloon, orbit: Orbit, dial: Dial, heat: Heat, aloft: Aloft, skyline: Skyline };
const BY_KIND: Record<string, string> = { animal: 'herd fleet', person: 'herd fleet', bug: 'jar herd aloft', bird: 'aloft herd', fish: 'pool herd', plant: 'field herd grow', food: 'shelf jar pile', money: 'pile jar shelf', paper: 'pile shelf orbit', building: 'skyline grow', place: 'grow skyline', vehicle: 'fleet herd', boat: 'fleet grow', flyer: 'aloft fleet', sky: 'aloft grow orbit', face: 'balloon orbit grow', hand: 'grow orbit balloon', sign: 'dial orbit balloon', object: 'shelf orbit grow jar balloon', glyph: 'orbit grow dial balloon' };
const BY_WORD: [RegExp, string][] = [[/temperat|\bheat|warm|fever|°|degrees/i, 'heat'], [/price|inflation|\bcost|pressure|tension|\bheight|altitude|stress/i, 'balloon'], [/speed|velocity|\brate\b|power|\brisk|chance|probab|trust|confidence|efficien/i, 'dial'], [/water|blood|\boil\b|liquid|ocean|\bsea\b|\blake|\briver|milk|fuel|insulin|sugar|glucose/i, 'tank'], [/\bcells?\b|bacteria|virus|molecule|atoms?\b/i, 'jar']];
/** Pick how to show each amount. Things that mean something particular come first, and no two look alike if it can be helped. */
export function showsFor(entities: any[]): string[] {
  const used = new Set<string>(); return entities.map(e => { const word = BY_WORD.find(([r]) => r.test(`${e.name} ${e.unit ?? ''}`))?.[1], all = [...(e.wet ? ['tank'] : []), ...(word && !['animal', 'person', 'bird', 'fish', 'plant'].includes(e.kind) ? [word] : []), ...(BY_KIND[e.kind] ?? BY_KIND.object).split(' ')], s = all.find(x => !used.has(x)) ?? all[0]; used.add(s); return s; });
}
