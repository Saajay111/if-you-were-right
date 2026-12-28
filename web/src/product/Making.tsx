import { useEffect, useMemo, useRef, useState } from 'react';
import { CREW, crew, type Pass, type Who } from './crew';
import { useApp } from './store';

type P = [number, number];
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const WIDE: Record<Who, P> = { reader: [80, 190], designer: [272, 190], checker: [476, 190], tester: [690, 190], repairer: [690, 40], builder: [914, 190] }, TALL: Record<Who, P> = { reader: [66, 46], designer: [180, 46], checker: [294, 46], tester: [252, 190], repairer: [252, 340], builder: [78, 268] };
/** Every way work can travel, and how far each bends to one side. */
const WAYS: [Who, Who, number, number][] = [['reader', 'designer', 0, 0], ['designer', 'checker', 0, 0], ['checker', 'tester', 0, -0.12], ['designer', 'tester', -0.24, 0.1], ['designer', 'builder', 0.4, 0.12], ['tester', 'repairer', 0.42, 0.62], ['repairer', 'tester', 0.42, 0.62], ['tester', 'builder', 0, 0]];
function path([x1, y1]: P, [x2, y2]: P, bend: number, gap: number) {
  const mx = (x1 + x2) / 2 - (y2 - y1) * bend, my = (y1 + y2) / 2 + (x2 - x1) * bend, off = ([x, y]: P): P => { const d = Math.hypot(mx - x, my - y) || 1; return [x + ((mx - x) / d) * gap, y + ((my - y) / d) * gap]; }, a = off([x1, y1]), b = off([x2, y2]);
  return `M${a.map(n => n.toFixed(1)).join(' ')}Q${mx.toFixed(1)} ${my.toFixed(1)} ${b.map(n => n.toFixed(1)).join(' ')}`;
}
/** What happens between asking and playing: the agents, handing their work to each other.
    It follows the server's events, so an agent only looks busy while it really is, and a failed test shows up as one. */
