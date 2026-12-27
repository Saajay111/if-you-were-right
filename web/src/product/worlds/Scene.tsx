import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { compose } from '@core/scene.js';
import { kindOf } from '@core/things.js';
import { clock } from '../clock';
import { amount, tint, useApp, useFocus } from '../store';
import { at, Cargo, Flow, One, point, solid, Tag } from './bits';
import { matte } from './models';
import { Scenery } from './Place';
import { Main } from './things';
import { Dial, Fill, FLOOR, Glass, H, Live, Many, Pile, spiral, type Spot } from './Shows';

/** A scene built for one question. core/scene.js says who stands where and how each amount shows; this draws it. */
const GROUND: Record<string, string> = { sea: '#a9afd8', map: '#a9afd8', ice: '#cfd2e4', sky: '#bfc4e4', space: '#3a4070', body: '#d6c5bf', hospital: '#cfd2e4', lab: '#cfd2e4', computer: '#bfc4e4', theatre: '#a9afd8', desert: '#dcc8b0', battlefield: '#b5a99c', road: '#b9b0a8', city: '#c8beb4', factory: '#beb4ab' }, WATER = new Set(['sea', 'map']);
const top = (a: number[], b?: number[]) => { const x = Math.max(1e-9, ...a), y = b ? Math.max(1e-9, ...b) : x; return Math.max(Math.min(x, y * 3), Math.min(y, x * 3)); };
/** The slider that just moved. It lights up what it acts on for a moment. */
function useLatest(values: Record<string, number>) { const was = useRef(values), [hot, setHot] = useState<string | null>(null); useEffect(() => { const id = Object.keys(values).find(k => values[k] !== was.current[k]); was.current = values; if (!id) return; setHot(id); }, [values]); useEffect(() => { if (!hot) return; const t = setTimeout(() => setHot(null), 2600); return () => clearTimeout(t); }, [hot, values]); return hot; }
export function Scene({ u, run, peer, model }: { u: any; run: any; peer?: any; model?: any }) {
  const { spec } = u, plan = useMemo(() => compose(u, u.run(), model ? compose(model, model.run()) : null), [u, model]), net = spec.engine === 'network', cut = useApp(s => s.cut), toggle = useApp(s => s.toggle), split = useApp(s => Boolean(s.ghost)), n = plan.order.length, { size } = plan;
  const all = Math.max(1e-9, ...Object.values(run.entities as Record<string, number[]>).flat()), most = Math.max(1e-9, ...Object.values((run.links ?? {}) as Record<string, number[]>).flat()), tops: Record<string, number> = Object.fromEntries(spec.entities.map((e: any) => [e.id, net ? all : e.unit === '%' && Math.max(...run.entities[e.id]) <= 100 ? 100 : top(run.entities[e.id], peer?.entities[e.id])]));
  const hot = useLatest(run.values), focus = useFocus();
  const roads = useMemo(() => plan.roads.map((r: any) => ({ ...r, ...route(plan, r, size) })), [plan, size]), name = (i: string) => spec.entities.find((e: any) => e.id === i).name;
  return (
    <group>
      <Ground plan={plan} setting={spec.setting} size={size} /><Scenery front={-4.75} W={6.6} few />
      {spec.entities.map((e: any) => { const p = plan.parts[e.id]; return <Station key={e.id} e={e} part={p} size={size} color={tint(spec, e.id)} series={run.entities[e.id]} top={tops[e.id]} back={p.at[2] < -0.4 && n > 2} hot={spec.parameters.find((x: any) => x.id === hot)} stuff={plan.stuff} quiet={split && n > 5} />; })}
      {roads.map((r: any) => { const part = `link:${r.id}`, lit = focus?.includes(part), dead = cut.includes(r.id), color = dead ? '#c9bdb1' : lit || r.way > 0 ? '#2b24ff' : '#1a1f3d', rate = net ? () => { const f = at(run.links[r.id]); return dead || f <= most * 1e-4 ? 0 : 0.15 + 0.85 * Math.sqrt(f / most); } : () => (lit ? 1 : 0.2 + 0.8 * Math.min(1, at(run.entities[r.from]) / tops[r.from])); if (!r.main && !lit) return null; return (
        <group key={r.id} {...(net ? point(part) : { userData: { part } })}>
          <Ribbon curve={r.curve} w={(lit ? 0.56 : 0.4) * size} faint={dead} /><Tip at={r.curve.getPoint(1)} dir={r.curve.getTangent(1)} color={color} s={size * (lit ? 1.35 : 1)} />{r.carries ? <Cargo look={r.carries} curve={r.lane} color={color} rate={rate} n={Math.max(2, Math.min(5, Math.round(r.curve.getLength() / 0.85)))} size={(lit ? 0.5 : 0.4) * size} /> : <Flow curve={r.lane} color={color} rate={rate} n={7} size={0.085} />}
          {net ? <Tag of={part} position={r.mid}><button className={`snip ${dead ? 'dead' : ''}`} data-part={part} onClick={() => toggle('cut', r.id)} aria-label={`${dead ? 'Join' : 'Cut'} ${name(r.from)} to ${name(r.to)}`} aria-pressed={dead}>{dead ? <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg> : <svg viewBox="0 0 24 24"><circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="M8.5 8L20 18M8.5 16L20 6" /></svg>}</button></Tag>
            : !split && !hot && <Tag of={part} position={r.mid} className="does" color={color}>{r.way > 0 ? 'raises' : 'lowers'}</Tag>}
        </group>); })}
      {plan.events.map((e: any) => <Shock key={e.id} e={e} to={plan.parts[e.entity].at} live={run.marks?.some((m: any) => m.event === e.id)} />)}
    </group>
  );
}
/** Finds a way from one thing to another that keeps clear of everything else standing there. */
function route(plan: any, r: any, size: number) {
  const v = (p: number[]) => new THREE.Vector3(p[0], p[1], p[2]), a = v(plan.parts[r.from].at), b = v(plan.parts[r.to].at), flat = b.clone().sub(a).setY(0), l = flat.length(), d = flat.normalize(), s = new THREE.Vector3(-d.z, 0, d.x), gap = 1.45 * size, others = plan.order.filter((i: string) => i !== r.from && i !== r.to).map((i: string) => v(plan.parts[i].at)), pair = plan.roads.some((x: any) => x.main && x.from === r.to && x.to === r.from);
  const make = (bend: number) => { const p = a.clone().addScaledVector(d, Math.min(gap, l * 0.36)).addScaledVector(s, pair ? 0.32 * size : 0), q = b.clone().addScaledVector(d, -Math.min(gap + 0.14, l * 0.38)).addScaledVector(s, pair ? 0.32 * size : 0), m = p.clone().add(q).multiplyScalar(0.5).addScaledVector(s, bend * l); p.y += 0.05; q.y += 0.05; m.y = Math.max(p.y, q.y) + Math.abs(a.y - b.y) * 0.35 + (plan.layout === 'sides' && a.x * b.x < 0 ? 0.9 : 0.02); return new THREE.QuadraticBezierCurve3(p, m, q); };
  const crowded = (c: THREE.Curve<THREE.Vector3>) => { let bad = 0; for (let k = 0.1; k < 0.95; k += 0.1) { const p = c.getPoint(k); for (const o of others) bad += Math.max(0, 1.5 * size - Math.hypot(p.x - o.x, p.z - o.z)); bad += Math.max(0, Math.abs(p.x) - 6.3) * 3 + Math.max(0, p.z - 4.3) * 3; } return bad; };
  const curve = [0.1, -0.1, 0.24, -0.24, 0.42, -0.42, 0.6, -0.6].map(k => make(k)).map((c, i) => [c, crowded(c) + i * 0.05] as const).sort((x, y) => x[1] - y[1])[0][0], back = (o: THREE.Vector3) => o.z < -0.4 && plan.order.length > 2, names = plan.order.map((i: string) => { const o = v(plan.parts[i].at); return [o.x, o.z + size * (back(o) ? -2.9 : 1.62)]; });
  // The button on a road sits where it covers no names.
  const free = (p: THREE.Vector3) => Math.min(1.3, ...names.map(([x, z]: number[]) => Math.hypot((p.x - x) / 1.5, p.z - z))), mid = [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74].map((k, i) => [curve.getPoint(k), free(curve.getPoint(k)) - i * 0.04] as const).sort((x, y) => y[1] - x[1])[0][0], up = (p: THREE.Vector3) => p.clone().setY(p.y + 0.03);
  return { curve, lane: new THREE.QuadraticBezierCurve3(up(curve.v0), up(curve.v1), up(curve.v2)), mid: [mid.x, mid.y + 0.1, mid.z] as [number, number, number] };
}
const ROAD = new THREE.MeshStandardMaterial({ color: '#fbf3ea', roughness: 0.9, side: THREE.DoubleSide }), FAINT = new THREE.MeshStandardMaterial({ color: '#fbf3ea', roughness: 0.9, side: THREE.DoubleSide, transparent: true, opacity: 0.35 });
function Ribbon({ curve, w, faint }: { curve: THREE.QuadraticBezierCurve3; w: number; faint?: boolean }) {
  const g = useMemo(() => { const N = 36, p: number[] = [], ix: number[] = []; for (let i = 0; i <= N; i++) { const c = curve.getPoint(i / N), t = curve.getTangent(i / N).setY(0).normalize(); p.push(c.x - (t.z * w) / 2, c.y, c.z + (t.x * w) / 2, c.x + (t.z * w) / 2, c.y, c.z - (t.x * w) / 2); if (i < N) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); b.setIndex(ix); b.computeVertexNormals(); return b; }, [curve, w]);
  useEffect(() => () => g.dispose(), [g]); return <mesh geometry={g} material={faint ? FAINT : ROAD} receiveShadow castShadow={!faint} />;
}
const Tip = ({ at: p, dir, color, s }: any) => <mesh position={[p.x, p.y + 0.04, p.z]} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize())} scale={[1, 1, 0.45]}><coneGeometry args={[0.24 * s, 0.4 * s, 4]} />{solid(color)}</mesh>;

