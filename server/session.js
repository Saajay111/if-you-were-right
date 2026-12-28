// One question's journey: routing -> answered, or routing -> building -> ready.
// Everything that happens is an event. Events stream live to the page and are saved, so a run can be replayed.
import { tell } from '../core/story.js';
import { randomUUID } from 'node:crypto';
import { appendFile, mkdir, readFile } from 'node:fs/promises';
import { EventEmitter } from 'node:events';
import { pathToFileURL } from 'node:url';
import { Worker } from 'node:worker_threads';
import { AIBusy } from './groq.js';
import * as agents from './agents.js';
import { build, ENGINES, parts } from '../core/universe.js';
import { checkGoal, compare, describe } from '../core/inspect.js';
import { BadUniverse } from '../core/util.js';

const FOLDER = process.env.SESSIONS_DIR ? pathToFileURL(`${process.env.SESSIONS_DIR}/`) : new URL('../data/sessions/', import.meta.url);
/** On Vercel any request can land on a different, empty server. So nothing is remembered there: the page keeps the events and sends them along. */
export const hosted = () => Boolean(process.env.VERCEL);
const sessions = new Map(), MAX_SESSIONS = 100, MAX_REPAIRS = 2;
export class Problem extends Error { constructor(message, status = 400, retryIn) { super(message); this.status = status; this.retryIn = retryIn; } }
const soon = s => (s < 90 ? `${s} seconds` : s < 5400 ? `about ${Math.ceil(s / 60)} minutes` : 'a few hours'), rest = e => `The AI is catching its breath. Try again in ${soon(e.retryIn)}.`;
const busy = e => new Problem(rest(e), 503, e.retryIn);
/** What a light model writes about a harmful question isn't shown. These words never change. */
const UNSAFE = 'I can’t help with that one. If you or someone else might get hurt, talk to an adult you trust now, or call your local emergency number. In the US you can also call or text 988 at any time.';
const thinking = work => work.catch(e => { if (!(e instanceof AIBusy)) throw e; console.error('AI busy:', e.message); throw busy(e); });
const said = (t, what) => { if (typeof t !== 'string' || !t.trim()) throw new Problem(`Please type ${what}`); if (t.length > 500) throw new Problem('Please keep it under 500 characters'); return t.trim(); };

