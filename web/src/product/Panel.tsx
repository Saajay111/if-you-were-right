import NumberFlow from '@number-flow/react';
import { useState } from 'react';
import { withUnit } from '@core/util.js';
import { PALETTE, useApp } from './store';
import { Slider } from '../ui/Slider';
import { Pic } from './worlds/Pic';

const show = (p: any, v: number) => { const step = p.step, d = Math.max(0, Math.min(4, -Math.floor(Math.log10(step)))); return p.unit === '$' ? <><span>$</span><NumberFlow value={+v.toFixed(d)} /></> : <><NumberFlow value={+v.toFixed(d)} />{p.unit && <small>{p.unit}</small>}</>; };
/** Everything the student can change, and what there is to find by changing it. */
export function Panel() {
  const { u, view, values, off, cut, change, toggle, reset, set, goals, done, found, ghost, show: showIdea, whatIf, thinking } = useApp(), { spec } = u, uni = view.universe, [idea, setIdea] = useState(''), moved = off.length || cut.length || spec.parameters.some((p: any) => Math.abs(values[p.id] - p.start) > p.step / 2);
  return (
    <aside className="panel" aria-label="Controls">
      <section><header><h2>Change something</h2><button className="quiet" disabled={!moved} onClick={reset}>Reset</button></header>
        {spec.parameters.map((p: any, i: number) => <div className="knob" key={p.id} data-part={`slider:${p.id}`} onPointerEnter={() => set({ active: p.id })}><div><label><Pic look={p.look} size={20} />{p.name}</label><output className="num">{show(p, values[p.id])}</output></div><Slider p={p} value={values[p.id]} onChange={v => change({ [p.id]: v })} color={PALETTE[i % 3]} /><div className="ends num"><span>{withUnit(p.min, p.unit)}</span><span>{withUnit(p.max, p.unit)}</span></div></div>)}
        {spec.events?.map((e: any) => <label className="switch" key={e.id} data-part={`event:${e.id}`}><input type="checkbox" checked={!off.includes(e.id)} onChange={() => toggle('off', e.id)} /><i />{e.name}<small className="num">{spec.time.unit.replace(/s$/, '')} {e.at}</small></label>)}
        {spec.links?.length > 0 && spec.engine === 'network' && <p className="hint">{cut.length ? `${cut.length} ${cut.length === 1 ? 'link' : 'links'} cut. Press + to join.` : 'Press the scissors on any link to cut it.'}</p>}
        {spec.concerns && <ul className="legend">{spec.concerns.map((c: any, i: number) => <li key={c.id} data-part={`concern:${c.id}`} tabIndex={0}><i style={{ background: PALETTE[i % 5] }} /><Pic look={c.look} size={18} />{c.name}</li>)}</ul>}
      </section>
      {uni.goals.length > 0 && <section><h2>Goals</h2><ul className="goals">{uni.goals.map((g: any, i: number) => <li key={g.id} data-part={`goal:${g.id}`} className={goals[i]?.met ? 'met' : done.includes(g.id) ? 'once' : ''}><svg viewBox="0 0 24 24" aria-label={goals[i]?.met ? 'Reached' : done.includes(g.id) ? 'Reached earlier' : 'Not reached'}><circle cx="12" cy="12" r="10" /><path d="M7 12.5l3.5 3.5L17 9" /></svg><div>{g.text}{!goals[i]?.met && goals[i]?.checks.filter((c: any) => typeof c.now === 'number' && c.watch !== 'rival_steps').map((c: any) => <small className="num" key={c.watch}>Now {withUnit(c.now, g.tests.find((t: any) => t.watch === c.watch)?.unit)}</small>)}</div></li>)}</ul></section>}
      <section className="mine"><h2>If you were right</h2><p className="hint">Say how you think it works. Your idea becomes a rule in a second universe.</p>
        <form onSubmit={async e => { e.preventDefault(); if (idea.trim() && await whatIf(idea.trim())) setIdea(''); }}><textarea aria-label="Your idea" rows={2} maxLength={300} value={idea} onChange={e => setIdea(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.currentTarget.form!.requestSubmit(); } }} placeholder="I think…" /><button className="hot" disabled={thinking || !idea.trim()}>Split the universe</button></form>
        {view.ideas.length > 0 && <ul className="ideas-list">{view.ideas.map((i: any) => <li key={i.n}><button aria-pressed={ghost?.n === i.n} disabled={i.same} onClick={() => showIdea(ghost?.n === i.n ? null : i.n)}><b>{i.says}</b><code>{i.after}</code><small>{i.same ? 'Matches the model' : ghost?.n === i.n ? 'Showing. Press to close' : 'Press to split again'}</small></button></li>)}</ul>}
      </section>
      <section><h2>Found {found.length} of {uni.discoveries.length}</h2><ul className="finds">{uni.discoveries.map((d: any, i: number) => <li key={i} className={found.includes(i) ? 'found' : ''}>{found.includes(i) ? d.text : d.parameter ? `Something happens with “${spec.parameters.find((p: any) => p.id === d.parameter)?.name}”` : 'Something is hiding in the whole picture'}</li>)}</ul></section>
      <section><h2>What this leaves out</h2><ul className="leaves">{spec.assumptions.map((a: string) => <li key={a}>{a}</li>)}</ul></section>
    </aside>
  );
}
