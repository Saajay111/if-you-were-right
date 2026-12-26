import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { withUnit } from '@core/util.js';
import { tint, useApp } from '../store';
import { at, Cargo, Flow, One, Pipe, point, solid, Tag } from './bits';

const X = 13, Z = 7.6;
/** Stretch the places to fill the board, however tightly the designer packed them. */
export function layout(entities: any[]) { const xs = entities.map(e => e.x), ys = entities.map(e => e.y), fit = (v: number, a: number[], s: number) => { const lo = Math.min(...a), hi = Math.max(...a); return hi - lo < 1 ? 0 : ((v - lo) / (hi - lo) - 0.5) * s; }; return new Map<string, THREE.Vector3>(entities.map(e => [e.id, new THREE.Vector3(fit(e.x, xs, X - 2), 0, fit(e.y, ys, Z - 1.6))])); }
export function arc(a: THREE.Vector3, b: THREE.Vector3, side = 0.35, lift = 0.16) { const d = b.clone().sub(a), l = d.length(); d.normalize(); const s = new THREE.Vector3(-d.z, 0, d.x), p = a.clone().addScaledVector(d, 0.66), q = b.clone().addScaledVector(d, -0.7), m = p.clone().add(q).multiplyScalar(0.5).addScaledVector(s, side); p.y = q.y = 0.2; m.y = 0.3 + l * lift; return new THREE.QuadraticBezierCurve3(p, m, q); }
export function Network({ u, run }: { u: any; run: any }) {
  const { spec } = u, cut = useApp(s => s.cut), toggle = useApp(s => s.toggle), where = useMemo(() => layout(spec.entities), [spec]), [over, setOver] = useState('');
  const most = Math.max(1e-9, ...Object.values(run.links as Record<string, number[]>).flat()), wires = useMemo(() => spec.links.map((l: any) => { const curve = arc(where.get(l.from)!, where.get(l.to)!); return { ...l, curve, mid: curve.getPoint(0.5), tip: curve.getPoint(1), dir: curve.getTangent(1) }; }), [spec, where]), name = (i: string) => spec.entities.find((e: any) => e.id === i).name;
  return (
    <group>
      {spec.entities.map((e: any) => <Place key={e.id} e={e} position={where.get(e.id)!} color={tint(spec, e.id)} series={run.entities[e.id]} quiet={spec.entities.length > 6} limit={Math.max(1e-9, ...Object.values(run.entities as Record<string, number[]>).flat())} unit={spec.unit} />)}
      {wires.map((l: any) => { const dead = cut.includes(l.id), c = dead ? '#b9b79e' : '#28485c'; return (
        <group key={l.id} {...point(`link:${l.id}`)} onPointerOver={(e: any) => { e.stopPropagation(); setOver(l.id); }} onPointerOut={() => setOver('')}>
          <Pipe curve={l.curve} color={over === l.id ? '#d9853b' : c} r={0.02 + 0.022 * Math.min(2, l.strength)} transparent opacity={dead ? 0.5 : 1} /><mesh position={l.tip} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), l.dir)}><coneGeometry args={[0.12, 0.28, 16]} />{solid(c)}</mesh>
          {!dead && <Carry look={spec.cargo} curve={l.curve} color="#a8321a" rate={() => { const f = at(run.links[l.id]); return f <= most * 1e-4 ? 0 : 0.12 + 0.88 * Math.sqrt(f / most); }} />}
          <Tag position={[l.mid.x, l.mid.y, l.mid.z]}><button className={`snip ${dead ? 'dead' : ''}`} data-part={`link:${l.id}`} onClick={() => toggle('cut', l.id)} onPointerEnter={() => setOver(l.id)} onPointerLeave={() => setOver('')} aria-label={`${dead ? 'Join' : 'Cut'} ${name(l.from)} to ${name(l.to)}`} aria-pressed={dead}>{dead ? <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg> : <svg viewBox="0 0 24 24"><circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="M8.5 8L20 18M8.5 16L20 6" /></svg>}</button></Tag>
        </group>); })}
    </group>
  );
}
const Carry = ({ look, ...p }: any) => (look ? <Cargo look={look} {...p} /> : <Flow size={0.11} {...p} />);
function Place({ e, position, color, series, limit, unit, quiet }: any) {
  const disc = useRef<THREE.Mesh>(null), body = useRef<THREE.Group>(null), level = () => Math.max(0, at(series)) / limit;
  useFrame(({ clock: c }) => { const l = level(); disc.current!.scale.set(Math.max(0.001, l), 1, Math.max(0.001, l)); body.current!.rotation.y = Math.sin(c.elapsedTime * 0.5 + position.x) * 0.3; body.current!.scale.setScalar(0.8 + 0.7 * l + (l > 0.05 ? Math.sin(c.elapsedTime * 3 + position.x) * 0.015 : 0)); });
  return <group position={position} {...point(`entity:${e.id}`)}><mesh position-y={0.03} receiveShadow><cylinderGeometry args={[0.62, 0.62, 0.1, 44]} />{solid('#d9d7c0')}</mesh><mesh ref={disc} position-y={0.06}><cylinderGeometry args={[0.6, 0.6, 0.08, 44]} />{solid('#d9853b')}</mesh><mesh position-y={0.08} rotation-x={Math.PI / 2}><torusGeometry args={[0.62, 0.025, 8, 56]} />{solid('#12130f')}</mesh><group ref={body} position-y={0.1}><One look={e.look} color={color} /></group><Tag part={`entity:${e.id}`} name={e.name} live={quiet ? undefined : () => withUnit(at(series), unit)} color={color} position={[0, 0.05, 0.95]} /></group>;
}
