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

/** A stack of one thing. */
export const Pile = (p: Show) => { const s = useMemo(() => Array.from({ length: 50 }, (_, i): Spot => { const c = i % 5, a = c * 1.2566 + 0.3, up = Math.floor(i / 5); return { x: c === 4 ? 0 : Math.cos(a + 0.5) * 0.72, z: c === 4 ? 0 : Math.sin(a + 0.5) * 0.66, y: 0.08 + up * 0.17, tilt: -Math.PI / 2, roll: Math.sin(i * 5.1) * 0.5 }; }), []); return <Many {...p} spots={s} size={0.66} move={(o, _i, _t, s) => { o.position.z += 0.33 * Math.cos(o.rotation.z); o.position.x += 0.33 * Math.sin(o.rotation.z); o.scale.z *= 0.9; void s; }} />; };
const PLATE = new THREE.MeshBasicMaterial({ visible: false });
/** A needle, for chances and rates. */
export const Dial = (p: Show) => <group position={[0, FLOOR, -0.1]} rotation-x={-0.16}><mesh castShadow position-y={1.05}><cylinderGeometry args={[1.12, 1.12, 0.14, 56]} /><primitive attach="material" object={PLATE} /></mesh><group position={[0, 1.05, 0]}><mesh castShadow rotation-x={Math.PI / 2}><cylinderGeometry args={[1.14, 1.14, 0.12, 56]} />{solid('#fffaf5')}</mesh><mesh><torusGeometry args={[1.14, 0.06, 12, 64]} />{solid('#0b0d17')}</mesh>{Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (1.2 - i * 0.14); return <mesh key={i} position={[Math.cos(a) * 0.93, Math.sin(a) * 0.93, 0.08]} rotation-z={a}><boxGeometry args={[i % 5 ? 0.13 : 0.24, 0.035, 0.03]} />{solid(i > 7 ? '#2b24ff' : '#0b0d17')}</mesh>; })}<group position={[0, -0.88, 0.08]}><One look={p.look} color={p.color} scale={0.72} /></group><Live position-z={0.24} step={(g: THREE.Group, _t: number, dt: number) => { const a = Math.PI * (1.2 - 1.4 * Math.min(1, p.level())); g.rotation.z += (a - g.rotation.z) * Math.min(1, dt * 7); }}><mesh castShadow position-x={0.38}><boxGeometry args={[0.8, 0.06, 0.04]} />{solid(p.color)}</mesh><mesh rotation-x={Math.PI / 2}><cylinderGeometry args={[0.1, 0.1, 0.08, 20]} />{solid('#0b0d17')}</mesh></Live></group></group>;
