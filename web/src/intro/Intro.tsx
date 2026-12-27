import '@fontsource-variable/bodoni-moda/standard.css';
import { useEffect, useRef } from 'react';
import { ease, FLOOR, HALF, MOON, scene, SPRING, theatreOf, TOP } from './stage';

/** Plays by itself over the landing page, then opens into it. Escape or the button skips it. */
/** When each moment of the scene (0 to 1) happens, in seconds. It slows down while the name is up, so there's time to read it. */
const TIMES: [number, number][] = [[0, 0], [3.1, 0.32], [5.5, 0.62], [6.6, 0.71], [8, 0.762], [9.9, 1]], LENGTH = TIMES.at(-1)![0];
/** A smooth curve through those times that never runs backwards. */
const SLOPES = TIMES.map((_, i) => { const d = (j: number) => (TIMES[j + 1][1] - TIMES[j][1]) / (TIMES[j + 1][0] - TIMES[j][0]); return i === 0 ? d(0) : i === TIMES.length - 1 ? d(i - 1) : (2 * d(i - 1) * d(i)) / (d(i - 1) + d(i)); });
const moment = (t: number) => { if (t >= LENGTH) return 1; const i = Math.max(1, TIMES.findIndex(([x]) => x > t)) - 1, [a, u] = TIMES[i], [b, v] = TIMES[i + 1], h = b - a, k = (t - a) / h; return u * (1 + 2 * k) * (1 - k) ** 2 + h * SLOPES[i] * k * (1 - k) ** 2 + v * k * k * (3 - 2 * k) + h * SLOPES[i + 1] * k * k * (k - 1); };
const NAME = 'IF YOU WERE RIGHT', STEPS = ['You ask a question', 'AI maps what causes what', 'Code tests every rule', 'Your universe is ready'];
const arch = (x: number, top: number) => `M${-x} ${-FLOOR}V${-SPRING}A${x} ${top - SPRING} 0 0 1 ${x} ${-SPRING}V${-FLOOR}`;
export function Intro({ onDone }: { onDone: () => void }) {
  const root = useRef<HTMLElement>(null), leave = useRef(() => {}), done = useRef(onDone), canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = root.current!, one = <T extends Element>(s: string) => el.querySelector(s) as unknown as T, art = theatreOf(canvas.current!), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const svg = one<SVGSVGElement>('.arch'), group = one<SVGGElement>('.arch g'), strokes = [...el.querySelectorAll<SVGPathElement>('.arch path')], letters = [...el.querySelectorAll<HTMLElement>('.name span span')], name = one<HTMLElement>('.name'), sub = one<HTMLElement>('.name small'), count = one<HTMLElement>('.count'), digits = one<HTMLElement>('.count b'), step = one<HTMLElement>('.count i'), bars = [...el.querySelectorAll<HTMLElement>('.matte')], skip = one<HTMLElement>('.skip');
    const paint = (p: number) => {
      const s = scene(p), k = art?.fit() ?? 1, asp = innerWidth / innerHeight; art?.draw(p);
      svg.setAttribute('viewBox', `${-asp} -1 ${2 * asp} 2`); const z = s.zoom ** 1.27, my = MOON.y; group.setAttribute('transform', `scale(${k}) translate(0 ${(-my / s.zoom).toFixed(4)}) scale(${z.toFixed(4)}) translate(0 ${my})`); group.style.opacity = String((1 - s.open) * Math.min(1, s.arch * 8)); strokes.forEach(l => { l.style.strokeDashoffset = String(1.2 * (1 - s.arch)); l.style.strokeWidth = `${(Number(l.dataset.w) / z ** 0.6).toFixed(5)}`; });
      const n = Math.round(s.count * 100); digits.textContent = String(n).padStart(3, '0'); step.textContent = STEPS[Math.min(3, Math.floor(n / 25.01))]; count.style.opacity = String(ease(0.014, 0.034, p) * (1 - ease(0.33, 0.38, p)));
      letters.forEach((l, i) => { const v = ease(0, 0.4, s.title - (i / letters.length) * 0.6); l.style.opacity = String(v); l.style.filter = v < 1 ? `blur(${((1 - v) * 12).toFixed(1)}px)` : ''; l.style.transform = `translateX(${((1 - v) * 14).toFixed(1)}px)`; }); sub.style.opacity = String(ease(0.7, 1, s.title)); name.style.opacity = String(1 - s.leave); name.style.visibility = s.title > 0 && s.leave < 1 ? 'visible' : 'hidden';
      const m = ease(0.36, 0.48, p) * (1 - ease(0.76, 0.84, p)); bars.forEach(b => { b.style.transform = `scaleY(${m})`; }); skip.style.opacity = String(1 - s.open); skip.style.visibility = s.open < 1 ? 'visible' : 'hidden';
    };
    let t = 0, raf = 0, last = 0, over = false, timer = 0; const page = document.documentElement; page.style.overflow = 'hidden';
    const finish = () => { if (over) return; over = true; cancelAnimationFrame(raf); page.style.overflow = ''; el.classList.add('gone'); timer = window.setTimeout(() => done.current(), calm ? 0 : 450); }; leave.current = finish;
    const frame = (now: number) => { t += Math.min(0.05, (now - last) / 1000 || 0); last = now; const p = moment(t); paint(p); if (scene(p).open >= 1) finish(); else raf = requestAnimationFrame(frame); }; // it waits while the tab is hidden
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') finish(); }, size = () => paint(calm ? 0.75 : moment(t)); addEventListener('keydown', key); addEventListener('resize', size);
    if (calm) { paint(0.75); timer = window.setTimeout(finish, 2400); } else { paint(0); raf = requestAnimationFrame(n => { last = n; frame(n); }); }
    return () => { cancelAnimationFrame(raf); clearTimeout(timer); page.style.overflow = ''; removeEventListener('keydown', key); removeEventListener('resize', size); art?.dispose(); };
  }, []);
  return (
    <section className="intro" ref={root} aria-label="Introduction">
      <canvas ref={canvas} aria-hidden="true" />
      <svg className="arch" aria-hidden="true" preserveAspectRatio="xMidYMid meet"><g fill="none" stroke="#faf0e6" strokeLinecap="round"><path data-w=".0062" pathLength={1} d={arch(HALF, TOP)} /><path data-w=".0028" pathLength={1} opacity=".7" d={arch(HALF - 0.055, TOP - 0.055)} /><path data-w=".0045" pathLength={1} d={`M${-HALF - 0.12} ${-FLOOR}H${HALF + 0.12}`} /><path data-w=".0028" pathLength={1} opacity=".8" d={`M${-HALF - 0.1} ${-SPRING + 0.05}h.1`} /><path data-w=".0028" pathLength={1} opacity=".8" d={`M${HALF} ${-SPRING + 0.05}h.1`} /></g></svg>
      <div className="matte" /><div className="matte low" />
      <div className="count" aria-hidden="true"><b>000</b><i /></div>
      <div className="name"><p aria-label="If You Were Right">{NAME.split(' ').map((w, j) => <span key={j} aria-hidden="true">{[...w].map((c, i) => <span key={i}>{c}</span>)}</span>)}</p><small>Any question, as a universe you can test</small></div>
      <button className="skip" onClick={() => leave.current()}>Skip intro</button>
    </section>
  );
}
