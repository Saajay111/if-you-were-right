import { lazy, Suspense, useEffect, useState } from 'react';
import { Intro } from './intro/Intro';
import { Landing } from './landing/Landing';
const Product = lazy(() => import('./product/Product').then(m => ({ default: m.Product })));

/** Intro, then landing, then the product. The address keeps your place: #product opens the product straight away. */
const here = () => (location.hash.startsWith('#product') ? 'product' : 'home');
export function App() {
  const [place, setPlace] = useState(here), [intro, setIntro] = useState(place === 'home'), [open, setOpen] = useState(!intro);
  useEffect(() => { const f = () => { setPlace(here()); scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  if (place === 'product') return <Suspense fallback={<div className="grid-paper" style={{ minHeight: '100vh' }} />}><Product /></Suspense>;
  return <>{intro && <Intro onOpen={() => setOpen(true)} onDone={() => { setOpen(true); setIntro(false); }} />}<div style={intro ? { height: '100vh', overflow: 'hidden' } : undefined}>{open && <Landing onEnter={() => { location.hash = 'product'; }} />}</div></>;
}
