import * as THREE from 'three';

/** Regrades every picture into the app's colours: warm things become linen and stone, cool things become blue, dark things midnight.
    Shapes and shading stay. Flags keep their real colours, because a flag is its colours. */
const ramp = (stops: [number, string][]) => { const s = stops.map(([k, c]) => [k, new THREE.Color(c)] as const); return (l: number) => { const i = Math.max(1, s.findIndex(([k]) => k >= l)), [a, ca] = s[i - 1], [b, cb] = s[i]; return ca.clone().lerp(cb, Math.min(1, Math.max(0, (l - a) / (b - a)))); }; };
const LINEN = ramp([[0, '#0b0d17'], [0.3, '#3a3a4c'], [0.55, '#a3988f'], [0.78, '#e6d8ca'], [1.001, '#fffaf5']]), BLUE = ramp([[0, '#0b0d17'], [0.26, '#161a3a'], [0.48, '#363c78'], [0.7, '#8287b4'], [0.88, '#d2d4e4'], [1.001, '#fbfaff']]);
/** The things a model is about are drawn in the accent, so what changes stands out from what is only there for company. */
const VIVID = ramp([[0, '#0b0d17'], [0.24, '#14106b'], [0.46, '#2b24ff'], [0.68, '#6f78ff'], [0.86, '#c9ceff'], [1.001, '#fdfcff']]);
const hsl = { h: 0, s: 0, l: 0 };
export function tone(c: THREE.Color, main = false) {
  c.getHSL(hsl, THREE.SRGBColorSpace); const d = hsl.h * 360, light = hsl.l;
  /* yellow, orange, brown and skin are the warm half; reds, greens, blues and purples are the cool half */
  const warm = d > 14 && d < 68 ? Math.min(1, (d - 14) / 8, (68 - d) / 8) : 0, cool = Math.min(1, hsl.s * 2.2) * (1 - warm);
  const calm = LINEN(light).lerp(BLUE(light), cool); return main ? calm.lerp(VIVID(light), 0.78) : calm;
}
export const isFlag = (name: string) => /(^flag-|-flag$)/.test(name) && !/^(black|checkered|chequered|corner|triangular|white|golf)-/.test(name);
const urls = new Map<string, Promise<string>>();
/** The same regrade for flat pictures in lists and labels. */
export const tonedUrl = (name: string) => { if (!urls.has(name)) urls.set(name, fetch(`/things/${name}.svg`).then(r => (r.ok ? r.text() : Promise.reject())).then(t => `data:image/svg+xml,${encodeURIComponent(t.replace(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi, h => `#${tone(new THREE.Color(h)).getHexString()}`))}`).catch(() => `/things/${name}.svg`)); return urls.get(name)!; };
