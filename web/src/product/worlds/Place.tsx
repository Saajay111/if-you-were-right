import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { kindOf, search, THINGS } from '@core/things.js';
import { rng } from '@core/util.js';
import { useApp } from '../store';
import { One } from './bits';
import { matte } from './models';
import { useThing } from './things';

/** Everything around the universe: the ground it stands on, what stands behind it and what drifts through the air. */
type Set_ = { ground: string; edge: string; shape: 'land' | 'water' | 'tiles' | 'round' | 'paper'; props: string; air?: [string, number, 'fall' | 'rise' | 'drift'] };
export const PLACES: Record<string, Set_> = {
  meadow: { ground: '#c9c98f', edge: '#8f7a4a', shape: 'land', props: 'deciduous-tree sunflower tulip evergreen-tree butterfly hibiscus mushroom rock herb beehive snail lady-beetle nest-with-eggs', air: ['butterfly', 7, 'drift'] },
  forest: { ground: '#aeb583', edge: '#5d4a2c', shape: 'land', props: 'evergreen-tree deciduous-tree evergreen-tree mushroom wood owl deer rock fallen-leaf hedgehog camping bear chipmunk', air: ['fallen-leaf', 12, 'fall'] },
  farm: { ground: '#d9c07c', edge: '#8a6a35', shape: 'land', props: 'tractor sheaf-of-rice cow house-with-garden pig rooster ear-of-corn sunflower wheat barn windmill carrot ewe', air: ['bird', 4, 'drift'] },
  sea: { ground: '#8fb0ba', edge: '#28485c', shape: 'water', props: 'sailboat desert-island whale lighthouse coral anchor tropical-fish spiral-shell dolphin ship crab ring-buoy', air: ['dove', 5, 'drift'] },
  ice: { ground: '#dfe8e8', edge: '#93acb8', shape: 'land', props: 'snow-capped-mountain penguin igloo snowman-without-snow evergreen-tree seal ice polar-bear sled mountain skis', air: ['snowflake', 24, 'fall'] },
  desert: { ground: '#ecd0a0', edge: '#c08a4a', shape: 'land', props: 'cactus camel egyptian-pyramids great-pyramid palm-tree two-hump-camel desert scorpion rock lizard oasis sun amphora' },
  sky: { ground: '#d6e0e0', edge: '#7898a9', shape: 'round', props: 'cloud sun-behind-cloud cloud-with-rain rainbow small-airplane kite sun cloud-with-lightning mountain helicopter', air: ['cloud', 7, 'drift'] },
  space: { ground: '#b3bfc7', edge: '#28485c', shape: 'round', props: 'ringed-planet full-moon rocket satellite astronaut telescope flying-saucer globe-showing-americas comet sun moon-orbit satellite-antenna', air: ['glowing-star', 22, 'drift'] },
  volcano: { ground: '#c9a68c', edge: '#6e1d0d', shape: 'land', props: 'volcano mountain rock snow-capped-mountain fire volcano gem-stone mount-fuji pick hot-springs', air: ['fire', 9, 'rise'] },
  body: { ground: '#eebfa8', edge: '#a8321a', shape: 'round', props: 'anatomical-heart lungs brain bone eye ear dna flexed-biceps tooth stomach kidneys foot', air: ['drop-of-blood', 14, 'drift'] },
  hospital: { ground: '#e6ebe4', edge: '#7898a9', shape: 'tiles', props: 'hospital ambulance stethoscope syringe pill health-worker bed adhesive-bandage thermometer microscope test-tube medical-pack', air: ['microbe', 8, 'drift'] },
  lab: { ground: '#e3e6da', edge: '#5f8299', shape: 'tiles', props: 'microscope test-tube petri-dish alembic scientist magnet atom-symbol dna goggles fire-extinguisher magnifying-glass-tilted-left erlenmeyer', air: ['atom-symbol', 6, 'rise'] },
  bank: { ground: '#d8cfa6', edge: '#5d5a47', shape: 'tiles', props: 'bank classical-building money-bag credit-card chart-increasing balance-scale abacus office-building briefcase gem-stone receipt piggy-bank printer', air: ['money-with-wings', 9, 'fall'] },
  market: { ground: '#eccfa0', edge: '#b5651d', shape: 'tiles', props: 'convenience-store shopping-cart department-store shopping-bags basket label bread red-apple watermelon delivery-truck potted-plant cheese-wedge', air: ['balloon', 6, 'rise'] },
  factory: { ground: '#c9c2ab', edge: '#3f3d30', shape: 'tiles', props: 'factory gear robot factory-worker oil-drum delivery-truck hammer-and-wrench building-construction toolbox nut-and-bolt package', air: ['fog', 6, 'rise'] },
  city: { ground: '#cfcab2', edge: '#3f3d30', shape: 'tiles', props: 'office-building houses bus vertical-traffic-light taxi fountain department-store deciduous-tree statue-of-liberty house bicycle convenience-store metro', air: ['bird', 5, 'drift'] },
  road: { ground: '#bdb9a4', edge: '#12130f', shape: 'tiles', props: 'automobile bus vertical-traffic-light construction fuel-pump delivery-truck motorway police-car deciduous-tree stop-sign bicycle racing-car taxi', air: ['cloud', 4, 'drift'] },
  castle: { ground: '#cdc496', edge: '#5d3a1c', shape: 'land', props: 'castle crown shield classical-building horse scroll crossed-swords japanese-castle candle evergreen-tree catapult hut amphora' },
  battlefield: { ground: '#c6b78e', edge: '#6e1d0d', shape: 'land', props: 'shield military-helmet crossed-swords triangular-flag cannon castle camping scroll military-medal compass watchtower catapult', air: ['dove', 4, 'drift'] },
  map: { ground: '#ecdcae', edge: '#a8763a', shape: 'paper', props: 'compass world-map sailboat camel mountain castle palm-tree scroll anchor telescope globe-showing-europe-africa luggage treasure-map' },
  computer: { ground: '#d3d6c9', edge: '#28485c', shape: 'tiles', props: 'laptop desktop-computer satellite-antenna robot keyboard floppy-disk battery electric-plug mobile-phone joystick printer computer-mouse processor', air: ['envelope', 7, 'drift'] },
  school: { ground: '#e4d3a4', edge: '#8a6a35', shape: 'tiles', props: 'school books pencil backpack graduation-cap teacher globe-showing-asia-australia red-apple triangular-ruler crayon abacus open-book alarm-clock', air: ['page-facing-up', 6, 'fall'] },
  library: { ground: '#dcbf92', edge: '#5d3a1c', shape: 'tiles', props: 'books open-book scroll candle owl globe-showing-americas fountain-pen glasses bookmark mantelpiece-clock ledger newspaper', air: ['page-with-curl', 7, 'fall'] },
  court: { ground: '#ddd2b4', edge: '#5d3a1c', shape: 'round', props: 'balance-scale classical-building judge scroll gavel books fountain-pen ballot-box-with-ballot candle dove key' },
  kitchen: { ground: '#efd9b8', edge: '#a8321a', shape: 'tiles', props: 'cooking pot-of-food cook bread fork-and-knife-with-plate teapot egg cheese-wedge tomato garlic jar salt pancakes', air: ['steam', 5, 'rise'] },
  home: { ground: '#e6cda4', edge: '#8f4a10', shape: 'round', props: 'house couch-and-lamp bed potted-plant teddy-bear cat dog television teacup-without-handle broom door window alarm-clock' },
  stadium: { ground: '#bcc38c', edge: '#5d5a47', shape: 'round', props: 'stadium trophy soccer-ball basketball american-football running-shoe sports-medal tennis whistle chequered-flag stopwatch megaphone' },
  theatre: { ground: '#d8a58c', edge: '#6e1d0d', shape: 'round', props: 'performing-arts guitar violin musical-keyboard drum microphone saxophone trumpet artist-palette clapper-board headphone film-projector', air: ['musical-note', 10, 'rise'] },
  workshop: { ground: '#d9bd8f', edge: '#5d3a1c', shape: 'tiles', props: 'hammer-and-wrench toolbox gear ladder hammer wrench screw carpentry-saw nut-and-bolt axe triangular-ruler building-construction brick magnet' },
  playground: { ground: '#d5c98c', edge: '#c4552f', shape: 'land', props: 'playground-slide ferris-wheel kite teddy-bear yo-yo balloon roller-coaster carousel-horse circus-tent soccer-ball kick-scooter pinata', air: ['balloon', 8, 'rise'] },
};
const have = (l: string) => l.split(' ').filter(n => (THINGS as any)[n]);
/** Words from the question that name a real object join the scenery, so two markets still look different. */
function named(texts: string[]) { const out: string[] = []; for (const w of texts.join(' ').toLowerCase().split(/[^a-z]+/)) { if (w.length < 4) continue; const best = search(w)[0]; if (best && best[1] >= 0.95 && !['glyph', 'sign', 'face', 'hand'].includes(kindOf(best[0])) && !out.includes(best[0])) out.push(best[0]); } return out.slice(0, 4); }
export function Place({ radius }: { radius: number }) {
  const { u, id, question } = useApp(), split = useApp(s => Boolean(s.ghost)), { spec } = u, place = PLACES[spec.setting] ?? PLACES.city, ground = useRef<THREE.Group>(null);
  const scenery = useMemo(() => {
    const r = rng([...(id ?? 'x')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)), mine = new Set(spec.entities.map((e: any) => e.look)), own = named([question, spec.title]).filter(n => !mine.has(n)), pool = [...new Set(have(place.props))].filter(n => !mine.has(n) && !own.includes(n)).sort(() => r() - 0.5), list = [...own, ...pool].slice(0, 13).sort(() => r() - 0.5);
    return list.map((look, i) => { const k = list.length > 1 ? i / (list.length - 1) : 0.5, a = Math.PI * (1.0 - k), big = ['building', 'place', 'plant', 'sky'].includes(kindOf(look)); return { look, x: Math.cos(a) * (radius + 0.9 + r() * 0.4), z: -Math.sin(a) * (3.7 + (i % 2) * 1.1) - 1.1, size: (big ? 1.75 : 1.15) * (0.85 + r() * 0.35), turn: -Math.cos(a) * 0.45 }; });
  }, [id, spec.setting, radius]);
  useFrame((_, dt) => { const g = ground.current!, want = split ? 1.92 : 1; g.scale.x += (want - g.scale.x) * Math.min(1, dt * 3); g.children.forEach(c => { if (c.userData.prop) c.scale.x = 1 / g.scale.x; }); });
  return <group ref={ground}><Ground {...place} radius={radius} seed={id ?? 'x'} />{scenery.map((p, i) => <group key={`${p.look}${i}`} userData={{ prop: true }} position={[p.x, -0.12, p.z]}><Prop {...p} i={i} tint={place.edge} /></group>)}{place.air && (THINGS as any)[place.air[0]] && <Air look={place.air[0]} n={place.air[1]} way={place.air[2]} radius={radius} />}</group>;
}
/** Scenery pops up one piece at a time, then breathes a little. */
function Prop({ look, size, turn, i, tint }: any) { const r = useRef<THREE.Group>(null), born = useRef(0), sky = kindOf(look) === 'sky' || kindOf(look) === 'flyer'; useFrame(({ clock }) => { const t = clock.elapsedTime; born.current ||= t; const k = Math.min(1, Math.max(0, (t - born.current - 0.25 - i * 0.07) / 0.55)), s = k <= 0 ? 1e-4 : 1 + 2.1 * (k - 1) ** 3 + 1.1 * (k - 1) ** 2; r.current!.scale.setScalar(Math.max(1e-4, s * size)); r.current!.rotation.z = Math.sin(t * 0.8 + i) * 0.02; r.current!.position.y = sky ? 0.9 + Math.sin(t * 0.6 + i) * 0.12 : 0; }); return <group ref={r} rotation-y={turn}><One look={look} color={tint} /></group>; }
function Ground({ ground, edge, shape, radius, seed }: Set_ & { radius: number; seed: string }) {
  const W = radius + 2.3, D = 5.7, soil = useMemo(() => new THREE.Color(ground).lerp(new THREE.Color('#8d8468'), 0.16).multiplyScalar(0.8), [ground]);
  const slab = useMemo(() => {
    const s = new THREE.Shape(), r = rng([...seed].reduce((a, c) => a + c.charCodeAt(0), 3)), bumps = Array.from({ length: 5 }, () => [r() * 6.28, r()]);
    if (shape === 'tiles' || shape === 'paper') { const c = shape === 'paper' ? 0.25 : 0.8; s.moveTo(-W + c, -D); s.lineTo(W - c, -D); s.quadraticCurveTo(W, -D, W, -D + c); s.lineTo(W, D - c); s.quadraticCurveTo(W, D, W - c, D); s.lineTo(-W + c, D); s.quadraticCurveTo(-W, D, -W, D - c); s.lineTo(-W, -D + c); s.quadraticCurveTo(-W, -D, -W + c, -D); }
    else for (let i = 0; i <= 96; i++) { const a = (i / 96) * Math.PI * 2, k = shape === 'round' ? 1 : 1 + bumps.reduce((t, [p, q], j) => t + Math.sin(a * (j + 2) + p) * 0.022 * (0.5 + q), 0), x = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.72 * W * k, y = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.72 * D * k; if (i) s.lineTo(x, y); else s.moveTo(x, y); }
    return new THREE.ExtrudeGeometry(s, { depth: 0.34, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.06, bevelSegments: 2, curveSegments: 10 }).rotateX(-Math.PI / 2);
  }, [shape, W, seed]);
  const lines = useMemo(() => { const p: number[] = [], step = shape === 'paper' ? 2.2 : 1.1; if (shape === 'tiles' || shape === 'paper') { for (let x = Math.ceil((-W + 0.3) / step) * step; x < W - 0.2; x += step) p.push(x, 0, -D + 0.2, x, 0, D - 0.2); for (let z = Math.ceil((-D + 0.3) / step) * step; z < D - 0.2; z += step) p.push(-W + 0.2, 0, z, W - 0.2, 0, z); } else if (shape === 'round') for (const k of [0.45, 0.7, 0.92]) for (let i = 0; i < 80; i++) for (const j of [i, i + 1]) { const a = (j / 80) * Math.PI * 2; p.push(Math.cos(a) * W * k, 0, Math.sin(a) * D * k); } return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); }, [shape, W]);
  const tufts = useMemo(() => { const r = rng(seed.length * 97 + seed.charCodeAt(0)), g = new THREE.InstancedMesh(shape === 'water' ? new THREE.TorusGeometry(0.22, 0.018, 5, 14, Math.PI) : new THREE.ConeGeometry(0.035, 0.2, 4), new THREE.MeshStandardMaterial({ color: soil.clone().lerp(new THREE.Color(shape === 'water' ? '#ffffff' : edge), shape === 'water' ? 0.6 : 0.45), roughness: 0.8 }), shape === 'water' ? 70 : 170), o = new THREE.Object3D(); for (let i = 0; i < g.count; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.9; o.position.set(Math.cos(a) * d * W, -0.1, Math.sin(a) * d * D); o.rotation.set(shape === 'water' ? -1.15 : 0, 0, 0); o.scale.setScalar(0.6 + r() * 0.8); o.updateMatrix(); g.setMatrixAt(i, o.matrix); } return g; }, [shape, W, ground, seed]);
  useFrame(({ clock }) => { if (shape === 'water') { tufts.position.x = Math.sin(clock.elapsedTime * 0.5) * 0.3; tufts.position.y = Math.sin(clock.elapsedTime * 1.1) * 0.02; } });
  return <group position-z={-0.7}><mesh geometry={slab} position-y={-0.51} receiveShadow><meshStandardMaterial attach="material-0" color={soil} roughness={shape === 'water' ? 0.25 : 0.85} /><meshStandardMaterial attach="material-1" color={edge} roughness={0.8} /></mesh>{(shape === 'tiles' || shape === 'paper' || shape === 'round') && <lineSegments geometry={lines} position-y={-0.108}><lineBasicMaterial color={edge} transparent opacity={0.22} /></lineSegments>}{(shape === 'land' || shape === 'water') && <primitive object={tufts} />}</group>;
}
/** Leaves, snow, notes, letters: small things moving through the air behind everything. */
function Air({ look, n, way, radius }: { look: string; n: number; way: string; radius: number }) {
  const ref = useRef<THREE.InstancedMesh>(null), g = useThing(look, '#5d5a47', true), o = useMemo(() => new THREE.Object3D(), []), seeds = useMemo(() => { const r = rng(n * 131 + look.length); return Array.from({ length: n }, () => [r(), r(), r(), r()]); }, [n, look]);
  useFrame(({ clock }) => { const t = clock.elapsedTime, W = radius + 2; seeds.forEach(([a, b, c, d], i) => { const k = (a + t * (0.03 + 0.03 * b)) % 1, up = way === 'rise' ? k : 1 - k; if (way === 'drift') o.position.set((k * 2 - 1) * W, 1.6 + c * 2 + Math.sin(t * 0.8 + i) * 0.25, -2.6 - d * 3); else o.position.set((b * 2 - 1) * W + Math.sin(t * 0.6 + i) * 0.4, up * 4.4, -2.2 - d * 3.4); o.rotation.set(way === 'fall' ? Math.sin(t + i) * 0.5 : 0, Math.sin(t * 0.7 + i) * 0.7, Math.sin(t * 0.9 + i) * 0.25); o.scale.setScalar(Math.max(1e-4, (0.26 + c * 0.16) * Math.min(1, Math.sin(k * Math.PI) * 5))); o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix); }); ref.current!.instanceMatrix.needsUpdate = true; });
  return <instancedMesh ref={ref} args={[undefined, undefined, n]} geometry={g} material={matte} frustumCulled={false} />;
}
