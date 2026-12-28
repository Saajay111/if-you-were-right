import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, useRef, useState } from 'react';
import { Iffy3D, type Mood, type Motion } from '../agent/Iffy3D';
gsap.registerPlugin(ScrollTrigger);

/** What Iffy can do, in the order a student meets it, clockwise from the top. */
const CAN: [title: string, what: string, says: string, mood: Mood, icon: string][] = [
  ['Reads your question', 'Decides whether it needs a model or just a short answer.', '“Why do prices rise?” has moving parts. That needs a model.', 'thinking', 'M4 5h16v11H9l-5 4z'],
  ['Builds a model for it', 'Designs a scene around your exact question.', 'Rabbits get a meadow. Bank trust topples over. Every scene is its own.', 'working', 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9'],
  ['Checks the logic', 'A second AI reviews every cause and effect.', 'More wolves, fewer rabbits? Checked before you ever see it.', 'thinking', 'M4 12.5l5 5L20 6.5'],
  ['Walks you through it', 'Shows one cause at a time, with real numbers.', 'First this moved, then it pushed that. I show you each step as it happens.', 'talking', 'M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z'],
  ['Answers about any part', 'Right-click something and ask about it.', 'Right-click the wolves and ask why they are starving.', 'talking', 'M5 3l14 8-6 1.6L10 19z'],
  ['Tests your explanation', 'Runs your idea in a second universe beside the first.', 'Think I am wrong? Type your version and watch both run.', 'done', 'M9 4a8 8 0 1 0 0 16A8 8 0 0 0 9 4zM15 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16z'],
  ['Shows what changed', 'Sums up what your change did in one sentence.', 'Raise the rescue and I tell you exactly what it saved.', 'done', 'M6 21V4h12l-3 4 3 4H6'],
  ['Listens and talks', 'Say your question, and hear the answer.', 'Use the microphone. I will explain everything out loud.', 'idle', 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3'],
];
const angle = (i: number) => ((i + 0.5) / CAN.length) * Math.PI * 2 - Math.PI / 2, HELLO = 'I’m Iffy. Choose something I can do.';

export function Meet() {
  const root = useRef<HTMLElement>(null), motion = useRef<Motion>({ vx: 0, vy: 0, lookX: 0, lookY: 0 }), [on, setOn] = useState<number | null>(null), [hop, setHop] = useState(false), [greeted, setGreeted] = useState(false), [seen, setSeen] = useState(false), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const face = (i: number | null) => { const a = i === null ? 0 : angle(i); motion.current.lookX = i === null ? 0 : Math.cos(a) * 1.15; motion.current.lookY = i === null ? 0 : Math.sin(a) * 0.95; };
  const choose = (i: number) => { setOn(i); setHop(false); face(i); };
  useEffect(() => { const o = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { rootMargin: '120px' }); o.observe(root.current!); return () => o.disconnect(); }, []);
  useEffect(() => { if (!hop) return; const t = setTimeout(() => setHop(false), 1500); return () => clearTimeout(t); }, [hop]);
  useGSAP(() => { if (still) return; gsap.from('.can li', { opacity: 0, duration: 0.5, stagger: 0.06, ease: 'power2.out', scrollTrigger: { trigger: '.orbit', start: 'top 70%' } }); }, { scope: root });
  // Iffy watches the pointer, unless it is on one of the things around the ring.
  const watch = (e: React.PointerEvent) => { if ((e.target as Element).closest('.can button')) return; const b = root.current!.querySelector('.iffy')!.getBoundingClientRect(), c = (v: number) => Math.max(-1.2, Math.min(1.2, v)); motion.current.lookX = c((e.clientX - b.left - b.width / 2) / (b.width * 0.9)); motion.current.lookY = c((e.clientY - b.top - b.height / 2) / (b.height * 0.9)); };
  return (
    <section className="band meet" id="iffy" ref={root} onPointerMove={watch} onPointerLeave={() => face(on)}>
      <h2 className="display">Meet Iffy, your guide.</h2>
      <div className="orbit">
        <svg className="halo" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><ellipse cx="50" cy="50" rx="37" ry="41" />{on !== null && <line x1={50 + 15 * Math.cos(angle(on))} y1={48 + 20 * Math.sin(angle(on))} x2={50 + 37 * Math.cos(angle(on))} y2={50 + 41 * Math.sin(angle(on))} />}</svg>
        <button className="iffy" aria-label="Say hello to Iffy" onClick={() => { setHop(true); setGreeted(true); setOn(null); face(null); }}><Iffy3D mood={hop ? 'done' : on === null ? 'idle' : CAN[on][3]} motion={motion} run={seen && !still} /></button>
        <p className="says" aria-live="polite">{on !== null ? CAN[on][2] : greeted ? 'Hello! Ask me something hard.' : HELLO}</p>
        <ul className="can">{CAN.map(([title, what, , , icon], i) => <li key={title} style={{ ['--x' as any]: Math.cos(angle(i)).toFixed(4), ['--y' as any]: Math.sin(angle(i)).toFixed(4) }}><button aria-pressed={on === i} onClick={() => choose(i)} onPointerEnter={e => e.pointerType === 'mouse' && choose(i)} onFocus={() => choose(i)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={icon} /></svg><b>{title}</b><span>{what}</span></button></li>)}</ul>
      </div>
    </section>
  );
}
