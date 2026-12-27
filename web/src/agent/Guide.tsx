import { useEffect, useRef, useState } from 'react';
import { parts } from '@core/universe.js';
import { useApp } from '../product/store';
import { Bold } from '../ui/Bold';
import { Iffy3D, type Motion } from './Iffy3D';

const SIZE = 78, BUBBLE = 300;
const find = (part: string) => { for (const el of document.querySelectorAll<HTMLElement>(`[data-part="${CSS.escape(part)}"]`)) { const r = el.getBoundingClientRect(); if (r.width && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth) return el; } return null; };
/** Iffy. Follows the pointer, flies to whatever it's explaining, and answers right-clicks. */
export function Guide() {
  const { story, lines, line, mood, thinking, ask, offer, next, hush, askIffy, takeOffer, set, u, id } = useApp(), box = useRef<HTMLDivElement>(null), motion = useRef<Motion>({ vx: 0, vy: 0, lookX: 0, lookY: 0 }), mouse = useRef({ x: innerWidth * 0.5, y: innerHeight * 0.62, seen: false }), [side, setSide] = useState<'l' | 'r'>('r'), [up, setUp] = useState(false), [hold, setHold] = useState(false), now = lines[line];
  const live = useRef({ now, ask }); live.current = { now, ask };
  useEffect(() => { const f = (e: PointerEvent) => { mouse.current = { x: e.clientX, y: e.clientY, seen: true }; }; addEventListener('pointermove', f); return () => removeEventListener('pointermove', f); }, []);
  useEffect(() => { // bring the part into view before flying to it, and light it up while talking about it
    if (!now) return; const el = document.querySelector<HTMLElement>(`[data-part="${CSS.escape(now.part)}"]`); el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); el?.classList.add('lit'); return () => el?.classList.remove('lit');
  }, [now]);
  useEffect(() => { if (!now || hold || (offer.length && line === lines.length - 1)) return; const t = setTimeout(next, 2400 + (now.says.length + (now.why?.length ?? 0)) * 52); return () => clearTimeout(t); }, [now, hold, offer.length]);
  useEffect(() => {
    let raf = 0, last = performance.now(), x = innerWidth / 2, y = innerHeight * 0.6, vx = 0, vy = 0; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const go = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000); last = t; const { now, ask } = live.current, stage = document.querySelector('.stage')?.getBoundingClientRect(), edge = stage && innerWidth > 1080 ? stage.right : innerWidth; let tx = mouse.current.x + 20, ty = mouse.current.y + 18, focus = { x: mouse.current.x, y: mouse.current.y }, left = false;
      if (now) { const el = now.part === 'stage' ? null : find(now.part), r = el?.getBoundingClientRect(), s = document.querySelector('.stage')?.getBoundingClientRect(); if (r) { const right = r.right + SIZE + BUBBLE < edge; left = !right && r.left - SIZE - BUBBLE > 4; tx = right ? r.right + 4 : r.left - SIZE - 4; ty = r.top + r.height / 2 - SIZE / 2; focus = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; } else if (s) { tx = s.left + s.width / 2 - SIZE / 2 - BUBBLE / 2; ty = s.top + s.height * 0.2; focus = { x: tx + SIZE / 2, y: ty + 400 }; } }
      else if (!ask) { const s = document.querySelector('.stage')?.getBoundingClientRect(); if (s && innerWidth > 1080) tx = Math.min(tx, s.right - SIZE - 6); } // reading the panel shouldn't mean reading around Iffy
      if (ask && !now) { tx = ask.x - SIZE - 6; ty = ask.y - 30; focus = { x: ask.x + 100, y: ask.y }; }
      tx = Math.min(innerWidth - SIZE - 4, Math.max(4, tx)); ty = Math.min(innerHeight - SIZE - 4, Math.max(4, ty));
      if (calm) { x = tx; y = ty; } else { const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let i = 0; i < n; i++) { vx += ((tx - x) * 90 - vx * 15) * h; vy += ((ty - y) * 90 - vy * 15) * h; x += vx * h; y += vy * h; } }
      const m = motion.current; m.vx = Math.max(-22, Math.min(22, vx / 45)); m.vy = Math.max(-22, Math.min(22, vy / 45)); m.lookX = Math.max(-1, Math.min(1, (focus.x - x - SIZE / 2) / 260)); m.lookY = Math.max(-1, Math.min(1, (focus.y - y - SIZE / 2) / 260));
      box.current?.style.setProperty('--edge', `${(12 - x).toFixed(1)}px`); if (box.current) box.current.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; setSide(left || (x + SIZE + BUBBLE + 10 > edge && x > BUBBLE) ? 'l' : 'r'); setUp(y > innerHeight - 230); raf = requestAnimationFrame(go);
    };
    raf = requestAnimationFrame(go); return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <>
      <div className="iffy" ref={box} style={{ width: SIZE, height: SIZE }}>
        <Iffy3D mood={thinking ? (mood === 'working' ? 'working' : 'thinking') : mood} motion={motion} />
        <div aria-live="polite">{now && <div className={`bubble ${side} ${up ? 'up' : ''}`} key={`${id}-${line}-${now.says}`} onPointerEnter={() => setHold(true)} onPointerLeave={() => setHold(false)}>
          <p className={now.why ? 'head' : ''}><Bold text={now.says} /></p>{now.why && <p>{now.why}</p>}
          <div className="row">{offer.length > 0 && line === lines.length - 1 ? <button className="hot" onClick={() => { takeOffer(); hush(); }}>Show me</button> : null}<button onClick={next}>{line + 1 < lines.length ? 'Next' : 'Done'}</button>{line + 1 < lines.length && <><button className="quiet" onClick={hush}>Skip</button></>}{now.step !== undefined && <span className="num">{now.step + 1} of {story.length}</span>}</div>
        </div>}</div>
      </div>
      {ask && u && <AskBox key={`${ask.part}${ask.x}`} name={parts(u.spec).find((p: any) => p.id === ask.part)?.name ?? 'this'} x={ask.x} y={ask.y} close={() => set({ ask: null })} send={t => { const about = ask.part; set({ ask: null }); void askIffy(t, about); }} />}
    </>
  );
}
function AskBox({ name, x, y, close, send }: { name: string; x: number; y: number; close: () => void; send: (t: string) => void }) {
  const [t, set] = useState(''), ref = useRef<HTMLFormElement>(null); useEffect(() => { const f = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) close(); }; const k = (e: KeyboardEvent) => e.key === 'Escape' && close(); addEventListener('pointerdown', f); addEventListener('keydown', k); return () => { removeEventListener('pointerdown', f); removeEventListener('keydown', k); }; }, []);
  return <form ref={ref} className="askbox" style={{ left: Math.max(116, Math.min(innerWidth - 336, x)), top: Math.min(innerHeight - 150, y) }} onSubmit={e => { e.preventDefault(); if (t.trim()) send(t.trim()); }}><label htmlFor="askbox">Ask about <b>{name}</b></label><div><input id="askbox" autoFocus maxLength={300} value={t} onChange={e => set(e.target.value)} placeholder="Why does this happen?" autoComplete="off" /><button aria-label="Ask">↵</button></div><div className="quick">{['What is this in real life?', 'Why is it changing?'].map(q => <button type="button" key={q} onClick={() => send(q)}>{q}</button>)}</div></form>;
}
