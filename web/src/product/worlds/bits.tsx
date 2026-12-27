import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { clock } from '../clock';
import { useFocus } from '../store';
import { matte } from './models';
import { Main, useThing } from './things';

export const at = (a: number[] | undefined, k = clock.k) => { if (!a) return 0; const x = k * (a.length - 1), i = Math.floor(x); return a[i] + ((a[i + 1] ?? a[i]) - a[i]) * (x - i); };
/** Labels live in their own layer over the canvas. */
export const layer: { current: HTMLElement } = { current: null as any };
/** The last thing in the scene that was right-clicked. The page asks for it a moment later. */
export const hit = { part: '', time: 0 };
export const point = (part: string) => ({ userData: { part }, onContextMenu: (e: any) => { e.stopPropagation(); hit.part = part; hit.time = performance.now(); } });
export const solid = (color: string, o: any = {}) => <meshStandardMaterial color={color} roughness={0.42} metalness={0.04} {...o} />;

/** A label that belongs to a part, so it can be pointed at. `live` is written straight to the page every frame. */
/** Where a label goes on the page. Tall things can rise past the top of the picture, but their labels stay inside it. */
const spot = new THREE.Vector3(), inside = (el: THREE.Object3D, camera: THREE.Camera, size: { width: number; height: number }) => { spot.setFromMatrixPosition(el.matrixWorld).project(camera); return [(spot.x + 1) * size.width / 2, Math.max(size.width > 760 ? 96 : 60, (1 - spot.y) * size.height / 2)]; };
export function Tag({ part, of, name, live, position, color, className = '', children }: { part?: string; of?: string; name?: string; live?: () => string; position: [number, number, number]; color?: string; className?: string; children?: any }) {
  const focus = useFocus(), away = Boolean(focus) && !focus!.includes((part ?? of)!), out = useRef<HTMLSpanElement>(null); useFrame(() => { if (out.current && live) { const t = live(); if (out.current.textContent !== t) out.current.textContent = t; } });
  return <Html portal={layer} position={position} center calculatePosition={inside} zIndexRange={[12, 0]} style={{ pointerEvents: 'none' }}><div className={`tag ${className} ${away ? 'away' : ''}`} data-part={part} tabIndex={part ? 0 : undefined} style={{ ['--c' as any]: color ?? 'var(--ink)' }}>{name && <b>{name}</b>}{live && <span className="num" ref={out} />}{children}</div></Html>;
}
export function One({ look, color, ...rest }: any) { return <mesh geometry={useThing(look, color)} material={matte} castShadow receiveShadow {...rest} />; }

/** Dots, or the goods themselves, running along a line. `rate` is how many show, from 0 to 1. */
export function Cargo({ look, ...p }: any) { return <Flow {...p} size={0.42} n={5} speed={0.22} geometry={useThing(look, p.color, true)} />; }
export function Flow({ curve, color, rate, n = 9, size = 0.075, speed = 0.35, geometry }: { geometry?: THREE.BufferGeometry; curve: THREE.Curve<THREE.Vector3>; color: string; rate: () => number; n?: number; size?: number; speed?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null), o = useMemo(() => new THREE.Object3D(), []), v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ clock: c }) => { const r = Math.min(1, Math.max(0, rate())); for (let i = 0; i < n; i++) { const k = (c.elapsedTime * speed + i / n) % 1; curve.getPoint(k, v); o.position.copy(v); o.scale.setScalar(Math.max(0.0001, size * Math.min(1, Math.max(0, r * n - i * 0.999)) * Math.min(1, Math.sin(k * Math.PI) * 4))); o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix); } ref.current!.instanceMatrix.needsUpdate = true; });
  return <instancedMesh ref={ref} args={[undefined, undefined, n]} frustumCulled={false} {...(geometry && { geometry, material: matte })}>{!geometry && <><sphereGeometry args={[1, 12, 10]} /><meshStandardMaterial color={color} roughness={0.3} /></>}</instancedMesh>;
}
export function Pipe({ curve, color, r = 0.035, ...m }: any) { const g = useMemo(() => new THREE.TubeGeometry(curve, 40, r, 8), [curve, r]); useEffect(() => () => g.dispose(), [g]); return <mesh geometry={g}><meshStandardMaterial color={color} roughness={0.5} {...m} /></mesh>; }
/** Something important, standing on its own round base with what belongs next to it. */
export function Vignette({ look, beside = [], color, size = 1.5, ...rest }: any) { return <group {...rest}><mesh receiveShadow position-y={0.03}><cylinderGeometry args={[1.3, 1.3, 0.06, 56]} />{solid('#fff7ef')}</mesh><mesh position-y={0.05} rotation-x={Math.PI / 2}><torusGeometry args={[1.3, 0.028, 8, 72]} />{solid(color)}</mesh><Main value={true}><One look={look} color={color} scale={size} position={[0, 0.06, -0.1]} /></Main>{beside.slice(0, 2).map((l: string, i: number) => <One key={l} look={l} color="#5b5f75" scale={0.95} position={[i ? 1.15 : -1.15, 0.03, 0.55]} rotation-y={i ? -0.3 : 0.3} />)}</group>; }
export function Pad({ r = 1.4, color, ...rest }: any) { return <group {...rest}><mesh receiveShadow position-y={0.03}><cylinderGeometry args={[r, r, 0.06, 56]} />{solid('#fff7ef')}</mesh><mesh position-y={0.045} rotation-x={Math.PI / 2}><torusGeometry args={[r, 0.03, 10, 72]} />{solid(color)}</mesh></group>; }
