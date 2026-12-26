import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useEffect, useMemo, useRef, useState } from 'react';
import { IffyMark } from '../agent/IffyMark';
import type { Cliff } from './cliff';

/** Someone on a cliff with a laptop. We fly into the screen, letters storm across it, they become the name, Iffy says hello, and the site opens. */
const LEFT = ['IF', 'WERE'], RIGHT = ['YOU', 'RIGHT'], STORM = 'WHATIFWHYHOWPRICESEMPIRESTRUSTWOLVESSECRETSMONEY';
const TINT: Record<string, string> = { IF: '#a8321a', YOU: '#d9853b', WERE: '#28485c', RIGHT: '#a8321a' };
/** A letter stretched to fill its slot exactly, like wooden poster type. */
const Letter = ({ c, color }: { c: string; color: string }) => {
  const ref = (el: SVGTextElement | null) => { if (!el) return; const fit = () => { const g = document.createElement('canvas').getContext('2d')!; g.font = '900 100px "Anybody Variable"'; const m = g.measureText(c), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent; if (w && h) el.setAttribute('transform', `scale(${100 / w} ${100 / h}) translate(${m.actualBoundingBoxLeft} ${m.actualBoundingBoxAscent})`); }; fit(); void document.fonts.load('900 100px "Anybody Variable"').then(fit); };
  return <svg viewBox="0 0 100 100" preserveAspectRatio="none"><text ref={ref} fill={color} style={{ font: '900 100px "Anybody Variable"' }}>{c}</text></svg>;
};
function Word({ w }: { w: string }) {
  const wide = (c: string) => (c === 'I' ? 0.42 : c === 'W' ? 1.35 : 1), total = [...w].reduce((s, c) => s + wide(c), 0);
  return <div className="row">{[...w].map((c, i) => <div className="slot" key={i} style={{ width: `${(wide(c) / total) * (100 - (w.length - 1) * 3.4)}%` }}><div className="reel">{[c, ...Array.from({ length: 5 + i }, (_, k) => STORM[(i * 7 + k * 5 + w.length) % STORM.length])].map((x, k) => <Letter key={k} c={x} color={k ? ['#12130f', '#28485c', '#d9853b', '#a8321a'][(k + i) % 4] : TINT[w]} />)}</div></div>)}</div>;
}
const Rule = ({ at, a, b }: { at: 'top' | 'bottom'; a: string; b: string }) => <div className="rule" style={{ [at]: '4.4vh' }}><span>{a}</span><svg preserveAspectRatio="none"><line x1="5" x2="100%" y1="5" y2="5" stroke="#12130f" strokeWidth="2.5" pathLength={1} strokeDasharray="1" /><circle cx="5" cy="5" r="5" fill="#a8321a" /></svg><span>{b}</span></div>;

