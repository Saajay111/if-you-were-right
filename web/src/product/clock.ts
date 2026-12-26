import { useSyncExternalStore } from 'react';
/** Where we are in the run, from 0 to 1. The 3D scene reads it every frame; the page redraws less often. */
export const clock = { k: 0, playing: true, seconds: 16, timed: true };
const ears = new Set<() => void>(); let shown = 0, last = 0;
const tell = () => { shown = clock.k; ears.forEach(f => f()); };
export const seek = (k: number, playing = clock.playing) => { clock.k = Math.min(1, Math.max(0, k)); clock.playing = playing; tell(); };
export function tick(dt: number, now: number) { if (clock.playing && clock.timed) { clock.k = Math.min(1, clock.k + dt / clock.seconds); if (clock.k >= 1) { clock.playing = false; tell(); } } if (now - last > 40 && shown !== clock.k) { last = now; tell(); } }
const hear = (f: () => void) => { ears.add(f); return () => { ears.delete(f); }; };
export const useClock = () => useSyncExternalStore(hear, () => shown);
export const usePlaying = () => useSyncExternalStore(hear, () => clock.playing);