export function Making() {
  const box = useRef<HTMLElement>(null); useEffect(() => { box.current?.scrollIntoView({ block: 'nearest', behavior: CALM ? 'auto' : 'smooth' }); }, []); // braces matter: newer browsers return a promise here
  const feed = useApp(s => s.feed), c = useMemo(() => crew(feed), [feed]), [narrow, setNarrow] = useState(innerWidth < 760); useEffect(() => { const f = () => setNarrow(innerWidth < 760); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  const at = narrow ? TALL : WIDE, r = narrow ? 30 : 42, ways = WAYS.map(([a, b, w, t]) => ({ key: `${a}>${b}`, a, b, d: path(at[a], at[b], narrow ? t : w, r + 12) })), used = (k: string) => c.passes.some(p => `${p.from}>${p.to}` === k), live = (w: { key: string; b: Who }) => used(w.key) && c.mates[w.b].state === 'working' && c.passes.findLast(p => p.to === w.b)?.from === w.key.split('>')[0];
  const doing = CREW.filter(m => c.mates[m.id].state === 'working' || (m.id === 'tester' && c.broken) || (m.id === 'builder' && c.now === 'Ready'));
  return <section className="agents" ref={box} aria-label="The agents at work">
    <p className="now" role="status">{c.now}<i className="dots"><b /><b /><b /></i></p>
    <svg viewBox={narrow ? '0 0 360 402' : '0 -14 1000 362'} aria-hidden="true">
      {ways.filter(w => w.key !== 'designer>tester' || used(w.key)).map(w => <path key={w.key} d={w.d} className={`way ${live(w) ? 'live' : used(w.key) ? 'used' : ''}`} />)}
      {CREW.map(m => <Agent key={m.id} m={m} beside={!narrow && m.id === 'repairer'} at={at[m.id]} r={r} mate={c.mates[m.id]} />)}
      <Tries trials={c.trials} kept={c.kept} at={[at.tester[0], at.tester[1] + r + (narrow ? 40 : 60)]} gap={narrow ? 8.5 : 13} />
      {!CALM && c.passes.map(p => <Parcel key={p.key} p={p} d={ways.find(w => w.key === `${p.from}>${p.to}`)!.d} />)}
    </svg>
    <ul className="doing">{doing.map(m => <li key={m.id}><b>{m.name}</b>{c.mates[m.id].says}</li>)}</ul>
  </section>;
}
function Agent({ m, at: [x, y], r, mate, beside }: { beside: boolean; m: (typeof CREW)[number]; at: P; r: number; mate: { state: string; by?: string } }) {
  return <g className={`who ${mate.state}`}>
    <circle className="halo" cx={x} cy={y} r={r + 9} strokeDasharray={`${r * 1.7} ${r * 5}`} />
    <svg x={x - r * 1.12} y={y - r * 1.18} width={r * 2.24} height={r * 2.24} viewBox="0 0 120 120" overflow="visible"><g className="face">{m.id === 'tester' ? <Machine /> : <Planet color={m.color ?? '#2b24ff'} curl={!m.color} />}</g></svg>
    {beside ? <><text className="name side" x={x + r + 26} y={y + 2}>{m.name}</text>{mate.by && <text className="by side" x={x + r + 26} y={y + 19}>{mate.by.replace(/-(20b|27b)$/, '')}</text>}</> : <><text className="name" x={x} y={y + r + 27}>{m.name}</text>{(mate.by || m.id === 'tester') && <text className="by" x={x} y={y + r + 43}>{mate.by?.replace(/-(20b|27b|safeguard-20b)$/, '') ?? 'code, not AI'}</text>}</>}
  </g>;
}
/** Colleagues of Iffy's are the same kind of planet. Only Iffy has the curl. */
const Planet = ({ color, curl }: { color: string; curl: boolean }) => <>{curl && <><path d="M58 33c-1-9 11-10 11-18 0-9-13-10-16-3" fill="none" stroke="#0b0d17" strokeWidth="5" strokeLinecap="round" /><circle cx="53" cy="11" r="5" fill="#2b24ff" /></>}<path d="M17 77c-9 9-11 16-7 19 10 7 46-6 73-26 24-18 32-34 26-39-3-3-10-1-19 4" fill="none" stroke="#0b0d17" strokeWidth="7" strokeLinecap="round" /><circle cx="60" cy="68" r="37" fill={color} /><path d="M29 90c22 0 57-19 77-43" fill="none" stroke="#0b0d17" strokeWidth="7" strokeLinecap="round" /><g fill="#faf0e6"><ellipse cx="48" cy="61" rx="5" ry="9" /><ellipse cx="72" cy="61" rx="5" ry="9" /></g></>;
/** The tester is ordinary code, so it's a machine. */
const Machine = () => <><rect x="22" y="30" width="76" height="72" rx="14" fill="#0b0d17" /><rect x="31" y="39" width="58" height="54" rx="7" fill="#e4e6ff" />{[22, 34, 27, 42].map((h, i) => <rect key={i} className="bar" x={37 + i * 12.5} y={88 - h} width="8.5" height={h} rx="2" fill="#2b24ff" style={{ animationDelay: `${i * 0.13}s` }} />)}</>;
/** One dot for every version the tester has run. The one it keeps turns blue. */
function Tries({ trials, kept, at: [x, y], gap }: { trials: any[]; kept: number | null; at: P; gap: number }) {
  const of = trials[0]?.of ?? 0; return of > 1 && <>{Array.from({ length: of }, (_, i) => { const t = trials.find(v => v.version === i + 1); return <circle key={i} cx={x + (i - (of - 1) / 2) * gap} cy={y} r={(kept === i + 1 ? 0.42 : 0.31) * gap} className={`tick ${kept === i + 1 ? 'kept' : !t ? '' : t.ok ? 'ran' : 'bad'}`} />; })}</>;
}
/** What is being handed over, travelling along the line. */
function Parcel({ p, d }: { p: Pass; d: string }) {
  const g = useRef<SVGGElement>(null), w = p.what.length * 7.1 + 22;
  useEffect(() => {
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'path'); line.setAttribute('d', d); const long = line.getTotalLength(), t0 = performance.now(), time = 650 + long * 1.1; let raf = 0;
    const go = (t: number) => { const k = Math.min(1, (t - t0) / time), e = k * k * (3 - 2 * k), q = line.getPointAtLength(e * long); if (!g.current) return; g.current.setAttribute('transform', `translate(${q.x} ${q.y}) scale(${Math.min(1, k * 7, (1 - k) * 7)})`); if (k < 1) raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go); return () => cancelAnimationFrame(raf);
  }, [d]);
  return <g className="parcel" ref={g} transform="scale(0)"><rect x={-w / 2} y={-13} width={w} height={26} rx={13} /><text y={4.5}>{p.what}</text></g>;
}
