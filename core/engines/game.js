// Two sides choose without knowing what the other will do: prisoner's dilemma, arms races, price wars, sharing a resource.
import { look } from '../universe.js';
import { words } from '../util.js';
export const RESERVED = [];
const START = 'start_share';
export const parameters = d => [{ id: START, name: `People who start with “${words((d.options?.[0]?.name || 'the first option').replace(/\s*\(.*/, ''), 24)}”`, unit: '%', min: 1, max: 99, start: 50, step: 1 }];

export function build(d, { c, used, names }) {
  const sides = c.ids(d.entities, 'side', used).slice(0, 2).map(e => ({ id: e.id, name: e.name, look: look(e.look) })), options = c.ids(d.options, 'option', used).map(o => ({ id: o.id, name: o.name }));
  c.need(sides.length === 2, 'A game needs exactly 2 entities, one for each side'); c.need(options.length === 2 || options.length === 3, 'A game needs 2 or 3 options');
  const cells = options.flatMap(a => options.map(b => { const got = (d.payoffs ?? []).find(p => norm(p.first_picks) === a.id && norm(p.second_picks) === b.id); c.need(got, `There is no payoff for first_picks "${a.id}" and second_picks "${b.id}"`); return { a: a.id, b: b.id, first: c.formula(`Payoff ${a.id}/${b.id} for the first side`, got?.first_gets, names), second: c.formula(`Payoff ${a.id}/${b.id} for the second side`, got?.second_gets, names) }; }));
  const unit = words(d.unit || 'points', 14), n = options.length, cell = (i, j) => cells[i * n + j];
  const watch = [{ id: 'first_payoff', name: `${sides[0]?.name} gets`, unit, good: 'high' }, { id: 'second_payoff', name: `${sides[1]?.name} gets`, unit, good: 'high' }, { id: 'together', name: 'Both sides together', unit, good: 'high' }, { id: 'share', name: `Choosing "${options[0]?.name}"`, unit: '%', good: 'none' }];
  return {
    spec: { time: { unit: 'rounds', length: 60, smooth: false }, unit, entities: sides, options, payoffs: cells.map(x => ({ first_picks: x.a, second_picks: x.b, first_gets: x.first.text, second_gets: x.second.text })), meters: watch.map(m => ({ ...m, formula: '' })) },
    rules: cells.flatMap((x, k) => ['first', 'second'].map(s => ({ id: `${x.a}_${x.b}_${s}`, says: `what the ${s} side gets when the first picks ${x.a} and the second picks ${x.b}`, formula: x[s].text, names, set: (spec, f) => { const p = spec.payoffs.find(q => norm(q.first_picks) === cells[k].a && norm(q.second_picks) === cells[k].b); p[`${s}_gets`] = f; } }))),
    run(p) {
      const A = options.map((_, i) => options.map((_, j) => cell(i, j).first.run(p))), B = options.map((_, i) => options.map((_, j) => cell(i, j).second.run(p)));
      const flat = [...A, ...B].flat(), range = Math.max(...flat) - Math.min(...flat) || 1, begin = p[START] / 100, frames = [];
      let x = options.map((_, i) => (i ? (1 - begin) / (n - 1) : begin)), y = x.slice();
      // Each round, people copy whatever is paying off. A few always experiment, so no option disappears for good.
      const learn = (mix, pay) => { const mean = mix.reduce((s, m, i) => s + m * pay[i], 0), next = mix.map((m, i) => Math.max(0, m + (m * (pay[i] - mean) * 0.6) / range)), sum = next.reduce((a, b) => a + b, 0); return next.map(m => (m / sum) * 0.994 + 0.006 / n); };
      for (let t = 0; t <= 60; t++) {
        const payA = options.map((_, i) => y.reduce((s, m, j) => s + m * A[i][j], 0)), payB = options.map((_, j) => x.reduce((s, m, i) => s + m * B[i][j], 0));
        frames.push({ t, x, y, a: x.reduce((s, m, i) => s + m * payA[i], 0), b: y.reduce((s, m, i) => s + m * payB[i], 0) }); x = learn(x, payA); y = learn(y, payB);
      }
      const all = options.flatMap((_, i) => options.map((_, j) => ({ i, j }))), best = Math.max(...all.map(({ i, j }) => A[i][j] + B[i][j]));
      const table = all.map(({ i, j }) => ({ first_picks: options[i].id, second_picks: options[j].id, first: A[i][j], second: B[i][j], stable: A.every(row => row[j] <= A[i][j] + 1e-9) && B[i].every(v => v <= B[i][j] + 1e-9), best_together: A[i][j] + B[i][j] >= best - 1e-9 }));
      const trap = table.some(s => s.stable && table.some(o => o.first > s.first + 1e-9 && o.second > s.second + 1e-9)), symmetric = A.every((row, i) => row.every((v, j) => Math.abs(v - B[j][i]) < 1e-9));
      return {
        times: frames.map(f => f.t), entities: Object.fromEntries(sides.flatMap((s, k) => options.map((o, i) => [`${s.id}.${o.id}`, frames.map(f => (k ? f.y : f.x)[i] * 100)]))),
        meters: { first_payoff: frames.map(f => f.a), second_payoff: frames.map(f => f.b), together: frames.map(f => f.a + f.b), share: frames.map(f => ((f.x[0] + f.y[0]) / 2) * 100) }, marks: [], table, trap, tournament: symmetric ? tournament(A, options) : null,
      };
    },
  };
}
const norm = s => String(s ?? '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24);
/** Everyone plays everyone 50 times, using a fixed plan. Shows why the best choice changes when people meet again. */
function tournament(A, options) {
  const plans = [...options.map((o, i) => ({ id: `always_${o.id}`, name: `Always ${o.name}`, pick: () => i })), { id: 'copycat', name: 'Copycat: does what you did last', pick: (mine, theirs) => theirs.at(-1) ?? 0 }, { id: 'grudge', name: 'Grudge: never forgives', pick: (mine, theirs) => theirs.find(x => x !== 0) ?? 0 }];
  return plans.map(a => { let sum = 0; for (const b of plans) { const x = [], y = []; for (let r = 0; r < 50; r++) { const i = a.pick(x, y), j = b.pick(y, x); x.push(i); y.push(j); sum += A[i][j]; } } return { id: a.id, name: a.name, average: sum / plans.length / 50 }; }).sort((a, b) => b.average - a.average);
}