export function create(question, mode = 'auto') {
  if (!['auto', 'universe', 'answer'].includes(mode)) throw new Problem('mode must be auto, universe or answer');
  const s = blank(randomUUID(), said(question, 'a question'), mode); if (!hosted()) keep(s); emit(s, { type: 'question', question: s.question }); if (hosted()) return { ...view(s), log: s.events }; void journey(s, sort); return view(s);
}
function blank(id, question, mode) { const s = { id, phase: 'routing', question, mode, route: null, answer: null, design: null, universe: null, goals: [], ideas: [], chat: [], attempt: 0, trouble: null, events: [], bus: new EventEmitter(), saving: Promise.resolve(), busy: false }; s.bus.setMaxListeners(20); return s; }
function keep(s) { if (sessions.size >= MAX_SESSIONS) sessions.delete(sessions.keys().next().value); sessions.set(s.id, s); }
/** Tests pretend the server was restarted. */
export const forgetForTests = () => sessions.clear();
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
/** Find a session, reading it back from disk if the server has restarted since. */
export async function open(id) {
  if (hosted() || sessions.has(id) || !UUID.test(id ?? '')) return find(id);
  let events; try { events = (await readFile(new URL(`${id}.jsonl`, FOLDER), 'utf8')).trim().split('\n').map(l => JSON.parse(l)); } catch { return find(id); }
  if (sessions.has(id)) return find(id); const s = replay(id, events); keep(s); cutOff(s); if (s.phase === 'ready' && !s.universe.guide) void addGuide(s); return s;
}
/** The same, from the events that the page kept. */
export function reopen(id, log) {
  if (!UUID.test(id ?? '') || !Array.isArray(log) || log.length > 2000 || !log.every(e => e && typeof e === 'object')) throw new Problem('That session does not exist', 404);
  said(log[0]?.question, 'a question'); const s = replay(id, [...log]); if (log.length > 1) cutOff(s); return s;
}
/** Does whatever is left to do while the page listens. It all happens inside one request, because nothing runs on Vercel after that. */
export async function follow(s, again) {
  if (s.phase === 'routing') await journey(s, sort); else if (again) await launch(s); else if (s.phase === 'ready' && !s.universe.guide) await addGuide(s);
}
const cutOff = s => { if (['routing', 'building'].includes(s.phase)) trouble(s, 'This was cut off before it was finished.'); }; // said out loud, because a page may still be waiting for it
function replay(id, events) {
  if (!events[0]?.question || events.some(e => e.type === 'universe' && !e.universe?.design)) return find(id); // the second was saved by a much older version
  const s = blank(id, events[0].question, 'auto'); s.events = events;
  for (const e of events) switch (e.type) {
    case 'phase': s.phase = e.phase; break; case 'routed': s.route = { ...e, harmful: Boolean(e.harmful) }; break; case 'answer': s.answer = e.text; break; case 'trouble': s.trouble = { message: e.message, retryIn: 0 }; break; case 'designing': s.trouble = null; if (s.route) Object.assign(s.route, { launch: true, engine: e.engine }); break;
    case 'universe': s.universe = e.universe; s.design = e.universe.design; s.goals = e.universe.goals; break; case 'guide': if (s.universe) s.universe.guide = e.guide; break; case 'idea': s.ideas.push(e); break; case 'reply': s.chat.push(e); break;
  }
  return s;
}
export function find(id) { const s = sessions.get(id); if (!s) throw new Problem('That session does not exist', 404); return s; }
function emit(s, event) {
  const e = { n: s.events.length, at: Date.now(), ...event }; s.events.push(e); s.bus.emit('event', e); if (hosted()) return;
  s.saving = s.saving.then(async () => { await mkdir(FOLDER, { recursive: true }); await appendFile(new URL(`${s.id}.jsonl`, FOLDER), `${JSON.stringify(e)}\n`); }).catch(err => console.error('Could not save event:', err.message));
}
const trouble = (s, message, retryIn = 0) => { s.trouble = { message, retryIn }; emit(s, { type: 'trouble', ...s.trouble }); move(s, s.route ? 'answered' : 'stuck'); };
const move = (s, phase) => { s.phase = phase; emit(s, { type: 'phase', phase }); };
/** What the page may know. The answers to goals stay here. */
export const view = s => ({ id: s.id, phase: s.phase, question: s.question, route: s.route && { launch: s.route.launch, signals: s.route.signals, engine: s.route.engine, subject: s.route.subject, harmful: Boolean(s.route.harmful) }, answer: s.answer, universe: s.universe, ideas: s.ideas, chat: s.chat, trouble: s.trouble });

/** Runs in the background. The page follows along through events. */
async function journey(s, work) {
  s.busy = true; s.trouble = null;
  try { await work(s); } catch (e) {
    const known = e instanceof AIBusy; if (known) console.error('AI busy:', e.message); else console.error(e);
    trouble(s, known ? rest(e) : 'Something went wrong while building this.', known ? e.retryIn : 0);
  } finally { s.busy = false; }
  if (s.phase === 'ready' && !s.universe.guide) await addGuide(s);
}
/** The reasons come a little later. Nobody has to wait for them: the model can be used, and Iffy asked, straight away. */
async function addGuide(s) {
  if (s.guiding) return; s.guiding = true;
  try { const u = build(s.design); s.universe.guide = await agents.guide({ question: s.question, spec: u.spec, steps: tell(u), discoveries: s.universe.discoveries }); emit(s, { type: 'guide', guide: s.universe.guide }); } catch (e) { console.error('Guide:', e.message); } finally { s.guiding = false; }
}
async function sort(s) {
  s.route = await agents.route(s.question); s.answer = s.route.harmful ? UNSAFE : s.route.answer;
  if (!s.route.harmful && s.mode !== 'auto') s.route.launch = s.mode === 'universe';
  const { launch, signals, engine, subject, by, cached } = s.route; emit(s, { type: 'routed', launch, signals, engine: launch ? engine : null, subject, harmful: s.route.harmful, by, cached }); emit(s, { type: 'answer', text: s.answer });
  if (launch) await construct(s); else move(s, 'answered');
}
const examine = (design, options, tell) => new Promise((done, fail) => { const w = new Worker(new URL('./inspect-worker.js', import.meta.url), { workerData: { design, options } }), late = setTimeout(() => { void w.terminate(); fail(new BadUniverse('It takes too long to run. Use fewer entities or a shorter time')); }, 20000); w.on('message', m => { if (m.trial) return tell(m.trial); clearTimeout(late); if (m.ok) done(m.ok); else fail(m.problems ? new BadUniverse(m.problems) : new Error(m.crash)); }); w.once('error', e => { clearTimeout(late); fail(e); }); });

