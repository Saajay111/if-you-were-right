import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useApp } from '../store';
import { layer } from './bits';
import { Place } from './Place';
import { Choice } from './Choice';
import { Game } from './Game';
import { Network } from './Network';
import { Steps } from './Steps';
import { System } from './System';

const WORLD: Record<string, any> = { system: System, network: Network, game: Game, choice: Choice, steps: Steps };
const FRAME: Record<string, { r: number; look: number; apart: number }> = { system: { r: 6.6, look: 0.55, apart: 6.1 }, network: { r: 7.7, look: 0.9, apart: 7.6 }, game: { r: 6, look: 0.4, apart: 6.4 }, choice: { r: 5.6, look: 1.7, apart: 6 }, steps: { r: 7, look: 0.9, apart: 6.8 } };
/** Keeps the whole universe in view, and pulls back when it splits in two. */
function Rig({ engine, split }: { engine: string; split: boolean }) {
  const { camera, size, invalidate } = useThree(), f = FRAME[engine];
  useEffect(() => { camera.position.set(0, f.look + 11, 17); camera.lookAt(0, f.look, 0); invalidate(); }, [engine]);
  useFrame((_, dt) => { const c = camera as THREE.PerspectiveCamera, wide = split ? f.apart + f.r : f.r, half = Math.tan(((c.fov / 2) * Math.PI) / 180) * 20.2, want = Math.min((half * (size.width / size.height)) / (wide * 1.06 + 1.1), half / (f.r * 0.62)); c.zoom += (want - c.zoom) * Math.min(1, dt * 3.5); c.updateProjectionMatrix(); });
  return <OrbitControls makeDefault target={[0, f.look, 0]} enablePan={false} enableZoom={false} minPolarAngle={0.35} maxPolarAngle={1.42} minAzimuthAngle={-1.1} maxAzimuthAngle={1.1} />;
}
function Halves({ engine }: { engine: string }) {
  const u = useApp(s => s.u), run = useApp(s => s.run), ghost = useApp(s => s.ghost), a = useRef<THREE.Group>(null), b = useRef<THREE.Group>(null), W = WORLD[engine], d = FRAME[engine].apart;
  useFrame((_, dt) => { const k = Math.min(1, dt * 3); a.current!.position.x += ((ghost ? -d : 0) - a.current!.position.x) * k; if (b.current) b.current.position.x += (d - b.current.position.x) * k; });
  return <><group ref={a}><W u={u} run={run} peer={ghost?.run} /></group>{ghost && <group ref={b} key={ghost.n}><W u={ghost.u} run={ghost.run} peer={run} /></group>}</>;
}
export function Stage() {
  const engine = useApp(s => s.u.spec.engine), id = useApp(s => s.id), split = useApp(s => Boolean(s.ghost));
  return (
    <><div className="labels" ref={el => { if (el) layer.current = el; }} /><Canvas flat shadows="percentage" dpr={split ? [1, 1.5] : [1, 2]} camera={{ fov: 30, position: [0, 12, 17], near: 1, far: 80 }} gl={{ antialias: true, alpha: true }}>
      <ambientLight intensity={0.95} /><directionalLight position={[-5, 12, 7]} intensity={2.05} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.03}><orthographicCamera attach="shadow-camera" args={[-15, 15, 12, -12, 1, 40]} /></directionalLight>
      <Environment resolution={128} frames={1} environmentIntensity={0.3}><color attach="background" args={['#efecd9']} /><Lightformer intensity={3} position={[0, 8, 2]} rotation-x={Math.PI / 2} scale={[14, 8, 1]} /><Lightformer intensity={1.6} position={[-9, 3, 4]} rotation-y={1.1} scale={[4, 7, 1]} color="#f0c48e" /><Lightformer intensity={1.4} position={[9, 3, 4]} rotation-y={-1.1} scale={[4, 7, 1]} color="#e8c79a" /></Environment>
      <Rig engine={engine} split={split} /><Place key={`place${id}`} radius={FRAME[engine].r} /><Halves key={id} engine={engine} />
      <gridHelper args={[56, 56, '#b9a98a', '#d9d3b4']} position-y={-0.52} /><ContactShadows position-y={-0.5} opacity={0.32} scale={30} blur={2.4} far={5} color="#2a2318" />
    </Canvas></>
  );
}
