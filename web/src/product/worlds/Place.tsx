import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { kindOf, search, THINGS } from '@core/things.js';
import { rng } from '@core/util.js';
import { useApp } from '../store';
import { useThing } from './things';

/** What stands behind the model in each setting. It is shown the way an architect would: small, in one stone colour, so only the data has colour. */
export const PLACES: Record<string, string> = {
  meadow: 'deciduous-tree sunflower tulip evergreen-tree butterfly hibiscus mushroom rock herb beehive snail lady-beetle nest-with-eggs',
  forest: 'evergreen-tree deciduous-tree evergreen-tree mushroom wood owl deer rock fallen-leaf hedgehog camping bear chipmunk',
  farm: 'tractor sheaf-of-rice cow house-with-garden pig rooster ear-of-corn sunflower wheat barn windmill carrot ewe',
  sea: 'sailboat desert-island whale lighthouse coral anchor tropical-fish spiral-shell dolphin ship crab ring-buoy',
  ice: 'snow-capped-mountain penguin igloo snowman-without-snow evergreen-tree seal ice polar-bear sled mountain skis',
  desert: 'cactus camel egyptian-pyramids great-pyramid palm-tree two-hump-camel desert scorpion rock lizard oasis sun amphora',
  sky: 'cloud sun-behind-cloud cloud-with-rain rainbow small-airplane kite sun cloud-with-lightning mountain helicopter',
  space: 'ringed-planet full-moon rocket satellite astronaut telescope flying-saucer globe-showing-americas comet sun moon-orbit satellite-antenna',
  volcano: 'volcano mountain rock snow-capped-mountain fire volcano gem-stone mount-fuji pick hot-springs',
  body: 'anatomical-heart lungs brain bone eye ear dna flexed-biceps tooth stomach kidneys foot',
  hospital: 'hospital ambulance stethoscope syringe pill health-worker bed adhesive-bandage thermometer microscope test-tube medical-pack',
  lab: 'microscope test-tube petri-dish alembic scientist magnet atom-symbol dna goggles fire-extinguisher magnifying-glass-tilted-left erlenmeyer',
  bank: 'bank classical-building money-bag credit-card chart-increasing balance-scale abacus office-building briefcase gem-stone receipt piggy-bank printer',
  market: 'convenience-store shopping-cart department-store shopping-bags basket label bread red-apple watermelon delivery-truck potted-plant cheese-wedge',
  factory: 'factory gear robot factory-worker oil-drum delivery-truck hammer-and-wrench building-construction toolbox nut-and-bolt package',
  city: 'office-building houses bus vertical-traffic-light taxi fountain department-store deciduous-tree statue-of-liberty house bicycle convenience-store metro',
  road: 'automobile bus vertical-traffic-light construction fuel-pump delivery-truck motorway police-car deciduous-tree stop-sign bicycle racing-car taxi',
  castle: 'castle crown shield classical-building horse scroll crossed-swords japanese-castle candle evergreen-tree catapult hut amphora',
  battlefield: 'shield military-helmet crossed-swords triangular-flag cannon castle camping scroll military-medal compass watchtower catapult',
  map: 'compass world-map sailboat camel mountain castle palm-tree scroll anchor telescope globe-showing-europe-africa luggage treasure-map',
  computer: 'laptop desktop-computer satellite-antenna robot keyboard floppy-disk battery electric-plug mobile-phone joystick printer computer-mouse processor',
  school: 'school books pencil backpack graduation-cap teacher globe-showing-asia-australia red-apple triangular-ruler crayon abacus open-book alarm-clock',
  library: 'books open-book scroll candle owl globe-showing-americas fountain-pen glasses bookmark mantelpiece-clock ledger newspaper',
  court: 'balance-scale classical-building judge scroll gavel books fountain-pen ballot-box-with-ballot candle dove key',
  kitchen: 'cooking pot-of-food cook bread fork-and-knife-with-plate teapot egg cheese-wedge tomato garlic jar salt pancakes',
  home: 'house couch-and-lamp bed potted-plant teddy-bear cat dog television teacup-without-handle broom door window alarm-clock',
  stadium: 'stadium trophy soccer-ball basketball american-football running-shoe sports-medal tennis whistle chequered-flag stopwatch megaphone',
  theatre: 'performing-arts guitar violin musical-keyboard drum microphone saxophone trumpet artist-palette clapper-board headphone film-projector',
  workshop: 'hammer-and-wrench toolbox gear ladder hammer wrench screw carpentry-saw nut-and-bolt axe triangular-ruler building-construction brick magnet',
  playground: 'playground-slide ferris-wheel kite teddy-bear yo-yo balloon roller-coaster carousel-horse circus-tent soccer-ball kick-scooter pinata',
};
const have = (l: string) => l.split(' ').filter(n => (THINGS as any)[n]), STONE = new THREE.MeshStandardMaterial({ color: '#c4b8ab', roughness: 0.95 }), D = 5.1;
/** Words from the question that name a real object join the scenery, so two markets still look different. */
function named(texts: string[]) { const out: string[] = []; for (const w of texts.join(' ').toLowerCase().split(/[^a-z]+/)) { if (w.length < 4) continue; const best = search(w)[0]; if (best && best[1] >= 0.95 && !['glyph', 'sign', 'face', 'hand'].includes(kindOf(best[0])) && !out.includes(best[0])) out.push(best[0]); } return out.slice(0, 4); }
export function Place({ radius }: { radius: number }) {
  const { u, id, question } = useApp(), split = useApp(s => Boolean(s.ghost)), { spec } = u, base = useRef<THREE.Group>(null), W = radius + 0.7;
  const scenery = useMemo(() => {
    const r = rng([...(id ?? 'x')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)), mine = new Set(spec.entities.map((e: any) => e.look)), own = named([question, spec.title]).filter(n => !mine.has(n)), pool = [...new Set(have(PLACES[spec.setting] ?? PLACES.city))].filter(n => !mine.has(n) && !own.includes(n)).sort(() => r() - 0.5), list = [...own, ...pool].slice(0, 7);
    return list.map((look, i) => ({ look, x: (i / Math.max(1, list.length - 1) - 0.5) * 2 * (W - 1), size: ['building', 'place', 'plant'].includes(kindOf(look)) ? 1.25 : 0.95 }));
  }, [id, spec.setting, W]);
  useFrame((_, dt) => { const g = base.current!, want = split ? 1.92 : 1; g.scale.x += (want - g.scale.x) * Math.min(1, dt * 3); g.children.forEach(c => { if (c.userData.prop) c.scale.x = 1 / g.scale.x; }); });
  return <group ref={base}><Base W={W} />{scenery.map((p, i) => <group key={`${p.look}${i}`} userData={{ prop: true }} position={[p.x, -0.1, -D + 0.1]}><Model {...p} i={i} /></group>)}</group>;
}
/** A few quiet models of the place itself, for scenes that bring their own ground. */
export function Scenery({ front, W, few }: { front: number; W: number; few?: boolean }) {
  const { u, id } = useApp(), { spec } = u, list = useMemo(() => { const r = rng([...(id ?? 'x')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)), used = new Set([...spec.entities.map((e: any) => e.look), ...Object.values(spec.scene?.parts ?? {}).flatMap((p: any) => p.beside)]); return [...new Set(have(PLACES[spec.setting] ?? PLACES.city))].filter(n => !used.has(n)).sort(() => r() - 0.5).slice(0, few ? 6 : 7); }, [id, spec]);
  return <group userData={{ part: 'scenery' }}>{list.map((look, i) => <group key={look} position={[(i / (list.length - 1) - 0.5) * 2 * (W - 0.6), -0.1, front]}><Model look={look} size={['building', 'place', 'plant'].includes(kindOf(look)) ? 1.2 : 0.9} i={i} /></group>)}</group>;
}
/** Rises into place once, then stays still. */
function Model({ look, size, i }: any) { const r = useRef<THREE.Mesh>(null), born = useRef(0), g = useThing(look, '#d6c9bb'); useFrame(({ clock }) => { born.current ||= clock.elapsedTime; const k = Math.min(1, Math.max(0, (clock.elapsedTime - born.current - 0.15 - i * 0.05) / 0.6)); r.current!.scale.set(size, Math.max(1e-4, (1 - (1 - k) ** 3) * size), size); }); return <mesh ref={r} geometry={g} material={STONE} castShadow receiveShadow />; }
function Base({ W }: { W: number }) {
  const slab = useMemo(() => { const c = 0.18, s = new THREE.Shape(); s.moveTo(-W + c, -D); s.lineTo(W - c, -D); s.quadraticCurveTo(W, -D, W, -D + c); s.lineTo(W, D - c); s.quadraticCurveTo(W, D, W - c, D); s.lineTo(-W + c, D); s.quadraticCurveTo(-W, D, -W, D - c); s.lineTo(-W, -D + c); s.quadraticCurveTo(-W, -D, -W + c, -D); return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 6 }).rotateX(-Math.PI / 2); }, [W]);
  const lines = useMemo(() => { const p: number[] = [], nx = Math.round(W), nz = Math.round(D); for (let i = -nx + 1; i < nx; i++) p.push((i / nx) * W, 0, -D, (i / nx) * W, 0, D); for (let i = -nz + 1; i < nz; i++) p.push(-W, 0, (i / nz) * D, W, 0, (i / nz) * D); return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); }, [W]);
  return <group position-z={-0.5}><mesh geometry={slab} position-y={-0.43} receiveShadow castShadow><meshStandardMaterial attach="material-0" color="#d3c8bc" roughness={0.95} /><meshStandardMaterial attach="material-1" color="#a89b8e" roughness={0.95} /></mesh><lineSegments geometry={lines} position-y={-0.105}><lineBasicMaterial color="#8c8078" transparent opacity={0.24} /></lineSegments></group>;
}
