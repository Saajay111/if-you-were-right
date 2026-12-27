import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { cast } from '@core/scene.js';
import { nice } from '@core/util.js';
import { at, One, point, solid, Tag, Vignette } from './bits';
import { matte } from './models';
import { useThing } from './things';

const RED = '#2b24ff', BLUE = '#1a1f3d', D = 2.5;
/** Every pair of choices is a square with two bars: red for the first side, blue for the second. The crowd at each edge shows what people pick. */
export function Game({ u, run, model }: { u: any; run: any; model?: any }) {
  const { spec } = u, n = spec.options.length, o = (n - 1) / 2, vals = run.table.flatMap((t: any) => [t.first, t.second]), lo = Math.min(0, ...vals), hi = Math.max(...vals, lo + 1e-9), { beside } = useMemo(() => cast((model ?? u).spec), [u, model]), [A, B] = spec.entities, tall = (v: number) => ((v - lo) / (hi - lo)) * 2.3 + 0.06;
  return (
    <group>
      {run.table.map((t: any) => { const i = spec.options.findIndex((x: any) => x.id === t.first_picks), j = spec.options.findIndex((x: any) => x.id === t.second_picks), id = `cell:${t.first_picks}_${t.second_picks}`; return (
        <group key={id} position={[(j - o) * D, 0, (i - o) * D]} {...point(id)}>
          <mesh receiveShadow position-y={0.04}><boxGeometry args={[D - 0.18, 0.08, D - 0.18]} />{solid(t.stable ? '#d5d9ff' : '#ffffff')}</mesh>
          <Bar x={-0.42} h={tall(t.first)} color={RED} /><Bar x={0.42} h={tall(t.second)} color={BLUE} />
          {[[t.first_picks, -0.42, RED], [t.second_picks, 0.42, BLUE]].map(([pick, x, c]: any) => { const look = spec.options.find((q: any) => q.id === pick)?.look; return look && <group key={x} position={[x, 0.08, -0.72]}><One look={look} color={c} scale={0.6} /></group>; })}
          <Tag part={id} position={[0, 0.25, D / 2 - 0.32]} className="pair"><span className="num"><em style={{ color: RED }}>{nice(t.first)}</em> <em style={{ color: BLUE }}>{nice(t.second)}</em></span>{t.stable && <small>Stable</small>}{t.best_together && !t.stable && <small>Best together</small>}</Tag>
        </group>); })}
      <Side spec={spec} run={run} k={0} n={n} /><Side spec={spec} run={run} k={1} n={n} />
      <Tag part={`entity:${spec.entities[0].id}`} name={`${spec.entities[0].name}: rows`} color={RED} position={[-(o + 1) * D - 0.7, 2.2, -(o + 0.95) * D]} /><Vignette look={A.look} beside={beside[A.id]} color={RED} position={[-(o + 1) * D - 0.7, 0, -(o + 0.95) * D]} {...point(`entity:${A.id}`)} /><Vignette look={B.look} beside={beside[B.id]} color={BLUE} position={[(o + 1) * D + 0.7, 0, (o - 0.1) * D]} {...point(`entity:${B.id}`)} /><Tag part={`entity:${spec.entities[1].id}`} name={`${spec.entities[1].name}: columns`} color={BLUE} position={[(o + 1) * D + 0.7, 0, (o - 0.1) * D + 1.75]} />
      {spec.options.map((x: any, i: number) => <group key={x.id}><Tag name={x.name} live={() => `${nice(at(run.entities[`${spec.entities[0].id}.${x.id}`]))}%`} color={RED} position={[-(o + 1) * D - 0.35, 0.95, (i - o) * D]} /><Tag name={x.name} live={() => `${nice(at(run.entities[`${spec.entities[1].id}.${x.id}`]))}%`} color={BLUE} position={[(i - o) * D, 0.05, (o + 1.36) * D]} /></group>)}
    </group>
  );
}
function Bar({ x, h, color }: any) { const r = useRef<THREE.Mesh>(null); useFrame((_, dt) => { const m = r.current!; m.scale.y += (h - m.scale.y) * Math.min(1, dt * 9); m.position.y = 0.08 + m.scale.y / 2; }); return <mesh ref={r} position-x={x} castShadow><boxGeometry args={[0.55, 1, 0.55]} />{solid(color)}</mesh>; }
function Side({ spec, run, k, n }: any) {
  const N = 30, ref = useRef<THREE.InstancedMesh>(null), o = useMemo(() => new THREE.Object3D(), []), who = useMemo(() => Array.from({ length: N }, () => new THREE.Vector3(0, 0, 0)), []), mid = (n - 1) / 2;
  useFrame((_, dt) => { const s = spec.options.map((x: any) => at(run.entities[`${spec.entities[k].id}.${x.id}`]) / 100), seen = spec.options.map(() => 0); for (let i = 0; i < N; i++) { let g = 0, sum = s[0]; while ((i + 0.5) / N > sum && g < n - 1) sum += s[++g]; const q = seen[g]++, a = ((q % 6) - 2.5) * 0.36, b = Math.floor(q / 6) * 0.36, row = (g - mid) * D, edge = (mid + 0.62) * D + b, w = who[i], tx = k ? row + a : -edge, tz = k ? edge : row + a; w.x += (tx - w.x) * Math.min(1, dt * 3.2); w.z += (tz - w.z) * Math.min(1, dt * 3.2); o.position.set(w.x, 0, w.z); o.rotation.y = 0; o.scale.setScalar(0.42); o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix); } ref.current!.instanceMatrix.needsUpdate = true; });
  return <instancedMesh ref={ref} args={[undefined, undefined, N]} geometry={useThing(spec.entities[k].look, k ? BLUE : RED, true)} material={matte} castShadow frustumCulled={false} {...point(`entity:${spec.entities[k].id}`)} />;
}
