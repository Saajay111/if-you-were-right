import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useApp, useFocus } from '../store';
import { layer } from './bits';
import { Place } from './Place';
import { Choice } from './Choice';
import { Game } from './Game';
import { Scene } from './Scene';
import { Steps } from './Steps';

const WORLD: Record<string, any> = { system: Scene, network: Scene, game: Game, choice: Choice, steps: Steps };
const FRAME: Record<string, { r: number; look: number; apart: number; z?: number }> = { system: { r: 6.3, look: 0.35, apart: 7.3, z: 0.1 }, network: { r: 6.5, look: 0.2, apart: 7.3, z: 0.1 }, game: { r: 6, look: 0.4, apart: 6.4 }, choice: { r: 6.2, look: 1.3, apart: 6.6, z: 0.6 }, steps: { r: 7, look: 0.9, apart: 6.8 } };
/** How high the camera stands. Flat scenes are seen from further up, so the back row isn't hidden by the front. */
const tilt: Record<string, number> = { system: 13.2, network: 13.6, game: 12.4 };
const partOf = (o: THREE.Object3D) => o.userData.part as string | undefined;
/** Keeps the whole model in view, moves in on whatever is being explained, and pulls back when it splits in two. Scrolling moves closer. */
function Rig({ engine, split }: { engine: string; split: boolean }) {
  const { camera, size, scene, gl, invalidate } = useThree(), controls = useThree(s => s.controls) as any, focus = useFocus(), f = FRAME[engine], home = useMemo(() => new THREE.Vector3(0, f.look, f.z ?? 0), [f]), aim = useRef({ p: home.clone(), r: f.r }), near = useRef(1), move = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => { camera.position.set(0, f.look + (tilt[engine] ?? 11), Math.sqrt(20.2 ** 2 - (tilt[engine] ?? 11) ** 2) + (f.z ?? 0)); camera.lookAt(home); invalidate(); }, [engine]);
  useEffect(() => { const on = (e: WheelEvent) => { if (innerWidth < 1080) return; e.preventDefault(); near.current = Math.min(2.4, Math.max(0.8, near.current * Math.exp(-e.deltaY * 0.0012))); }; gl.domElement.addEventListener('wheel', on, { passive: false }); return () => gl.domElement.removeEventListener('wheel', on); }, [gl]);
  useEffect(() => {
    aim.current = { p: home.clone(), r: f.r }; near.current = 1; if (!focus || split || engine === 'steps') return; // both rows of a race have to stay in view
     const at: THREE.Vector3[] = []; scene.traverse(o => { const p = partOf(o); if (p && focus.includes(p) && !p.startsWith('link')) at.push(o.getWorldPosition(new THREE.Vector3())); }); if (!at.length) return;
    const p = at.reduce((a, b) => a.add(b), new THREE.Vector3()).divideScalar(at.length), wide = Math.max(...at.map(x => Math.hypot(x.x - p.x, (x.z - p.z) * 1.25))); p.y = f.look + 0.5; aim.current = { p: p.lerp(home, 0.12), r: Math.min(f.r, Math.max(engine === 'choice' ? 4.7 : 3.3, wide + 2.3)) };
  }, [focus, split, engine]);
  useFrame((_, dt) => {
    const c = camera as THREE.PerspectiveCamera, k = Math.min(1, dt * 2.8), r = split ? f.apart + f.r : aim.current.r, half = Math.tan(((c.fov / 2) * Math.PI) / 180) * 20.2, want = Math.min((half * (size.width / size.height)) / (r * 1.06 + (split ? 1.1 : 0.5)), half / (r * (size.width > 760 ? 0.68 : 0.62))) * near.current;
    c.zoom += (want - c.zoom) * k; c.updateProjectionMatrix(); if (controls) { move.copy(aim.current.p).sub(controls.target).multiplyScalar(k); controls.target.add(move); c.position.add(move); }
  });
  return <OrbitControls makeDefault enablePan={false} enableZoom={false} minPolarAngle={0.35} maxPolarAngle={1.42} minAzimuthAngle={-1.1} maxAzimuthAngle={1.1} />;
}
/** A see-through copy of a material, for everything that isn't being explained. */
const ghosts = new WeakMap<THREE.Material, THREE.Material>(), pale = (m: THREE.Material) => { let g = ghosts.get(m); if (!g) { g = m.clone(); g.onBeforeCompile = m.onBeforeCompile; g.customProgramCacheKey = m.customProgramCacheKey; g.transparent = true; g.opacity = 0.14; g.depthWrite = false; ghosts.set(m, g); } return g; };
function Dim() {
  // "Raises" and "lowers" give way when they would cover a name.
  useEffect(() => { const tidy = () => { const boxes = [...document.querySelectorAll<HTMLElement>('.stage .tag')].map(el => ({ el, r: el.getBoundingClientRect(), small: el.classList.contains('does') })).filter(x => x.r.width).sort((a, b) => Number(a.small) - Number(b.small)), kept: DOMRect[] = []; for (const { el, r, small } of boxes) { const hit = small && kept.some(k => r.left < k.right - 2 && r.right > k.left + 2 && r.top < k.bottom - 2 && r.bottom > k.top + 2); el.classList.toggle('tuck', hit); if (!hit) kept.push(r); } }, t = setInterval(tidy, 250); return () => clearInterval(t); }, []);
  const { scene } = useThree(), focus = useFocus();
  useEffect(() => {
    const restore = () => scene.traverse((o: any) => { if (o.userData.full) { o.material = o.userData.full; o.castShadow = o.userData.cast; delete o.userData.full; } });
    const apply = () => {
      restore(); if (!focus) return; const keep = new Set<THREE.Object3D>(); scene.traverse(o => { if (focus.includes(partOf(o)!)) for (let p: THREE.Object3D | null = o; p; p = p.parent) keep.add(p); }); if (!keep.size) return;
      const fade = (o: THREE.Object3D) => o.traverse((m: any) => { if (m.isMesh && !Array.isArray(m.material)) { m.userData.full = m.material; m.userData.cast = m.castShadow; m.material = pale(m.material); m.castShadow = false; } }), walk = (o: THREE.Object3D, inside: boolean) => { const p = partOf(o), mine = inside || Boolean(p && focus.includes(p)); if (p && !mine && !keep.has(o)) fade(o); else o.children.forEach(c => walk(c, mine)); }; walk(scene, false);
    };
    apply(); const t = setTimeout(apply, 350); return () => { clearTimeout(t); restore(); };
  }, [focus, scene]);
  return null;
}
function Halves({ engine }: { engine: string }) {
  const u = useApp(s => s.u), run = useApp(s => s.run), ghost = useApp(s => s.ghost), a = useRef<THREE.Group>(null), b = useRef<THREE.Group>(null), W = WORLD[engine], d = FRAME[engine].apart;
  useFrame((_, dt) => { const k = Math.min(1, dt * 3); a.current!.position.x += ((ghost ? -d : 0) - a.current!.position.x) * k; if (b.current) b.current.position.x += (d - b.current.position.x) * k; });
  return <><group ref={a}><W u={u} run={run} peer={ghost?.run} /></group>{ghost && <group ref={b} key={ghost.n}><W u={ghost.u} run={ghost.run} peer={run} model={u} /></group>}</>;
}
export function Stage() {
  const engine = useApp(s => s.u.spec.engine), id = useApp(s => s.id), split = useApp(s => Boolean(s.ghost));
  return (
    <><div className="labels" ref={el => { if (el) layer.current = el; }} /><Canvas flat shadows="percentage" dpr={split ? [1, 1.5] : [1, 2]} camera={{ fov: 30, position: [0, 12, 17], near: 1, far: 80 }} gl={{ antialias: true, alpha: true }} onCreated={({ gl }) => { gl.localClippingEnabled = true; }}>
      <ambientLight intensity={0.95} /><directionalLight position={[-5, 12, 7]} intensity={2.05} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.03}><orthographicCamera attach="shadow-camera" args={[-15, 15, 12, -12, 1, 40]} /></directionalLight>
      <Environment resolution={128} frames={1} environmentIntensity={0.3}><color attach="background" args={['#faf0e6']} /><Lightformer intensity={3} position={[0, 8, 2]} rotation-x={Math.PI / 2} scale={[14, 8, 1]} /><Lightformer intensity={1.6} position={[-9, 3, 4]} rotation-y={1.1} scale={[4, 7, 1]} color="#c4c8ff" /><Lightformer intensity={1.4} position={[9, 3, 4]} rotation-y={-1.1} scale={[4, 7, 1]} color="#fff3e6" /></Environment>
      <Rig engine={engine} split={split} /><Dim />{WORLD[engine] !== Scene && <Place key={`place${id}`} radius={FRAME[engine].r} />}<Halves key={id} engine={engine} />
      <ContactShadows position-y={-0.5} opacity={0.32} scale={30} blur={2.4} far={5} color="#0b0d17" />
    </Canvas></>
  );
}
