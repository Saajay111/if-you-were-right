import { useEffect, useMemo, useState } from 'react';
import { nice, withUnit } from '@core/util.js';
import { Guide } from '../agent/Guide';
import { IffyMark } from '../agent/IffyMark';
import { along } from '../ui/Chart';
import { tick, useClock } from './clock';
import { Making } from './Making';
import { Panel } from './Panel';
import { Start } from './Start';
import { tint, useApp } from './store';
import { Strip, Timeline } from './Strip';
import { hit } from './worlds/bits';
import { Pic } from './worlds/Pic';
import { Stage } from './worlds/Stage';
import './product.css';

export function Product() {
  const { id, u, view, question, error, refused, open, set, fresh } = useApp(), ready = Boolean(u);
  useEffect(() => { const go = () => { const want = location.hash.split('/')[1]; if (want && want !== useApp.getState().id) void open(want); else if (!want && useApp.getState().id) fresh(); }; go(); addEventListener('hashchange', go); return () => removeEventListener('hashchange', go); }, []);
  useEffect(() => { let raf = 0, last = performance.now(); const f = (t: number) => { tick(Math.min(0.1, (t - last) / 1000), t); last = t; raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf); }, []);
  // Right-click anything to ask about it. 3D things note themselves in `hit` just before this runs.
  const menu = (e: React.MouseEvent) => { const t = e.target as HTMLElement; if (!ready || t.closest('.askbox, textarea, input[type=text], .chat input')) return; e.preventDefault(); const part = t.closest<HTMLElement>('[data-part]')?.dataset.part ?? (performance.now() - hit.time < 80 ? hit.part : 'stage'), r = t.getBoundingClientRect(), key = !e.clientX && !e.clientY; useApp.getState().hush(); set({ ask: { part, x: key ? r.left + 40 : e.clientX, y: key ? r.top + 20 : e.clientY } }); };
  return (
    <div className="app grid-paper" onContextMenu={menu}>
      <Rail />
      {ready ? <>
        <main className="play"><header className="title"><h1>{question}</h1><p>{view.universe.metaphor}</p></header><div className="stage" data-part="stage"><Stage />{useApp.getState().ghost && <Split />}</div><Timeline /><Strip /><Chat /></main><Panel /></> : id && !refused ? <Making /> : <Start key={refused?.question ?? error ?? ''} />}
      <Guide />
    </div>
  );
}
const Split = () => <div className="split"><span>The model</span><span>Yours: {useApp(s => s.ghost?.says)}</span></div>;
function Rail() {
  const { list, id, forget, fresh, u } = useApp(), ready = Boolean(u);
  return <nav className="rail" aria-label="This universe and your questions"><a className="brand" href="#"><IffyMark />If You Were Right</a><button className="new" onClick={fresh}>New question</button>{ready && <Cast />}{ready && <Path />}
    <section className="asked"><h2>Your questions</h2><ul>{list.map(s => <li key={s.id} className={s.id === id ? 'on' : ''}><a href={`#product/${s.id}`} aria-current={s.id === id ? 'page' : undefined}><span className="disc">{s.icon ? <Pic look={s.icon} size={20} /> : <b>?</b>}</span><span>{s.question}{s.title && <small>{s.title}</small>}</span></a><button aria-label={`Remove “${s.question}” from the list`} onClick={() => forget(s.id)}>×</button></li>)}</ul>{!list.length && <p className="hint">Each question you ask is saved here.</p>}</section></nav>;
}
/** Who is who in the scene: the picture, its name, how much there is now, and what moves it. */
function Cast() {
  const { u, run } = useApp(), k = useClock(), { spec } = u, timed = spec.engine === 'system' || spec.engine === 'network';
  const why = useMemo(() => spec.engine !== 'system' ? {} : Object.fromEntries(spec.entities.map((b: any) => { const by = (s: number) => spec.entities.filter((a: any) => a.id !== b.id && u.pushes(a.id, b.id, run) === s).map((a: any) => a.name); return [b.id, { up: by(1), down: by(-1) }]; })), [u, run]) as Record<string, { up: string[]; down: string[] }>;
  if (spec.message) return null; const steps = spec.engine === 'steps', most = timed ? Math.max(1e-9, ...spec.entities.flatMap((e: any) => run.entities[e.id])) : 1;
  return <section className="cast"><h2>{spec.engine === 'choice' ? 'The options' : spec.engine === 'game' ? 'The two sides' : steps ? 'What you see' : 'What you see, right now'}</h2><ul>{spec.entities.map((e: any) => { const s = timed ? run.entities[e.id] : null, now = s && along(s, k), top = spec.engine === 'network' ? most : s && Math.max(1e-9, ...s), w = why[e.id]; return (
    <li key={e.id} data-part={steps && !spec.links.length ? undefined : `entity:${e.id}`} tabIndex={0}><span className="disc"><Pic look={e.look} size={26} /></span><div><b>{e.name}</b>{s && <><span className="num">{withUnit(now!, spec.engine === 'network' ? spec.unit : e.unit)}</span><i className="bar"><i style={{ width: `${Math.min(100, Math.max(0, (100 * now!) / top!))}%`, background: tint(spec, e.id) }} /></i></>}{spec.engine === 'choice' && <span className="num">score {nice(run.entities[e.id][0])}</span>}{w && w.up.length > 0 && <small className="up">Raised by {w.up.join(', ')}</small>}{w && w.down.length > 0 && <small className="down">Lowered by {w.down.join(', ')}</small>}</div></li>); })}</ul>{timed && <p className="hint">{spec.engine === 'network' ? 'A full bar is the most any place reaches.' : 'A full bar is the most there is in this run.'}</p>}</section>;
}
/** What to do next, ticked off as it happens. */
function Path() {
  const { view, moved, done, found } = useApp(), uni = view.universe, todo: [string, boolean, string?][] = [['Move a slider and watch', moved], ...(uni.discoveries.length ? [['Find what’s hidden', found.length === uni.discoveries.length, `${found.length} of ${uni.discoveries.length}`] as [string, boolean, string]] : []), ...(uni.goals.length ? [['Reach the goals', done.length >= uni.goals.length, `${Math.min(done.length, uni.goals.length)} of ${uni.goals.length}`] as [string, boolean, string]] : []), ['Test your own idea', view.ideas.length > 0]], next = todo.findIndex(t => !t[1]);
  return <section className="path"><h2>What to do</h2><ol>{todo.map(([t, ok, n], i) => <li key={t} className={ok ? 'ok' : i === next ? 'next' : ''}><b>{ok ? '✓' : i + 1}</b>{t}{n && <span className="num">{n}</span>}</li>)}</ol></section>;
}
/** General questions about the whole session. */
function Chat() {
  const { view, askIffy, thinking, error, set } = useApp(), [t, setT] = useState(''), [log, setLog] = useState(false), say = useApp(s => s.say);
  return (
    <div className="chat">
      {log && view.chat.length > 0 && <div className="log">{view.chat.map((c: any, i: number) => <div key={i}><b>{c.text}</b><p>{c.reply}</p><button className="quiet" onClick={() => { setLog(false); say(c.steps ?? [{ part: 'stage', says: c.reply }]); }}>Show me again</button></div>)}</div>}
      {error && <p className="bad" role="alert">{error}<button className="quiet" onClick={() => set({ error: null })}>Close</button></p>}
      <form onSubmit={async e => { e.preventDefault(); const q = t.trim(); if (!q || thinking) return; setT(''); if (!(await askIffy(q))) setT(q); }}><input type="text" aria-label="Ask Iffy" maxLength={300} value={t} onChange={e => setT(e.target.value)} placeholder={thinking ? 'Iffy is thinking' : 'Ask Iffy anything, or right-click something to ask about it'} autoComplete="off" />{view.chat.length > 0 && <button type="button" className="quiet" aria-expanded={log} onClick={() => setLog(!log)}>{log ? 'Hide' : 'Earlier'}</button>}<button className="hot" disabled={thinking || !t.trim()}>Ask</button></form>
    </div>
  );
}
