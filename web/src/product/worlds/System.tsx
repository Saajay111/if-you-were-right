import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { withUnit } from '@core/util.js';
import { clock } from '../clock';
import { amount, tint, useApp } from '../store';
import { at, Flow, Pad, Pipe, point, solid, Tag } from './bits';
import { FLOOR, H, SHOWS, showsFor } from './Shows';

/** Amounts as things on pads with a measuring post. Floor arrows show what pushes what: blue pushes up, red pushes down. */
export function System({ u, run, peer }: { u: any; run: any; peer?: any }) {
  const { spec } = u, n = spec.entities.length, active = useApp(s => s.active), shows = useMemo(() => showsFor(spec.entities), [spec]);
  const spot = useMemo(() => spec.entities.map((_: any, i: number) => (n === 1 ? new THREE.Vector3() : n === 2 ? new THREE.Vector3(i ? 2.7 : -2.7, 0, 0) : new THREE.Vector3(Math.cos((i / n) * 6.2832 - 2.4) * (n > 3 ? 4.5 : 4), 0, Math.sin((i / n) * 6.2832 - 2.4) * (n > 3 ? 3 : 2.75) - 0.3))), [n]);
  // Both universes share one scale, but a runaway one may only stretch it so far. Past that it just stays full.
  const tops = spec.entities.map((e: any) => { const a = Math.max(1e-9, ...run.entities[e.id]), b = peer ? Math.max(1e-9, ...peer.entities[e.id]) : a; return Math.max(Math.min(a, b * 3), Math.min(b, a * 3)); });
  const arrows = useMemo(() => { const out: any[] = []; spec.entities.forEach((a: any, i: number) => spec.entities.forEach((b: any, j: number) => { const s = i === j ? 0 : u.pushes(a.id, b.id, run); if (!s) return; const A = spot[i], B = spot[j], d = B.clone().sub(A), side = new THREE.Vector3(-d.z, 0, d.x).normalize(), l = d.length(); d.normalize(); const p = A.clone().addScaledVector(d, 1.62).addScaledVector(side, 0.34), q = B.clone().addScaledVector(d, -1.72).addScaledVector(side, 0.34), mid = p.clone().add(q).multiplyScalar(0.5).addScaledVector(side, l * 0.09); [p, q, mid].forEach(v => { v.y = 0.09; }); out.push({ key: `${a.id}-${b.id}`, i, s, curve: new THREE.QuadraticBezierCurve3(p, mid, q), q, dir: q.clone().sub(mid), mid: mid.clone().addScaledVector(side, 0.28), says: `More ${a.name}, ${s > 0 ? 'more' : 'less'} ${b.name}` }); })); return out; }, [u, spot, run.values && JSON.stringify(run.values)]);
  return (
    <group>
      {spec.entities.map((e: any, i: number) => <Amount key={e.id} e={e} show={shows[i]} few={n < 3} above={n > 2 && spot[i].z < 0} color={tint(spec, e.id)} series={run.entities[e.id]} top={tops[i]} position={spot[i]} span={spec.time} touched={Boolean(active) && new RegExp(`\\b${active}\\b`).test(`${e.rule} ${e.start}`)} />)}
      {arrows.map(a => <group key={a.key}><Pipe curve={a.curve} color={a.s > 0 ? '#28485c' : '#a8321a'} /><mesh position={a.q} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.dir.normalize())}><coneGeometry args={[0.13, 0.32, 18]} />{solid(a.s > 0 ? '#28485c' : '#a8321a')}</mesh><Flow curve={a.curve} color={a.s > 0 ? '#28485c' : '#a8321a'} rate={() => 0.25 + 0.75 * (at(run.entities[spec.entities[a.i].id]) / tops[a.i])} /><Tag position={[a.mid.x, 0.12, a.mid.z]} className="arrow" color={a.s > 0 ? '#28485c' : '#a8321a'}><i title={a.says}>{a.s > 0 ? '+' : '−'}</i></Tag></group>)}
    </group>
  );
}
function Amount({ e, show, few, above, color, series, top, position, span, touched }: any) {
  const level = () => Math.min(1.04, Math.max(0, at(series)) / top), fill = useRef<THREE.Mesh>(null), mark = useRef<THREE.Group>(null), split = useApp(s => Boolean(s.ghost)), Shown = SHOWS[show], ring = useRef<THREE.Mesh>(null), begin = Math.min(1, Math.max(0, series[0]) / top);
  useFrame(({ clock: c }) => { const l = level(); fill.current!.scale.y = Math.max(0.002, l); fill.current!.position.y = FLOOR + (l * H) / 2; mark.current!.position.y = 0.07 + l * H; const m = ring.current!.material as THREE.MeshBasicMaterial; m.opacity += ((touched ? 0.35 + 0.2 * Math.sin(c.elapsedTime * 4) : 0) - m.opacity) * 0.12; });
  const slope = () => {
    if (!few || useApp.getState().ghost) return amount(at(series), e.unit); // two universes leave less room for words
    const d = 0.012, rate = (at(series, Math.min(1, clock.k + d)) - at(series, Math.max(0, clock.k - d))) / ((Math.min(1, clock.k + d) - Math.max(0, clock.k - d)) * span.length); return `${withUnit(at(series), e.unit)}  ${Math.abs(rate) < top * 5e-4 ? 'steady' : `${rate > 0 ? '▲' : '▼'} ${withUnit(Math.abs(rate), '')} a ${span.unit.replace(/s$/, '')}`}`; };
  return (
    <group position={position} {...point(`entity:${e.id}`)}>
      <Pad color={color} /><mesh ref={ring} position-y={0.02} rotation-x={-Math.PI / 2}><ringGeometry args={[1.46, 1.68, 64]} /><meshBasicMaterial color="#d9853b" transparent opacity={0} /></mesh>
      <Shown look={e.look} color={color} level={level} />
      {/* The measuring column: full means the most there ever is in this run, and the gold line is where it began. */}
      <group position={[-1.32, 0, -0.35]}><mesh position-y={FLOOR + H / 2}><cylinderGeometry args={[0.15, 0.15, H, 24]} /><meshStandardMaterial color="#fffaf0" transparent opacity={0.28} depthWrite={false} /></mesh><mesh ref={fill} castShadow><cylinderGeometry args={[0.125, 0.125, H, 24]} />{solid(color, { roughness: 0.35, emissive: color, emissiveIntensity: 0.25 })}</mesh>{[0, H].map(y => <mesh key={y} position-y={FLOOR + y}><cylinderGeometry args={[0.2, 0.2, 0.06, 24]} />{solid('#12130f')}</mesh>)}<mesh position-y={FLOOR + begin * H} rotation-x={Math.PI / 2}><torusGeometry args={[0.19, 0.04, 8, 28]} />{solid('#d9853b')}</mesh><group ref={mark} />
        {few && !split && <><Tag position={[0, FLOOR + H + 0.32, 0]} className="note"><small>most</small><span className="num">{amount(top, e.unit)}</span></Tag>{begin > 0.12 && begin < 0.86 && <Tag position={[-0.62, FLOOR + begin * H, 0]} className="note start"><small>start</small></Tag>}</>}</group>
      <Tag part={`entity:${e.id}`} name={e.name} live={slope} color={color} position={above ? [0.25, H + 0.5, 0] : [0, 0.1, few ? 2 : 1.75]} />
    </group>
  );
}
