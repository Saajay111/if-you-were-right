// A universe is entities, the rules they follow, and parameters the student can change. The subject doesn't matter here.
// An AI writes the design. This file checks it, makes it runnable, and is the only thing that says what happens in it.
import { compile, TAKEN } from './formula.js';
import { settingFor } from './settings.js';
import { blueprint, recast } from './build.js';
import { dress, thing } from './things.js';
import { BadUniverse, clamp, id, unit, words } from './util.js';
import * as system from './engines/system.js';
import * as network from './engines/network.js';
import * as game from './engines/game.js';
import * as choice from './engines/choice.js';
import * as steps from './engines/steps.js';
import * as machine from './engines/machine.js';

export const ENGINES = { system, network, game, choice, steps, machine };
export const GOOD = ['high', 'low', 'steady', 'none'];
/** What the designer says something looks like, in plain words. `dress` turns it into a picture. */
export const look = l => words(l, 40);

/** Collects every problem in one go, so one repair can fix them all. */
export function checker() {
  const problems = [];
  return {
    problems, need: (ok, message) => { if (!ok) problems.push(message); return ok; },
    formula(where, source, names) { const text = String(source ?? '').toLowerCase().replace(/^\s*[a-z_0-9]+\s*=(?!=)\s*/, ''); try { return { text, run: compile(text, names) }; } catch (e) { problems.push(`${where} "${text.slice(0, 80)}": ${e.message}`); return { text, run: () => 0 }; } },
    /** Give things tidy ids, and complain if two share one. */
    ids(list, what, used) { return (Array.isArray(list) ? list : []).map(x => { const i = id(x.id || x.name); if (!i) problems.push(`A ${what} has no id`); else if (used.has(i) || TAKEN.includes(i)) problems.push(`The id "${i}" is used twice or is a reserved word. Rename the ${what}`); used.add(i); return { ...x, id: i, name: words(x.name || i, 40) }; }); },
    done() { if (problems.length) throw new BadUniverse(problems.slice(0, 8)); },
  };
}

