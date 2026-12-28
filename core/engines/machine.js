// How something works on the inside: parts that each do one job and pass something along. An AI agent, a heart, a factory,
// the internet, a court. Things come in, wait their turn, get worked on, move to the next part, and leave when they're done.
import { look, meters } from '../universe.js';
import { clamp, id, unit as tidyUnit, words } from '../util.js';
export const RESERVED = ['t', 'finished', 'inside', 'trip', 'arrive'];
/** What a student's idea can do to a part. */
export const MODES = ['missing', 'slow', 'normal', 'fast'];
/** Something that only checks the work can be left out: the work still gets done, just less well. */
const CHECKS = /\b(feedback|review|reviewer|check|checker|checking|quality|monitor|monitoring|critic|evaluat\w*|verif\w*|validat\w*|inspect\w*|audit\w*|test|tester|testing)\b/i;
const PACE = { missing: 0, slow: 0.35, normal: 1, fast: 3 };

export function build(d, { c, used, names }) {
  const entities = c.ids(d.entities, 'part', used).map(e => ({ id: e.id, name: e.name, look: look(e.look), says: words(e.job, 150), vital: e.vital !== false && !CHECKS.test(e.name), mode: MODES.includes(e.mode) ? e.mode : 'normal', power: c.formula(`Speed of "${e.id}"`, e.power, names) }));
  c.need(entities.length >= 3 && entities.length <= 10, 'A machine needs 3 to 10 parts'); const at = new Map(entities.map((e, i) => [e.id, i])), seen = new Set();
  const links = (d.links ?? []).slice(0, 30).map(l => ({ from: id(l.from), to: id(l.to), share: c.formula(`Share of ${l.from} to ${l.to}`, l.share ?? l.strength ?? 1, names), back: Boolean(l.back) })).filter(l => { c.need(at.has(l.from) && at.has(l.to), `Link ${l.from} to ${l.to} uses a part that doesn't exist`); const k = `${l.from}-${l.to}`, ok = l.from !== l.to && !seen.has(k); seen.add(k); return ok; }).map(l => ({ id: `${l.from}-${l.to}`, ...l }));
  c.need(links.length >= 2, 'A machine needs at least 2 links'); const enter = id(d.enter), leave = id(d.leave); c.need(at.has(enter) && at.has(leave), 'A machine needs a part where things come in and a part where they leave');
  const arrive = c.formula('What comes in', d.arrive, names), unit = tidyUnit(d.unit) || 'things', length = clamp(Math.round(Number(d.time?.length) || 40), 10, 120), time = { unit: words(d.time?.unit || 'steps', 14), length, smooth: false };
  const watch = meters(c, d, used, [...entities.map(e => e.id), 'finished', 'inside', 'trip', 't', ...names], () => [{ spec: { id: 'done', name: `Finished ${unit}`, unit, good: 'high', formula: 'finished' }, run: v => v.finished }]);
  return {
    spec: { time, unit, entities: entities.map(({ power, ...e }) => ({ ...e, power: power.text })), links: links.map(l => ({ id: l.id, from: l.from, to: l.to, strength: 1, share: l.share.text, back: l.back })), enter, leave, arrive: arrive.text, meters: watch.map(m => m.spec) },
    rules: entities.map(e => ({ id: e.id, says: `how well "${e.name}" does its job: it ${e.says}`, formula: e.mode, choices: MODES, names: [], set: (s, f) => { const m = String(f).toLowerCase(); s.entities.find(x => id(x.id || x.name) === e.id).mode = MODES.includes(m) ? m : 'normal'; } })),
    /** `off` can name parts that are taken away. Without a part everything needs, things get stuck there. Without a helpful one, things go round it and the rest works worse. */
    run(p, { off, cut }) {
      const gone = entities.map(e => off.has(e.id) || e.mode === 'missing'), worse = 0.5 ** entities.filter((e, i) => gone[i] && !e.vital).length, power = entities.map((e, i) => (gone[i] ? (e.vital ? 0 : 1e9) : Math.max(0, e.power.run(p)) * PACE[e.mode] * worse)), inflow = Math.max(0, arrive.run(p));
      const ways = entities.map((e, i) => { const out = links.filter(l => at.get(l.from) === i && !cut.has(l.id)).map(l => ({ l, b: at.get(l.to), w: Math.max(0, l.share.run(p)) })), end = e.id === leave ? 1 : 0, sum = out.reduce((s, o) => s + o.w, 0) + end; return { out, end, sum }; });
      let q = entities.map(() => 0), finished = 0; const frames = [], work = entities.map(() => 0); q[at.get(enter)] = inflow;
      for (let t = 0; ; t++) {
        const next = q.slice(), f = {}; let done = 0;
        q.forEach((v, i) => { const m = Math.min(v, power[i]), { out, end, sum } = ways[i]; if (!m || !sum) return; next[i] -= m; work[i] += m; for (const o of out) { const x = (m * o.w) / sum; next[o.b] += x; f[o.l.id] = x; } done += (m * end) / sum; });
        const inside = q.reduce((a, b) => a + b, 0); frames.push({ t, q, f, finished, inside, trip: Math.min(length, done > 1e-6 ? inside / done : t) }); if (t === length) break;
        finished += done; next[at.get(enter)] += inflow; q = next;
      }
      const scope = fr => { const v = { ...p, t: fr.t, finished: fr.finished, inside: fr.inside, trip: fr.trip }; entities.forEach((e, i) => { v[e.id] = fr.q[i]; }); return v; };
      return { times: frames.map(f => f.t), entities: Object.fromEntries(entities.map((e, i) => [e.id, frames.map(f => f.q[i])])), links: Object.fromEntries(links.map(l => [l.id, frames.map(f => f.f[l.id] ?? 0)])), meters: Object.fromEntries(watch.map(m => [m.spec.id, frames.map(f => m.run(scope(f)))])), marks: [], entered: inflow * length, work: Object.fromEntries(entities.map((e, i) => [e.id, work[i]])), busy: Object.fromEntries(entities.map((e, i) => [e.id, power[i] ? Math.min(1, work[i] / (length + 1) / power[i]) : 1])), gone: entities.filter((_, i) => gone[i]).map(e => e.id) };
    },
  };
}
