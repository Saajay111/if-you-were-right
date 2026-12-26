import { useEffect, useState } from 'react';
import { Guide } from '../agent/Guide';
import { IffyMark } from '../agent/IffyMark';
import { tick } from './clock';
import { Making } from './Making';
import { Panel } from './Panel';
import { Start } from './Start';
import { useApp } from './store';
import { Strip, Timeline } from './Strip';
import { hit } from './worlds/bits';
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
  const { list, id, forget, fresh } = useApp();
  return <nav className="rail" aria-label="Your questions"><a className="brand" href="#"><IffyMark />If You Were Right</a><button className="new" onClick={fresh}>New question</button><ul>{list.map(s => <li key={s.id} className={s.id === id ? 'on' : ''}><a href={`#product/${s.id}`} aria-current={s.id === id ? 'page' : undefined}>{s.question}{s.title && <small>{s.title}</small>}</a><button aria-label={`Remove “${s.question}” from the list`} onClick={() => forget(s.id)}>×</button></li>)}</ul>{!list.length && <p className="hint">Each question you ask becomes a session here.</p>}</nav>;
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
