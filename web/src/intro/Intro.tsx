import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useMemo, useRef } from 'react';
import { Waver } from './Waver';

/** Letter storm, then a slot-machine poster, then a wave, then the landing page. Colours and words live here. */
const LEFT = ['IF', 'WERE'], RIGHT = ['YOU', 'RIGHT'], STORM = 'WHATIFWHYHOWPRICESEMPIRESTRUSTWOLVESSECRETSMONEY';
const TINT: Record<string, string> = { IF: '#e10600', YOU: '#ff1e8a', WERE: '#1b3bff', RIGHT: '#e10600' };
/** A letter stretched to fill its slot exactly, like wooden poster type. */
const Letter = ({ c, color }: { c: string; color: string }) => {
  const ref = (el: SVGTextElement | null) => { if (!el) return; const fit = () => { const g = document.createElement('canvas').getContext('2d')!; g.font = '900 100px "Anybody Variable"'; const m = g.measureText(c), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent; if (w && h) el.setAttribute('transform', `scale(${100 / w} ${100 / h}) translate(${m.actualBoundingBoxLeft} ${m.actualBoundingBoxAscent})`); }; fit(); void document.fonts.load('900 100px "Anybody Variable"').then(fit); };
  return <svg viewBox="0 0 100 100" preserveAspectRatio="none"><text ref={ref} fill={color} style={{ font: '900 100px "Anybody Variable"' }}>{c}</text></svg>;
};
function Word({ w }: { w: string }) {
  const wide = (c: string) => (c === 'I' ? 0.42 : c === 'W' ? 1.35 : 1), total = [...w].reduce((s, c) => s + wide(c), 0);
  return <div className="row">{[...w].map((c, i) => <div className="slot" key={i} style={{ width: `${(wide(c) / total) * (100 - (w.length - 1) * 3.4)}%` }}><div className="reel">{[c, ...Array.from({ length: 5 + i }, (_, k) => STORM[(i * 7 + k * 5 + w.length) % STORM.length])].map((x, k) => <Letter key={k} c={x} color={k ? ['#0c0e24', '#1b3bff', '#ff1e8a', '#e10600'][(k + i) % 4] : TINT[w]} />)}</div></div>)}</div>;
}
const Rule = ({ at, a, b }: { at: 'top' | 'bottom'; a: string; b: string }) => <div className="rule" style={{ [at]: '4.4vh' }}><span>{a}</span><svg preserveAspectRatio="none"><line x1="5" x2="100%" y1="5" y2="5" stroke="#0c0e24" strokeWidth="2.5" pathLength={1} strokeDasharray="1" /><circle cx="5" cy="5" r="5" fill="#e10600" /></svg><span>{b}</span></div>;

export function Intro({ onDone }: { onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null), tl = useRef<gsap.core.Timeline | null>(null), left = useRef(false);
  const rows = useMemo(() => Array.from({ length: 9 }, (_, i) => Array.from({ length: 34 }, (_, k) => STORM[(i * 11 + k * 7) % STORM.length]).join('')), []);
  const leave = () => {
    if (left.current) return; left.current = true; tl.current?.pause();
    gsap.timeline({ onComplete: onDone }).to('.intro .col:first-child', { xPercent: -130, duration: 0.7, ease: 'power3.in' }, 0).to('.intro .col:last-child', { xPercent: 130, duration: 0.7, ease: 'power3.in' }, 0).to('.intro .who', { yPercent: 115, duration: 0.7, ease: 'back.in(1.2)' }, 0.05).to('.intro .rule, .intro .skip', { opacity: 0, duration: 0.3 }, 0).to(root.current, { clipPath: 'inset(0 0 100% 0)', duration: 0.65, ease: 'power3.inOut' }, 0.55);
  };
  useGSAP(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { gsap.set('.storm', { display: 'none' }); const t = setTimeout(onDone, 1800); return () => clearTimeout(t); }
    gsap.set(root.current, { clipPath: 'inset(0 0 0% 0)' });
    const t = tl.current = gsap.timeline({ defaults: { ease: 'power3.out' } });
    gsap.set('.reel', { yPercent: (_, el) => (-100 * (el.children.length - 1)) / el.children.length }); gsap.set('.poster', { visibility: 'hidden' });
    t.fromTo('.storm div', { xPercent: i => (i % 2 ? -34 : 0) }, { xPercent: i => (i % 2 ? -4 : -30), duration: 1.7, ease: 'power2.inOut' }, 0)
      .fromTo('.storm div', { opacity: 0 }, { opacity: 1, duration: 0.25, stagger: { each: 0.03, from: 'random' } }, 0)
      .to('.storm div', { scaleY: 0, duration: 0.38, ease: 'power3.in', stagger: { each: 0.03, from: 'edges' } }, 1.3)
      .set('.poster', { visibility: 'visible' }, 1.5)
      .to('.reel', { yPercent: 0, duration: 1.25, ease: 'expo.out', stagger: 0.055 }, 1.5)
      .from('.who', { yPercent: 112, duration: 0.95, ease: 'back.out(1.25)' }, 1.95)
      .from('.rule line', { strokeDashoffset: 1, duration: 0.9, ease: 'power2.inOut' }, 2.1).from('.rule span, .rule circle, .skip', { opacity: 0, duration: 0.4 }, 2.2)
      .from('.w-planet', { scale: 0, transformOrigin: '50% 60%', duration: 0.7, ease: 'elastic.out(1, .5)' }, 2.75)
      .fromTo('.w-arm', { rotation: 34, svgOrigin: '292 352' }, { rotation: 0, svgOrigin: '292 352', duration: 0.5, ease: 'back.out(2)' }, 2.6)
      .to('.w-hand', { rotation: 17, svgOrigin: '366 238', duration: 0.2, repeat: 7, yoyo: true, ease: 'sine.inOut' }, 3.05)
      .to('.w-head', { rotation: -4, svgOrigin: '210 290', duration: 0.35, repeat: 1, yoyo: true, repeatDelay: 0.8, ease: 'sine.inOut' }, 3.05)
      .to('.w-eyes', { scaleY: 0.1, transformOrigin: '50% 50%', duration: 0.07, repeat: 3, yoyo: true, repeatDelay: 0.09 }, 3.7)
      .add(leave, 5.3);
    gsap.to('.w-planet', { y: -9, duration: 1.3, repeat: -1, yoyo: true, ease: 'sine.inOut' }); gsap.to('.w-body', { scaleY: 1.008, transformOrigin: '50% 100%', duration: 1.5, repeat: -1, yoyo: true, ease: 'sine.inOut' });
  }, { scope: root });
  return (
    <div className="intro" ref={root} onClick={leave} role="presentation">
      <div className="poster" aria-label="If you were right"><div className="col">{LEFT.map(w => <Word key={w} w={w} />)}</div><Waver /><div className="col">{RIGHT.map(w => <Word key={w} w={w} />)}</div></div>
      <div className="storm" aria-hidden="true">{rows.map((r, i) => <div key={i} style={{ color: ['#e10600', '#0c0e24', '#1b3bff', '#ff1e8a', '#0c0e24'][i % 5] }}>{r}</div>)}</div>
      <Rule at="top" a="Ask" b="anything hard" /><button className="skip" onClick={leave}>Skip</button>
    </div>
  );
}
