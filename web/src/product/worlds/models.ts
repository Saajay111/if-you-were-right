import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/** A plain block that stands in for a picture until it has loaded. */
const cache = new Map<string, THREE.BufferGeometry>();
export function model(color: string) { if (!cache.has(color)) { const g = new RoundedBoxGeometry(0.6, 0.6, 0.18, 2, 0.07).translate(0, 0.32, 0), c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); cache.set(color, g); } return cache.get(color)!; }
export const matte = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.04 });
