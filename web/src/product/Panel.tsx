import NumberFlow from '@number-flow/react';
import { useMemo, useState } from 'react';
import { outcome, say } from '@core/story.js';
import { nice } from '@core/util.js';
import { Bold } from '../ui/Bold';
import { Slider } from '../ui/Slider';
import { Mic, VoiceMound } from '../ui/VoiceMound';
import { clock, seek, useClock, usePlaying } from './clock';
import { useApp } from './store';
import { Pic } from './worlds/Pic';

const show = (p: any, v: number) => { const d = Math.max(0, Math.min(4, -Math.floor(Math.log10(p.step)))); return p.unit === '$' ? <>$<NumberFlow value={+v.toFixed(d)} /></> : <><NumberFlow value={+v.toFixed(d)} />{p.unit && <small>{p.unit}</small>}</>; };
/** A sentence or two is enough. The model does the rest. */
const short = (t: string) => [...new Intl.Segmenter('en', { granularity: 'sentence' }).segment(t)].map(s => s.segment).reduce((a, s) => (!a || (a + s).length < 190 ? a + s : a), '').trim();

/** Everything beside the model is here to explain it: the short answer, how it works step by step, and what changes if you change it. */
export function Panel() {
  const { view } = useApp();
  return <aside className="panel" aria-label="Explanation"><div className="scroll">{view.answer && <section className="short"><h2>In short</h2><p>{short(view.answer)}</p></section>}<How /><Try /></div><Talk /></aside>;
}
/** The same steps Iffy walks through. Choose one and the model plays exactly that part. */
function How() {
  const { story, step, walk, hush } = useApp();
  return (
    <section className="how"><header><h2>How it works</h2>{step === null ? <button className="hot" onClick={() => walk(0)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z" fill="currentColor" /></svg>Show me</button> : <button className="quiet" onClick={hush}>Stop</button>}</header>
      <ol>{story.map((s, i) => <li key={s.id} className={step === i ? 'on' : step !== null && i < step ? 'told' : ''}><button aria-current={step === i ? 'step' : undefined} onClick={() => walk(i)}><i>{i + 1}</i><span><Bold text={s.says} />{s.change && say(s.change.from, s.change.unit) !== say(s.change.to, s.change.unit) && <small className="num">{[s.change.from, s.change.to, ...(s.change.end !== undefined ? [s.change.end] : [])].map(v => say(v, s.change!.unit)).join(' → ')}</small>}</span></button></li>)}</ol>
      <Time />
    </section>
  );
}
function Time() {
  const { u, run } = useApp(), k = useClock(), playing = usePlaying(), { spec } = u; if (!clock.timed) return null;
  const count = spec.engine === 'steps' ? Math.max(run.steps.length, run.rival?.steps.length ?? 0) : null, unit = spec.time.unit.replace(/s$/, '').replace(/^./, (c: string) => c.toUpperCase()), end = count ?? spec.time.length, now = count ? Math.min(end, Math.floor(k * end) + 1) : Math.round(k * end * (end < 5 ? 10 : 1)) / (end < 5 ? 10 : 1);
  return <div className="time"><button onClick={() => { useApp.getState().hush(); playing ? seek(clock.k, false) : seek(k >= 1 ? 0 : k, true); }} aria-label={playing ? 'Pause' : k >= 1 ? 'Play again' : 'Play'}><svg viewBox="0 0 24 24">{playing ? <path d="M8 5v14M16 5v14" stroke="currentColor" strokeWidth="4.5" /> : <path d="M7 4l13 8-13 8z" fill="currentColor" />}</svg></button><input className="slider" type="range" aria-label="Time" min={0} max={1} step={0.001} value={k} onChange={e => { if (useApp.getState().step !== null) useApp.getState().hush(); seek(Number(e.target.value), false); }} style={{ ['--c' as any]: 'var(--ink)', ['--at' as any]: `${k * 100}%` }} /><span className="num">{unit} {nice(now)} of {nice(end)}</span></div>;
}
/** The causes the student can change, and one sentence on what that did. */
function Try() {
  const { u, run, base, values, off, cut, change, toggle, reset } = useApp(), { spec } = u, moved = Boolean(off.length || cut.length) || spec.parameters.some((p: any) => Math.abs(values[p.id] - p.start) > p.step / 2), result = useMemo(() => (moved ? outcome(u, base, run) : null), [run, moved]);
  return (
    <section className="try"><header><h2>Change something</h2><button className="quiet" disabled={!moved} onClick={reset}>Reset</button></header>
      {spec.parameters.map((p: any) => <div className="knob" key={p.id} data-part={`slider:${p.id}`}><div><label><Pic look={p.look} size={20} />{p.name}</label><output className="num">{show(p, values[p.id])}</output></div><Slider p={p} value={values[p.id]} onChange={v => change({ [p.id]: v })} color="var(--accent)" /></div>)}
      {spec.events?.map((e: any) => <label className="switch" key={e.id} data-part={`event:${e.id}`}><input type="checkbox" checked={!off.includes(e.id)} onChange={() => toggle('off', e.id)} /><i />{e.name}</label>)}
      <p className={`outcome ${result ? 'on' : ''}`} role="status">{result ? <Bold text={result} /> : spec.engine === 'network' ? 'Move a slider, or cut a link in the model. What it does shows up here.' : 'Move a slider. What it does shows up here.'}</p>
    </section>
  );
}
/** One box for both kinds of talking: ask Iffy, or say how you think it works and see that beside the model. */
function Talk() {
  const { askIffy, whatIf, thinking, error, ghost, show: compare, set } = useApp(), [mode, setMode] = useState<'ask' | 'idea'>('ask'), [t, setT] = useState(''), [voice, setVoice] = useState(false), ask = mode === 'ask';
  const send = async (q: string) => { if (!q || thinking) return; setT(''); if (!(await (ask ? askIffy(q) : whatIf(q)))) setT(q); };
  return (
    <div className="talk">
      {error && <p className="bad" role="alert">{error}<button className="quiet" onClick={() => set({ error: null })}>Close</button></p>}
      {ghost ? <div className="comparing"><p>Comparing with your idea: <b>{ghost.says}</b></p><button className="hot" onClick={() => compare(null)}>Stop comparing</button></div> : voice ? <VoiceMound onDone={q => { setVoice(false); void send(q); }} /> : <>
        <div className="modes" role="tablist"><button role="tab" aria-selected={ask} onClick={() => setMode('ask')}>Ask Iffy</button><button role="tab" aria-selected={!ask} onClick={() => setMode('idea')}>Test my idea</button></div>
        <form onSubmit={e => { e.preventDefault(); void send(t.trim()); }}><input type="text" aria-label={ask ? 'Ask Iffy' : 'Your idea'} maxLength={300} value={t} onChange={e => setT(e.target.value)} placeholder={thinking ? 'Iffy is thinking' : ask ? 'Ask, or right-click a part' : 'I think…'} autoComplete="off" /><Mic disabled={thinking} onClick={() => { useApp.getState().hush(); setVoice(true); }} /><button className="hot" disabled={thinking || !t.trim()}>{ask ? 'Ask' : 'Compare'}</button></form></>}
    </div>
  );
}
