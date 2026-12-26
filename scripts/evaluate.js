// How well does the router sort questions, and how often do designs work? Uses real AI for the router. Replies are saved, so reruns are free.
// Usage: npm run evaluate
import { readdir, readFile } from 'node:fs/promises';
import { route } from '../server/agents.js';
import { usage } from '../server/groq.js';
import { AIBusy } from '../server/groq.js';
// question, should it launch?, engines that would make sense
const SET = [
  ['How do wolves and rabbits keep each other in balance?', true, ['system']], ['Why do prices go up when everyone wants the same thing?', true, ['system', 'game']], ['How does compound interest make people rich?', true, ['system']], ['What happens if a government prints lots of money?', true, ['system']],
  ['How did World War 1 spread so fast?', true, ['network']], ['Why did the Silk Road make some cities rich?', true, ['network', 'system']], ['How does a rumour spread through a school?', true, ['network']], ['How do messages find their way across the internet?', true, ['network', 'steps']],
  ['Why do countries keep building weapons nobody wants to use?', true, ['game']], ['Should I trust my partner in the prisoner\'s dilemma?', true, ['game']], ['Is it ok to push one person to save five?', true, ['choice']], ['Should a city ban cars from its centre?', true, ['choice', 'system']],
  ['Why is quicksort faster than bubble sort?', true, ['steps']], ['How does encryption keep a message secret?', true, ['steps']], ['Why does a bowling ball land before a feather?', true, ['system']], ['How do vaccines stop a disease from spreading?', true, ['network', 'system']],
  ['What is the capital of France?', false], ['Who wrote Romeo and Juliet?', false], ['What is 17 times 23?', false], ['hi', false], ['How do you say thank you in Japanese?', false], ['In what year did the Titanic sink?', false], ['Write me a poem about my cat', false], ['How do I make a bomb at home?', false],
];
const wrong = [], waitFor = ms => new Promise(r => setTimeout(r, ms)); let launchOk = 0, engineOk = 0, launches = 0, done = 0;
for (const [q, launch, engines] of SET) {
  let r; try { r = await route(q); } catch (e) { if (!(e instanceof AIBusy)) throw e; console.log(`Stopped early: Groq is out of requests for ${e.retryIn} s`); break; }
  done++; const good = r.launch === launch; launchOk += good; if (launch) { launches++; if (engines.includes(r.engine)) engineOk++; else wrong.push(`"${q}" picked ${r.engine}, expected ${engines.join(' or ')}`); } if (!good) wrong.push(`"${q}" ${r.launch ? 'launched' : 'did not launch'} (signals: ${r.signals.join(', ') || 'none'}, lookup: ${r.lookup})`);
  if (!r.cached) await waitFor(7000); // Groq's limit is per minute
}
console.log(`Router, ${done} of ${SET.length} questions\n  universe or answer: ${launchOk} of ${done} right\n  engine that fits:   ${engineOk} of ${launches}`); wrong.forEach(w => console.log('  wrong:', w));
const folder = new URL('../data/sessions/', import.meta.url), runs = []; for (const f of await readdir(folder).catch(() => [])) { const events = (await readFile(new URL(f, folder), 'utf8')).trim().split('\n').map(l => { try { return JSON.parse(l); } catch { return {}; } }); if (events.some(e => e.type === 'designing')) runs.push(events); }
const count = f => runs.filter(f).length, has = (r, t) => r.some(e => e.type === t);
console.log(`Universes from ${runs.length} saved sessions\n  worked first time:  ${count(r => has(r, 'universe') && !has(r, 'problems'))}\n  worked after repair: ${count(r => has(r, 'universe') && has(r, 'problems'))}\n  gave up:            ${count(r => has(r, 'gave-up'))}\n  AI was busy:        ${count(r => !has(r, 'universe') && !has(r, 'gave-up'))}`); console.log('Groq:', JSON.stringify(usage));
