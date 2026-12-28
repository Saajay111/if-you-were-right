import { useEffect, useState } from 'react';
import { ConstellationPreloader } from './ConstellationPreloader';

/** Plays by itself over the landing page, then opens into it. Escape skips it. */
export function Intro({ onDone }: { onDone: () => void }) {
  const [skip, setSkip] = useState(false);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setSkip(true); }; addEventListener('keydown', key); return () => removeEventListener('keydown', key); }, []);
  return <section className="intro" aria-label="Introduction"><ConstellationPreloader zIndex={100} skip={skip} onComplete={onDone} /></section>;
}
