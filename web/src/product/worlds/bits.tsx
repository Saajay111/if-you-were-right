import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { clock } from '../clock';
import { matte, model } from './models';

export const at = (a: number[] | undefined, k = clock.k) => { if (!a) return 0; const x = k * (a.length - 1), i = Math.floor(x); return a[i] + ((a[i + 1] ?? a[i]) - a[i]) * (x - i); };
/** Labels live in their own layer over the canvas. */
export const layer: { current: HTMLElement } = { current: null as any };
/** The last thing in the scene that was right-clicked. The page asks for it a moment later. */
export const hit = { part: '', time: 0 };
export const point = (part: string) => ({ onContextMenu: (e: any) => { e.stopPropagation(); hit.part = part; hit.time = performance.now(); } });
export const solid = (color: string, o: any = {}) => <meshStandardMaterial color={color} roughness={0.42} metalness={0.04} {...o} />;

/** A label that belongs to a part, so it can be pointed at. `live` is written straight to the page every frame. */
export function Tag({ part, name, live, position, color, className = '', children }: { part?: string; name?: string; live?: () => string; position: [number, number, number]; color?: string; className?: string; children?: any }) {
  const out = useRef<HTMLSpanElement>(null); useFrame(() => { if (out.current && live) { const t = live(); if (out.current.textContent !== t) out.current.textContent = t; } });
  return <Html portal={layer} position={position} center zIndexRange={[12, 0]} style={{ pointerEvents: 'none' }}><div className={`tag ${className}`} data-part={part} tabIndex={part ? 0 : undefined} style={{ ['--c' as any]: color ?? 'var(--ink)' }}>{name && <b>{name}</b>}{live && <span className="num" ref={out} />}{children}</div></Html>;
}
export function One({ look, color, ...rest }: any) { return <mesh geometry={model(look, color)} material={matte} castShadow receiveShadow {...rest} />; }

/** Many small models standing on a round pad. How many you see follows the real amount. */
export function Swarm({ look, color, level, radius = 1.15, most = 36, size = 0.42 }: { look: string; color: string; level: () => number; radius?: number; most?: number; size?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null), spots = useMemo(() => Array.from({ length: most }, (_, i) => { const r = radius * Math.sqrt((i + 0.5) / most), a = i * 2.39996; return { x: Math.cos(a) * r, z: Math.sin(a) * r, turn: a * 3.1, s: 0, phase: i * 1.7 }; }), [most, radius]), o = useMemo(() => new THREE.Object3D(), []), alive = ['animal', 'person', 'crowd', 'cell'].includes(look);
  useFrame(({ clock: c }, dt) => {
    const n = Math.max(0, level()) * most, t = c.elapsedTime;
    spots.forEach((p, i) => { p.s += (Math.min(1, Math.max(0, n - i)) - p.s) * Math.min(1, dt * 9); const hop = alive ? Math.max(0, Math.sin(t * 2.6 + p.phase)) * 0.07 : 0, w = alive ? Math.sin(t * 0.5 + p.phase) * 0.05 : 0; o.position.set(p.x + w, 0.06 + hop, p.z + w); o.rotation.set(0, p.turn + (alive ? Math.sin(t * 0.4 + p.phase) * 0.5 : 0), 0); o.scale.setScalar(Math.max(0.0001, p.s * size)); o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix); });
    ref.current!.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[model(look, color), matte, most]} castShadow frustumCulled={false} />;
}
/** Dots running along a line. `rate` is how many show, from 0 to 1. */
export function Flow({ curve, color, rate, n = 9, size = 0.075, speed = 0.35 }: { curve: THREE.Curve<THREE.Vector3>; color: string; rate: () => number; n?: number; size?: number; speed?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null), o = useMemo(() => new THREE.Object3D(), []), v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ clock: c }) => { const r = Math.min(1, Math.max(0, rate())); for (let i = 0; i < n; i++) { const k = (c.elapsedTime * speed + i / n) % 1; curve.getPoint(k, v); o.position.copy(v); o.scale.setScalar(Math.max(0.0001, size * Math.min(1, Math.max(0, r * n - i * 0.999)) * Math.min(1, Math.sin(k * Math.PI) * 4))); o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix); } ref.current!.instanceMatrix.needsUpdate = true; });
  return <instancedMesh ref={ref} args={[undefined, undefined, n]} frustumCulled={false}><sphereGeometry args={[1, 12, 10]} /><meshStandardMaterial color={color} roughness={0.3} /></instancedMesh>;
}
export function Pipe({ curve, color, r = 0.035, ...m }: any) { const g = useMemo(() => new THREE.TubeGeometry(curve, 40, r, 8), [curve, r]); useEffect(() => () => g.dispose(), [g]); return <mesh geometry={g}><meshStandardMaterial color={color} roughness={0.5} {...m} /></mesh>; }
export function Pad({ r = 1.4, color, ...rest }: any) { return <group {...rest}><mesh receiveShadow position-y={0.03}><cylinderGeometry args={[r, r, 0.06, 56]} />{solid('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.3 })}</mesh><mesh position-y={0.045} rotation-x={Math.PI / 2}><torusGeometry args={[r, 0.03, 10, 72]} />{solid(color)}</mesh></group>; }
