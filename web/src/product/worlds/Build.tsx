import { useFrame } from '@react-three/fiber';
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { actors, compose } from '@core/build.js';
import { say } from '@core/story.js';
import { nice } from '@core/util.js';
import { amount, PALETTE, useApp, useFocus } from '../store';
import { at, Cargo, Flow, One, point, solid, Tag } from './bits';
import { BODY } from './Bodies';
import { Shock, SHOW } from './Hows';
import { FLOOR, H } from './Shows';
import { Main } from './things';

const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches, TURNS = new Set(['wheel', 'turntable', 'orbit', 'clock']), UPRIGHT = new Set(['wheel', 'web', 'tower', 'rooms', 'tree', 'funnel', 'layers', 'balance']), TALL = new Set(['topples', 'fills', 'dial']);
/** What a part shows right now: a level from 0 to 1, and words for it. */
function useGauges(u: any, run: any, peer: any) {
  return useMemo(() => {
    const { spec } = u, E = run.entities as Record<string, number[]>, all = Math.max(1e-9, ...Object.values(E).flat()), top = (a: number[], b?: number[]) => { const x = Math.max(1e-9, ...a), y = b ? Math.max(1e-9, ...b) : x; return Math.max(Math.min(x, y * 3), Math.min(y, x * 3)); }, out: Record<string, { level: () => number; text?: () => string }> = {};
    for (const a of actors(spec)) {
      if (spec.engine === 'system') { const e = spec.entities.find((x: any) => x.id === a.id), s = E[a.id], t = e.unit === '%' && Math.max(...s) <= 100 ? 100 : top(s, peer?.entities[a.id]); out[a.id] = { level: () => Math.max(0, at(s)) / t, text: () => amount(at(s), e.unit) }; }
      else if (spec.engine === 'network') out[a.id] = { level: () => Math.max(0, at(E[a.id])) / all, text: () => amount(at(E[a.id]), spec.unit) };
      else if (spec.engine === 'machine') { const s = E[a.id], usual = 14; out[a.id] = { level: () => Math.min(1, at(s) / Math.max(usual * 2, 1)), text: () => (run.gone.includes(a.id) ? 'taken away' : at(s) > usual * 1.6 ? `${nice(Math.round(at(s)))} waiting` : '') }; }
      else if (spec.engine === 'choice') out[a.id] = a.part.startsWith('concern') ? { level: () => run.values[spec.concerns.find((c: any) => `c_${c.id}` === a.id).care] / 10 } : { level: () => (E[a.id][0] + 10) / 20, text: () => `score ${Math.round(E[a.id][0] * 10) / 10}` };
      else { const c = spec.payoffs.find((p: any) => a.id === `x_${p.first_picks}_${p.second_picks}`), [A, B] = spec.entities; if (c) { const t = run.table.find((x: any) => x.first_picks === c.first_picks && x.second_picks === c.second_picks), f = () => (at(E[`${A.id}.${c.first_picks}`]) * at(E[`${B.id}.${c.second_picks}`])) / 1e4; out[a.id] = { level: f, text: () => `${nice(t.first)} and ${nice(t.second)}` }; } else { const m = run.meters[a.id === A.id ? 'first_payoff' : 'second_payoff']; out[a.id] = { level: () => 1, text: () => `gets ${Math.round(at(m) * 10) / 10}` }; } }
    }
    return out;
  }, [u, run, peer]);
}
/** The slider that just moved. It lights up what it acts on for a moment. */
function useLatest(values: Record<string, number>) { const was = useRef(values), [hot, setHot] = useState<string | null>(null); useEffect(() => { const id = Object.keys(values).find(k => values[k] !== was.current[k]); was.current = values; if (id) setHot(id); }, [values]); useEffect(() => { if (!hot) return; const t = setTimeout(() => setHot(null), 2600); return () => clearTimeout(t); }, [hot, values]); return hot; }
const Born = createContext(0);
/** Things rise into place one after another, as if Iffy were putting them there. */
function Rise({ wait, children, ...rest }: any) { const g = useRef<THREE.Group>(null), born = useRef(CALM ? -99 : 0), start = useContext(Born); useFrame(({ clock: c }) => { if (!g.current) return; born.current ||= c.elapsedTime; const k = Math.min(1, Math.max(0, (c.elapsedTime - born.current - start - wait) / 0.55)), e = 1 - (1 - k) ** 3; g.current.scale.setScalar(Math.max(1e-4, e + 0.09 * Math.sin(e * Math.PI))); }); return <group ref={g} scale={1e-4} {...rest}>{children}</group>; }

