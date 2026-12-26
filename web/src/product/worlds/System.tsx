import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { withUnit } from '@core/util.js';
import { clock } from '../clock';
import { amount, tint, useApp } from '../store';
import { at, Flow, One, Pad, Pipe, point, solid, Swarm, Tag } from './bits';
import { SWARM } from './models';

const H = 2.5;
/** Amounts as things on pads with a measuring post. Floor arrows show what pushes what: blue pushes up, red pushes down. */
export function System({ u, run, peer }: { u: any; run: any; peer?: any }) {
  const { spec } = u, n = spec.entities.length, active = useApp(s => s.active);
  const spot = useMemo(() => spec.entities.map((_: any, i: number) => (n === 1 ? new THREE.Vector3() : n === 2 ? new THREE.Vector3(i ? 2.7 : -2.7, 0, 0) : new THREE.Vector3(Math.cos((i / n) * 6.2832 - 2.4) * 4, 0, Math.sin((i / n) * 6.2832 - 2.4) * 2.75))), [n]);
  // Both universes share one scale, but a runaway one may only stretch it so far. Past that it just stays full.
  const tops = spec.entities.map((e: any) => { const a = Math.max(1e-9, ...run.entities[e.id]), b = peer ? Math.max(1e-9, ...peer.entities[e.id]) : a; return Math.max(Math.min(a, b * 3), Math.min(b, a * 3)); });
  const arrows = useMemo(() => { const out: any[] = []; spec.entities.forEach((a: any, i: number) => spec.entities.forEach((b: any, j: number) => { const s = i === j ? 0 : u.pushes(a.id, b.id, run); if (!s) return; const A = spot[i], B = spot[j], d = B.clone().sub(A), side = new THREE.Vector3(-d.z, 0, d.x).normalize(), l = d.length(); d.normalize(); const p = A.clone().addScaledVector(d, 1.62).addScaledVector(side, 0.34), q = B.clone().addScaledVector(d, -1.72).addScaledVector(side, 0.34), mid = p.clone().add(q).multiplyScalar(0.5).addScaledVector(side, l * 0.09); [p, q, mid].forEach(v => { v.y = 0.09; }); out.push({ key: `${a.id}-${b.id}`, i, s, curve: new THREE.QuadraticBezierCurve3(p, mid, q), q, dir: q.clone().sub(mid), mid: mid.clone().addScaledVector(side, 0.28), says: `More ${a.name}, ${s > 0 ? 'more' : 'less'} ${b.name}` }); })); return out; }, [u, spot, run.values && JSON.stringify(run.values)]);
  return (
    <group>
      {spec.entities.map((e: any, i: number) => <Amount key={e.id} e={e} color={tint(spec, e.id)} series={run.entities[e.id]} top={tops[i]} position={spot[i]} span={spec.time} touched={Boolean(active) && new RegExp(`\\b${active}\\b`).test(`${e.rule} ${e.start}`)} />)}
      {arrows.map(a => <group key={a.key}><Pipe curve={a.curve} color={a.s > 0 ? '#1b3bff' : '#e10600'} /><mesh position={a.q} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.dir.normalize())}><coneGeometry args={[0.13, 0.32, 18]} />{solid(a.s > 0 ? '#1b3bff' : '#e10600')}</mesh><Flow curve={a.curve} color={a.s > 0 ? '#1b3bff' : '#e10600'} rate={() => 0.25 + 0.75 * (at(run.entities[spec.entities[a.i].id]) / tops[a.i])} /><Tag position={[a.mid.x, 0.12, a.mid.z]} className="arrow" color={a.s > 0 ? '#1b3bff' : '#e10600'}><i title={a.says}>{a.s > 0 ? '+' : '−'}</i></Tag></group>)}
    </group>
  );
}
function Amount({ e, color, series, top, position, span, touched }: any) {
  const level = () => Math.min(1.04, Math.max(0, at(series)) / top), fill = useRef<THREE.Mesh>(null), one = useRef<THREE.Group>(null), mark = useRef<THREE.Group>(null), ring = useRef<THREE.Mesh>(null), begin = Math.min(1, Math.max(0, series[0]) / top);
  useFrame(({ clock: c }) => { const l = level(); if (fill.current) { fill.current.scale.y = Math.max(0.002, l); fill.current.position.y = 0.07 + (l * H) / 2; } if (one.current) { one.current.scale.setScalar(0.35 + 1.75 * l); one.current.rotation.y = c.elapsedTime * 0.25; } mark.current!.position.y = 0.07 + l * H; const m = ring.current!.material as THREE.MeshBasicMaterial; m.opacity += ((touched ? 0.35 + 0.2 * Math.sin(c.elapsedTime * 4) : 0) - m.opacity) * 0.12; });
  const slope = () => {
    if (useApp.getState().ghost) return amount(at(series), e.unit); // two universes leave less room for words
    const d = 0.012, rate = (at(series, Math.min(1, clock.k + d)) - at(series, Math.max(0, clock.k - d))) / ((Math.min(1, clock.k + d) - Math.max(0, clock.k - d)) * span.length); return `${withUnit(at(series), e.unit)}  ${Math.abs(rate) < top * 5e-4 ? 'steady' : `${rate > 0 ? '▲' : '▼'} ${withUnit(Math.abs(rate), '')} a ${span.unit.replace(/s$/, '')}`}`; };
  return (
    <group position={position} {...point(`entity:${e.id}`)}>
      <Pad color={color} /><mesh ref={ring} position-y={0.02} rotation-x={-Math.PI / 2}><ringGeometry args={[1.46, 1.68, 64]} /><meshBasicMaterial color="#ff1e8a" transparent opacity={0} /></mesh>
      {e.look === 'liquid' ? <><mesh position-y={0.07 + H / 2}><cylinderGeometry args={[0.86, 0.86, H, 48, 1, true]} /><meshPhysicalMaterial color="#dfe6ff" transparent opacity={0.28} roughness={0.05} side={THREE.DoubleSide} depthWrite={false} /></mesh><mesh position-y={0.07 + H} rotation-x={Math.PI / 2}><torusGeometry args={[0.86, 0.03, 10, 56]} />{solid('#0c0e24')}</mesh><mesh ref={fill} castShadow><cylinderGeometry args={[0.8, 0.8, H, 48]} />{solid(color, { roughness: 0.18 })}</mesh></> : SWARM.has(e.look) ? <Swarm look={e.look} color={color} level={level} /> : <group ref={one} position-y={0.06}><One look={e.look} color={color} /></group>}
      <group position={[1.18, 0, -0.62]}><mesh position-y={0.07 + H / 2}><boxGeometry args={[0.035, H, 0.035]} />{solid('#0c0e24')}</mesh>{Array.from({ length: 11 }, (_, i) => <mesh key={i} position={[0.06 + (i % 5 ? 0 : 0.04), 0.07 + (i / 10) * H, 0]}><boxGeometry args={[i % 5 ? 0.09 : 0.17, 0.018, 0.018]} />{solid('#0c0e24')}</mesh>)}<group ref={mark}><mesh position-x={-0.13} rotation-z={-Math.PI / 2}><coneGeometry args={[0.1, 0.2, 4]} />{solid(color)}</mesh></group><mesh position={[0.02, 0.07 + begin * H, 0]}><boxGeometry args={[0.24, 0.03, 0.06]} />{solid('#8d93b5')}</mesh></group>
      <Tag part={`entity:${e.id}`} name={e.name} live={slope} color={color} position={[0, 0.1, 2.05]} />
    </group>
  );
}
