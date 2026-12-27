// Speak instead of typing. A mound of letters rises with your voice, and each word it hears flies out into place.
// The look comes from "Glyph Mound Voice Input" by Kedhareswer Naidu on 21st.dev. The original plays a scripted sentence.
// This one listens for real: the browser's speech recognition gives the words, and the microphone's loudness moves the mound.
import { useEffect, useRef, useState } from 'react';
import './voice.css';

const Recognizer: any = typeof window === 'undefined' ? null : (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
/** Browsers only listen on localhost or https, and Firefox can't turn speech into text at all. */
export const canListen = () => Boolean(Recognizer && window.isSecureContext);

export function Mic({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return canListen() ? <button type="button" className="mic" aria-label="Speak instead of typing" title="Speak instead of typing" disabled={disabled} onClick={onClick}><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="9" y="2.5" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0 0 14 0" /><path d="M12 18v3.5" /></svg></button> : null;
}

const smooth = (v: number) => { const x = Math.min(1, Math.max(0, v)); return x * x * (3 - 2 * x); };
const noise = (a: number, b: number, c: number) => { const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return s - Math.floor(s); };
// Light marks around the edge, letters on the sides, heavy signs in the middle.
const TIERS = [".,:;~-=+'", '()/|1?ijltfrxvnuczj', 'JUYXCLQ0Zmwqpdbkhao', '*#%&8$BMW@'];
const glyph = (v: number) => { const t = TIERS[v < 0.12 ? 0 : v < 0.38 ? 1 : v < 0.62 ? 2 : 3]; return t[(Math.random() * t.length) | 0]; };
const WHY: Record<string, string> = { 'not-allowed': 'The microphone is blocked. Allow it next to the address bar, then try again.', 'service-not-allowed': 'This browser doesn’t allow speech recognition.', 'audio-capture': 'I can’t find a microphone.', network: 'Speech recognition needs the internet.', 'no-speech': 'I didn’t hear anything. Try again a little closer.' };
type Spark = { born: number; dur: number; x0: number; y0: number; cx: number; cy: number; x1: number; y1: number; size: number };

export function VoiceMound({ onDone, max = 300 }: { onDone: (text: string) => void; max?: number }) {
  const card = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), stop = useRef<() => void>(() => {}), spots = useRef<(HTMLSpanElement | null)[]>([]);
  const [words, setWords] = useState<string[]>([]), [phase, setPhase] = useState<'listening' | 'thinking' | 'error'>('listening'), [secs, setSecs] = useState(0), [why, setWhy] = useState('');
  const live = useRef({ level: 0, fall: Infinity, flown: 0, words: [] as string[], phase: 'listening' }), done = useRef(onDone); done.current = onDone; live.current.words = words; live.current.phase = phase;

  // Ears: words from the browser, loudness from the microphone.
  useEffect(() => {
    let over = false, ending = false, text = '', stream: MediaStream | null = null, audio: AudioContext | null = null, timer = 0, late = 0; const rec = new Recognizer(), began = performance.now();
    const finish = () => { if (over) return; over = true; done.current(text.trim().slice(0, max)); };
    const end = () => { if (ending) return; ending = true; setPhase('thinking'); live.current.fall = performance.now(); try { rec.stop(); } catch { /* it had stopped already */ } late = window.setTimeout(finish, 2600); };
    stop.current = end; rec.lang = navigator.language || 'en-US'; rec.continuous = true; rec.interimResults = true;
    let quiet = 0; const hush = () => { clearTimeout(quiet); quiet = window.setTimeout(end, text ? 2600 : 9000); }; // stops by itself once you do
    rec.onresult = (e: any) => { text = Array.from(e.results as any[]).map(r => r[0].transcript.trim()).join(' ').replace(/\s+/g, ' ').trim(); if (text) text = text[0].toUpperCase() + text.slice(1); setWords(text.split(' ').filter(Boolean)); if (!ending) hush(); if (text.length >= max) end(); };
    rec.onerror = (e: any) => { if (over || e.error === 'aborted' || (e.error === 'no-speech' && text)) return; over = true; clearTimeout(quiet); setWhy(WHY[e.error] ?? 'Listening didn’t work. You can still type.'); setPhase('error'); };
    rec.onend = () => { if (over) return; ending = true; setPhase('thinking'); clearTimeout(quiet); clearTimeout(late); late = window.setTimeout(finish, text ? 700 : 0); };
    try { rec.start(); hush(); } catch { over = true; setWhy('Listening didn’t work. You can still type.'); setPhase('error'); }
    timer = window.setInterval(() => setSecs(Math.floor((performance.now() - began) / 1000)), 250);
    navigator.mediaDevices?.getUserMedia({ audio: true }).then(s => {
      if (over) return s.getTracks().forEach(t => t.stop()); stream = s; audio = new AudioContext(); const ear = audio.createAnalyser(), data = new Float32Array(512); ear.fftSize = 512; audio.createMediaStreamSource(s).connect(ear);
      const hear = () => { if (over || !audio) return; ear.getFloatTimeDomainData(data); let sum = 0; for (const x of data) sum += x * x; const now = Math.min(1, Math.sqrt(sum / data.length) * 9), l = live.current; l.level += (now - l.level) * (now > l.level ? 0.35 : 0.08); requestAnimationFrame(hear); }; hear();
    }).catch(() => { /* the words still work without the loudness */ });
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { over = true; done.current(''); } }; addEventListener('keydown', key);
    return () => { over = true; clearInterval(timer); clearTimeout(quiet); clearTimeout(late); removeEventListener('keydown', key); rec.onend = rec.onresult = rec.onerror = null; try { rec.abort(); } catch { /* not started */ } stream?.getTracks().forEach(t => t.stop()); void audio?.close(); };
  }, [max]);

  // The mound and the sparks that carry each word to its place.
  useEffect(() => {
    const box = card.current!, el = canvas.current!, g = el.getContext('2d')!, still = matchMedia('(prefers-reduced-motion: reduce)').matches; let w = 0, h = 0, dpr = 1, raf = 0, sparks: Spark[] = []; const chars: string[] = [], t0 = performance.now();
    const size = () => { const r = box.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2); w = r.width; h = r.height; el.width = Math.round(w * dpr); el.height = Math.round(h * dpr); }; size(); const ro = new ResizeObserver(size); ro.observe(box);
    const half = () => Math.min(w * 0.33, 260), middle = (t: number) => w * 0.5 + half() * (still ? 0 : 0.1 * Math.sin(t * 0.9) + 0.06 * Math.sin(t * 2.3 + 1));
    const height = (x: number, t: number) => { const c = middle(t), s = half(), d = Math.abs(x - c) / s, a = d < 1 ? (1 - d) ** 1.15 : 0, b = Math.exp(-(((x - c) / (s * 0.45)) ** 2)), side = still ? 0 : 0.3 * Math.exp(-(((x - c - s * 0.3 * Math.sin(t * 1.3 + 1)) / (s * 0.18)) ** 2)); return (0.6 * a + 0.4 * b + side) / 1.05; };
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw); const l = live.current, t = (now - t0) / 1000, sink = l.fall < Infinity ? 1 - 0.8 * smooth((now - l.fall) / 900) : 1, loud = 0.42 + 0.75 * l.level + (still ? 0 : 0.05 * Math.sin(t * 7)), env = l.phase === 'error' ? 0 : smooth(t / 0.8) * sink, tall = Math.min(h * 0.62, 84) * loud * env; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
      if (env > 0.01) {
        const cw = 5.4, rh = 8, cols = Math.floor((w - 8) / cw), left = (w - cols * cw) / 2, rows = 13, base = h - 6, c = middle(t), s = half(); g.font = '500 8.4px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
        for (let i = 0; i < cols; i++) {
          const x = left + (i + 0.5) * cw; if (Math.abs(x - c) > s * 1.25) continue; const top = tall * height(x, t), floor = env * Math.exp(-(((x - c) / s) ** 8));
          for (let r = 0; r < rows; r++) {
            const y = r * rh + rh / 2, d = top - y; let v = d > 0 ? Math.min(1, d / 30 + 0.3) : -1, a: number; if (!r && floor > 0.2) v = Math.max(v, 0.18 + 0.3 * floor);
            if (v < 0) { if (d < -15 || still || noise(i * rows + r, Math.floor(t * 9), 3) > 0.08 + 0.12 * l.level) continue; v = 0.05; a = 0.35 * env; } else { const n = still ? 0.7 : noise(i, r, Math.floor(t * 12)); if (r && n < 0.1 * (1 - v)) continue; v = Math.min(1, v * (0.75 + 0.4 * n)); a = (0.22 + 0.78 * v) * Math.min(1, env * 3); }
            const k = i * rows + r; if (!chars[k] || (!still && Math.random() < 0.32)) chars[k] = glyph(v); g.fillStyle = v > 0.86 ? `rgba(124,134,255,${a.toFixed(3)})` : `rgba(250,240,230,${a.toFixed(3)})`; g.fillText(chars[k], x, base - y + 2);
          }
        }
      }
      while (l.flown < l.words.length) { // a new word: send it on its way
        const span = spots.current[l.flown]; if (!span) break; const word = l.words[l.flown++], b = box.getBoundingClientRect(), r = span.getBoundingClientRect(); if (still || l.phase === 'error') continue; const c = middle(t);
        for (let k = 0; k < Math.min(30, 14 + word.length * 2); k++) { const x0 = c + (Math.random() - 0.5) * half() * 0.45, y0 = h - 6 - tall * height(x0, t), x1 = r.left - b.left + Math.random() * r.width, y1 = r.top - b.top + r.height * (0.2 + 0.6 * Math.random()); sparks.push({ born: now + Math.random() * 220, dur: 380 + Math.random() * 220, x0, y0, cx: (x0 + x1) / 2 + (Math.random() - 0.3) * 60, cy: Math.min(y0, y1) - 6 - Math.random() * 26, x1, y1, size: 1.5 + Math.random() * 1.2 }); }
      }
      const at = (p: Spark, u: number) => { const q = u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2, a = 1 - q; return [a * a * p.x0 + 2 * a * q * p.cx + q * q * p.x1, a * a * p.y0 + 2 * a * q * p.cy + q * q * p.y1]; };
      sparks = sparks.filter(p => (now - p.born) / p.dur < 1.45); for (const p of sparks) { const u = (now - p.born) / p.dur; if (u < 0) continue; const fade = u <= 1 ? 1 : 1 - (u - 1) / 0.45, [x, y] = at(p, Math.min(1, u)), [bx, by] = at(p, Math.max(0, Math.min(1, u) - 0.07)); g.strokeStyle = `rgba(124,134,255,${(0.45 * fade).toFixed(3)})`; g.lineWidth = p.size * 0.7; g.beginPath(); g.moveTo(bx, by); g.lineTo(x, y); g.stroke(); g.fillStyle = `rgba(250,240,230,${(0.95 * fade).toFixed(3)})`; g.fillRect(x - p.size / 2, y - p.size / 2, p.size, p.size); }
    };
    raf = requestAnimationFrame(draw); return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);

  return (
    <div ref={card} className={`mound ${phase}`} role="group" aria-label="Voice input">
      <p aria-live="polite">{phase === 'error' ? why : words.length ? words.map((x, i) => <span key={i} ref={e => { spots.current[i] = e; }}>{x} </span>) : <i>Listening. Ask it out loud</i>}</p>
      <canvas ref={canvas} aria-hidden />
      <span className="clock">{phase === 'error' ? '' : phase === 'thinking' ? 'got it' : `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`}</span>
      {phase === 'error' ? <button type="button" className="close" onClick={() => onDone('')}>Type instead</button> : <button type="button" className="halt" aria-label="Stop listening" autoFocus disabled={phase === 'thinking'} onClick={() => stop.current()}><i /></button>}
    </div>
  );
}
