import NumberFlow from '@number-flow/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { outcome } from '@core/story.js';
import { nice } from '@core/util.js';
import { Bold } from '../ui/Bold';
import { Slider } from '../ui/Slider';
import { Mic, VoiceMound } from '../ui/VoiceMound';
import { clock, seek, useClock, usePlaying } from './clock';
import { useApp } from './store';
import { Pic } from './worlds/Pic';

export type Open = 'change' | 'idea' | 'questions' | null;
const Play = ({ on }: { on: boolean }) => <svg viewBox="0 0 24 24" aria-hidden="true">{on ? <path d="M8 5v14M16 5v14" stroke="currentColor" strokeWidth="4.5" /> : <path d="M7 4l13 8-13 8z" fill="currentColor" />}</svg>;
const shown = (p: any, v: number) => { const d = Math.max(0, Math.min(4, -Math.floor(Math.log10(p.step)))); return p.unit === '$' ? <>$<NumberFlow value={+v.toFixed(d)} /></> : <><NumberFlow value={+v.toFixed(d)} />{p.unit && <small>{p.unit}</small>}</>; };
export function Knob({ p }: { p: any }) { const value = useApp(s => s.values[p.id]), change = useApp(s => s.change); return <div className="knob" data-part={`slider:${p.id}`}><div><label><Pic look={p.look} size={20} />{p.name}</label><output className="num">{shown(p, value)}</output></div><Slider p={p} value={value} onChange={v => change({ [p.id]: v })} color="var(--accent)" /></div>; }

/** The few things you can do with a model. Nothing opens until you ask for it, so the model keeps the whole screen. */
export function Controls({ open, set }: { open: Open; set: (o: Open) => void }) {
  const { step, walk, hush, lines, line, ghost, show } = useApp(), box = useRef<HTMLDivElement>(null), now = lines[line]?.part;
  useEffect(() => { if (now?.startsWith('slider') || now?.startsWith('event')) set('change'); }, [now]);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && set(null); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const flip = (o: Open) => { hush(); set(open === o ? null : o); };
  return <div className="controls" ref={box}>
    <nav aria-label="Model controls">
      {step === null ? <button className="hot" onClick={() => { set(null); walk(0); }}><Play on={false} />Explain it</button> : <button className="hot" onClick={hush}><Play on />Stop</button>}
      <button aria-expanded={open === 'change'} onClick={() => flip('change')}>Change something</button>
      {ghost ? <button className="on" onClick={() => { show(null); set(null); }}>Stop comparing</button> : <button aria-expanded={open === 'idea'} onClick={() => flip('idea')}>Test my idea</button>}
    </nav>
    {open === 'change' && <Change close={() => set(null)} />}{open === 'idea' && !ghost && <Idea close={() => set(null)} />}
  </div>;
}
/** Where we are in the run. It sits under the question, thin and quiet. */
export function Time() {
  const { u, run } = useApp(), k = useClock(), playing = usePlaying(), { spec } = u; if (!clock.timed) return null;
  const count = spec.engine === 'steps' ? Math.max(run.steps.length, run.rival?.steps.length ?? 0) : null, unit = spec.time.unit.replace(/s$/, '').replace(/^./, (c: string) => c.toUpperCase()), end = count ?? spec.time.length, now = count ? Math.min(end, Math.floor(k * end) + 1) : Math.round(k * end * (end < 5 ? 10 : 1)) / (end < 5 ? 10 : 1);
  return <div className="time"><button onClick={() => { useApp.getState().hush(); playing ? seek(clock.k, false) : seek(k >= 1 ? 0 : k, true); }} aria-label={playing ? 'Pause' : k >= 1 ? 'Play again' : 'Play'}><Play on={playing} /></button><input className="slider" type="range" aria-label="Time" min={0} max={1} step={0.001} value={k} onChange={e => { if (useApp.getState().step !== null) useApp.getState().hush(); seek(Number(e.target.value), false); }} style={{ ['--c' as any]: 'var(--ink)', ['--at' as any]: `${k * 100}%` }} /><span className="num">{unit} {nice(now)} of {nice(end)}</span></div>;
}
/** The causes the student can change, and one sentence on what that did. */
function Change({ close }: { close: () => void }) {
  const { u, run, base, values, off, cut, toggle, reset } = useApp(), { spec } = u, moved = Boolean(off.length || cut.length) || spec.parameters.some((p: any) => Math.abs(values[p.id] - p.start) > p.step / 2), result = useMemo(() => (moved ? outcome(u, base, run) : null), [run, moved]);
  return <section className="card try"><header><h2>Change something</h2><button className="quiet" disabled={!moved} onClick={reset}>Reset</button><button className="quiet x" aria-label="Close" onClick={close}>×</button></header>
    {spec.parameters.map((p: any) => <Knob key={p.id} p={p} />)}
    {spec.events?.map((e: any) => <label className="switch" key={e.id} data-part={`event:${e.id}`}><input type="checkbox" checked={!off.includes(e.id)} onChange={() => toggle('off', e.id)} /><i />{e.name}</label>)}
    <p className={`outcome ${result ? 'on' : ''}`} role="status">{result ? <Bold text={result} /> : spec.engine === 'machine' ? 'Move a slider, or click a part and take it away.' : spec.engine === 'network' ? 'Move a slider, or cut a link in the model.' : 'Move a slider and watch the model.'}</p>
  </section>;
}
/** The student says how they think it works, and that version runs beside the model. */
function Idea({ close }: { close: () => void }) {
  const { whatIf, thinking, u } = useApp(), [t, setT] = useState(''), [voice, setVoice] = useState(false);
  const send = async (q: string) => { if (!q || thinking) return; setT(''); if (await whatIf(q)) close(); else setT(q); };
  return <section className="card idea"><header><h2>How do you think it works?</h2><button className="quiet x" aria-label="Close" onClick={close}>×</button></header><p>Say it your way, even if you aren’t sure. {u.spec.engine === 'machine' ? 'Iffy tries your idea on a second model, next to this one, so you can see what happens.' : 'Iffy builds a second model where you are right, next to this one.'}</p>
    {voice ? <VoiceMound onDone={q => { setVoice(false); void send(q); }} /> : <form onSubmit={e => { e.preventDefault(); void send(t.trim()); }}><input type="text" autoFocus aria-label="Your idea" maxLength={300} value={t} onChange={e => setT(e.target.value)} placeholder={thinking ? 'Iffy is building it' : 'I think…'} autoComplete="off" /><Mic disabled={thinking} onClick={() => setVoice(true)} /><button className="hot" disabled={thinking || !t.trim()}>Compare</button></form>}
  </section>;
}
