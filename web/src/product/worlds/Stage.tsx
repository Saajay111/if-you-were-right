import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useApp, useFocus } from '../store';
import { layer } from './bits';
import { Build, reach } from './Build';
import { Room } from './Room';
import { Steps } from './Steps';

type Size = { W: number; top: number; front: number; back: number };
const STEPS: Size = { W: 6.6, top: 3.4, front: 3.6, back: -3.2 }, FAR = 24;
const partOf = (o: THREE.Object3D) => o.userData.part as string | undefined;
/** Keeps the whole model in view, moves in on whatever is being explained, and pulls back when it splits in two. Scrolling moves closer. */
function Rig({ box, split, engine }: { box: Size; split: boolean; engine: string }) {
  const { camera, size, scene, gl } = useThree(), controls = useThree(s => s.controls) as any, focus = useFocus(), deep = box.front - box.back, up = Math.min(0.62, Math.max(0.36, 0.3 + (deep / (box.top + 1)) * 0.11)), high = (box.top * Math.cos(up) + deep * Math.sin(up)) / 2 + 0.8, home = useMemo(() => new THREE.Vector3(0, box.top * 0.46 + 0.1, 0), [box]), aim = useRef({ p: home.clone(), w: box.W, h: high }), near = useRef(1), front = useRef(false), round = useMemo(() => new THREE.Spherical(), []), move = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => { camera.position.set(0, home.y + Math.sin(up) * FAR, Math.cos(up) * FAR); camera.lookAt(home); controls?.target.copy(home); }, [box, controls]);
  // Two models can only be compared fairly from the front. Dragging takes over again.
  useEffect(() => { front.current = split; if (!controls) return; const stop = () => { front.current = false; }; controls.addEventListener('start', stop); return () => controls.removeEventListener('start', stop); }, [split, controls]);
  useEffect(() => { const on = (e: WheelEvent) => { e.preventDefault(); near.current = Math.min(2.6, Math.max(0.75, near.current * Math.exp(-e.deltaY * 0.0012))); }; gl.domElement.addEventListener('wheel', on, { passive: false }); return () => gl.domElement.removeEventListener('wheel', on); }, [gl]);
  useEffect(() => {
    aim.current = { p: home.clone(), w: box.W, h: high }; near.current = 1; if (!focus || split || engine === 'steps') return;
    const look = () => { const at: THREE.Vector3[] = []; scene.traverse(o => { const p = partOf(o); if (p && focus.includes(p) && !p.startsWith('link')) at.push(o.getWorldPosition(new THREE.Vector3())); }); if (!at.length) return; const p = at.reduce((a, b) => a.add(b), new THREE.Vector3()).divideScalar(at.length), wide = Math.max(...at.map(x => Math.abs(x.x - p.x))), tall = Math.max(...at.map(x => Math.hypot(x.y - p.y, (x.z - p.z) * 0.5))); p.y += 0.35; aim.current = { p: p.lerp(home, 0.3), w: Math.min(box.W, wide + box.W * 0.52), h: Math.min(high, tall + high * 0.62) }; };
    look(); const t = [setTimeout(look, 700), setTimeout(look, 1500)]; return () => t.forEach(clearTimeout); // a turning structure needs a moment to bring the part round
  }, [focus, split, box, engine]);
  useFrame((_, dt) => {
    const c = camera as THREE.PerspectiveCamera, k = Math.min(1, dt * 2.6), a = aim.current, w = split ? box.W * 2 + 0.9 : a.w, half = Math.tan(((c.fov / 2) * Math.PI) / 180) * FAR, room = size.width > 760 ? 0.94 : 0.78, want = Math.min((half * (size.width / size.height)) / (w + (split ? 0.6 : 1.9)), (half * room) / a.h) * near.current;
    c.zoom += (Math.min(3.4, want) - c.zoom) * k; c.setViewOffset(size.width, size.height, 0, -size.height * (size.width > 760 ? 0.035 : 0.02), size.width, size.height); c.updateProjectionMatrix(); if (controls) { move.copy(a.p).sub(controls.target).multiplyScalar(k); controls.target.add(move); c.position.add(move); if (front.current) { round.setFromVector3(move.copy(c.position).sub(controls.target)); round.theta -= round.theta * k; round.phi += (Math.PI / 2 - up - round.phi) * k; c.position.copy(controls.target).add(move.setFromSpherical(round)); if (Math.abs(round.theta) < 0.002) front.current = false; } }
  });
  return <OrbitControls makeDefault enablePan={false} enableZoom={false} minPolarAngle={0.5} maxPolarAngle={1.42} minAzimuthAngle={-0.72} maxAzimuthAngle={0.72} />;
}
/** A see-through copy of a material, for everything that isn't being explained. */
const ghosts = new WeakMap<THREE.Material, THREE.Material>(), pale = (m: THREE.Material) => { let g = ghosts.get(m); if (!g) { g = m.clone(); g.onBeforeCompile = m.onBeforeCompile; g.customProgramCacheKey = m.customProgramCacheKey; g.transparent = true; g.opacity = Math.min(m.opacity, 0.2); g.depthWrite = false; ghosts.set(m, g); } return g; };
function Dim() {
  // Smaller labels give way when they would cover a name.
  useEffect(() => { const tidy = () => { const boxes = [...document.querySelectorAll<HTMLElement>('.stage .tag')].map(el => ({ el, r: el.getBoundingClientRect(), small: el.classList.contains('does') || el.classList.contains('faint') })).filter(x => x.r.width).sort((a, b) => Number(a.small) - Number(b.small)), kept: DOMRect[] = []; for (const { el, r, small } of boxes) { const hit = small && kept.some(k => r.left < k.right - 2 && r.right > k.left + 2 && r.top < k.bottom - 2 && r.bottom > k.top + 2); el.classList.toggle('tuck', hit); if (!hit) kept.push(r); } }, t = setInterval(tidy, 250); return () => clearInterval(t); }, []);
  const { scene } = useThree(), focus = useFocus();
  useEffect(() => {
    const restore = () => scene.traverse((o: any) => { if (o.userData.full) { o.material = o.userData.full; o.castShadow = o.userData.cast; delete o.userData.full; } });
    const apply = () => {
      restore(); if (!focus) return; const keep = new Set<THREE.Object3D>(); scene.traverse(o => { if (focus.includes(partOf(o)!)) for (let p: THREE.Object3D | null = o; p; p = p.parent) keep.add(p); }); if (!keep.size) return;
      const fade = (o: THREE.Object3D) => o.traverse((m: any) => { if (m.isMesh && !Array.isArray(m.material)) { m.userData.full = m.material; m.userData.cast = m.castShadow; m.material = pale(m.material); m.castShadow = false; } }), walk = (o: THREE.Object3D, inside: boolean) => { const p = partOf(o), mine = inside || Boolean(p && (focus.includes(p) || p.startsWith('structure'))); if (p && !mine && !keep.has(o)) fade(o); else o.children.forEach(c => walk(c, mine)); }; walk(scene, false); // the structure itself stays solid, so it's always clear where a part belongs
    };
    apply(); const t = setTimeout(apply, 350); return () => { clearTimeout(t); restore(); };
  }, [focus, scene]);
  return null;
}
function Halves({ W, d }: { W: any; d: number }) {
  const u = useApp(s => s.u), run = useApp(s => s.run), ghost = useApp(s => s.ghost), a = useRef<THREE.Group>(null), b = useRef<THREE.Group>(null);
  useFrame((_, dt) => { const k = Math.min(1, dt * 3); a.current!.position.x += ((ghost ? -d : 0) - a.current!.position.x) * k; if (b.current) b.current.position.x += (d - b.current.position.x) * k; });
  return <><group ref={a}><W u={u} run={run} peer={ghost?.run} /></group>{ghost && <group ref={b} key={ghost.n}><W u={ghost.u} run={ghost.run} peer={run} model={u} /></group>}</>;
}
export function Stage() {
  const u = useApp(s => s.u), id = useApp(s => s.id), split = useApp(s => Boolean(s.ghost)), engine = u.spec.engine, box = useMemo<Size>(() => (engine === 'steps' ? STEPS : reach(u)), [u, engine]), wide = split ? box.W * 2 + 0.6 : box.W, span = Math.max(14, wide + 6);
  return (
    <><div className="labels" ref={el => { if (el) layer.current = el; }} /><Canvas flat shadows="percentage" dpr={split ? [1, 1.5] : [1, 2]} camera={{ fov: 30, position: [0, 10, 22], near: 1, far: 140 }} gl={{ antialias: true }} onCreated={({ gl }) => { gl.localClippingEnabled = true; }}>
      <color attach="background" args={['#efe2d5']} />
      <ambientLight intensity={0.95} /><directionalLight position={[-6, 14, 9]} intensity={2.05} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.03}><orthographicCamera key={span} attach="shadow-camera" args={[-span, span, 14, -14, 1, 50]} /></directionalLight>
      <Environment resolution={128} frames={1} environmentIntensity={0.3}><color attach="background" args={['#faf0e6']} /><Lightformer intensity={3} position={[0, 8, 2]} rotation-x={Math.PI / 2} scale={[14, 8, 1]} /><Lightformer intensity={1.6} position={[-9, 3, 4]} rotation-y={1.1} scale={[4, 7, 1]} color="#c4c8ff" /><Lightformer intensity={1.4} position={[9, 3, 4]} rotation-y={-1.1} scale={[4, 7, 1]} color="#fff3e6" /></Environment>
      <Room far={wide - box.back + 2.2} /><Rig box={box} split={split} engine={engine} /><Dim /><Halves key={id} d={box.W + 0.45} W={engine === 'steps' ? Steps : Build} />
      <ContactShadows position-y={0.012} opacity={0.3} scale={wide * 2 + 8} blur={2.2} far={3} color="#0b0d17" />
    </Canvas></>
  );
}
