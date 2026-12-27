import { AnimatePresence, motion } from 'motion/react';
import { useApp } from './store';

const SIGNALS: Record<string, string> = { system: 'Parts that affect each other', cause_and_effect: 'Cause and effect', trade_off: 'A trade-off', timeline: 'Change over time', spatial: 'Places and routes', many_variables: 'Many causes', hidden_process: 'Hidden steps', strategy: 'Strategic choices' };
const ENGINE: Record<string, string> = { system: 'a living system', network: 'a network', game: 'a game of choices', choice: 'a weighing-up', steps: 'a step-by-step race', machine: 'the inside of it' };
/** The real build, live. Everything here is an event from the server, including the failures. */
export function Making() {
  const { feed, question } = useApp(), routed = feed.find(e => e.type === 'routed'), draft = [...feed].reverse().find(e => e.type === 'draft'), lastBad = feed.findLastIndex(e => e.type === 'problems'), fixed = feed.findLastIndex(e => e.type === 'repaired' || e.type === 'tested'), bad = lastBad > fixed ? feed[lastBad] : null, tested = feed.find(e => e.type === 'tested'), checked = feed.find(e => e.type === 'checked'), wrong = (a: any) => checked?.fixed.find((f: any) => f.from === a.from && f.to === a.to), built = feed.find(e => e.type === 'staged'), fails = feed.filter(e => e.type === 'problems').length;
  const now = !routed ? 'Reading your question' : !routed.launch ? 'Finding the answer' : !draft ? `Designing ${ENGINE[routed.engine] ?? 'a universe'}` : bad ? 'Test failed. Repairing it' : tested ? (built ? 'Iffy is building it' : 'Passed every test. Iffy is deciding what to build') : checked || !draft.arrows?.length ? 'Comparing versions and testing each one' : 'A second AI is checking every arrow';
  return (
    <main className="making">
      <h1 className="display">{question}</h1>
      <p className="now" role="status">{now}{!tested && <i className="dots"><b /><b /><b /></i>}</p>
      <div className="signals">{Object.entries(SIGNALS).map(([k, t]) => <motion.span key={k} animate={{ opacity: !routed ? 0.55 : routed.signals.includes(k) ? 1 : 0.22, scale: routed?.signals.includes(k) ? [1, 1.12, 1] : 1 }} transition={{ duration: 0.45, delay: routed ? Object.keys(SIGNALS).indexOf(k) * 0.07 : 0 }} className={routed?.signals.includes(k) ? 'on' : ''}>{t}</motion.span>)}</div>
      <AnimatePresence mode="wait">{draft && <motion.div key={draft.n} className={`draft ${bad ? 'broken' : ''}`} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0, x: bad ? [0, -12, 11, -7, 5, 0] : 0 }} exit={{ opacity: 0, y: -30 }} transition={{ duration: 0.5 }}>
        <h2>{draft.title}</h2><p>{draft.metaphor}</p>
        <div className="names">{draft.entities.map((n: string, i: number) => <motion.span key={`${n}${i}`} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1], delay: 0.1 + i * 0.07 }} style={{ background: 'var(--night)' }}>{n}</motion.span>)}</div>
        {draft.arrows?.length > 0 && !bad && <ul className="arrows">{draft.arrows.slice(0, 14).map((a: any, i: number) => { const f = wrong(a), way = f ? f.now : routed?.engine === 'machine' ? '' : a.effect; return <motion.li key={`${a.from}${a.to}${i}`} className={f ? 'fixed' : checked ? 'sure' : ''} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + i * 0.05 }}>{a.from} → {a.to} <b className={way}>{way}</b>{f && <em> corrected</em>}</motion.li>; })}</ul>}
        {bad ? <ul className="bad">{bad.problems.slice(0, 3).map((p: string) => <li key={p}>{p}</li>)}</ul> : tested ? <p className="ok">{built?.what ? `“${built.what}” ` : ''}{fails ? `Repaired ${fails === 1 ? 'once' : `${fails} times`}. ` : ''}{tested.bred?.tried > 1 ? `Bred ${tested.bred.tried} versions and kept the liveliest. ` : ''}{tested.discoveries > 0 ? `${tested.discoveries} surprises found inside.` : ''}</p> : null}
      </motion.div>}</AnimatePresence>
    </main>
  );
}
