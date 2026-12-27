import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Intro } from './intro/Intro';
import { Landing } from './landing/Landing';
const load = () => import('./product/Product'), Product = lazy(() => load().then(m => ({ default: m.Product })));

/** Intro, then landing, on one scrolling page, then the product. The address keeps your place: #product opens the product straight away. */
const here = () => (location.hash.startsWith('#product') ? 'product' : 'home');
export function App() {
  const [place, setPlace] = useState(here), [intro, setIntro] = useState(place === 'home'), land = useRef<HTMLDivElement>(null);
  useEffect(() => { document.documentElement.classList.remove('dark'); }, []); // dark only while the page loads
  useEffect(() => { const f = () => { const to = here(); setPlace(to); if (to === 'product') setIntro(false); scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => { if (place === 'home') { const t = setTimeout(() => void load(), 2500); return () => clearTimeout(t); } }, [place]); // have the product ready before it's asked for
  if (place === 'product') return <Suspense fallback={<div className="grid-paper" style={{ minHeight: '100vh' }} />}><Product /></Suspense>;
  return <>{intro && <Intro onSkip={() => land.current?.scrollIntoView({ behavior: 'instant' })} />}<div ref={land}><Landing onEnter={() => { location.hash = 'product'; }} /></div></>;
}
