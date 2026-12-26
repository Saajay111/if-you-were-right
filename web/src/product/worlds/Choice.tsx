import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { nice } from '@core/util.js';
import { PALETTE } from '../store';
import { One, point, solid, Tag } from './bits';

const Y = 1.9, S = 0.34;
/** Reasons for an option stack up, reasons against hang down. Block size is how good or bad it is, times how much you care. */
export function Choice({ u, run }: { u: any; run: any }) {
  const { spec } = u, n = spec.entities.length, total = spec.concerns.reduce((s: number, c: any) => s + run.values[c.care], 0) || 1, gap = Math.min(4.2, 11 / n);
  return (
    <group>
      <mesh position-y={Y} receiveShadow castShadow><boxGeometry args={[n * gap + 0.6, 0.06, 1.7]} />{solid('#12130f')}</mesh>
      {spec.entities.map((e: any, i: number) => { let up = Y + 0.03, down = Y - 0.03; const win = run.winner === e.id, score = run.entities[e.id][0], x = (i - (n - 1) / 2) * gap; return (
        <group key={e.id} position-x={x} {...point(`entity:${e.id}`)}>
          {spec.concerns.map((c: any, j: number) => { const v = (run.parts[e.id][c.id] * run.values[c.care]) / total, h = Math.abs(v) * S, y = v >= 0 ? (up += h) - h / 2 : (down -= h) + h / 2; return <Slab key={c.id} y={y} h={h} color={PALETTE[j % 5]} part={`concern:${c.id}`} />; })}
          <group position={[0, up + 0.12, 0]}><One look={e.look} color={win ? '#d9853b' : '#5d5a47'} scale={win ? 1.35 : 0.95} /></group>
          <Tag part={`entity:${e.id}`} name={e.name} live={() => `${score > 0 ? '+' : ''}${nice(score)}${win ? ', your priorities lead here' : ''}`} color={win ? '#d9853b' : '#12130f'} position={[0, up + (win ? 1.95 : 1.5), 0]} />
        </group>); })}
    </group>
  );
}
function Slab({ y, h, color, part }: any) { const r = useRef<THREE.Mesh>(null); useFrame((_, dt) => { const k = Math.min(1, dt * 9), m = r.current!; m.scale.y += (Math.max(0.001, h) - m.scale.y) * k; m.position.y += (y - m.position.y) * k; }); return <mesh ref={r} castShadow position-y={y} {...point(part)}><boxGeometry args={[1.35, 1, 1.2]} />{solid(color)}</mesh>; }
