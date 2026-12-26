import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useRef } from 'react';
import { IffyMark } from '../agent/IffyMark';
import { Crowd } from './Crowd';
import { Pipeline } from './Pipeline';
import { TwoWorlds } from './TwoWorlds';
gsap.registerPlugin(ScrollTrigger);

const ASKS = [['Economics', 'What happens if a government prints lots of money?'], ['Ecology', 'How do wolves and rabbits keep each other in balance?'], ['History', 'How did World War 1 spread so fast?'], ['Computing', 'Why is quicksort faster than bubble sort?'], ['Philosophy', 'Is it ok to push one person to save five?']];
export function Landing({ onEnter }: { onEnter: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.from('.top h1 span', { yPercent: 60, opacity: 0, duration: 0.9, stagger: 0.07, ease: 'power4.out' }); gsap.from('.top .lead', { y: 18, opacity: 0, duration: 0.8, delay: 0.45, ease: 'power3.out' });
    gsap.from('.subjects li', { xPercent: -6, opacity: 0, duration: 0.6, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: '.subjects ul', start: 'top 78%' } });
    gsap.from('.end .mark', { y: 90, rotate: -25, duration: 1.1, ease: 'elastic.out(1, .55)', scrollTrigger: { trigger: '.end', start: 'top 62%' } });
  }, { scope: root });
  return (
    <div className="land grid-paper" ref={root}>
      <header className="bar"><span className="brand"><IffyMark />If You Were Right</span><button className="link" onClick={() => document.getElementById('how')?.scrollIntoView({ behavior: 'smooth' })}>How it works</button></header>
      <main>
        <section className="top">
          <h1 className="display">{'Ask something hard. Play with the answer.'.split(' ').map((w, i) => <span key={i} style={{ display: 'inline-block', marginRight: '.24em', color: i === 2 ? 'var(--red)' : i === 3 ? 'var(--blue)' : undefined }}>{w}</span>)}</h1>
          <p className="lead">If You Were Right turns a question into a small universe you can touch. Move the sliders, break the rules, and see for yourself why things work the way they do.</p>
          <Crowd />
        </section>
        <section className="band" id="how"><div className="two"><div><h2 className="display">AI designs it. Code tries to break it.</h2><p>One agent reads your question. Another designs a universe for it. Then plain code runs that universe hundreds of times and throws out anything that explodes, stands still or gets cause and effect backwards.</p></div><Pipeline /></div></section>
        <section className="band" style={{ background: '#ecd7ae', borderBlock: '2px solid var(--ink)' }}><div className="two flip"><TwoWorlds /><div><h2 className="display">Think it works differently? Say so.</h2><p>Nobody tells you that you’re wrong. Your idea becomes a real rule in a second universe, running beside the first, and you see exactly where they split.</p><p>Go on, send more boats.</p></div></div></section>
        <section className="band subjects"><h2 className="display">If it’s complicated, it can be a universe.</h2><ul>{ASKS.map(([s, q]) => <li key={s}><span>{s}</span>{q}</li>)}</ul></section>
        <section className="band end"><div className="mark" style={{ width: 150, height: 150, margin: '0 auto 30px' }}><IffyMark title="Iffy, the agent" /></div><h2 className="display">What have you never really understood?</h2><button className="go" onClick={onEnter}>Take me to the product<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 12h18M13 4l8 8-8 8" /></svg></button></section>
      </main>
    </div>
  );
}
