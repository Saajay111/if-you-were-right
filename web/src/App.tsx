import { lazy, Suspense, useEffect, useState } from 'react';
import { Intro } from './intro/Intro';
import { Landing } from './landing/Landing';
const load = () => import('./product/Product'), Product = lazy(() => load().then(m => ({ default: m.Product })));

/** The intro plays over the landing page and opens into it. Then the product. The address keeps your place: #product opens the product straight away. */
const here = () => (location.hash.startsWith('#product') ? 'product' : 'home');
export function App() {
  const [place, setPlace] = useState(here), [intro, setIntro] = useState(place === 'home');
  useEffect(() => { document.documentElement.classList.remove('dark'); }, []); // dark only while the page loads
  useEffect(() => { const f = () => { const to = here(); setPlace(to); if (to === 'product') setIntro(false); scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => { if (place === 'home') { const t = setTimeout(() => void load(), 2500); return () => clearTimeout(t); } }, [place]); // have the product ready before it's asked for
  if (place === 'product') return <Suspense fallback={<div className="grid-paper" style={{ minHeight: '100vh' }} />}><Product /></Suspense>;
  return <>{intro && <Intro onDone={() => setIntro(false)} />}<div inert={intro}><Landing onEnter={() => { location.hash = 'product'; }} /></div></>;
}