const PAPER = '#e1e0cc', ROWS = ['#a8321a', '#12130f', '#28485c', '#d9853b', '#12130f'], calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function Intro({ onOpen, onDone }: { onOpen: () => void; onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), tl = useRef<gsap.core.Timeline | null>(null), left = useRef(false), fly = useRef<() => void>(() => {}), [scene, setScene] = useState(() => !calm());
  const rows = useMemo(() => Array.from({ length: 9 }, (_, i) => Array.from({ length: 34 }, (_, k) => STORM[(i * 11 + k * 7) % STORM.length]).join('')), []);
  const leave = () => {
    if (left.current) return; left.current = true; tl.current?.pause();
    if (root.current!.dataset.at === 'cliff') { onOpen(); gsap.to(root.current, { opacity: 0, duration: 0.45, onComplete: onDone }); return; }
    gsap.timeline({ onComplete: onDone }).to('.intro .col:first-child', { xPercent: -130, duration: 0.7, ease: 'power3.in' }, 0).to('.intro .col:last-child', { xPercent: 130, duration: 0.7, ease: 'power3.in' }, 0).to('.intro .who', { scale: 0.2, yPercent: -60, opacity: 0, duration: 0.6, ease: 'back.in(1.4)' }, 0.05).to('.intro .rule, .intro .skip', { opacity: 0, duration: 0.3 }, 0).to(root.current, { clipPath: 'inset(0 0 100% 0)', duration: 0.65, ease: 'power3.inOut' }, 0.5).add(onOpen, 0.5);
  };
  /* the name: letters storm in, then settle like a slot machine around Iffy */
  const poster = () => {
    root.current!.dataset.at = 'poster';
    const t = tl.current = gsap.timeline({ defaults: { ease: 'power3.out' } });
    t.to('.storm div', { xPercent: i => (i % 2 ? -4 : -30), duration: 1.25, ease: 'power2.inOut' }, 0)
      .to('.storm div', { scaleY: 0, duration: 0.36, ease: 'power3.in', stagger: { each: 0.03, from: 'edges' } }, 0.75)
      .set('.poster', { visibility: 'visible' }, 0.95)
      .to('.reel', { yPercent: 0, duration: 1.2, ease: 'expo.out', stagger: 0.05 }, 0.95)
      .fromTo('.who', { scale: 0, rotation: -40 }, { scale: 1, rotation: 0, duration: 1.1, ease: 'elastic.out(1, .55)' }, 1.35)
      .set('.rule', { visibility: 'visible' }, 1.5).from('.rule line', { strokeDashoffset: 1, duration: 0.9, ease: 'power2.inOut' }, 1.5).from('.rule span, .rule circle', { opacity: 0, duration: 0.4 }, 1.6)
      .to('.who .i-eyes', { scaleY: 0.1, svgOrigin: '60 62', duration: 0.07, repeat: 3, yoyo: true, repeatDelay: 0.09 }, 2.45)
      .to('.who', { rotation: 9, duration: 0.2, repeat: 5, yoyo: true, ease: 'sine.inOut' }, 2.75).to('.who .i-curl', { rotation: 16, svgOrigin: '58 33', duration: 0.2, repeat: 5, yoyo: true, ease: 'sine.inOut' }, 2.75)
      .add(leave, 4.25);
    gsap.to('.who .iffy-mark', { y: -14, duration: 1.2, repeat: -1, yoyo: true, ease: 'sine.inOut' });
  };
  useGSAP((_, safe) => {
    gsap.set('.storm div', { xPercent: i => (i % 2 ? -34 : 0) }); gsap.set(root.current, { clipPath: 'inset(0 0 0% 0)' });
    if (calm()) { root.current!.dataset.at = 'poster'; gsap.set('.storm', { display: 'none' }); gsap.set('.poster, .rule', { visibility: 'visible' }); const t = setTimeout(onDone, 1800); return () => clearTimeout(t); }
    gsap.set('.reel', { yPercent: (_, el) => (-100 * (el.children.length - 1)) / el.children.length });
    fly.current = safe!(() => poster()) as () => void;
  }, { scope: root });
  useEffect(() => {
    if (!scene) return; let c: Cliff | null = null, dead = false; const ctx = gsap.context(() => {}, root), k = { v: 0 };
    /* draws the page exactly as the browser has it now, for the laptop to show */
    const paint = (g: CanvasRenderingContext2D, w: number, h: number) => {
      g.fillStyle = PAPER; g.fillRect(-w, -h, w * 3, h * 3); g.textBaseline = 'alphabetic';
      root.current!.querySelectorAll<HTMLElement>('.storm div').forEach(el => { const s = getComputedStyle(el), r = el.getBoundingClientRect(), f = parseFloat(s.fontSize); g.font = `900 ${f}px "Anybody Variable"`; g.letterSpacing = s.letterSpacing; g.fillStyle = s.color; const m = g.measureText('H'); g.fillText(el.textContent!, r.left, r.top + (r.height + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2); });
    };
    const done = () => { c?.dispose(); c = null; if (!dead) setScene(false); };
    import('./cliff').then(async m => {
      await document.fonts.load('900 100px "Anybody Variable"'); if (dead) return; c = m.cliff(canvas.current!, paint); await c.ready; if (dead) return;
      ctx.add(() => {
        const zoom = () => { if (z.isActive() || k.v || left.current) return; root.current!.dataset.at = 'zoom'; z.play(); };
        const z = gsap.timeline({ paused: true }).to('.said', { y: -30, opacity: 0, duration: 0.5, ease: 'power2.in' }, 0).to('.veil', { opacity: 0, duration: 1.5 }, 0.5).to(k, { v: 1, duration: 2.9, ease: 'power2.inOut', onUpdate: () => c?.zoom(k.v) }, 0.1).to(canvas.current, { opacity: 0, duration: 0.18 }, 2.66).add(() => { done(); if (!left.current) fly.current(); });
        gsap.timeline().to('.night', { opacity: 0, duration: 1.3, ease: 'power2.out' }, 0).from('.said h1 span span', { yPercent: 110, duration: 1, stagger: 0.09, ease: 'power4.out' }, 0.35).from('.said p, .said button', { y: 18, opacity: 0, duration: 0.8, stagger: 0.12, ease: 'power3.out' }, 0.95).add(zoom, 4.1);
        root.current!.querySelector('.said button')!.addEventListener('click', e => { e.stopPropagation(); zoom(); });
      });
    }).catch(() => { if (!dead) { done(); fly.current(); } }); /* no 3D on this machine: start at the letters */
    return () => { dead = true; ctx.revert(); c?.dispose(); };
  }, []);
  return (
    <div className="intro" ref={root} data-at="cliff">
      <div className="poster" aria-label="If you were right"><div className="col">{LEFT.map(w => <Word key={w} w={w} />)}</div><div className="who"><IffyMark /></div><div className="col">{RIGHT.map(w => <Word key={w} w={w} />)}</div></div>
      <div className="storm" aria-hidden="true">{rows.map((r, i) => <div key={i} style={{ color: ROWS[i % 5] }}>{r}</div>)}</div>
      <Rule at="top" a="Ask" b="anything hard" />
      {scene && <div className="cliff"><canvas ref={canvas} /><div className="veil" /><div className="said"><h1>{['Everyone', 'has', 'a', 'theory.'].map(w => <span key={w}><span>{w}</span></span>)}</h1><p>Someone up here just had one. Let’s see what happens if it’s right.</p><button type="button">Look closer<i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></i></button></div><div className="night" /></div>}
      <button className="skip" onClick={leave}>Skip</button>
    </div>
  );
}