/** The ground is part of the story: terraces for levels, steps for a chain, two banks for two sides, islands for a map. */
function Ground({ plan, setting, size }: any) {
  const base = GROUND[setting] ?? '#cdc1b5', edge = useMemo(() => `#${new THREE.Color(base).multiplyScalar(0.6).getHexString()}`, [base]), raised = useMemo(() => `#${new THREE.Color(base).lerp(new THREE.Color('#efe4d8'), 0.6).getHexString()}`, [base]), spots = plan.order.map((i: string) => plan.parts[i].at), W = 6.9, block = (k: any, x: number, z: number, w: number, d: number, h: number, c = raised) => <mesh key={k} position={[x, h / 2 - 0.1, z]} receiveShadow castShadow><boxGeometry args={[w, h + 0.2, d]} />{solid(c, { roughness: 0.95 })}</mesh>;
  const rows = plan.layout === 'terraces' ? [...new Set<number>(spots.map((p: number[]) => p[1]))].filter(y => y > 0) : [], deep = rows.length > 1 ? 2.85 : 3.4, back = -4.35;
  return <group>
    {plan.layout === 'sides' ? [-1, 1].map(s => <mesh key={s} position={[s * 4, -0.02, -0.1]} receiveShadow castShadow><boxGeometry args={[5.8, 0.64, 8.6]} />{solid(s < 0 ? base : raised, { roughness: 0.95 })}</mesh>) : null}
    <mesh position={[0, -0.32, 0.1]} receiveShadow castShadow><boxGeometry args={[W * 2, 0.44, 9.8]} />{solid(plan.layout === 'sides' ? edge : base, { roughness: WATER.has(setting) ? 0.35 : 0.95 })}</mesh>
    {rows.map(y => { const z = spots.find((p: number[]) => p[1] === y)[2] + deep / 2; return block(`t${y}`, 0, (back + z) / 2, W * 2 - 0.5, z - back, y); })}
    {plan.layout === 'chain' && spots.map((p: number[], i: number) => p[1] > 0 && block(`c${i}`, p[0], p[2], 3 * size, 3 * size, p[1]))}
    {plan.layout === 'hub' && <mesh position={[0, 0.2, 0]} receiveShadow castShadow><cylinderGeometry args={[1.9 * size, 2.05 * size, 0.6, 64]} />{solid(raised, { roughness: 0.95 })}</mesh>}
    {plan.layout === 'loop' && plan.order.length > 3 && <mesh position-y={-0.09} rotation-x={-Math.PI / 2} scale={[4.5, 2.9, 1]} receiveShadow><ringGeometry args={[0.9, 1.1, 96]} />{solid(raised, { roughness: 0.95 })}</mesh>}
    {plan.layout === 'map' && spots.map((p: number[], i: number) => <Island key={i} at={p} r={1.5 * size} seed={i} color={raised} />)}
  </group>;
}
function Island({ at: p, r, seed, color }: any) { const g = useMemo(() => { const s = new THREE.Shape(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * Math.PI * 2, k = r * (1 + 0.07 * Math.sin(a * 3 + seed * 2) + 0.05 * Math.sin(a * 5 + seed)); if (i) s.lineTo(Math.cos(a) * k, Math.sin(a) * k); else s.moveTo(k, 0); } return new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.03, bevelSegments: 2 }).rotateX(-Math.PI / 2); }, [r, seed]); return <mesh geometry={g} position={[p[0], -0.12, p[2]]} receiveShadow castShadow>{solid(color, { roughness: 0.95 })}</mesh>; }

