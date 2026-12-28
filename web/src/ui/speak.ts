import { create } from 'zustand';

/** Iffy's voice. It uses the voices already on the computer, so nothing is sent anywhere. */
const KEY = 'stranger-worlds.voice', can = 'speechSynthesis' in window, saved = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const canSpeak = can;
export const useVoice = create<{ on: boolean; toggle(): void }>((set, get) => ({ on: can && saved() !== 'off', toggle() { const on = !get().on; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* it just won't be remembered */ } if (!on) quiet(); set({ on }); } }));
if (can) speechSynthesis.getVoices(); // some browsers only start loading the list when asked
const NICE = ['Samantha', 'Ava', 'Allison', 'Microsoft Aria', 'Microsoft Zira', 'Karen', 'Daniel'];
const pick = () => { const all = speechSynthesis.getVoices().filter(v => v.lang.startsWith('en') && v.localService); return NICE.map(n => all.find(v => v.name.startsWith(n))).find(Boolean) ?? all.find(v => v.default) ?? all[0]; };
export const aloud = (t: string) => t.replace(/\*\*/g, '').replace(/[“”"]/g, '').replace(/\s+/g, ' ').trim();
let talking: SpeechSynthesisUtterance | null = null; // kept here, or Chrome can drop it halfway and never say it's finished
export function quiet() { talking = null; if (can) speechSynthesis.cancel(); }
/** Says it, then calls `done`. `word` hears where in the text each spoken word starts. Anything still being said is cut off first. */
export function speak(text: string, done: () => void, word: (at: number) => void) {
  quiet(); const u = new SpeechSynthesisUtterance(aloud(text)), v = pick(); if (v) u.voice = v; u.lang = v?.lang ?? 'en-US'; u.rate = 1.12; u.pitch = 1.1; u.onend = u.onerror = () => { if (talking === u) { talking = null; done(); } }; u.onboundary = e => { if (talking === u && e.name !== 'sentence') word(e.charIndex); }; talking = u; speechSynthesis.speak(u);
}
