// Options that are good at different things: ethical dilemmas, trade-offs, policies. It never says which is right,
// only which one your own priorities lead to, and how close you are to changing your mind.
import { look } from '../universe.js';
import { clamp, id, words } from '../util.js';
export const RESERVED = [];
const care = i => `care_${i}`.slice(0, 24);
export const parameters = d => (d.concerns ?? []).slice(0, 5).map(c => ({ id: care(id(c.id || c.name)), name: `How much ${words(c.name, 24).toLowerCase()} matters`, unit: '', min: 0, max: 10, start: 5, step: 0.5 }));

export function build(d, { c, used, names }) {
  // Designers sometimes list people or things as if they were options. Only what has effects can be chosen.
  const real = (d.entities ?? []).filter(e => (d.effects ?? []).some(x => id(x.option) === id(e.id || e.name)));
  const options = c.ids(real.length >= 2 ? real : d.entities, 'option', used).map(o => ({ id: o.id, name: o.name, look: look(o.look) })), concerns = c.ids(d.concerns, 'concern', used).slice(0, 5).map(x => ({ id: x.id, name: x.name, care: care(x.id) }));
  c.need(options.length >= 2 && options.length <= 5, 'A choice needs 2 to 5 entities, one for each option'); c.need(concerns.length >= 2, 'A choice needs at least 2 concerns');
  const own = names.filter(n => !concerns.some(x => x.care === n)), grid = options.map(o => concerns.map(k => { const e = (d.effects ?? []).find(x => id(x.option) === o.id && id(x.concern) === k.id); c.need(e, `There is no effect of option "${o.id}" on concern "${k.id}"`); return c.formula(`Effect of ${o.id} on ${k.id}`, e?.formula, own); }));
  const watch = [...options.map(o => ({ id: `score_${o.id}`.slice(0, 24), name: o.name, unit: '', good: 'none' })), { id: 'lead', name: 'How clear the choice is', unit: '', good: 'none' }];
  return {
    spec: { time: null, entities: options, concerns, effects: options.flatMap((o, i) => concerns.map((k, j) => ({ option: o.id, concern: k.id, formula: grid[i][j].text }))), meters: watch.map(m => ({ ...m, formula: '' })) },
    rules: options.flatMap((o, i) => concerns.map((k, j) => ({ id: `${o.id}_${k.id}`, says: `how good "${o.name}" is for ${k.name}, from -10 to 10`, formula: grid[i][j].text, names: own, set: (s, f) => { s.effects.find(x => id(x.option) === o.id && id(x.concern) === k.id).formula = f; } }))),
    run(p) {
      const sum = concerns.reduce((s, k) => s + p[k.care], 0) || 1, effects = grid.map(row => row.map(f => clamp(f.run(p), -10, 10))), scores = effects.map(row => row.reduce((s, e, j) => s + e * p[concerns[j].care], 0) / sum), order = scores.map((s, i) => [s, i]).sort((a, b) => b[0] - a[0]);
      return { times: [0], entities: Object.fromEntries(options.map((o, i) => [o.id, [scores[i]]])), meters: { ...Object.fromEntries(options.map((o, i) => [watch[i].id, [scores[i]]])), lead: [order[0][0] - order[1][0]] }, marks: [], winner: order[0][0] - order[1][0] < 1e-9 ? null : options[order[0][1]].id, parts: Object.fromEntries(options.map((o, i) => [o.id, Object.fromEntries(concerns.map((k, j) => [k.id, effects[i][j]]))])) };
    },
  };
}