/** Design, test, repair, test again. A universe is only shown once it has passed. */
async function construct(s) {
  move(s, 'building'); s.attempt++; const { engine } = s.route; emit(s, { type: 'designing', engine, attempt: s.attempt });
  let draft = await agents.design({ question: s.question, engine, attempt: s.attempt }), ready = null; const turn = s.attempt;
  // While the model is checked and tested, Iffy decides what to build. The page hears about it as soon as it's decided.
  const staging = agents.blueprint({ question: s.question, plan: draft.design }).then(set => { if (set && s.phase === 'building' && s.attempt === turn) emit(s, { type: 'planned', what: set.scene.what, structures: set.scene.structures.map(x => x.kind), by: set.by }); return set; });
  const names = d => (d.amounts ?? d.places ?? d.parts ?? d.sides ?? (d.plan === 'choice' ? d.options : d.entities) ?? []).map(e => e.name);
  for (let go = 0; !ready; go++) {
    emit(s, { type: 'draft', title: draft.design.title, metaphor: draft.design.metaphor, entities: names(draft.design), parameters: (draft.design.sliders ?? draft.design.parameters ?? []).map(p => p.name), arrows: (draft.design.arrows ?? draft.design.flows ?? []).map(({ from, to, effect }) => ({ from, to, effect: ['down', 'opposite'].includes(effect) ? 'down' : 'up' })), by: draft.by });
    if (!go) { const facts = await agents.check({ question: s.question, plan: draft.design, by: draft.by }); if (facts) emit(s, { type: 'checked', ...facts }); }
    try { ready = await examine(draft.design, { lenient: go > 0, last: go === MAX_REPAIRS }, trial => emit(s, { type: 'trial', attempt: go + 1, ...trial })); } catch (e) {
      if (!(e instanceof BadUniverse)) throw e;
      emit(s, { type: 'problems', problems: e.problems, repair: go + 1 });
      if (go === MAX_REPAIRS) { emit(s, { type: 'gave-up' }); trouble(s, 'I couldn’t build a universe that works for this one. Here is a plain answer instead.'); return; }
      draft = await agents.repair({ question: s.question, broken: draft.design, problems: e.problems }); emit(s, { type: 'repaired', by: draft.by });
    }
  }
  emit(s, { type: 'tested', fixes: ready.fixes, bred: ready.bred ?? null, discoveries: ready.discoveries.length, goals: ready.goals.length });
  const set = await staging; if (set) { ready.design = { ...ready.design, scene: set.scene }; ready.spec = build(ready.design).spec; emit(s, { type: 'staged', what: set.scene.what, structures: (ready.spec.scene?.structures ?? []).map(x => x.kind), by: set.by }); }
  s.design = ready.design; s.goals = ready.goals;
  s.universe = { ...ready.spec, goals: ready.goals.map(({ answer, ...g }) => g), discoveries: ready.discoveries, design: ready.design, guide: null }; emit(s, { type: 'universe', universe: s.universe }); move(s, 'ready');
}
/** Open a universe for a question that only got an answer, or try again after trouble. */
export function launch(s, engine) {
  if (s.busy) throw new Problem('Still working on the last step', 409); if (!['answered', 'stuck'].includes(s.phase)) throw new Problem(`You can't do that right now (${s.phase})`, 409);
  if (s.route?.harmful) throw new Problem('I can’t build a universe for that one.', 422); if (engine !== undefined && !Object.hasOwn(ENGINES, engine)) throw new Problem('There is no engine with that name');
  if (s.route) { s.route.launch = true; if (engine) s.route.engine = engine; } else { s.mode = 'universe'; s.trouble = null; move(s, 'routing'); } /* it was never sorted, so say straight away that it's no longer stuck */ const work = journey(s, s.route ? construct : sort); return hosted() ? work : view(s);
}
const playing = s => { if (s.phase !== 'ready') throw new Problem(`There is no universe to play with yet (${s.phase})`, 409); };
const input = raw => { const names = l => (Array.isArray(l) ? l.filter(x => typeof x === 'string').slice(0, 60) : []); return { values: raw?.values && typeof raw.values === 'object' && !Array.isArray(raw.values) ? raw.values : {}, off: names(raw?.off), cut: names(raw?.cut) }; };
const pick = (s, n) => { if (n === undefined || n === null) return build(s.design); const i = s.ideas[n]; if (!i?.design) throw new Problem('There is no idea with that number', 404); return build(i.design, { wild: true }); };
const safely = work => { try { return work(); } catch (e) { if (e instanceof BadUniverse) throw new Problem(e.message, 422); throw e; } };

