// Amounts that change over time and affect each other: predators and prey, savings, prices, inflation, heat, falling.
import { look, meters } from '../universe.js';
import { clamp, ENDLESS, id, thin, unit, words } from '../util.js';
export const RESERVED = ['t', 'self'];

export function build(d, { c, used, names, wild }) {
  const tidy = (e, v) => { const x = e.spec.can_go_negative ? v : Math.max(0, v); return !wild ? x : Number.isFinite(x) ? clamp(x, -ENDLESS, ENDLESS) : ENDLESS; };
  const list = c.ids(d.entities, 'entity', used); c.need(list.length >= 1 && list.length <= 7, 'A system needs 1 to 7 entities');
  const all = [...list.map(e => e.id), ...names, 't'];
  const entities = list.map(e => ({ spec: { id: e.id, name: e.name, unit: unit(e.unit), look: look(e.look), ...(e.says && { says: words(e.says, 400) }), start: String(e.start ?? '0'), rule: '', can_go_negative: Boolean(e.can_go_negative) }, start: c.formula(`Start of "${e.id}"`, e.start, names), rule: c.formula(`Rule of "${e.id}"`, e.rule, all) }));
  entities.forEach(e => { e.spec.start = e.start.text; e.spec.rule = e.rule.text; });
  const length = clamp(Number(d.time?.length) || 50, 5, 400), smooth = d.time?.smooth !== false, time = { unit: words(d.time?.unit || 'steps', 14), length: smooth ? length : Math.round(length), smooth };
  const taken = new Set(), events = (d.events ?? []).slice(0, 4).map((e, n) => { const target = id(e.entity), i = `event_${id(e.name) || n}`; c.need(list.some(x => x.id === target), `Event "${words(e.name)}" changes "${target}", which isn't an entity`); c.need(!taken.has(i), 'Two events have the same name'); taken.add(i); const f = c.formula(`Event "${words(e.name)}"`, e.formula, [...all, 'self']); return { spec: { id: i, name: words(e.name, 50), at: clamp(Number(e.at) || 0, 0, length), entity: target, formula: f.text }, run: f.run }; });
  const watch = meters(c, d, used, all, () => entities.slice(0, 3).map(e => ({ spec: { id: `${e.spec.id}_now`, name: e.spec.name, unit: e.spec.unit, good: 'none', formula: e.spec.id }, run: v => v[e.spec.id] })));
  return {
    spec: { time, entities: entities.map(e => e.spec), events: events.map(e => e.spec), meters: watch.map(m => m.spec) },
    rules: entities.map(e => ({ id: e.spec.id, says: `how ${e.spec.name} changes each ${time.unit.replace(/s$/, '')}`, formula: e.rule.text, names: all, set: (s, f) => { s.entities.find(x => id(x.id || x.name) === e.spec.id).rule = f; } })),
    begin: p => Object.fromEntries(entities.map(e => [e.spec.id, e.start.run(p)])),
    /** Does more of one amount make another grow faster (1), slower (-1) or neither (0)? Measured along a real run. */
    force: (cause, effect) => d.arrows?.find(a => a.from === cause && a.to === effect)?.force ?? 1,
    pushes(cause, effect, run) {
      if (d.arrows) return d.arrows.find(a => a.from === cause && a.to === effect)?.way ?? 0;
      const e = entities.find(x => x.spec.id === effect); let sum = 0, size = 0;
      run.times.forEach((t, i) => { const v = { ...run.values, t }; entities.forEach(x => { v[x.spec.id] = run.entities[x.spec.id][i]; }); const h = Math.max(Math.abs(v[cause]) * 0.02, 1e-3), d = e.rule.run({ ...v, [cause]: v[cause] + h }) - e.rule.run(v); sum += d; size += Math.abs(d); });
      return size && Math.abs(sum) > 0.3 * size ? Math.sign(sum) : 0;
    },
    /** How much each other amount and slider moved this one, up to moment `until`: the rule as it ran, minus the rule with that cause held at its normal level. */
    credit(effect, run, until = 1) {
      const e = entities.find(x => x.spec.id === effect), last = Math.max(1, Math.round(until * (run.times.length - 1))), rules = entities.map(x => x.spec.rule).join(' '), out = {};
      const calm = i => Number(rules.match(new RegExp(`min\\(${i}/([\\d.]+)-1`))?.[1] ?? run.entities[i][0]), refs = [...entities.filter(x => x !== e).map(x => [x.spec.id, calm(x.spec.id)]), ...(d.parameters ?? []).map(x => [x.id, Number(rules.match(new RegExp(`\\(${x.id}-(-?[\\d.]+)\\)/`))?.[1] ?? x.start)])].filter(([i]) => i in run.entities || i in run.values);
      for (let k = 0; k < last; k++) { const v = { ...run.values, t: run.times[k] }, dt = run.times[k + 1] - run.times[k]; for (const x of entities) v[x.spec.id] = run.entities[x.spec.id][k]; const full = e.rule.run(v); for (const [i, r] of refs) { const less = full - e.rule.run({ ...v, [i]: r }); if (Number.isFinite(less)) out[i] = (out[i] ?? 0) + less * dt; } }
      return out;
    },
    run(p, { off }) {
      const live = events.filter(e => !off.has(e.spec.id)), frames = [], marks = [];
      let x = entities.map(e => tidy(e, e.start.run(p))), t = 0;
      const v = { ...p }, scope = (xs, at) => { v.t = at; // one object, reused: this runs millions of times
        entities.forEach((e, i) => { v[e.spec.id] = xs[i]; }); return v; };
      const slope = (xs, at) => { const v = scope(xs, at); return entities.map(e => e.rule.run(v)); };
      const shift = (xs, k, h) => xs.map((a, i) => tidy(entities[i], a + k[i] * h));
      // Smooth time uses small Runge-Kutta steps. Stepped time adds the change once per step, like yearly interest.
      const n = smooth ? d.time.fine ?? 720 : time.length, h = time.length / n; frames.push({ t: 0, x });
      for (let i = 0; i < n; i++) {
        for (const e of live) if (e.spec.at >= t - 1e-9 && e.spec.at < t + h - 1e-9) { const k = entities.findIndex(y => y.spec.id === e.spec.entity); x = x.slice(); x[k] = tidy(entities[k], e.run({ ...scope(x, t), self: x[k] })); marks.push({ t: e.spec.at, event: e.spec.id, name: e.spec.name }); }
        const k1 = slope(x, t);
        if (smooth) { const k2 = slope(shift(x, k1, h / 2), t + h / 2), k3 = slope(shift(x, k2, h / 2), t + h / 2), k4 = slope(shift(x, k3, h), t + h); x = shift(x, k1.map((k, j) => (k + 2 * k2[j] + 2 * k3[j] + k4[j]) / 6), h); } else x = shift(x, k1, h);
        t = (i + 1) * h; frames.push({ t, x }); if (x.some(a => !Number.isFinite(a) || Math.abs(a) > 1e15)) break;
      }
      const kept = thin(frames);
      return { times: kept.map(f => f.t), entities: Object.fromEntries(entities.map((e, i) => [e.spec.id, kept.map(f => f.x[i])])), meters: Object.fromEntries(watch.map(m => [m.spec.id, kept.map(f => m.run(scope(f.x, f.t)))])), marks };
    },
  };
}