/** What Iffy built for this question. core/build.js says what stands where; this draws it and brings it to life. */
export function Build({ u, run, peer, model }: { u: any; run: any; peer?: any; model?: any }) {
  const { spec } = u, plan = useMemo(() => compose(u, u.run(), model ? compose(model, model.run()) : null), [u, model]), list = useMemo(() => actors(spec), [spec]), gauges = useGauges(u, run, peer), hot = useLatest(run.values), wait = plan.structures.length * 0.25;
  const latest = spec.parameters.find((x: any) => x.id === hot), rate = useMemo(() => { const flow = spec.engine === 'network' || spec.engine === 'machine', most = flow ? Math.max(1e-9, ...Object.values(run.links as Record<string, number[]>).flat()) : 1; return (r: any) => (flow ? () => { const f = at(run.links[r.id]); return f <= most * 1e-4 ? 0 : 0.2 + 0.8 * Math.sqrt(f / most); } : () => 0.25 + 0.75 * Math.min(1, gauges[r.from].level())); }, [run, gauges, spec]);
  const home = (i: string) => plan.seats[i].on, inside = plan.roads.filter((r: any) => home(r.from) === home(r.to)), across = plan.roads.filter((r: any) => home(r.from) !== home(r.to));
  return <group>
    {plan.structures.map((s: any, k: number) => <Structure key={k} s={s} n={k} plan={plan} spec={spec} actors={list} gauges={gauges} hot={latest} rate={rate} roads={inside.filter((r: any) => home(r.from) === k)} index={(i: string) => wait + 0.13 * list.findIndex(a => a.id === i)} />)}
    {across.map((r: any) => <Road key={r.id} r={r} spec={spec} rate={rate(r)} ends={[port(plan, r.from, r.to), port(plan, r.to, r.from)]} lift={0.34} size={0.34} />)}
    {plan.props.map((p: any, i: number) => <Rise key={i} wait={wait + 0.6 + i * 0.08} position={p.at}><Prop p={p} /></Rise>)}
    {plan.events.map((e: any) => { const q = plan.seats[e.entity], s = plan.structures[q.on]; return <Shock key={e.id} e={e} position={[s.at[0] + q.at[0] * s.size, q.at[1] * s.size, s.at[2] + q.at[2] * s.size]} live={run.marks?.some((m: any) => m.event === e.id)} />; })}
  </group>;
}
/** Where a road leaves a structure. On something that turns it starts at the side, since the parts keep moving. */
function port(plan: any, i: string, other: string) {
  const q = plan.seats[i], s = plan.structures[q.on], o = plan.structures[plan.seats[other].on], way = Math.sign(o.at[0] - s.at[0]) || 1; if (TURNS.has(s.kind) && !q.centre) return new THREE.Vector3(s.at[0] + way * s.w * 0.92, (s.body.y ?? 0.5) * s.size, s.at[2] + 0.2);
  return new THREE.Vector3(s.at[0] + q.at[0] * s.size + way * 1.1 * q.s * s.size, (q.at[1] + 0.75 * q.s) * s.size, s.at[2] + q.at[2] * s.size + 0.15);
}
function Structure({ s, n, plan, spec, actors: list, gauges, hot, rate, roads, index }: any) {
  const seats = useMemo(() => [...(s.centre ? [s.centre] : []), ...s.order].map((i: string) => ({ id: i, ...plan.seats[i] })), [plan, s]), angle = useRef(0), tilt = useRef(0), focus = useFocus(), Body = BODY[s.kind], turns = TURNS.has(s.kind), rim = s.order.length;
  // While Iffy explains a part, the structure turns to bring that part to the front and holds it there.
  const wanted = useMemo(() => { if (!focus || !turns) return null; const i = s.order.findIndex((id: string) => list.find((a: any) => a.id === id).part === focus[0]); if (i < 0) return null; const q = plan.seats[s.order[i]]; return s.kind === 'wheel' ? Math.PI * 0.5 - Math.atan2(q.at[1] - s.body.y, q.at[0]) : s.kind === 'clock' ? Math.atan2(q.at[2], q.at[0]) + Math.PI / 2 : Math.PI / 2 - Math.atan2(q.at[2], q.at[0]); }, [focus, s, plan]);
  const pace = useMemo(() => () => seats.reduce((a: number, q: any) => a + gauges[q.id].level(), 0) / seats.length, [seats, gauges]);
  useFrame((_, dt) => {
    if (turns && wanted !== null) { const full = Math.PI * 2, d = ((((wanted - angle.current) % full) + full * 1.5) % full) - Math.PI; angle.current += d * Math.min(1, dt * 3.2); } else if (turns && !focus && !CALM) angle.current -= dt * (s.kind === 'clock' ? -0.35 : 0.05 + 0.07 * pace());
    if (s.kind === 'balance') { const side = (k: number) => seats.filter((q: any) => Math.sign(q.at[0]) === k).reduce((a: number, q: any, _: number, l: any[]) => a + gauges[q.id].level() / l.length, 0), l = side(-1), r = side(1); tilt.current += (Math.max(-0.8, Math.min(0.8, ((r - l) / Math.max(0.15, r + l)) * 2.2)) - tilt.current) * Math.min(1, dt * 3); }
  });
  const flat = s.kind === 'turntable' || s.kind === 'orbit', frame = useRef<THREE.Group>(null); useFrame(() => { if (!frame.current) return; if (s.kind === 'wheel') frame.current.rotation.z = angle.current; else if (flat) frame.current.rotation.y = -angle.current; });
  const y0 = s.kind === 'wheel' ? s.body.y : 0;
  return <group position={s.at} scale={s.size}>
    <Rise wait={n * 0.25}><group userData={{ part: `structure:${n}` }}><Body s={s} seats={seats} angle={angle} tilt={tilt} pace={pace} /></group></Rise>
    {seats.map((q: any) => { const a = list.find((x: any) => x.id === q.id), i = spec.entities.findIndex((e: any) => e.id === q.id); return <Seat key={q.id} q={q} a={a} piece={plan.pieces[q.id]} s={s} gauge={gauges[q.id]} color={PALETTE[(i < 0 ? 2 : i) % PALETTE.length]} stuff={plan.stuff} angle={turns && s.kind !== 'clock' && !q.centre ? angle : null} tilt={s.kind === 'balance' ? tilt : null} wait={index(q.id)} hot={hot && touches(spec, q.id, hot.id) ? hot : null} crowded={rim > 7} />; })}
    <group position-y={y0} ref={frame}>{roads.map((r: any) => { const a = plan.seats[r.from], b = plan.seats[r.to]; return <Road key={r.id} r={r} spec={spec} rate={rate(r)} ends={edge(a, b, y0)} lift={UPRIGHT.has(s.kind) ? 0.06 : 0.24} out={UPRIGHT.has(s.kind) ? 0.5 : 0} size={0.36 * Math.max(a.s, b.s) / 0.6} />; })}</group>
  </group>;
}
const touches = (spec: any, part: string, slider: string) => { const e = spec.entities.find((x: any) => x.id === part), r = new RegExp(`\\b${slider}\\b`); return e ? r.test(`${e.rule ?? ''} ${e.start ?? ''} ${e.power ?? ''} ${part === spec.enter ? spec.arrive : ''}`) : spec.concerns?.some((c: any) => c.care === slider && `c_${c.id}` === part); };
/** From the side of one part to the side of the next, at the height of what stands there. */
function edge(a: any, b: any, y0: number) { const v = (q: any) => new THREE.Vector3(q.at[0], q.at[1] - y0 + 0.62 * q.s, q.at[2] + 0.15), p = v(a), q = v(b), d = q.clone().sub(p), l = d.length(); d.normalize(); return [p.addScaledVector(d, Math.min(l * 0.36, 1.12 * a.s)), q.addScaledVector(d, -Math.min(l * 0.38, 1.2 * b.s))]; }