export const run = (s, body) => { playing(s); return safely(() => pick(s, body.idea).run(input(body))); };
export function tryGoal(s, body) { playing(s); const goal = s.goals.find(g => g.id === body.goal); if (!goal) throw new Problem('There is no goal with that id', 404); const result = safely(() => checkGoal(build(s.design), goal, input(body))); if (result.met) emit(s, { type: 'goal', goal: goal.id }); return result; }
async function once(s, work) { playing(s); if (s.busy) throw new Problem('Still working on the last step', 409); s.busy = true; try { return await work(); } finally { s.busy = false; } }

/** The student's idea becomes a real rule, and both universes run side by side. */
export const whatIf = (s, text) => once(s, async () => {
  const idea = said(text, 'your idea'), { rules } = build(s.design), read = await thinking(agents.readIdea({ idea, spec: s.universe, rules })); if (!read.understood) throw new Problem('I couldn’t turn that into a rule for this universe. Try saying what you think causes what.', 422);
  let seen; try { seen = compare(s.design, read); } catch (e) { if (e instanceof BadUniverse) throw new Problem('I couldn’t make a working rule out of that. Can you say it another way?', 422); throw e; }
  const talk = seen.same ? { story: 'Your universe does the same as the model, so your idea already fits.', question: null } : await agents.explainIdea({ says: read.says, before: seen.before, after: seen.after, difference: seen.text });
  const made = { n: s.ideas.length, says: read.says, target: read.target, before: seen.before, after: seen.after, same: seen.same, difference: seen.difference ?? null, endless: Boolean(seen.endless), story: talk.story, question: talk.question, spec: seen.spec, design: seen.design }; s.ideas.push(made);
  emit(s, { type: 'idea', ...made }); return made;
});
export const askMore = (s, body) => once(s, async () => {
  const text = said(body.text, 'a question'), u = build(s.design), at = input(body), now = safely(() => describe(u, at)), { values } = u.run(at);
  const part = body.about === undefined ? null : parts(s.universe).find(p => p.id === body.about); if (body.about !== undefined && !part) throw new Problem('There is no part with that id');
  const got = await thinking(agents.reply({ question: s.question, text, about: part && `${part.id} = ${part.name}: ${part.facts}`, spec: s.universe, values, now, rules: u.rules, before: s.chat.slice(-3).map(c => ({ student: c.text, you: c.reply })) })); const line = { text, about: part?.id ?? null, ...got }; s.chat.push(line); emit(s, { type: 'reply', ...line }); return line;
});
