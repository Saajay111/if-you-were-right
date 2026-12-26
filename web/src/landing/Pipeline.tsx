import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRef } from 'react';

/** How a question becomes a universe. The failed test and the repair are part of the real process, so they're part of the drawing. */
const Stop = ({ x, y, r, c, name, sub }: any) => <g className="stop"><circle cx={x} cy={y} r={r} fill={c} /><text x={x} y={y + r + 24} textAnchor="middle" style={{ font: '700 17px "Instrument Sans Variable"', fill: '#0c0e24' }}>{name}</text><text x={x} y={y + r + 44} textAnchor="middle" style={{ font: '400 14px "Instrument Sans Variable"', fill: '#3b3f5c' }}>{sub}</text></g>;
export function Pipeline() {
  const root = useRef<SVGSVGElement>(null);
  useGSAP(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.from('.stop', { scale: 0, transformOrigin: '50% 35%', duration: 0.7, stagger: 0.14, ease: 'back.out(1.8)', scrollTrigger: { trigger: root.current, start: 'top 75%' } });
    const line = (s: string) => root.current!.querySelector(s) as SVGPathElement, ball = root.current!.querySelector('.ball')!, move = (path: string, back = false) => { const p = line(path), n = p.getTotalLength(), o = { k: 0 }; return gsap.to(o, { k: 1, duration: n / 330, ease: 'sine.inOut', onUpdate: () => { const q = p.getPointAtLength(n * (back ? 1 - o.k : o.k)); ball.setAttribute('transform', `translate(${q.x} ${q.y})`); } }); };
    const tint = (c: string) => gsap.to(ball.querySelector('circle'), { attr: { fill: c }, duration: 0.2 }), say = (t: string) => () => { root.current!.querySelector('.say')!.textContent = t; };
    gsap.timeline({ repeat: -1, repeatDelay: 1.2, scrollTrigger: { trigger: root.current, start: 'top 80%', toggleActions: 'play pause resume pause' } })
      .add(say('“Why did the war spread so fast?”')).add(tint('#ff1e8a')).add(move('.p1')).add(say('Seven countries, six alliances')).add(move('.p2')).add(say('Test: “Diplomacy” changes nothing')).add(tint('#e10600')).add(move('.p3')).add(say('Repair: use diplomacy in the rule')).to({}, { duration: 0.5 }).add(move('.p3', true)).add(say('Test: every slider matters')).add(tint('#1b3bff')).add(move('.p4')).add(say('Ready to play')).to(ball, { opacity: 0, duration: 0.3 }).set(ball, { opacity: 1 }, '+=.6');
  }, { scope: root });
  return (
    <svg ref={root} viewBox="0 0 760 430" style={{ width: '100%', overflow: 'visible' }} role="img" aria-label="Your question goes to the router, then the designer, then the tester. Failed designs go to the repairer and back. Passed ones become your universe.">
      <g fill="none" stroke="#0c0e24" strokeWidth="2.5"><path className="p1" d="M70 150H250" /><path className="p2" d="M250 150H455" /><path className="p3" d="M455 150C455 250 455 260 455 330" strokeDasharray="5 7" /><path className="p4" d="M455 150H665" /></g>
      <Stop x={70} y={150} r={30} c="#ff1e8a" name="Router" sub="Is it complex?" /><Stop x={250} y={150} r={40} c="#ff1e8a" name="Designer" sub="Parts, rules, sliders" /><Stop x={455} y={330} r={26} c="#e10600" name="Repairer" sub="Fixes what failed" /><Stop x={665} y={150} r={56} c="#1b3bff" name="Your universe" sub="Goals and discoveries" />
      <g className="stop"><rect x="411" y="106" width="88" height="88" rx="14" fill="#0c0e24" /><path d="M437 151l12 13 25-29" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" /><text x="455" y="90" textAnchor="middle" style={{ font: '700 17px "Instrument Sans Variable"', fill: '#0c0e24' }}>Tester (code, not AI)</text></g>
      <g className="ball" transform="translate(70 150)"><circle r="12" fill="#ff1e8a" stroke="#fff" strokeWidth="4" /></g><text className="say" x="0" y="38" style={{ font: '500 20px "Instrument Sans Variable"', fill: '#0c0e24' }}>“Why did the war spread so fast?”</text>
    </svg>
  );
}
