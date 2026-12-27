import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { cast } from '@core/scene.js';
import { nice } from '@core/util.js';
import { PALETTE } from '../store';
import { One, point, solid, Tag, Vignette } from './bits';

const Y = 1.9, S = 0.34, Z = -1.5;
/** Reasons for an option stack up, reasons against hang down. Block size is how good or bad it is, times how much you care. */
export function Choice({ u, run, model }: { u: any; run: any; model?: any }) {
  const { spec } = u, n = spec.entities.length, total = spec.concerns.reduce((s: number, c: any) => s + run.values[c.care], 0) || 1, gap = Math.min(5, 12 / n), { beside, concerns } = useMemo(() => cast((model ?? u).spec), [u, model]), named = n * spec.concerns.length < 9, small = Math.min(1, gap / 3.6);
  return (
    <group>
      <mesh position={[0, Y, Z]} receiveShadow castShadow><boxGeometry args={[n * gap + 0.6, 0.06, 1.7]} />{solid('#8c8078')}</mesh>
      {spec.entities.map((e: any, i: number) => { let up = Y + 0.03, down = Y - 0.03; const win = run.winner === e.id, score = run.entities[e.id][0], x = (i - (n - 1) / 2) * gap; return (
        <group key={e.id} position-x={x} {...point(`entity:${e.id}`)}>
          <Vignette look={e.look} beside={beside[e.id]} color={win ? '#2b24ff' : '#5b5f75'} size={1.7} scale={small * 1.15} position-z={1.7} /><group position-z={Z}>
          {spec.concerns.map((c: any, j: number) => { const v = (run.parts[e.id][c.id] * run.values[c.care]) / total, h = Math.abs(v) * S, y = v >= 0 ? (up += h) - h / 2 : (down -= h) + h / 2; return <Slab key={c.id} y={y} h={h} color={PALETTE[j % 5]} part={`concern:${c.id}`} look={concerns[c.id]} name={named ? c.name : null} way={v} of={`entity:${e.id}`} />; })}</group>
          <Tag part={`entity:${e.id}`} name={e.name} live={() => `${score > 0 ? '+' : ''}${nice(score)}${win ? ', your priorities lead here' : ''}`} color={win ? '#7c86ff' : '#0b0d17'} position={[0, 0, 3.55]} />
        </group>); })}
    </group>
  );
}
function Slab({ y, h, color, part, look, name, way, of }: any) { const r = useRef<THREE.Mesh>(null), g = useRef<THREE.Group>(null); useFrame((_, dt) => { const k = Math.min(1, dt * 9), m = r.current!; m.scale.y += (Math.max(0.001, h) - m.scale.y) * k; m.position.y += (y - m.position.y) * k; g.current!.position.y = m.position.y; }); return <><mesh ref={r} castShadow position-y={y} {...point(part)}><boxGeometry args={[1.35, 1, 1.2]} />{solid(color)}</mesh><group ref={g} visible={h > 0.12}>{look && <One look={look} color="#fffaf5" scale={Math.min(0.8, 0.3 + h * 0.5)} position={[-1.15, -Math.min(0.4, 0.15 + h * 0.25), 0.2]} />}{name && h > 0.12 && <Tag position={[1.75, 0, 0.6]} of={of} className="why"><b>{way > 0 ? '+' : '−'} {name}</b></Tag>}</group></>; }
