import { useEffect, useState } from 'react';
import { Guide } from '../agent/Guide';
import { IffyMark } from '../agent/IffyMark';
import { tick } from './clock';
import { Making } from './Making';
import { Panel } from './Panel';
import { Start } from './Start';
import { useApp } from './store';
import { hit } from './worlds/bits';
import { Pic } from './worlds/Pic';
import { Stage } from './worlds/Stage';
import './product.css';

export function Product() {
  const { id, u, question, error, refused, open, set, fresh } = useApp(), ready = Boolean(u), split = useApp(s => Boolean(s.ghost));
  useEffect(() => { const go = () => { const want = location.hash.split('/')[1]; if (want && want !== useApp.getState().id) void open(want); else if (!want && useApp.getState().id) fresh(); }; go(); addEventListener('hashchange', go); return () => removeEventListener('hashchange', go); }, []);
  useEffect(() => { let raf = 0, last = performance.now(); const f = (t: number) => { tick(Math.min(0.1, (t - last) / 1000), t); last = t; raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf); }, []);
  // Right-click anything to ask about it. 3D things note themselves in `hit` just before this runs.
  const menu_ = (e: React.MouseEvent) => { const t = e.target as HTMLElement; if (!ready || t.closest('.askbox, textarea, input[type=text]')) return; e.preventDefault(); const near = t.closest<HTMLElement>('[data-part]')?.dataset.part, part = near && near !== 'stage' ? near : performance.now() - hit.time < 250 ? hit.part : 'stage', r = t.getBoundingClientRect(), key = !e.clientX && !e.clientY; useApp.getState().hush(); set({ ask: { part, x: key ? r.left + 40 : e.clientX, y: key ? r.top + 20 : e.clientY } }); };
  const [menu, setMenu] = useState(false); useEffect(() => setMenu(false), [id]);
  return (
    <div className="app grid-paper" onContextMenu={menu_}>
      {ready ? <>
        <main className="play"><div className="stage" data-part="stage"><Stage />{split && <Split />}</div><header className="bar"><a className="brand" href="#" aria-label="If You Were Right, home"><IffyMark /></a><h1>{question}</h1><button className="quiet" aria-expanded={menu} onClick={() => setMenu(!menu)}>Your questions</button><button className="new" onClick={fresh}>New question</button></header>{menu && <><button className="shade" aria-label="Close your questions" onClick={() => setMenu(false)} /><div className="drawer"><Asked /></div></>}</main><Panel /></>
        : <><nav className="rail" aria-label="Your questions"><a className="brand" href="#"><IffyMark />If You Were Right</a><button className="new" onClick={fresh}>New question</button><Asked /></nav>{id && !refused ? <Making /> : <Start key={refused?.question ?? error ?? ''} />}</>}
      <Guide />
    </div>
  );
}
const Split = () => <div className="split"><span>The model</span><span>Your idea</span></div>;
function Asked() {
  const { list, id, forget } = useApp();
  return <section className="asked"><h2>Your questions</h2><ul>{list.map(s => <li key={s.id} className={s.id === id ? 'on' : ''}><a href={`#product/${s.id}`} aria-current={s.id === id ? 'page' : undefined}><span className="disc">{s.icon ? <Pic look={s.icon} size={20} /> : <b>?</b>}</span><span>{s.question}{s.title && <small>{s.title}</small>}</span></a><button aria-label={`Remove “${s.question}” from the list`} onClick={() => forget(s.id)}>×</button></li>)}</ul>{!list.length && <p className="hint">Each question you ask is saved here.</p>}</section>;
}
