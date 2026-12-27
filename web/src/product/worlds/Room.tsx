import { useMemo } from 'react';
import * as THREE from 'three';

/** One square of the grid. Bigger lines every fourth square give the room a sense of size. */
function paper(base: string, fine: string, bold: string) {
  const n = 512, c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = c.height = n; g.fillStyle = base; g.fillRect(0, 0, n, n);
  g.fillStyle = fine; for (let i = 1; i < 4; i++) { g.fillRect((i * n) / 4 - 1.5, 0, 3, n); g.fillRect(0, (i * n) / 4 - 1.5, n, 3); } g.fillStyle = bold; g.fillRect(0, 0, 3.5, n); g.fillRect(n - 3.5, 0, 3.5, n); g.fillRect(0, 0, n, 3.5); g.fillRect(0, n - 3.5, n, 3.5);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const L = 60, TALL = 30, SQUARE = 4;
/** The room the model is built in: a grid floor and two grid walls that meet in the corner behind it. It fills the screen. */
export function Room({ far }: { far: number }) {
  const [floor, left, right] = useMemo(() => { const f = paper('#f6ebe0', '#e8d9ca', '#d9c8b7'), l = paper('#f1e4d7', '#e4d4c4', '#d6c4b3'), r = paper('#e9dacb', '#dccab9', '#cdb9a6'); f.repeat.set(L / SQUARE, L / SQUARE); for (const t of [l, r]) t.repeat.set(L / SQUARE, TALL / SQUARE); return [f, l, r]; }, []);
  return <group position={[0, 0, -far]} rotation-y={-Math.PI / 4}>
    <mesh rotation-x={-Math.PI / 2} position={[L / 2, 0, L / 2]} receiveShadow><planeGeometry args={[L, L]} /><meshStandardMaterial map={floor} color="#dedad6" roughness={1} /></mesh>
    <mesh position={[L / 2, TALL / 2, 0]} receiveShadow><planeGeometry args={[L, TALL]} /><meshBasicMaterial map={right} /></mesh>
    <mesh position={[0, TALL / 2, L / 2]} rotation-y={Math.PI / 2} receiveShadow><planeGeometry args={[L, TALL]} /><meshBasicMaterial map={left} /></mesh>
    <mesh position={[L / 2, 0.09, 0.03]}><boxGeometry args={[L, 0.18, 0.06]} /><meshBasicMaterial color="#cbb7a4" /></mesh><mesh position={[0.03, 0.09, L / 2]}><boxGeometry args={[0.06, 0.18, L]} /><meshBasicMaterial color="#d6c4b3" /></mesh>
  </group>;
}
