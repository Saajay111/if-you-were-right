// Places joined by links, where something moves or spreads: trade routes, dominoes, packets, rumours, neurons, empires.
import { look, meters } from '../universe.js';
import { clamp, id, thin, unit as tidyUnit, words } from '../util.js';
export const RESERVED = ['t', 'self', 'start', 'inflow', 'outflow', 'links', 'from', 'to', 'strength', 'total', 'average', 'highest', 'lowest', 'active'];

export function build(d, { c, used, names }) {
  const entities = c.ids(d.entities, 'entity', used).map((e, i, all) => ({ id: e.id, name: e.name, look: look(e.look), x: place(e.x, i, all.length, Math.cos), y: place(e.y, i, all.length, Math.sin), start: Number(e.start) || 0 }));
  c.need(entities.length >= 3 && entities.length <= 14, 'A network needs 3 to 14 entities'); c.need(new Set(entities.map(e => `${Math.round(e.x / 3)},${Math.round(e.y / 3)}`)).size === entities.length, 'Two entities sit in the same place. Spread x and y out between 0 and 100');
  const at = new Map(entities.map((e, i) => [e.id, i])), seen = new Set();
  const links = (d.links ?? []).slice(0, 40).map(l => ({ from: id(l.from), to: id(l.to), strength: Number(l.strength) || 1 })).filter(l => { c.need(at.has(l.from) && at.has(l.to), `Link ${l.from} to ${l.to} uses an entity that doesn't exist`); const k = `${l.from}-${l.to}`, ok = l.from !== l.to && !seen.has(k); seen.add(k); return ok; }).map(l => ({ id: `${l.from}-${l.to}`, ...l }));
  c.need(links.length >= 2, 'A network needs at least 2 links');
  const unit = tidyUnit(d.unit), limit = Math.max(1e-6, Number(d.limit) || 100), moves = Boolean(d.moves), length = clamp(Math.round(Number(d.time?.length) || 40), 5, 200), time = { unit: words(d.time?.unit || 'steps', 14), length, smooth: false };
  const flow = c.formula('The "flow" rule', d.flow, ['from', 'to', 'strength', 't', ...names]), change = c.formula('The "change" rule', d.change, ['self', 'start', 'inflow', 'outflow', 'links', 't', ...names]);
  // When things really travel, what leaves and arrives is already counted. Counting it again would make goods out of nothing.
  if (moves && /^\(?inflow-outflow\)?$/.test(change.text.replace(/\s/g, ''))) Object.assign(change, c.formula('The "change" rule', '0', []));
  else c.need(!moves || !(/\binflow\b/.test(change.text) && /\boutflow\b/.test(change.text)), 'With "moves" true, inflow and outflow are already counted. Take them out of "change" and leave only extra gain or loss, or 0');
  const seenNames = [...entities.map(e => e.id), 'total', 'average', 'highest', 'lowest', 'active', 't', ...names];
  const watch = meters(c, d, used, seenNames, () => [{ spec: { id: 'reached', name: 'Places reached', unit: '', good: 'none', formula: 'active' }, run: v => v.active }]);
  return {
    spec: { time, unit, limit, moves, entities, links, flow: flow.text, change: change.text, meters: watch.map(m => m.spec) },
    rules: [{ id: 'flow', says: 'how much travels along each link, using from, to and strength', formula: flow.text, names: ['from', 'to', 'strength', 't', ...names], set: (s, f) => { s.flow = f; } }, { id: 'change', says: 'how a place changes each step, using self, inflow and outflow', formula: change.text, names: ['self', 'start', 'inflow', 'outflow', 'links', 't', ...names], set: (s, f) => { s.change = f; } }],
    run(p, { cut }) {
      const open = links.filter(l => !cut.has(l.id)).map(l => ({ ...l, a: at.get(l.from), b: at.get(l.to) })), count = entities.map((_, i) => open.filter(l => l.a === i || l.b === i).length), frames = []; let x = entities.map(e => clamp(e.start, 0, limit));
      for (let t = 0; ; t++) {
        const into = x.map(() => 0), out = x.map(() => 0);
        let f = open.map(l => Math.max(0, flow.run({ ...p, from: x[l.a], to: x[l.b], strength: l.strength, t })));
        if (moves) { const asked = x.map(() => 0); open.forEach((l, i) => { asked[l.a] += f[i]; }); f = f.map((v, i) => (asked[open[i].a] > x[open[i].a] ? (v * x[open[i].a]) / asked[open[i].a] : v)); } // nobody can send more than they have
        open.forEach((l, i) => { into[l.b] += f[i]; out[l.a] += f[i]; });
        frames.push({ t, x, f: Object.fromEntries(open.map((l, i) => [l.id, f[i]])) }); if (t === length) break;
        x = x.map((v, i) => clamp(v + (moves ? into[i] - out[i] : 0) + change.run({ ...p, self: v, start: entities[i].start, inflow: into[i], outflow: out[i], links: count[i], t }), 0, limit)); if (x.some(v => !Number.isFinite(v))) break;
      }
      const kept = thin(frames), scope = f => { const v = { ...p, t: f.t, total: f.x.reduce((a, b) => a + b, 0), highest: Math.max(...f.x), lowest: Math.min(...f.x), active: f.x.filter(a => a > limit * 0.05).length }; v.average = v.total / f.x.length; entities.forEach((e, i) => { v[e.id] = f.x[i]; }); return v; };
      return { times: kept.map(f => f.t), entities: Object.fromEntries(entities.map((e, i) => [e.id, kept.map(f => f.x[i])])), links: Object.fromEntries(links.map(l => [l.id, kept.map(f => f.f[l.id] ?? 0)])), meters: Object.fromEntries(watch.map(m => [m.spec.id, kept.map(f => m.run(scope(f)))])), marks: [] };
    },
  };
}
const place = (v, i, n, wave) => (Number.isFinite(Number(v)) && v !== null ? clamp(Number(v), 0, 100) : 50 + 40 * wave((i / n) * Math.PI * 2));
