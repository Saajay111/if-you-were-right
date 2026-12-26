import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { kindOf } from '@core/things.js';
import { model } from './models';

/** Turns a flat drawing into a solid toy: every colour is its own slab, and later ones stick out a little further on both sides. */
const loader = new SVGLoader(), drawings = new Map<string, Promise<string | null>>(), made = new Map<string, Promise<THREE.BufferGeometry | null>>(), ready = new Map<string, THREE.BufferGeometry>();
const text = (name: string) => { if (!drawings.has(name)) drawings.set(name, fetch(`/things/${name}.svg`).then(r => (r.ok ? r.text() : null)).catch(() => null)); return drawings.get(name)!; };
const CREAM = new THREE.Color('#f3e6c8'), hsl = { h: 0, s: 0, l: 0 };
/** Pull bright emoji colours towards the app's warm, dusty palette without losing what they are. */
const grade = (c: THREE.Color) => { c.getHSL(hsl, THREE.SRGBColorSpace); return c.setHSL(hsl.h, hsl.s * 0.8, hsl.l * 0.96, THREE.SRGBColorSpace).lerp(CREAM, 0.07); };
async function solid(name: string, tint: string | null, rough: boolean) {
  const svg = await text(name); if (!svg) return null;
  const paths = loader.parse(svg).paths.filter(p => (p.userData as any)?.style.fill !== 'none'), gap = Math.min(0.012, 0.13 / Math.max(1, paths.length)), box = new THREE.Box2(), shapes = paths.map(p => ({ p, list: p.toShapes() }));
  for (const s of shapes) for (const x of s.list) for (const v of x.getPoints(4)) box.expandByPoint(v); if (box.isEmpty()) return null;
  const size = box.getSize(new THREE.Vector2()), k = 1 / Math.max(size.y, size.x / 1.2), parts: THREE.BufferGeometry[] = [];
  shapes.forEach(({ p, list }, i) => {
    if (!list.length) return; const deep = (0.085 + i * gap) / k, g = new THREE.ExtrudeGeometry(list, { depth: deep * 2, bevelEnabled: false, curveSegments: rough ? 3 : 8 }); g.deleteAttribute('uv'); g.clearGroups();
    g.translate(-(box.min.x + size.x / 2), -box.max.y, -deep).rotateX(Math.PI).scale(k, k, k);
    const c = tint ? new THREE.Color(tint) : grade(new THREE.Color().copy(p.color)), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let j = 0; j < n; j++) c.toArray(a, j * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g);
  });
  if (!parts.length) return null; const out = mergeGeometries(parts); parts.forEach(g => g.dispose()); return out;
}
/** A picture as a mesh about 1 unit tall, standing on y = 0 and facing the viewer. Shows a plain stand-in until it has loaded. */
export function useThing(name: string, color: string, rough = false) {
  const flat = kindOf(name) === 'glyph', key = `${name}|${flat ? color : ''}|${rough}`, [, seen] = useState('');
  useEffect(() => { let on = true; if (!ready.has(key)) { if (!made.has(key)) made.set(key, solid(name, flat ? color : null, rough).catch(() => null)); void made.get(key)!.then(g => { if (g) ready.set(key, g); if (on) seen(key); }); } return () => { on = false; }; }, [key]);
  return ready.get(key) ?? model(color);
}