/** Check a design and make it runnable. Throws BadUniverse with every problem found. */
export function build(design, { wild = false } = {}) {
  const engine = ENGINES[design?.engine]; if (!engine) throw new BadUniverse(`There is no engine called "${design?.engine}"`);
  const c = checker(), used = new Set(engine.RESERVED);
  const auto = engine.parameters?.(design) ?? [], given = engine.OWN_PARAMETERS ? [] : c.ids(design.parameters, 'parameter', used).slice(0, 6);
  const parameters = [...given, ...auto].map(p => {
    const min = Number(p.min), max = Number(p.max), start = Number(p.start);
    c.need([min, max, start].every(Number.isFinite) && max > min, `Parameter "${p.id}" needs numbers with max above min`);
    return { id: p.id, name: words(p.name, 40), unit: unit(p.unit), min, max, start: clamp(start, min, max), step: p.step ?? stepFor(min, max), ...(p.labels && { labels: p.labels }) };
  });
  const base = { engine: design.engine, title: words(design.title, 50), metaphor: words(design.metaphor, 220), assumptions: (design.assumptions ?? []).slice(0, 4).map(a => words(a, 140)).filter(Boolean), parameters };
  const made = engine.build({ ...design, ...base }, { c, used, wild, names: parameters.map(p => p.id) }); c.done();
  const spec = picture({ ...base, ...made.spec }, design);
  return {
    spec, rules: made.rules ?? [], pushes: made.pushes, force: made.force, credit: made.credit, get entities_at_start() { return made.begin?.(settings(spec)); },
    /** `input` is { values, off, cut }: slider positions, events switched off, links cut. */
    run(input = {}) {
      const p = settings(spec, input), out = made.run(p, { off: new Set(input.off ?? []), cut: new Set(input.cut ?? []) });
      for (const [k, series] of Object.entries({ ...out.entities, ...out.meters })) if (series.some(x => !Number.isFinite(x) || Math.abs(x) > 1e15)) throw new BadUniverse(`"${k}" runs away to infinity. Add a limit or make the rule gentler`);
      return { values: p, ...out, end: Object.fromEntries(Object.entries(out.meters).map(([k, s]) => [k, s.at(-1)])) };
    },
  };
}
/** Choose the pictures and the place. None of this changes what happens, only how it looks. */
function picture(spec, design) {
  const used = new Set(), seed = [...spec.title].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7), entities = dress(spec.entities, used, { network: 'building', game: 'person', machine: 'machine' }[spec.engine], seed), small = (list, least) => list?.map(x => ({ ...x, look: thing('', x.name, used, least) ?? undefined }));
  const parameters = small(spec.parameters, 0.6);
  const more = { ...(spec.options && { options: small(spec.options, 0.45) }), ...(spec.concerns && { concerns: small(spec.concerns, 0.45) }) };
  return recast({ ...spec, entities, ...more, ...(design.scene && { scene: blueprint(design.scene, { ...spec, ...more, entities, parameters }, new Set(used)) }), setting: settingFor(design.setting, [spec.title, entities.map(e => e.name).join(' '), spec.metaphor, spec.parameters.map(p => p.name).join(' ')], { game: 'court', choice: 'court', steps: 'computer', network: 'map', machine: 'factory' }[spec.engine]), icon: thing('', spec.title, new Set(), 0.7) ?? entities[0]?.look, parameters, ...(spec.moves && { cargo: thing('', spec.unit, used, 0.7) ?? thing('', spec.title, used, 0.7) }) });
}
/** Everything on screen that can be pointed at, asked about or explained, with the facts behind it. */
export function parts(spec) {
  const list = [{ id: 'stage', name: 'The whole picture', facts: `${spec.metaphor} Leaves out: ${spec.assumptions.join(' ')}` }], add = (kind, items, facts) => { for (const x of items ?? []) list.push({ id: `${kind}:${x.id}`, name: x.name, facts: facts(x) }); };
  add('entity', spec.entities, e => (spec.engine === 'machine' ? `Its job: it ${e.says}. Gets ${spec.unit} from: ${spec.links.filter(l => l.to === e.id).map(l => l.from).join(', ') || 'outside'}. Passes them to: ${spec.links.filter(l => l.from === e.id).map(l => l.to).join(', ') || 'outside'}. ${e.vital ? 'Nothing gets past without it' : 'Work goes on without it, but worse'}` : e.says ? `Starts at ${e.start}. ${e.says}` : e.rule ? `Starts at ${e.start}. Each ${spec.time.unit.replace(/s$/, '')} it changes by ${e.rule}` : spec.engine === 'network' ? `Starts at ${e.start} of ${spec.limit}. Linked from: ${spec.links.filter(l => l.to === e.id).map(l => l.from).join(', ') || 'nothing'}. Linked to: ${spec.links.filter(l => l.from === e.id).map(l => l.to).join(', ') || 'nothing'}` : 'One of the things being compared'));
  add('slider', spec.parameters, p => `A slider from ${p.min} to ${p.max} ${p.unit}`); add('meter', spec.meters, m => (m.formula ? `Measured as ${m.formula}` : 'A result')); add('event', spec.events, e => `Happens at ${e.at}: ${e.entity} becomes ${e.formula}`);
  add('link', (spec.links ?? []).map(l => ({ ...l, name: `${spec.entities.find(e => e.id === l.from).name} to ${spec.entities.find(e => e.id === l.to).name}` })), l => `Strength ${l.strength}${spec.flow ? `. Carries ${spec.flow}` : ''}`);
  add('concern', spec.concerns, c => spec.effects.filter(e => e.concern === c.id).map(e => `${e.option}: ${e.formula}`).join('; '));
  add('cell', (spec.payoffs ?? []).map(p => { const n = i => spec.options.find(o => o.id === i).name; return { ...p, id: `${p.first_picks}_${p.second_picks}`, name: `${n(p.first_picks)} against ${n(p.second_picks)}` }; }), p => `First side gets ${p.first_gets}, second side gets ${p.second_gets}`);
  return list;
}
function stepFor(min, max) { const raw = (max - min) / 100, p = 10 ** Math.floor(Math.log10(raw)); return raw / p < 2 ? p : raw / p < 5 ? 2 * p : 5 * p; }
/** Slider positions with anything missing filled in and anything out of range pulled back. */
export const settings = (spec, { values = {} } = {}) => Object.fromEntries(spec.parameters.map(p => { const v = Number(values[p.id] ?? p.start); return [p.id, Number.isFinite(v) ? clamp(v, p.min, p.max) : p.start]; }));

/** Meters are the numbers worth watching. Each is a formula over the entities and parameters. */
export function meters(c, design, used, names, fallback) {
  const list = c.ids((design.meters ?? []).slice(0, 5), 'meter', used).map(m => { const f = c.formula(`Meter "${m.id}"`, m.formula, names); return { spec: { id: m.id, name: m.name, unit: unit(m.unit), good: GOOD.includes(m.good) ? m.good : 'none', formula: f.text }, run: f.run }; })
    .filter((m, i, all) => all.findIndex(x => x.spec.formula === m.spec.formula) === i); // the same number under two names teaches nothing
  return list.length ? list : fallback();
}
