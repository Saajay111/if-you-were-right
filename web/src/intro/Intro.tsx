import '@fontsource-variable/bodoni-moda/standard.css';
import { useEffect, useRef } from 'react';
import { ease, FLOOR, HALF, MOON, scene, SPRING, theatreOf, TOP } from './stage';

/** The intro is a stretch of page. Where you are in it decides the picture, so it only moves when you scroll, and scrolling back rewinds it. */
const NAME = 'IF YOU WERE RIGHT', STEPS = ['You ask a question', 'AI maps what causes what', 'Code tests every rule', 'Your universe is ready'];
const arch = (x: number, top: number) => `M${-x} ${-FLOOR}V${-SPRING}A${x} ${top - SPRING} 0 0 1 ${x} ${-SPRING}V${-FLOOR}`;
export function Intro({ onSkip }: { onSkip: () => void }) {
  const root = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = root.current!, one = <T extends Element>(s: string) => el.querySelector(s) as unknown as T, art = theatreOf(canvas.current!), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const svg = one<SVGSVGElement>('.arch'), group = one<SVGGElement>('.arch g'), strokes = [...el.querySelectorAll<SVGPathElement>('.arch path')], letters = [...el.querySelectorAll<HTMLElement>('.name span span')], name = one<HTMLElement>('.name'), sub = one<HTMLElement>('.name small'), count = one<HTMLElement>('.count'), digits = one<HTMLElement>('.count b'), step = one<HTMLElement>('.count i'), hint = one<HTMLElement>('.hint'), bars = [...el.querySelectorAll<HTMLElement>('.matte')], skip = one<HTMLElement>('.skip');
    const paint = (p: number) => {
      const s = scene(p), k = art?.fit() ?? 1, asp = innerWidth / innerHeight; art?.draw(p);
      svg.setAttribute('viewBox', `${-asp} -1 ${2 * asp} 2`); const z = s.zoom ** 1.27, my = MOON.y; group.setAttribute('transform', `scale(${k}) translate(0 ${(-my / s.zoom).toFixed(4)}) scale(${z.toFixed(4)}) translate(0 ${my})`); group.style.opacity = String((1 - s.open) * Math.min(1, s.arch * 8)); strokes.forEach(l => { l.style.strokeDashoffset = String(1.2 * (1 - s.arch)); l.style.strokeWidth = `${(Number(l.dataset.w) / z ** 0.6).toFixed(5)}`; });
      const n = Math.round(s.count * 100); digits.textContent = String(n).padStart(3, '0'); step.textContent = STEPS[Math.min(3, Math.floor(n / 25.01))]; count.style.opacity = String(ease(0.014, 0.034, p) * (1 - ease(0.33, 0.38, p))); hint.style.opacity = String(1 - ease(0.002, 0.013, p));
      letters.forEach((l, i) => { const v = ease(0, 0.4, s.title - (i / letters.length) * 0.6); l.style.opacity = String(v); l.style.filter = v < 1 ? `blur(${((1 - v) * 12).toFixed(1)}px)` : ''; l.style.transform = `translateX(${((1 - v) * 14).toFixed(1)}px)`; }); sub.style.opacity = String(ease(0.7, 1, s.title)); name.style.opacity = String(1 - s.leave); name.style.visibility = s.title > 0 && s.leave < 1 ? 'visible' : 'hidden';
      const m = ease(0.36, 0.48, p) * (1 - ease(0.76, 0.84, p)); bars.forEach(b => { b.style.transform = `scaleY(${m})`; }); skip.style.opacity = String(1 - s.open); skip.style.visibility = s.open < 1 ? 'visible' : 'hidden';
    };
    if (calm) { paint(0.75); const again = () => paint(0.75); addEventListener('resize', again); return () => { removeEventListener('resize', again); art?.dispose(); }; }
    /* follow the scroll closely, smooth out wheel steps, and stop drawing the moment it catches up */
    const want = () => Math.min(1, Math.max(0, (scrollY - el.offsetTop) / Math.max(1, el.offsetHeight - innerHeight))); let at = want(), raf = 0, last = 0;
    const frame = (t: number) => { const dt = Math.min(0.05, (t - last) / 1000 || 0.016), to = want(); last = t; at += (to - at) * (1 - Math.exp(-dt * 14)); if (Math.abs(to - at) < 0.00015) at = to; paint(at); raf = at === to ? 0 : requestAnimationFrame(frame); };
    const wake = () => { if (!raf && want() !== at) { last = performance.now(); raf = requestAnimationFrame(frame); } }, size = () => { at = want(); paint(at); };
    paint(at); void document.fonts.ready.then(() => paint(at)); addEventListener('scroll', wake, { passive: true }); addEventListener('resize', size);
    return () => { cancelAnimationFrame(raf); removeEventListener('scroll', wake); removeEventListener('resize', size); art?.dispose(); };
  }, []);
  return (
    <section className="intro" ref={root} aria-label="Introduction">
      <div className="pin">
        <canvas ref={canvas} aria-hidden="true" />
        <svg className="arch" aria-hidden="true" preserveAspectRatio="xMidYMid meet"><g fill="none" stroke="#faf0e6" strokeLinecap="round"><path data-w=".0062" pathLength={1} d={arch(HALF, TOP)} /><path data-w=".0028" pathLength={1} opacity=".7" d={arch(HALF - 0.055, TOP - 0.055)} /><path data-w=".0045" pathLength={1} d={`M${-HALF - 0.12} ${-FLOOR}H${HALF + 0.12}`} /><path data-w=".0028" pathLength={1} opacity=".8" d={`M${-HALF - 0.1} ${-SPRING + 0.05}h.1`} /><path data-w=".0028" pathLength={1} opacity=".8" d={`M${HALF} ${-SPRING + 0.05}h.1`} /></g></svg>
        <div className="matte" /><div className="matte low" />
        <div className="count" aria-hidden="true"><b>000</b><i /></div><div className="hint">Scroll to begin</div>
        <div className="name"><p aria-label="If You Were Right">{NAME.split(' ').map((w, j) => <span key={j} aria-hidden="true">{[...w].map((c, i) => <span key={i}>{c}</span>)}</span>)}</p><small>Any question, as a universe you can test</small></div>
        <button className="skip" onClick={onSkip}>Skip intro</button>
      </div>
    </section>
  );
}