function Seat({ q, a, piece, s, gauge, color, stuff, angle, tilt, wait, hot, crowded }: any) {
  const g = useRef<THREE.Group>(null), now = useRef(0), bar = useRef<HTMLElement>(null), ring = useRef<THREE.Mesh>(null), level = () => now.current, Show = SHOW[piece.how] ?? SHOW.grows, base = useMemo(() => (s.kind === 'wheel' ? Math.atan2(q.at[1] - s.body.y, q.at[0]) : Math.atan2(q.at[2], q.at[0])), [q, s]), gone = useApp(x => x.off.includes(a.id)), set = useApp(x => x.set), text = gauge.text, turning = TURNS.has(s.kind);
  useFrame(({ clock: c }, dt) => {
    const want = Math.min(1.04, gauge.level()); now.current += (want - now.current) * Math.min(1, dt * 8); if (bar.current) bar.current.style.width = `${Math.min(100, want * 100).toFixed(1)}%`;
    if (angle) { const t = base + angle.current, { R, y } = s.body; if (s.kind === 'wheel') g.current!.position.set(Math.cos(t) * R, y + Math.sin(t) * R, q.at[2]); else g.current!.position.set(Math.cos(t) * R, q.at[1] + (s.kind === 'orbit' && !CALM ? Math.sin(c.elapsedTime * 0.8 + base * 3) * 0.05 : 0), Math.sin(t) * R); } else if (tilt) g.current!.position.y = q.at[1] - Math.sign(q.at[0]) * tilt.current; else if (s.kind === 'tank' && !CALM) g.current!.position.y = q.at[1] + Math.sin(c.elapsedTime * 0.7 + q.at[0]) * 0.07;
    const m = ring.current!.material as THREE.MeshBasicMaterial; m.opacity += ((hot ? 0.6 + 0.25 * Math.sin(c.elapsedTime * 4) : 0) - m.opacity) * 0.12;
  });
  useEffect(() => () => { document.body.style.cursor = ''; }, []); // a part can vanish while the pointer is on it
  const ask = (e: any) => { if (e.delta > 5) return; e.stopPropagation(); const n = e.nativeEvent; useApp.getState().hush(); set({ ask: { part: a.part, x: n.clientX, y: n.clientY } }); };
  return <group ref={g} position={q.at} {...point(a.part)} onClick={ask} onPointerOver={() => { document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = ''; }}>
    <Rise wait={wait}><group scale={q.s}>
      <mesh receiveShadow castShadow position-y={0.03}><cylinderGeometry args={[1.3, 1.22, 0.1, 56]} />{solid('#fff7ef')}</mesh><mesh position-y={0.075} rotation-x={Math.PI / 2}><torusGeometry args={[1.3, 0.035, 8, 72]} />{solid(color)}</mesh><mesh ref={ring} position-y={0.05} rotation-x={-Math.PI / 2}><ringGeometry args={[1.34, 1.66, 64]} /><meshBasicMaterial color="#2b24ff" transparent opacity={0} depthWrite={false} /></mesh>
      <Main value={true}><group visible={!gone} position-z={TALL.has(piece.how) && piece.how !== 'fills' ? 0.3 : 0}><Show look={a.look} color={color} level={level} stuff={stuff} /></group></Main>
    </group></Rise>
    <Tag part={a.part} name={a.name} live={text} color={color} className={crowded ? 'slim' : ''} position={q.centre && turning ? [0, 2 * q.s, 0] : s.body.side ? [s.body.side, 0.55, 0] : [0, -0.12, 1.3 * q.s + 0.12]} onClick={(e: any) => { useApp.getState().hush(); set({ ask: { part: a.part, x: e.clientX, y: e.clientY } }); }}>{a.part.startsWith('entity') && text && s && useBar(a) && <s className="meter"><u ref={bar as any} style={{ background: color }} /></s>}</Tag>
    {hot && <Tag of={a.part} name={hot.name} className="ctl hot" position={[0, (TALL.has(piece.how) ? H + 0.5 : 2.1) * q.s, 0]} />}
  </group>;
}
const useBar = (_: any) => { const e = useApp.getState().u.spec.engine; return e === 'system' || e === 'network'; };

