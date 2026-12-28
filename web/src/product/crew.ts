/** Who is doing what while a model is built. Everything here is read from the server's events, so nobody ever looks busy when they aren't. */
export type Who = 'reader' | 'designer' | 'checker' | 'tester' | 'repairer' | 'builder';
export type Mate = { state: 'waiting' | 'working' | 'done'; says: string; by?: string };
export type Pass = { key: string; from: Who; to: Who; what: string };
export const CREW: { id: Who; name: string; color?: string }[] = [
  { id: 'reader', name: 'Reader', color: '#7c86ff' }, { id: 'designer', name: 'Designer', color: '#4a55e8' }, { id: 'checker', name: 'Checker', color: '#1a1f3d' },
  { id: 'tester', name: 'Tester' }, { id: 'repairer', name: 'Repairer', color: '#343c78' }, { id: 'builder', name: 'Iffy' },
];
const SIGNALS: Record<string, string> = { system: 'parts that affect each other', cause_and_effect: 'cause and effect', trade_off: 'a trade-off', timeline: 'change over time', spatial: 'places and routes', many_variables: 'many causes', hidden_process: 'hidden steps', strategy: 'choices that depend on each other' };
const KIND: Record<string, string> = { system: 'what causes what', network: 'the places and routes', game: 'both sides and their choices', choice: 'the options and what matters', steps: 'each step of the method', machine: 'the parts and what they pass on' };
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`, model = (by?: string) => by?.split('/').at(-1);
/** The server writes problems for another AI. The first sentence is enough for a person. */
const short = (t = '') => { const s = t.split(/(?<=[.!?])\s/)[0]; return s.length > 120 ? `${s.slice(0, 117).trimEnd()}…` : s; };

export function crew(feed: any[]) {
  const mates = Object.fromEntries(CREW.map(c => [c.id, { state: 'waiting', says: '' }])) as Record<Who, Mate>, passes: Pass[] = [], pass = (e: any, from: Who, to: Who, what: string) => passes.push({ key: `${e.n}${from}${to}`, from, to, what });
  const is = (who: Who, state: Mate['state'], says: string, by?: string) => { mates[who] = { state, says, by: model(by) ?? mates[who].by }; };
  let trials: any[] = [], kept: number | null = null, fixed: any[] = [], engine = '', broken = false, fails = 0, now = 'Reading your question', what: string | null = null, first = true;
  is('reader', 'working', 'Is this a one-line answer, or something to explore?');
  for (const e of feed) {
    if (e.type === 'routed') { const why = e.signals.slice(0, 2).map((s: string) => SIGNALS[s]).filter(Boolean).join(' and '); is('reader', 'done', e.launch ? `Worth a model${why ? `: ${why}` : ''}.` : 'This has a short answer.', e.by); engine = e.engine; now = e.launch ? 'Passing it to the Designer' : 'Finding the answer'; }
    else if (e.type === 'designing') { engine = e.engine; pass(e, 'reader', 'designer', 'Your question'); is('designer', 'working', `Working out ${KIND[engine] ?? 'the parts'}.`); now = `The Designer is working out ${KIND[engine] ?? 'the parts'}`; }
    else if (e.type === 'draft') {
      trials = []; kept = null; broken = false; const size = `${count(e.entities.length, 'part')}${e.arrows.length ? `, ${count(e.arrows.length, 'link')}` : ''}`;
      if (first) {
        first = false; is('designer', 'done', `${e.title}: ${size}.`, e.by); if (engine !== 'steps') { pass(e, 'designer', 'builder', `${count(e.entities.length, 'part')}`); is('builder', 'working', 'Choosing a shape and an object for every part.'); }
        if (engine === 'system' && e.arrows.length) { pass(e, 'designer', 'checker', count(e.arrows.length, 'link')); is('checker', 'working', `Answering ${count(e.arrows.length, 'cause-and-effect question')} without seeing the Designer’s answers.`); now = 'The Checker reviews every link while Iffy chooses what to build'; }
        else { pass(e, 'designer', 'tester', size); is('checker', 'waiting', 'Not needed for this kind.'); is('tester', 'working', 'Running it.'); now = 'The Tester is running it'; }
      } else { pass(e, 'repairer', 'tester', 'The repaired plan'); is('tester', 'working', 'Running the repaired plan.'); now = 'Testing the repaired plan'; }
    }
    else if (e.type === 'checked') { fixed = e.fixed; is('checker', 'done', fixed.length ? `Checked ${e.checked}. Corrected ${fixed.length}.` : `Checked ${e.checked}. All agree.`, e.by); pass(e, 'checker', 'tester', fixed.length ? count(fixed.length, 'correction') : 'All agreed'); is('tester', 'working', 'Running it.'); now = 'The Tester is running different versions'; }
    else if (e.type === 'trial') { if (mates.checker.state === 'working') is('checker', 'done', 'No answer in time, so the Designer’s links stand.'); trials.push(e); is('tester', 'working', `Ran version ${e.version} of ${e.of}.`); now = `The Tester is running version ${e.version} of ${e.of}`; }
    else if (e.type === 'problems') { broken = true; fails++; is('tester', 'done', short(e.problems[0])); pass(e, 'tester', 'repairer', count(e.problems.length, 'problem')); is('repairer', 'working', 'Changing as little as possible.'); now = 'It failed the test. The Repairer is fixing it'; }
    else if (e.type === 'repaired') is('repairer', 'done', fails > 1 ? `Repaired ${fails} times.` : 'Repaired once.', e.by);
    else if (e.type === 'planned') { what = e.what; is('builder', mates.tester.state === 'done' && !broken ? 'done' : 'working', `${e.what}`, e.by); }
    else if (e.type === 'tested') { if (mates.checker.state === 'working') is('checker', 'done', 'No answer in time, so the Designer’s links stand.'); kept = e.bred?.kept ?? null; const tried = e.bred?.tried ?? 1; is('tester', 'done', `${tried > 1 ? `Kept version ${kept ?? 1} of ${tried}.` : 'It works.'}${e.discoveries ? ` ${count(e.discoveries, 'surprise')} inside.` : ''}`); if (engine !== 'steps') { pass(e, 'tester', 'builder', tried > 1 && kept ? `Version ${kept}` : 'It works'); if (what) is('builder', 'working', what); } now = 'It passed. Iffy is building it'; }
    else if (e.type === 'staged') { is('builder', 'done', e.what ?? 'Built.', e.by); now = 'Ready'; }
    else if (e.type === 'gave-up') now = 'This one couldn’t be made to work';
  }
  return { mates, passes, trials, kept, broken, now };
}
