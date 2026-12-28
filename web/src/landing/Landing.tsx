import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useRef } from 'react';
import { IffyMark } from '../agent/IffyMark';
import { Crowd } from './Crowd';
import { Meet } from './Meet';
import { Pipeline } from './Pipeline';
import { TwoWorlds } from './TwoWorlds';
gsap.registerPlugin(ScrollTrigger);

const ASKS = [['Economics', 'What happens if a government prints lots of money?'], ['Ecology', 'How do wolves and rabbits keep each other in balance?'], ['History', 'How did World War 1 spread so fast?'], ['Computing', 'Why is quicksort faster than bubble sort?'], ['Philosophy', 'Is it ok to push one person to save five?']];
export function Landing({ onEnter }: { onEnter: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.from('.subjects li', { xPercent: -6, opacity: 0, duration: 0.6, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: '.subjects ul', start: 'top 78%' } });
    gsap.from('.end .mark', { y: 24, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.end', start: 'top 62%' } });
  }, { scope: root });
  return (
    <div className="land grid-paper" ref={root}>
      <header className="bar"><span className="brand"><IffyMark />If You Were Right</span><button className="link" onClick={() => document.getElementById('how')?.scrollIntoView({ behavior: 'smooth' })}>How it works</button></header>
      <main>
        <section className="top">
          <h1 className="display">{'Ask something hard. Play with the answer.'.split(' ').map((w, i) => <span key={i} style={{ display: 'inline-block', marginRight: '.24em', color: i > 2 ? 'var(--accent)' : undefined }}>{w}</span>)}</h1>
          <p className="lead">If You Were Right turns any hard question into a working 3D model. Change it, test your own explanation, and see why the answer holds.</p>
          <Crowd />
        </section>
        <section className="band" id="how"><div className="two"><div><h2 className="display">AI designs the model. Code tests it.</h2><p>One agent reads your question and another maps what causes what. Ordinary code then runs the result hundreds of times and rejects anything that breaks, never moves or gets cause and effect backwards.</p></div><Pipeline /></div></section>
        <Meet />
        <section className="band" style={{ background: '#f3e8dd', borderBlock: '1px solid var(--line)' }}><div className="two flip"><TwoWorlds /><div><h2 className="display">Test your own explanation.</h2><p>Type what you think is true. It becomes a rule in a second universe that runs beside the first, so you can see exactly where the two part ways.</p><p>Add fishing boats to compare them.</p></div></div></section>
        <section className="band subjects"><h2 className="display">Made for questions without a one-line answer.</h2><ul>{ASKS.map(([s, q]) => <li key={s}><span>{s}</span>{q}</li>)}</ul></section>
        <section className="band end"><div className="mark" style={{ width: 96, height: 96, margin: '0 auto 28px' }}><IffyMark title="Iffy, the agent" /></div><h2 className="display">What do you want to understand?</h2><button className="go" onClick={onEnter}>Take me to the product<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 12h18M13 4l8 8-8 8" /></svg></button><div className="passers"><Crowd quiet /></div></section>
      </main>
      <footer className="foot"><span className="brand"><IffyMark />If You Were Right</span><span>Built for ConstructEd 2026</span></footer>
    </div>
  );
}