/** One amount: the thing itself, changing the way it would in real life, with what stands beside it. */
function Station({ e, part, size, color, series, top, back, quiet, hot, stuff }: any) {
  const now = useRef(0), level = () => now.current, bar = useRef<HTMLElement>(null), ring = useRef<THREE.Mesh>(null), touched = Boolean(hot) && new RegExp(`\\b${hot.id}\\b`).test(`${e.rule ?? ''} ${e.start}`), Show = SHOW[part.how] ?? SHOW.grows, tall = ['topples', 'grows', 'floats_up', 'fills', 'dial', 'heats'].includes(part.how);
  useFrame(({ clock: c }, dt) => { const want = Math.min(1.04, Math.max(0, at(series)) / top); now.current += (want - now.current) * Math.min(1, dt * 8); if (bar.current) bar.current.style.width = `${Math.min(100, want * 100).toFixed(1)}%`; const m = ring.current!.material as THREE.MeshBasicMaterial; m.opacity += ((touched ? 0.55 + 0.25 * Math.sin(c.elapsedTime * 4) : 0) - m.opacity) * 0.12; });
  return (
    <group position={part.at} scale={size} {...point(`entity:${e.id}`)}>
      <mesh receiveShadow position-y={0.03}><cylinderGeometry args={[1.3, 1.3, 0.06, 56]} />{solid('#fff7ef')}</mesh><mesh position-y={0.05} rotation-x={Math.PI / 2}><torusGeometry args={[1.3, 0.028, 8, 72]} />{solid(color)}</mesh><mesh ref={ring} position-y={0.02} rotation-x={-Math.PI / 2}><ringGeometry args={[1.36, 1.6, 64]} /><meshBasicMaterial color="#2b24ff" transparent opacity={0} /></mesh>
      <Main value={true}><group position-z={tall && part.how !== 'fills' ? 0.32 : 0}><Show look={e.look} color={color} level={level} stuff={stuff} /></group></Main>
      {part.beside.slice(0, 2).map((l: string, i: number) => <One key={l} look={l} color="#5b5f75" scale={0.82} position={[i ? 1.62 : -1.62, 0, -0.62]} rotation-y={i ? -0.3 : 0.3} />)}
      <Tag part={`entity:${e.id}`} name={e.name} live={quiet ? undefined : () => amount(at(series), e.unit)} color={color} position={back ? [0, tall ? H + 0.55 : 1.95, 0] : [0, 0, 1.62]}><s className="meter"><u ref={bar as any} style={{ background: color }} /></s></Tag>
      {touched && <Tag of={`entity:${e.id}`} name={hot.name} className="ctl hot" position={back ? [0, 0, 1.62] : [0, tall ? H + 0.55 : 1.95, 0]} />}
    </group>
  );
}
type P = { look: string; color: string; level: () => number; stuff?: string };
/** The same material, but its colour can drain away. */
function useFading(level: () => number) { const m = useMemo(() => { const x = matte.clone(), live = { value: 1 }; x.onBeforeCompile = s => { s.uniforms.uLive = live; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLive;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(vec3(.93,.89,.84) * (.82 + .18 * dot(diffuseColor.rgb, vec3(.3,.6,.1))), diffuseColor.rgb, uLive);'); }; x.customProgramCacheKey = () => 'fading'; x.userData.live = live; return x; }, []); useFrame(() => { m.userData.live.value = Math.min(1, Math.max(0, level())); }); useEffect(() => () => m.dispose(), [m]); return m; }
function Fades(p: P) { const m = useFading(p.level), s = useMemo(() => spiral(11, 1.05, 0.3), []); return <Many {...p} level={() => 1} spots={s} size={0.78} material={m} />; }
function Sinks(p: P) { const m = useMemo(() => { const x = matte.clone(); x.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)]; return x; }, []), g = useRef<THREE.Group>(null), v = useMemo(() => new THREE.Vector3(), []); useFrame(() => { g.current!.getWorldPosition(v); m.clippingPlanes![0].constant = -(v.y + 0.12); }); useEffect(() => () => m.dispose(), [m]); return <group ref={g}><mesh position-y={0.1} rotation-x={-Math.PI / 2}><circleGeometry args={[1.24, 56]} />{solid('#7c86ff', { roughness: 0.15 })}</mesh><Live step={(o: THREE.Group) => { o.position.y = 0.08 - (1 - Math.min(1, p.level())) * 1.75; }}><One look={p.look} color={p.color} scale={1.8} material={m} castShadow={false} /></Live></group>; }
function Spins(p: P) { const a = useRef(0), s = useMemo(() => Array.from({ length: 9 }, (): Spot => ({ x: 0, z: 0 })), []); useFrame((_, dt) => { if (clock.playing) a.current += dt * (0.05 + 2.3 * p.level()); }); return <><mesh position-y={0.07} rotation-x={-Math.PI / 2}><ringGeometry args={[0.82, 1.16, 64]} />{solid('#e6dacd')}</mesh><One look={p.look} color={p.color} scale={1.05} position-y={FLOOR} /><Many {...p} level={() => 0.34 + 0.66 * p.level()} spots={s} size={0.36} move={(o, i) => { const t = a.current + (i / 9) * Math.PI * 2; o.position.set(Math.cos(t), FLOOR, Math.sin(t)); }} /></>; }
function Heats(p: P) { const r = useRef<THREE.Group>(null); useFrame(({ clock: c }) => { r.current!.children.forEach((m: any, i) => { m.material.opacity = Math.max(0, Math.min(1, p.level() * 4 - i)) * (0.3 - i * 0.055) * (0.92 + 0.08 * Math.sin(c.elapsedTime * 1.6 + i)); }); }); return <><One look={p.look} color={p.color} scale={1.35} position-y={FLOOR} /><group ref={r} position-y={0.75}>{[0.85, 1.1, 1.36, 1.64].map(s => <mesh key={s}><sphereGeometry args={[s, 32, 20]} /><meshBasicMaterial color="#5a55ff" transparent opacity={0} depthWrite={false} side={THREE.BackSide} /></mesh>)}</group></>; }
function Wall(p: P) { const ref = useRef<THREE.InstancedMesh>(null), o = useMemo(() => new THREE.Object3D(), []), R = 7, C = 7; useFrame(() => { const l = p.level() * R; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const a = (c + (r % 2) / 2 - (C - 1) / 2 - 0.25) * 0.27, on = Math.min(1, Math.max(0, l - r)); o.position.set(Math.sin(a) * 1.08, FLOOR + 0.11 + r * 0.225, Math.cos(a) * 1.08); o.rotation.y = a; o.scale.set(on > 0.02 ? 1 : 1e-4, Math.max(1e-4, on), 1); o.updateMatrix(); ref.current!.setMatrixAt(r * C + c, o.matrix); } ref.current!.instanceMatrix.needsUpdate = true; }); return <><One look={p.look} color={p.color} scale={1.45} position={[0, FLOOR, -0.25]} /><instancedMesh ref={ref} args={[undefined, undefined, R * C]} castShadow receiveShadow frustumCulled={false}><boxGeometry args={[0.27, 0.205, 0.17]} />{solid(p.color)}</instancedMesh></>; }
const HEAP: Spot[] = [[4, 0.52], [3, 0.52], [2, 0.52], [1, 0]].flatMap(([k, d], y) => Array.from({ length: k * k }, (_, i) => ({ x: ((i % k) - (k - 1) / 2) * d, z: (Math.floor(i / k) - (k - 1) / 2) * d * 0.9, y: y * 0.42 })));
/** A place on a map: it stays put, and what has reached it gathers around it. */
function Holds(p: P) { const s = useMemo(() => Array.from({ length: 22 }, (_, i): Spot => { const a = i * 2.39996 + 0.9, d = 0.82 + (i / 22) * 0.5; return { x: Math.cos(a) * d, z: Math.sin(a) * d * 0.95 + 0.1, turn: Math.sin(i * 5) * 0.3 }; }), []); return <><Live position-y={0.075} step={(g: THREE.Group) => { const k = Math.max(0.02, Math.sqrt(p.level())); g.scale.set(k, 1, k); }}><mesh rotation-x={-Math.PI / 2}><circleGeometry args={[1.28, 64]} />{solid('#7c86ff')}</mesh></Live><One look={p.look} color={p.color} scale={1.45} position={[0, FLOOR, -0.1]} /><Many look={p.stuff!} color="#2b24ff" level={p.level} spots={s} size={0.4} /></>; }
const SHOW: Record<string, (p: P) => any> = {
  holds: Holds,
  crowd: p => { const s = useMemo(() => spiral(24, 1.12, 0.25), []); return <Many {...p} spots={s} size={0.54} />; },
  pile: p => (['money', 'paper'].includes(kindOf(p.look)) ? <Pile {...p} /> : <Many {...p} spots={HEAP} size={0.52} />),
  grows: p => <Live position-y={FLOOR} step={(g: THREE.Group) => g.scale.setScalar(0.35 + 1.75 * p.level())}><One look={p.look} color={p.color} /></Live>,
  fills: p => <><Fill level={p.level} r={0.8} color={p.color} /><Glass r={0.86} /><Live step={(g: THREE.Group) => { g.position.y = FLOOR + p.level() * H - 0.04; }}><One look={p.look} color={p.color} scale={0.85} /></Live></>,
  floats_up: p => <Live step={(g: THREE.Group, t: number) => { g.position.y = FLOOR + 0.05 + p.level() * 0.5 + Math.sin(t * 0.9) * 0.02; }}><One look={p.look} color={p.color} scale={1.45} /></Live>,
  sinks: Sinks, topples: p => <Live position-y={FLOOR} step={(g: THREE.Group) => { const k = 1 - Math.min(1, p.level()); g.rotation.z = -1.42 * k * k * (3 - 2 * k); g.position.x = 0.55 - 0.9 * k; }}><group position-x={-0.55}><One look={p.look} color={p.color} scale={1.75} /></group></Live>,
  loses_colour: Fades, spreads: p => { const s = useMemo(() => spiral(34, 1.5, 0.3), []); return <><Live position-y={0.075} step={(g: THREE.Group) => { const k = Math.max(0.02, Math.sqrt(p.level())); g.scale.set(k, 1, k); }}><mesh rotation-x={-Math.PI / 2}><circleGeometry args={[1.68, 64]} />{solid(p.color, { transparent: true, opacity: 0.4 })}</mesh></Live><Many {...p} spots={s} size={0.46} /></>; },
  spins: Spins, heats: Heats, wall: Wall, dial: p => <Dial {...p} />,
};

/** A sudden event lands on what it hits. */
function Shock({ e, to, live }: any) { const g = useRef<THREE.Group>(null), r = useRef<THREE.Mesh>(null); const [shown, setShown] = useState(false); useFrame(() => { const t = (clock.k - e.at) / 0.09, on = Boolean(live && t > -0.55 && t < 1); g.current!.visible = on; if (on !== shown) setShown(on); if (!on) return; const fall = Math.min(1, Math.max(0, (t + 0.55) / 0.55)), out = Math.max(0, t); g.current!.children[0].position.y = 4.6 - 2.6 * fall * fall; g.current!.children[0].scale.setScalar(1.3 * (1 - Math.max(0, out - 0.7) / 0.3)); r.current!.scale.setScalar(0.2 + out * 1.7); (r.current!.material as THREE.MeshBasicMaterial).opacity = t > 0 ? 0.75 * (1 - out) : 0; }); return <group ref={g} position={to} visible={false}><group>{e.look && <One look={e.look} color="#2b24ff" />}</group>{shown && <Tag position={to[2] < -0.4 ? [0, 0, 1.75] : [0, 2.5, 0]} className="ctl hot" name={e.name} />}<mesh ref={r} position-y={0.12} rotation-x={-Math.PI / 2}><ringGeometry args={[1.2, 1.5, 64]} /><meshBasicMaterial color="#2b24ff" transparent opacity={0} depthWrite={false} /></mesh></group>; }