/** A dotted arc from one part to the next, with the real thing that travels along it. */
function Road({ r, spec, ends, rate, lift, out = 0, size }: any) {
  const part = `link:${r.id}`, focus = useFocus(), lit = Boolean(focus?.includes(part)), cut = useApp(s => s.cut.includes(r.id)), toggle = useApp(s => s.toggle), split = useApp(s => Boolean(s.ghost)), linked = spec.engine === 'network' || spec.engine === 'machine', color = cut ? '#b9ada2' : lit || r.way > 0 ? '#2b24ff' : '#0b0d17', name = (i: string) => spec.entities.find((e: any) => e.id === i).name, [over, setOver] = useState(false);
  const curve = useMemo(() => { const [a, b] = ends as THREE.Vector3[], l = a.distanceTo(b), m = a.clone().add(b).multiplyScalar(0.5); m.y += l * lift * 2 + 0.12 + (r.back ? l * 0.12 : 0); m.z += (out + (r.back ? 0.35 : 0)) * (0.5 + l * 0.12); return new THREE.QuadraticBezierCurve3(a, m, b); }, [ends[0].x, ends[0].y, ends[0].z, ends[1].x, ends[1].y, ends[1].z, lift, out, r.back]);
  const n = Math.max(4, Math.round(curve.getLength() / 0.17)), tip = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), curve.getTangent(1).normalize()), [curve]), end = curve.getPoint(1), mid = curve.getPoint(0.5); if (!r.main && !lit) return null;
  return <group {...(linked ? point(part) : { userData: { part } })} onPointerOver={linked ? () => setOver(true) : undefined} onPointerOut={linked ? () => setOver(false) : undefined}>
    <Dots curve={curve} n={n} color={color} r={(lit ? 0.042 : 0.028) * (size / 0.36)} faint={cut} /><mesh position={end} quaternion={tip}><coneGeometry args={[0.1 * (size / 0.36), 0.22 * (size / 0.36), 16]} />{solid(color)}</mesh>
    {linked && <mesh visible={false}><tubeGeometry args={[curve, 16, 0.16, 6]} /></mesh>}
    {!cut && (r.carries ? <Cargo look={r.carries} curve={curve} color="#2b24ff" rate={lit ? () => 1 : rate} n={Math.max(1, Math.min(3, Math.round(curve.getLength() / 1.6)))} size={(lit ? 1.25 : 1) * size} /> : <Flow curve={curve} color={color} rate={rate} n={4} size={0.07} />)}
    {linked && !split ? <Tag of={part} position={[mid.x, mid.y, mid.z]} className={over || cut || lit ? '' : 'faint'}><button className={`snip ${cut ? 'dead' : ''}`} data-part={part} onClick={() => toggle('cut', r.id)} onPointerEnter={() => setOver(true)} onPointerLeave={() => setOver(false)} aria-label={`${cut ? 'Join' : 'Cut'} ${name(r.from)} to ${name(r.to)}`} aria-pressed={cut}>{cut ? <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg> : <svg viewBox="0 0 24 24"><circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="M8.5 8L20 18M8.5 16L20 6" /></svg>}</button></Tag> : !linked && lit && <Tag of={part} position={[mid.x, mid.y + 0.2, mid.z]} className="does" color={color}>{r.way > 0 ? 'raises' : 'lowers'}</Tag>}
  </group>;
}
function Dots({ curve, n, color, r, faint }: any) { const ref = useRef<THREE.InstancedMesh>(null); useEffect(() => { const o = new THREE.Object3D(); for (let i = 0; i < n; i++) { o.position.copy(curve.getPoint(i / n)); o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix); } ref.current!.instanceMatrix.needsUpdate = true; }, [curve, n, r]); return <instancedMesh key={n} ref={ref} args={[undefined, undefined, n]} frustumCulled={false}><sphereGeometry args={[r, 10, 8]} /><meshBasicMaterial color={color} transparent={faint} opacity={faint ? 0.4 : 1} /></instancedMesh>; }
/** What stands around the model: one thing, or many of it in a row, a ring, a stack or a heap. */
function Prop({ p }: any) {
  const spots = useMemo(() => Array.from({ length: p.many }, (_, i): [number, number, number, number] => { const z = p.size; if (p.arranged === 'row') return [(i - (p.many - 1) / 2) * z * 0.8, 0, 0, 0]; if (p.arranged === 'ring') { const a = (i / p.many) * Math.PI * 2; return [Math.cos(a) * z * 1.05, 0, Math.sin(a) * z * 0.8, 0]; } if (p.arranged === 'stack') return [((i * 7) % 3 - 1) * 0.03, i * z * 0.24, 0, ((i * 5) % 3 - 1) * 0.12]; if (p.arranged === 'heap') { const a = i * 2.4, d = z * 0.42 * Math.sqrt(i); return [Math.cos(a) * d, 0, Math.sin(a) * d * 0.8, Math.sin(i * 7) * 0.4]; } return [0, 0, 0, 0]; }), [p]);
  return <group userData={{ part: 'scenery' }}>{spots.map(([x, y, z, t], i) => (p.arranged === 'stack' ? <One key={i} look={p.look} color="#8c8078" scale={p.size * 0.8} position={[x, y + 0.13, z]} rotation={[-Math.PI / 2, 0, t]} /> : <One key={i} look={p.look} color="#8c8078" scale={p.size * (p.many > 1 ? 0.75 : 1)} position={[x, y, z]} rotation-y={t} />))}</group>;
}
/** How much room the model needs, so the camera and the walls can fit around it. */
export const reach = (u: any) => { const { bounds } = compose(u, u.run()); return bounds; };
export { FLOOR, say };
