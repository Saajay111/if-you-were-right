import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { outcome } from '@core/story.js';
import { parts } from '@core/universe.js';
import { Knob } from '../product/Controls';
import { useApp } from '../product/store';
import { Pic } from '../product/worlds/Pic';
import { Bold } from '../ui/Bold';
import { aloud, quiet, speak, useVoice } from '../ui/speak';
import { Iffy3D, type Motion } from './Iffy3D';

const SIZE = 78, BUBBLE = 300;
const find = (part: string) => { for (const el of document.querySelectorAll<HTMLElement>(`[data-part="${CSS.escape(part)}"]`)) { const r = el.getBoundingClientRect(); if (r.width && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth) return el; } return null; };
/** Iffy. Follows the pointer, flies to whatever it's explaining, and answers right-clicks. */
export function Guide() {
  const { story, lines, line, mood, thinking, ask, offer, next, hush, askIffy, takeOffer, set, u, id, refused } = useApp(), box = useRef<HTMLDivElement>(null), motion = useRef<Motion>({ vx: 0, vy: 0, lookX: 0, lookY: 0 }), mouse = useRef({ x: innerWidth * 0.5, y: innerHeight * 0.62, seen: false }), [side, setSide] = useState<'l' | 'r'>('r'), [up, setUp] = useState(false), [hold, setHold] = useState(false), now = lines[line];
  const live = useRef({ now, ask }); live.current = { now, ask };
  useEffect(() => { const f = (e: PointerEvent) => { mouse.current = { x: e.clientX, y: e.clientY, seen: true }; }; addEventListener('pointermove', f); return () => removeEventListener('pointermove', f); }, []);
  useEffect(() => { // bring the part into view before flying to it, and light it up while talking about it
    if (!now) return; const el = document.querySelector<HTMLElement>(`[data-part="${CSS.escape(now.part)}"]`); el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); el?.classList.add('lit'); return () => el?.classList.remove('lit');
  }, [now]);
  useEffect(() => setHold(false), [now]); // the words can vanish from under the pointer, and then it never "leaves" them
  // Iffy says each line out loud and moves on when it's finished. With the sound off, there's time to read instead.
  const voice = useVoice(s => s.on), [said, setSaid] = useState<unknown>(null), [at, setAt] = useState(-1), waits = offer.length > 0 && line === lines.length - 1, subtitled = Boolean(now) && voice && !(waits && said === now), spoken = now ? aloud(`${now.says} ${now.why ?? ''}`) : '';
  useEffect(() => { if (!now || !voice) return; setAt(-1); speak(spoken, () => setSaid(now), setAt); return quiet; }, [now, voice]);
  useEffect(() => { if (!now || hold || waits) return; const long = now.says.length + (now.why?.length ?? 0), t = setTimeout(next, voice ? (said === now ? 700 : 9000 + long * 130) : 2400 + long * 52); return () => clearTimeout(t); }, [now, hold, offer.length, voice, said]);
  useEffect(() => {
    let raf = 0, last = performance.now(), x = innerWidth / 2, y = innerHeight * 0.6, vx = 0, vy = 0; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const go = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000); last = t; const { now, ask } = live.current, edge = innerWidth; let tx = mouse.current.x + 20, ty = mouse.current.y + 18, focus = { x: mouse.current.x, y: mouse.current.y }, left = false;
      if (now) { const el = now.part === 'stage' ? null : find(now.part), r = el?.getBoundingClientRect(), s = document.querySelector('.stage')?.getBoundingClientRect(); if (r) { const right = r.right + SIZE + BUBBLE < edge; left = !right && r.left - SIZE - BUBBLE > 4; tx = right ? r.right + 4 : r.left - SIZE - 4; ty = r.top + r.height / 2 - SIZE / 2; focus = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; } else if (s) { tx = s.left + s.width / 2 - SIZE / 2 - BUBBLE / 2; ty = s.top + s.height * 0.2; focus = { x: tx + SIZE / 2, y: ty + 400 }; } }
      else if (!ask) { const c = document.querySelector('.card')?.getBoundingClientRect(); if (c && tx + SIZE > c.left && tx < c.right && ty < c.bottom) { if (c.left > SIZE + 10) tx = c.left - SIZE - 6; else ty = c.bottom + 6; } } // using a card shouldn't mean reading around Iffy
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
      <div className="iffy" ref={box} hidden={!u && (thinking || (Boolean(id) && !refused))} style={{ width: SIZE, height: SIZE }}>
        <Iffy3D mood={thinking ? (mood === 'working' ? 'working' : 'thinking') : mood} motion={motion} />
        <div aria-live="polite">{now && !subtitled && <div className={`bubble ${side} ${up ? 'up' : ''}`} key={`${id}-${line}-${now.says}`} onPointerEnter={() => setHold(true)} onPointerLeave={() => setHold(false)}>
          <p className={now.why ? 'head' : ''}><Bold text={now.says} /></p>{now.why && <p>{now.why}</p>}
          <div className="row">{offer.length > 0 && line === lines.length - 1 ? <button className="hot" onClick={() => { takeOffer(); hush(); }}>Show me</button> : null}<button onClick={next}>{line + 1 < lines.length ? 'Next' : 'Done'}</button>{line + 1 < lines.length && <><button className="quiet" onClick={hush}>Skip</button></>}{now.step !== undefined && <span className="num">{now.step + 1} of {story.length}</span>}</div>
        </div>}</div>
      </div>
      {now && subtitled && <div className="subtitles" key={`${id}-${line}-${now.says}`} onPointerEnter={() => setHold(true)} onPointerLeave={() => setHold(false)}><p>{[...spoken.matchAll(/\S+\s*/g)].map(w => <span key={w.index} className={at >= 0 && w.index > at ? 'later' : ''}>{w[0]}</span>)}</p><div className="row"><button onClick={next}>{line + 1 < lines.length ? 'Next' : 'Done'}</button>{line + 1 < lines.length && <button className="quiet" onClick={hush}>Skip</button>}</div></div>}
      {ask && u && <PartCard key={`${ask.part}${ask.x}`} part={ask.part} x={ask.x} y={ask.y} close={() => set({ ask: null })} send={t => { const about = ask.part; set({ ask: null }); void askIffy(t, about === 'stage' ? undefined : about); }} />}
    </>
  );
}
/** Click a part to find out what it is, change it, take it away, or ask about it. */
function PartCard({ part, x, y, close, send }: { part: string; x: number; y: number; close: () => void; send: (t: string) => void }) {
  const { u, off, toggle, run, base } = useApp(), { spec } = u, [t, set] = useState(''), ref = useRef<HTMLFormElement>(null), [at, setAt] = useState({ left: x, top: y }), info = parts(spec).find((p: any) => p.id === part), id = part.split(':')[1], e = part.startsWith('entity') ? spec.entities.find((v: any) => v.id === id) : null, key = part.startsWith('concern') ? `c_${id}` : part.startsWith('cell') ? `x_${id}` : id, means = spec.scene?.pieces?.[key]?.means;
  const knobs = spec.parameters.filter((p: any) => { const r = new RegExp(`\\b${p.id}\\b`); return part === `slider:${p.id}` || (e && r.test(`${e.rule ?? ''} ${e.start ?? ''} ${e.power ?? ''} ${id === spec.enter ? spec.arrive : ''}`)) || spec.concerns?.some((c: any) => c.id === id && c.care === p.id && part.startsWith('concern')); }).slice(0, 2), gone = off.includes(id);
  useEffect(() => { const f = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) close(); }, k = (e: KeyboardEvent) => e.key === 'Escape' && close(); addEventListener('pointerdown', f); addEventListener('keydown', k); return () => { removeEventListener('pointerdown', f); removeEventListener('keydown', k); }; }, []);
  useLayoutEffect(() => { const r = ref.current!.getBoundingClientRect(); setAt({ left: Math.max(12, Math.min(innerWidth - r.width - 12, x + 14)), top: Math.max(12, Math.min(innerHeight - r.height - 12, y - 24)) }); }, [part, x, y, gone]);
  return <form ref={ref} className="askbox" style={at} onSubmit={v => { v.preventDefault(); if (t.trim()) send(t.trim()); }}>
    <header>{e && <Pic look={e.look} size={30} />}<h2>{info?.name ?? 'This model'}</h2><button type="button" className="quiet x" aria-label="Close" onClick={close}>×</button></header>
    {e && spec.engine === 'machine' && <p>It {e.says}.</p>}{means && <p className={spec.engine === 'machine' ? 'why' : ''}>{means}</p>}
    {knobs.map((p: any) => <Knob key={p.id} p={p} />)}
    {e && spec.engine === 'machine' && <><label className="switch"><input type="checkbox" checked={!gone} onChange={() => toggle('off', id)} /><i />{gone ? 'Taken away. Put it back' : 'In the model. Take it away'}</label>{gone && <p className="outcome on"><Bold text={outcome(u, base, run)} /></p>}</>}
    <div className="say"><input type="text" id="askbox" aria-label={`Ask about ${info?.name ?? 'this'}`} maxLength={300} value={t} onChange={v => set(v.target.value)} placeholder="Ask Iffy about this" autoComplete="off" /><button aria-label="Ask">↵</button></div>
    <div className="quick">{['What is this in real life?', 'Why is it changing?'].map(q => <button type="button" key={q} onClick={() => send(q)}>{q}</button>)}</div>
  </form>;
}
