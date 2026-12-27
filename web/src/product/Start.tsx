import { useState } from 'react';
import { Mic, VoiceMound } from '../ui/VoiceMound';
import { useApp } from './store';

const IDEAS: [string, string][] = [['Economics', 'What happens if a government prints lots of money?'], ['Ecology', 'How do wolves and rabbits keep each other in balance?'], ['History', 'How did World War 1 spread so fast?'], ['Computing', 'Why is quicksort faster than bubble sort?'], ['Philosophy', 'Is it ok to push one person to save five?'], ['People', 'Why do countries keep building weapons nobody wants to use?']];
/** Only complicated questions become sessions. Anything with one short answer is sent back with that answer. */
export function Start() {
  const { begin, thinking, error, refused, retry, question } = useApp(), [q, set] = useState(refused?.question ?? (error ? question : '')), [voice, setVoice] = useState(false), go = (t: string) => { if (t.trim() && !thinking) void begin(t.trim()); };
  return (
    <main className="start">
      <h1 className="display">What do you want to understand?</h1>
      {voice ? <VoiceMound onDone={t => { setVoice(false); if (t) set(t); }} /> : <form className="big" onSubmit={e => { e.preventDefault(); go(q); }}><textarea aria-label="Your question" autoFocus rows={2} maxLength={300} value={q} onChange={e => set(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go(q); } }} placeholder="Ask how, why or what if" /><Mic disabled={thinking} onClick={() => setVoice(true)} /><button disabled={thinking || !q.trim()}>Build it</button></form>}
      {error && <p className="bad" role="alert">{error}</p>}
      {refused && <div className="refused" role="status">{refused.retry ? <><h2>This one couldn’t be built.</h2><p>{refused.note ?? 'Something got in the way.'}</p>{refused.answer && <p>{refused.answer}</p>}<button className="hot" onClick={() => void retry()}>Try again</button></> : <><h2>This question has a short answer.</h2>{refused.answer && <p>{refused.answer}</p>}<p>Universes work best for how, why and what-if questions.</p></>}</div>}
      <ul className="ideas">{IDEAS.map(([s, t]) => <li key={t}><button onClick={() => { set(t); go(t); }}><span>{s}</span>{t}</button></li>)}</ul>
    </main>
  );
}
