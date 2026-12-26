import { Environment, Lightformer } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';

/** Iffy in 3D: a small planet with a face, a ring and a question-mark curl. `motion` is written by whoever moves it. */
export type Motion = { vx: number; vy: number; lookX: number; lookY: number };
export type Mood = 'idle' | 'thinking' | 'working' | 'talking' | 'done' | 'resting' | string;
const INK = '#12130f';
function Body({ mood, motion }: { mood: Mood; motion: { current: Motion } }) {
  const all = useRef<THREE.Group>(null), ring = useRef<THREE.Mesh>(null), eyes = useRef<THREE.Group>(null), mouth = useRef<THREE.Mesh>(null), curl = useRef<THREE.Group>(null), dots = useRef<THREE.Group>(null), s = useRef({ blink: 2, spin: 0, hop: 0 });
  const path = useMemo(() => new THREE.CatmullRomCurve3([[0, 0.9, 0], [0, 1.12, 0], [0.2, 1.3, 0], [0.22, 1.52, 0], [0.02, 1.66, 0], [-0.17, 1.55, 0]].map(p => new THREE.Vector3(...(p as [number, number, number])))), []);
  useFrame(({ clock: c }, dt) => {
    const t = c.elapsedTime, g = all.current!, m = motion.current, k = Math.min(1, dt * 8), st = s.current, think = mood === 'thinking' || mood === 'working';
    st.spin += dt * (think ? 7 : 0.9); ring.current!.rotation.set(1.22 + Math.sin(t * 1.1) * 0.06, 0.32, st.spin); if (mood === 'done') st.hop += dt * 9; else st.hop = 0;
    g.position.y = -0.18 + Math.sin(t * 2.1) * 0.05 + Math.abs(Math.sin(st.hop)) * 0.35; const talk = mood === 'talking' ? Math.sin(t * 11) * 0.025 : 0; g.scale.set(1 - talk, 1 + talk, 1 - talk);
    g.rotation.z += (-m.vx * 0.022 - g.rotation.z) * k; g.rotation.y += (m.lookX * 0.55 + m.vx * 0.012 - g.rotation.y) * k; g.rotation.x += (m.lookY * 0.35 + m.vy * 0.012 - g.rotation.x) * k; curl.current!.rotation.z += (m.vx * 0.03 + Math.sin(t * 3) * 0.05 - curl.current!.rotation.z) * k;
    st.blink -= dt; if (st.blink < -0.12) st.blink = 1.6 + Math.random() * 3; const shut = mood === 'resting' ? 0.12 : mood === 'done' ? 0.45 : st.blink < 0 ? 0.08 : 1; eyes.current!.children.forEach(e => { e.scale.y += (shut - e.scale.y) * Math.min(1, dt * 26); }); eyes.current!.position.y = think ? 0.12 : 0;
    const open = mood === 'talking' ? 0.55 + 0.45 * Math.abs(Math.sin(t * 9) * Math.sin(t * 5.3)) : mood === 'done' ? 1 : 0.28; mouth.current!.scale.y += (open - mouth.current!.scale.y) * Math.min(1, dt * 18); dots.current!.visible = think; dots.current!.rotation.y = t * 3.4;
  });
  return (
    <group ref={all}>
      <mesh scale={[1, 0.95, 0.97]}><sphereGeometry args={[0.94, 48, 36]} /><meshPhysicalMaterial color="#d9853b" roughness={0.34} clearcoat={0.7} clearcoatRoughness={0.25} /></mesh>
      <mesh ref={ring}><torusGeometry args={[1.34, 0.085, 16, 90]} /><meshPhysicalMaterial color="#28485c" roughness={0.25} clearcoat={0.8} /></mesh>
      <mesh position={[0, 0, 0]} rotation={[1.22, 0.32, 0]}><torusGeometry args={[1.34, 0.02, 8, 90]} /><meshBasicMaterial color="#9fb0ff" transparent opacity={0.5} /></mesh>
      <group ref={eyes}>{[-0.28, 0.28].map(x => <group key={x} position={[x, 0.16, 0.84]} rotation={[-0.14, x * 0.95, 0]}><mesh scale={[1, 1.65, 0.55]}><sphereGeometry args={[0.115, 20, 16]} /><meshPhysicalMaterial color={INK} roughness={0.08} clearcoat={1} /></mesh><mesh position={[0.035, 0.08, 0.06]}><sphereGeometry args={[0.034, 10, 8]} /><meshBasicMaterial color="#fff" /></mesh></group>)}</group>
      <mesh ref={mouth} position={[0, -0.2, 0.87]} rotation={[0.2, 0, Math.PI]}><circleGeometry args={[0.14, 24, 0, Math.PI]} /><meshBasicMaterial color={INK} side={THREE.DoubleSide} /></mesh>
      {[-0.52, 0.52].map(x => <mesh key={x} position={[x, -0.08, 0.77]} rotation={[0, x * 1.1, 0]} scale={[1, 0.65, 0.3]}><sphereGeometry args={[0.1, 14, 10]} /><meshBasicMaterial color="#a8321a" transparent opacity={0.45} /></mesh>)}
      <group ref={curl}><mesh><tubeGeometry args={[path, 40, 0.065, 12]} /><meshStandardMaterial color={INK} roughness={0.4} /></mesh><mesh position={[-0.17, 1.55, 0]}><sphereGeometry args={[0.13, 18, 14]} /><meshPhysicalMaterial color="#a8321a" clearcoat={0.8} roughness={0.3} /></mesh></group>
      <group ref={dots} position-y={0.95} visible={false}>{[0, 1, 2].map(i => <mesh key={i} position={[Math.cos(i * 2.09) * 0.62, 0.18, Math.sin(i * 2.09) * 0.62]}><sphereGeometry args={[0.085, 14, 10]} /><meshBasicMaterial color={['#28485c', '#a8321a', INK][i]} /></mesh>)}</group>
    </group>
  );
}
export function Iffy3D({ mood, motion }: { mood: Mood; motion: { current: Motion } }) {
  return <Canvas flat dpr={[1, 2]} camera={{ fov: 28, position: [0, 0.35, 8.1] }} gl={{ alpha: true, antialias: true }} style={{ pointerEvents: 'none' }}><ambientLight intensity={1.35} /><directionalLight position={[-3, 5, 5]} intensity={1.75} /><Environment resolution={64} frames={1} environmentIntensity={0.35}><color attach="background" args={['#ffe6f2']} /><Lightformer intensity={4} position={[-2, 4, 4]} scale={[4, 2, 1]} /><Lightformer intensity={2} position={[4, 0, 3]} rotation-y={-1} scale={[2, 5, 1]} color="#e8c79a" /></Environment><Body mood={mood} motion={motion} /></Canvas>;
}
