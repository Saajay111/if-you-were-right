import { useEffect, useState } from 'react';
import { Guide } from '../agent/Guide';
import { IffyMark } from '../agent/IffyMark';
import { tick } from './clock';
import { Controls, Time, type Open } from './Controls';
import { Making } from './Making';
import { Start } from './Start';
import { useApp } from './store';
import { hit } from './worlds/bits';
import { Pic } from './worlds/Pic';
import { Stage } from './worlds/Stage';
import './product.css';

export function Product() {
  const { id, u, question, error, refused, ghost, ask, open, set, fresh } = useApp(), ready = Boolean(u);
  useEffect(() => { const go = () => { const want = location.hash.split('/')[1]; if (want && want !== useApp.getState().id) void open(want); else if (!want && useApp.getState().id) fresh(); }; go(); addEventListener('hashchange', go); return () => removeEventListener('hashchange', go); }, []);
  useEffect(() => { let raf = 0, last = performance.now(); const f = (t: number) => { tick(Math.min(0.1, (t - last) / 1000), t); last = t; raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf); }, []);
  // Right-click anything to ask about it. 3D things note themselves in `hit` just before this runs.
  const menu = (e: React.MouseEvent) => { const t = e.target as HTMLElement; if (!ready || t.closest('.askbox, textarea, input[type=text]')) return; e.preventDefault(); const near = t.closest<HTMLElement>('[data-part]')?.dataset.part, part = near && near !== 'stage' ? near : performance.now() - hit.time < 250 ? hit.part : 'stage', r = t.getBoundingClientRect(), key = !e.clientX && !e.clientY; useApp.getState().hush(); set({ ask: { part, x: key ? r.left + 40 : e.clientX, y: key ? r.top + 20 : e.clientY } }); };
  const [panel, setPanel] = useState<Open>(null); useEffect(() => setPanel(null), [id]); useEffect(() => { if (ask) setPanel(null); }, [ask]); // one card at a time
  return (
    <div className={`app grid-paper ${ready ? 'full' : ''}`} onContextMenu={menu}>
      {ready ? <main className="play">
        <div className="stage" data-part="stage"><Stage />{ghost && <Split says={ghost.says} tried={u.spec.engine === 'machine'} />}</div>
        <header className="bar"><a className="brand" href="#" aria-label="If You Were Right, home"><IffyMark /></a><div className="asking"><h1>{question}</h1><Time /></div><Controls open={panel} set={setPanel} /><div className="more"><button className="icon" aria-expanded={panel === 'questions'} aria-label="Your questions" title="Your questions" onClick={() => setPanel(panel === 'questions' ? null : 'questions')}><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h10" /></svg></button><button className="icon" aria-label="New question" title="New question" onClick={fresh}><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg></button></div></header>
        {panel === 'questions' && <><button className="shade" aria-label="Close your questions" onClick={() => setPanel(null)} /><div className="drawer"><Asked /></div></>}
        {error && <p className="oops" role="alert">{error}<button className="quiet" onClick={() => set({ error: null })}>Close</button></p>}
      </main>
        : <><nav className="rail" aria-label="Your questions"><a className="brand" href="#"><IffyMark />If You Were Right</a><button className="new" onClick={fresh}>New question</button><Asked /></nav>{id && !refused ? <Making /> : <Start key={refused?.question ?? error ?? ''} />}</>}
      <Guide />
    </div>
  );
}
const Split = ({ says, tried }: { says: string; tried: boolean }) => <div className="split"><span>The model</span><span>{tried ? 'Your idea, tried out' : 'Your idea'}<small>{says}</small></span></div>;
function Asked() {
  const { list, id, forget } = useApp();
  return <section className="asked"><h2>Your questions</h2><ul>{list.map(s => <li key={s.id} className={s.id === id ? 'on' : ''}><a href={`#product/${s.id}`} aria-current={s.id === id ? 'page' : undefined}><span className="disc">{s.icon ? <Pic look={s.icon} size={20} /> : <b>?</b>}</span><span>{s.question}{s.title && <small>{s.title}</small>}</span></a><button aria-label={`Remove “${s.question}” from the list`} onClick={() => forget(s.id)}>×</button></li>)}</ul>{!list.length && <p className="hint">Each question you ask is saved here.</p>}</section>;
}
