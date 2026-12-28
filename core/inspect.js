// Plays with a universe before the student does. Fixes what code can fix, finds what's worth discovering, sets goals
// that can really be reached, and turns it all into facts. Nothing here is written by an AI.
import { build } from './universe.js';
import { GENES, redraw, write, happens } from './plan.js';
import { BadUniverse, clamp, ENDLESS, id, nice, rng, withUnit } from './util.js';

const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const turns = a => { let n = 0, way = 0; for (let i = 1; i < a.length; i++) { const d = Math.sign(a[i] - a[i - 1]); if (d && way && d !== way) n++; if (d) way = d; } return n; };
/** One number for a whole run. Things that keep swinging up and down are averaged, since where they happen to stop means nothing. */
export const reading = (series, swings) => (swings ? mean(series.slice(Math.floor(series.length / 2))) : series.at(-1));

/** What to measure: every meter, plus every amount in a system. */
function watching(universe, first) {
  const { spec } = universe, list = spec.meters.map(m => ({ ...m, from: 'meters' }));
  if (spec.engine === 'system') for (const e of spec.entities) if (!spec.meters.some(m => m.formula === e.id)) list.push({ id: e.id, name: e.name, unit: e.unit, good: 'none', from: 'entities' });
  return list.map(w => ({ ...w, swings: turns(first[w.from][w.id].slice(-Math.ceil(first.times.length / 2))) >= 2 }));
}
const read = (run, w) => reading(run[w.from][w.id], w.swings);

/** Small slips an AI makes again and again, which have one sensible fix. Doing it here is quicker and surer than asking for another draft. */
function untangle(d, fixes) {
  if (d.engine !== 'system') return; const things = d.entities ?? [], taken = new Set(things.map(e => id(e.id || e.name)));
  // A slider and an amount with one name: the slider becomes where that amount starts.
  for (const p of d.parameters ?? []) { const same = id(p.id || p.name), e = things.find(x => id(x.id || x.name) === same); if (!e) continue; p.id = `${same.slice(0, 18)}_start`; p.name = `${p.name || e.name} at the start`; e.start = p.id; fixes.push(`Made "${p.name}" its own slider`); }
  for (const p of d.parameters ?? []) taken.add(id(p.id || p.name));
  for (const m of d.meters ?? []) { const same = id(m.id || m.name); if (taken.has(same)) m.id = `${same.slice(0, 18)}_shown`; taken.add(id(m.id || m.name)); }
  const events = (d.events ?? []).filter(e => things.some(x => id(x.id || x.name) === id(e.entity))); if (events.length < (d.events ?? []).length) { d.events = events; fixes.push('Left out an event that changed nothing on screen'); }
}
/** The last resort for an amount that never stops growing: a ceiling, and an honest note about it. */
function ceiling(d, error, fixes) {
  const name = error.problems.map(p => /^"([^"]+)" runs away/.exec(p)?.[1]).find(Boolean), e = (d.entities ?? []).find(x => id(x.id || x.name) === name); if (d.engine !== 'system' || !e || e.capped) return false;
  const start = Math.abs(build(d).entities_at_start?.[name] ?? 0), top = Number((Math.max(1, start) * 20).toPrecision(2)); e.rule = `(${e.rule})*(1-${name}/${top})`; e.capped = true;
  d.assumptions = [`${e.name} can't go past ${nice(top)} here. In real life something else would stop it.`, ...(d.assumptions ?? [])].slice(0, 4); fixes.push(`Gave "${e.name}" a ceiling`); return true;
}
/** Make a design safe to play with. Returns the working universe and what was changed. `last` means there won't be another draft. */
export function settle(design, { lenient = true, last = false } = {}) {
  const d = structuredClone(design), fixes = [], r = rng(11); untangle(d, fixes); let u = build(d);
  const fails = values => { try { u.run({ values }); return false; } catch (e) { if (e instanceof BadUniverse) return e; throw e; } }, own = d.parameters ?? [];
  let broken = fails({}); while (broken && last && ceiling(d, broken, fixes)) { u = build(d); broken = fails({}); } if (broken) throw broken;
  // If some slider positions make the numbers explode, pull the ends in until nothing does.
  for (let go = 0; ; go++) {
    const corners = Array.from({ length: d.map ? 12 : 48 }, (_, i, half = d.map ? 8 : 24) => Object.fromEntries(u.spec.parameters.map((p, k) => [p.id, i < half ? ((i >> k % 5) & 1 ? p.max : p.min) : p.min + r() * (p.max - p.min)])));
    if (!corners.some(v => fails(v))) break;
    if (go === 8 || !own.length) throw new BadUniverse('Some slider positions make the numbers run away to infinity. Use gentler rules, limits, or smaller parameter ranges');
    const keep = go < 4 ? 0.6 : 0.2; for (const p of own) { p.min = Number(p.start) + (Number(p.min) - Number(p.start)) * keep; p.max = Number(p.start) + (Number(p.max) - Number(p.start)) * keep; if (p.max - p.min < 1e-9) p.max = p.min + 1e-6; } if (!go) fixes.push('Shortened the sliders so nothing runs away to infinity'); u = build(d);
  }
  // Savings can grow a lot. Something growing 100,000 times over is a rule feeding itself by mistake.
  if (!lenient && u.spec.engine === 'system') { const wild = new Set(); for (const p of u.spec.parameters) for (const v of [p.min, p.max]) { const run = u.run({ values: { [p.id]: v } }); for (const e of u.spec.entities) { const s = run.entities[e.id]; if (Math.abs(s.at(-1)) > 1e5 * Math.max(1, Math.abs(s[0]))) wild.add(e); } } if (wild.size) throw new BadUniverse([...wild].map(e => `"${e.name}" grows out of control at the ends of the sliders. Its rule is "${e.rule}". A rule should not feed itself without a limit: pull it back towards a normal level, for example with -0.1*(${e.id}-normal)`)); }
  const first = u.run(), watch = watching(u, first), moving = Object.values({ ...first.entities, ...first.meters }).some(s => Math.max(...s) - Math.min(...s) > 1e-6 * (1 + Math.abs(s[0])));
  if (['system', 'network', 'machine'].includes(u.spec.engine) && !moving) throw new BadUniverse(still(u, first));
  // Living things that vanish at the starting settings leave nothing to watch, unless a collapse is what the question is about.
  const gone = u.spec.engine === 'system' && !last && !(d.map?.happens?.goes === 'down' && happens(d, first) > 0.5) ? u.spec.entities.filter(e => e.alive && first.entities[e.id][0] > 0 && first.entities[e.id].at(-1) < 0.01 * first.entities[e.id][0]) : [];
  if (gone.length) throw new BadUniverse(gone.map(e => `"${e.name}" dies out at the starting settings. Its rule is "${e.rule}". Check that what it lives on makes it grow, and rebalance the numbers so everything lasts`));
  const wrong = lies(u, d.truths, first, watch); if (wrong.length) throw new BadUniverse(wrong);
  // A number that never moves, wherever the sliders are, teaches nothing.
  if ((d.meters ?? []).length > 1 && ['system', 'network'].includes(u.spec.engine)) { const stuck = watch.filter(w => w.from === 'meters' && Math.max(...first.meters[w.id]) - Math.min(...first.meters[w.id]) < 1e-9 && u.spec.parameters.every(p => sweep(u, p, [w], 5)[0].shape < 0.005 && spread(sweep(u, p, [w], 5)[0].points.map(x => x[1])) < 0.005)); if (stuck.length && stuck.length < u.spec.meters.length) { d.meters = d.meters.filter(m => !stuck.some(w => w.id === id(m.id || m.name))); fixes.push(`Left out ${stuck.map(w => `"${w.name}"`).join(', ')}, which never changed`); const again = settle(d, { lenient, last }); return { ...again, fixes: [...fixes, ...again.fixes] }; } }
  // A slider that does nothing is a lie, so it goes.
  const dead = u.spec.parameters.filter(p => !sweep(u, p, watch, 7).some(s => spread(s.points.map(x => x[1])) > 0.01 || s.shape > 0.02));
  if (dead.length) { const names = dead.map(p => p.name); if (dead.length === u.spec.parameters.length || own.length - dead.length < 1 && own.length) throw new BadUniverse(names.map(n => `The slider "${n}" changes nothing. Use its id in a rule`)); const used = JSON.stringify([d.entities, d.meters, d.events, d.payoffs, d.effects, d.flow, d.change, d.links, d.arrive]).toLowerCase(), free = dead.filter(p => own.some(o => o.id === p.id || build1(o) === p.id) && !new RegExp(`\\b${p.id}\\b`).test(used)); if (free.length) { if (!lenient && own.length - free.length < 2) throw new BadUniverse(free.map(p => `The slider "${p.name}" (${p.id}) changes nothing. Use ${p.id} in a rule so that it matters`)); d.parameters = own.filter(o => !free.some(p => p.id === build1(o))); fixes.push(`Removed ${free.map(p => `"${p.name}"`).join(', ')}, which did nothing`); u = build(d); } }
  return { design: d, universe: u, fixes };
}
const build1 = o => String(o.id || o.name).trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24);
const spread = a => { const hi = Math.max(...a), lo = Math.min(...a); return (hi - lo) / Math.max(Math.abs(hi), Math.abs(lo), 1e-9); };

function sweep(u, p, watch, n = 13) {
  const runs = Array.from({ length: n }, (_, i) => { const v = p.min + ((p.max - p.min) * i) / (n - 1); return [v, u.run({ values: { [p.id]: v } })]; });
  return watch.map(w => { const tops = runs.map(([, r]) => Math.max(...r[w.from][w.id])), lows = runs.map(([, r]) => Math.min(...r[w.from][w.id])); return { w, points: runs.map(([v, r]) => [v, read(r, w)]), peak: Math.max(...tops.map(Math.abs), ...lows.map(Math.abs)), shape: Math.max(spread(tops), spread(lows), spread(runs.map(([, r]) => mean(r[w.from][w.id])))), winners: runs.map(([, r]) => r.winner) }; });
}
/** Say exactly why a universe stands still, so the repair isn't a guess. */
function still(u, run) {
  const start = u.spec.entities.map(e => `${e.id}=${nice(run.entities[e.id][0])}`).join(', '); if (u.spec.engine === 'system') return `Nothing changes when it runs. At the start (${start}) every rule gives 0. Change the start values or rules so that something happens`;
  const flows = Object.entries(run.links).map(([k, s]) => `${k}: ${nice(s[0])}`).slice(0, 8).join(', '); return `Nothing changes when it runs. Amounts at the start: ${start}, with a limit of ${u.spec.limit}. The flow "${u.spec.flow}" gives ${flows}. Start one place much higher or lower the threshold, and check that "change" uses inflow`;
}
/** The designer lists facts that experts agree on. Each one is measured, and a design that gets one backwards is sent back. */
function lies(u, truths, first, watch) {
  const key = s => String(s ?? '').trim().toLowerCase(), bad = [], entity = x => u.spec.entities.find(e => e.id === x);
  for (const t of (truths ?? []).slice(0, 5)) {
    const cause = key(t.cause), effect = key(t.effect), want = t.goes === 'up' ? 1 : -1, slider = u.spec.parameters.find(p => p.id === cause), w = watch.find(x => x.id === effect);
    if (slider && w) { const ys = sweep(u, slider, [w], 7)[0].points.map(x => x[1]), net = ys.at(-1) - ys[0]; if (spread(ys) > 0.1 && Math.sign(net) === -want && Math.abs(net) > 0.6 * (Math.max(...ys) - Math.min(...ys))) bad.push(`More "${slider.name}" should make "${w.name}" go ${t.goes}, but in this design it goes ${want > 0 ? 'down' : 'up'}. Fix the rules, or fix the truth if it was the wrong way round`); }
    else if (u.pushes && entity(cause) && entity(effect) && cause !== effect && u.pushes(cause, effect, first) === -want) bad.push(`More "${entity(cause).name}" should make "${entity(effect).name}" go ${t.goes}, but the rule "${entity(effect).rule}" does the opposite. Fix that rule`);
  }
  return bad;
}
/** The interesting things a student could discover: tipping points, sweet spots, and what pushes what. */
export function discover(u) {
  const first = u.run(), found = [], same = u.spec.engine === 'game' && first.tournament; // when both sides are alike, one of them is enough
  const watch = u.spec.engine === 'choice' ? [] : watching(u, first).filter(w => !(same && w.id === 'second_payoff'));
  for (const p of u.spec.parameters) for (const s of p.id === 'shuffle' ? [] : sweep(u, p, watch)) { // a new shuffle is luck, not a discovery
    const ys = s.points.map(x => x[1]), hi = Math.max(...ys), lo = Math.min(...ys), range = hi - lo, big = Math.min(spread(ys), range / (0.15 * s.peak || 1)); if (big < 0.05) continue; // going from almost nothing to almost nothing isn't a change
    const at = v => withUnit(v, p.unit), val = v => withUnit(v, s.w.unit), avg = s.w.swings ? ' on average' : '', base = { parameter: p.id, watch: s.w.id };
    const steps = ys.slice(1).map((y, i) => Math.abs(y - ys[i])), k = steps.indexOf(Math.max(...steps)), top = ys.indexOf(hi), low = ys.indexOf(lo), n = ys.length;
    const bumpy = u.spec.engine === 'steps'; // counts jump about by luck, so only the overall direction means something
    if (!bumpy && steps[k] > 0.5 * range && big > 0.25) { // most of the change happens in one place: zoom in on it
      let [a, ya] = s.points[k], [b, yb] = s.points[k + 1]; for (let i = 0; i < 10; i++) { const m = (a + b) / 2, y = read(u.run({ values: { [p.id]: m } }), s.w); if (Math.abs(y - ya) > Math.abs(y - yb)) { b = m; yb = y; } else { a = m; ya = y; } }
      const sharp = Math.abs(yb - ya) > 0.3 * range, edge = Math.min(a - p.min, p.max - b) < 0.03 * (p.max - p.min); found.push(edge ? { kind: ys[n - 1] > ys[0] ? 'raises' : 'lowers', ...base, score: big, text: `Moving "${p.name}" from ${at(p.min)} to ${at(p.max)} takes "${s.w.name}" from ${val(ys[0])} to ${val(ys[n - 1])}${avg}.` } : { kind: 'tipping', ...base, at: (a + b) / 2, before: ys[k], after: ys[k + 1], score: big * (sharp ? 3 : 1.6), text: `Around ${at((a + b) / 2)}, "${p.name}" hits a tipping point: "${s.w.name}" goes from ${val(ys[k])} to ${val(ys[k + 1])}${avg}.` });
    } else if (!bumpy && top > 1 && top < n - 2 && hi - Math.max(ys[0], ys[n - 1]) > 0.15 * range) found.push({ kind: 'sweet-spot', ...base, at: s.points[top][0], score: big * 2, text: `"${s.w.name}" is highest when "${p.name}" is around ${at(s.points[top][0])}. More or less than that is lower.` });
    else if (!bumpy && low > 1 && low < n - 2 && Math.min(ys[0], ys[n - 1]) - lo > 0.15 * range) found.push({ kind: 'low-point', ...base, at: s.points[low][0], score: big * 1.8, text: `"${s.w.name}" is lowest when "${p.name}" is around ${at(s.points[low][0])}. More or less than that is higher.` });
    else found.push({ kind: ys[n - 1] > ys[0] ? 'raises' : 'lowers', ...base, score: big, text: `Moving "${p.name}" from ${at(p.min)} to ${at(p.max)} takes "${s.w.name}" from ${val(ys[0])} to ${val(ys[n - 1])}${avg}.` });
  }
  if (u.spec.engine === 'choice') for (const p of u.spec.parameters) { const wins = Array.from({ length: 41 }, (_, i) => { const v = p.min + ((p.max - p.min) * i) / 40; return [v, u.run({ values: { [p.id]: v } }).winner]; }); for (let i = 1; i < wins.length; i++) if (wins[i][1] && wins[i - 1][1] && wins[i][1] !== wins[i - 1][1]) { const nm = x => u.spec.entities.find(e => e.id === x).name; found.push({ kind: 'flip', parameter: p.id, watch: 'lead', at: wins[i][0], score: 9, text: `When "${p.name}" passes ${withUnit(wins[i][0], p.unit)}, your priorities switch from "${nm(wins[i - 1][1])}" to "${nm(wins[i][1])}".` }); } }
  if (u.spec.engine === 'choice' && !found.length && first.winner) { // no single slider changes the outcome, so look for the smallest mix that does
    const r = rng(9), start = Object.fromEntries(u.spec.parameters.map(p => [p.id, p.start])), wins = v => u.run({ values: v }).winner; let best = null;
    for (let i = 0; i < 300; i++) { const v = Object.fromEntries(u.spec.parameters.map(p => [p.id, p.min + r() * (p.max - p.min)])); if ([null, first.winner].includes(wins(v))) continue; for (const p of u.spec.parameters) { const w = { ...v, [p.id]: start[p.id] }; if (![null, first.winner].includes(wins(w))) v[p.id] = start[p.id]; } const moved = u.spec.parameters.filter(p => v[p.id] !== start[p.id]); if (!best || moved.length < best.moved.length) best = { v, moved }; }
    const nm = x => u.spec.entities.find(e => e.id === x).name; found.push(best ? { kind: 'flip', parameter: best.moved[0].id, watch: 'lead', score: 9, text: `No single slider switches your choice to "${nm(wins(best.v))}", but these together do: ${best.moved.map(p => `"${p.name}" at ${withUnit(best.v[p.id], p.unit)}`).join(', ')}.` } : { kind: 'steady', parameter: null, watch: 'lead', score: 9, text: `"${nm(first.winner)}" comes out ahead whatever you care about, with the facts set this way.` });
  }
  const mark = u.spec.meters.some(m => m.id === 'rival_steps');
  if (mark) { const p = u.spec.parameters[0], big = u.run({ values: { [p.id]: p.max } }), say = x => x.replaceAll('_', ' '); found.push({ kind: 'race', parameter: p.id, watch: 'rival_steps', score: 8, text: `With "${p.name}" at ${nice(p.max)}, ${say(u.spec.method)} takes ${nice(big.end.steps)} steps and ${say(u.spec.compare_with)} takes ${nice(big.end.rival_steps)}.` }); }
  if (first.trap) found.push({ kind: 'trap', score: 9, text: 'Each side does best by picking the choice that leaves both of them worse off than if they had cooperated.' });
  // Best first, and not the same slider or the same meter over and over.
  found.sort((a, b) => b.score - a.score); const out = [], times = {}; for (const f of found) { const a = `p${f.parameter}`, b = `w${f.watch}`; if ((times[a] ?? 0) >= 2 || (times[b] ?? 0) >= 2) continue; times[a] = (times[a] ?? 0) + 1; times[b] = (times[b] ?? 0) + 1; out.push(f); if (out.length === 6) break; }
  return out.map(({ score, ...f }) => f);
}
/** Goals are chosen from thousands of real outcomes, so every one can be reached and none is already done. */
export function setGoals(u, seed = 5, tries = 260) {
  if (u.spec.engine === 'choice' || u.spec.meters.some(m => m.id === 'rival_steps')) return upsets(u, seed, tries);
  const first = u.run(), watch = watching(u, first).filter(w => w.good !== 'none'), r = rng(seed); if (!watch.length || !u.spec.parameters.length) return [];
  const tried = Array.from({ length: tries }, () => { const values = Object.fromEntries(u.spec.parameters.map(p => [p.id, clamp(p.min + Math.round((r() * (p.max - p.min)) / p.step) * p.step, p.min, p.max)])), run = u.run({ values }); return { values, of: Object.fromEntries(watch.map(w => [w.id, measure(run, w)])) }; });
  const now = Object.fromEntries(watch.map(w => [w.id, measure(first, w)])), goals = [];
  const make = (list, q, easiest = 0.5) => {
    const tests = list.map(w => { const v = tried.map(t => t.of[w.id]).sort((a, b) => a - b), high = w.good === 'high', raw = high || w.good !== 'low' ? v[Math.floor((high ? 1 - q : q) * (v.length - 1))] : Math.max(v[0] > 0 ? 0.05 * v.at(-1) : 0, v[Math.floor((high ? 1 - q : q) * (v.length - 1))]); return { watch: w.id, name: w.name, unit: w.unit, kind: w.good, swings: w.swings, value: round(raw, high) }; });
    const flat = tests.some(t => { const v = tried.map(x => Math.abs(x.of[t.watch])); return Math.max(...v) < 1e-6 || (t.kind === 'high' && Math.abs(t.value) < 0.01 * Math.max(...v)); }); if (flat) return null; // "get at least nothing" isn't a goal
    const ok = o => tests.every(t => passes(t, o[t.watch])), wins = tried.filter(t => ok(t.of)); if (!wins.length || ok(now) || wins.length > tries * easiest) return null;
    return { id: tests.map(t => t.watch).join('+'), text: `${tests.map((t, i) => { const v = withUnit(t.value, t.unit), avg = t.swings ? ' on average' : ''; const s = t.kind === 'high' ? `get "${t.name}" to ${v} or more${avg}` : t.kind === 'low' && t.value === 0 ? `bring "${t.name}" down to 0` : t.kind === 'low' ? `keep "${t.name}" at ${v} or less${avg}` : `keep "${t.name}" from swinging by more than ${v}`; return i ? s : s[0].toUpperCase() + s.slice(1); }).join(', and ')}.`, tests, difficulty: wins.length / tries, answer: wins[0].values };
  };
  for (const w of watch) { const g = [0.2, 0.1, 0.04].map(q => make([w], q)).find(Boolean); if (g) goals.push(g); }
  if (!goals.length) for (const w of watch) { const g = make([w], 0.2, 0.9); if (g) goals.push(g); } // an easy goal beats none
  // Two goals that fight each other make the best puzzle.
  for (let i = 0; i < watch.length; i++) for (let j = i + 1; j < watch.length; j++) { const g = [0.25, 0.35, 0.45].map(q => make([watch[i], watch[j]], q)).find(Boolean); if (g) goals.push(g); }
  return goals.sort((a, b) => b.difficulty - a.difficulty).filter((g, i, a) => i === 0 || i === a.length - 1 || g.tests.length === 1).slice(0, 3);
}
/** For choices and methods the puzzle is to find when a different one comes out on top. */
function upsets(u, seed, tries) {
  const r = rng(seed), first = u.run(), say = x => x.replaceAll('_', ' '), choice = u.spec.engine === 'choice', goals = [];
  const tried = Array.from({ length: tries }, () => { const values = Object.fromEntries(u.spec.parameters.map(p => [p.id, clamp(p.min + Math.round((r() * (p.max - p.min)) / p.step) * p.step, p.min, p.max)])); return { values, run: u.run({ values }) }; });
  const wanted = choice ? u.spec.entities.filter(e => e.id !== first.winner).map(e => [{ watch: 'winner', name: e.name, unit: '', kind: 'winner', value: e.id }, `Find the priorities that lead to "${e.name}".`])
    : [[{ watch: 'rival_steps', name: 'Fewer steps', unit: '', kind: 'upset', value: first.end.steps < first.end.rival_steps ? 'rival' : 'main' }, `Find a case where ${say(first.end.steps < first.end.rival_steps ? u.spec.compare_with : u.spec.method)} needs fewer steps.`]];
  for (const [test, text] of wanted) { const wins = tried.filter(t => special(t.run, test)); if (wins.length) goals.push({ id: `${test.kind}_${test.value}`, text, tests: [test], difficulty: wins.length / tries, answer: wins[0].values }); }
  return goals.slice(0, 3);
}
const special = (run, t) => (t.kind === 'winner' ? run.winner === t.value : t.value === 'rival' ? run.end.rival_steps < run.end.steps : run.end.steps < run.end.rival_steps);
const measure = (run, w) => { const s = run[w.from ?? 'meters'][w.id ?? w.watch]; return (w.good ?? w.kind) === 'steady' ? Math.max(...s.slice(Math.floor(s.length / 3))) - Math.min(...s.slice(Math.floor(s.length / 3))) : reading(s, w.swings); };
const passes = (t, v) => (t.kind === 'high' ? v >= t.value - 1e-9 : v <= t.value + 1e-9);
/** Round to a friendly number, always towards the easier side, so the goal stays reachable. */
function round(v, down) { if (!v) return 0; const p = 10 ** (Math.floor(Math.log10(Math.abs(v))) - 1); return Number(((down ? Math.floor(v / p) : Math.ceil(v / p)) * p).toPrecision(3)); }
export function checkGoal(u, goal, input) { const run = u.run(input), checks = goal.tests.map(t => { if (['winner', 'upset'].includes(t.kind)) return { watch: t.watch, name: t.name, now: t.kind === 'winner' ? run.winner : run.end.steps, target: t.kind === 'winner' ? t.value : run.end.rival_steps, met: special(run, t) }; const now = measure(run, { ...t, from: 'meters' }); return { watch: t.watch, name: t.name, now, target: t.value, met: passes(t, now) }; }); return { met: checks.every(x => x.met), checks }; }

/** Everything the server needs before showing a universe. */
export function inspect(design, options) {
  if (design.plan) return breed(design, options); const s = settle(design, options); return { design: s.design, spec: s.universe.spec, fixes: s.fixes, discoveries: discover(s.universe), goals: setGoals(s.universe) };
}
/** Make a small family from one map, test every member, and keep the one with the most going on. */
const FAMILY = [{}, { gain: 1.4 }, { gain: 0.75 }, { speed: 1.6 }, { gain: 1.4, speed: 1.5, nudge: 0.35 }, { gain: 1.7 }, { gain: 2.4 }, { gain: 3.2 }], LEANING = [{ lean: 0.5 }, { lean: 0.8, gain: 1.4 }, { lean: 1, gain: 1.7 }, { lean: 1, gain: 2.4, speed: 1.4 }];
/** `tell` hears about each version as soon as it has run. */
export function breed(plan, { last = false, patience = 3500, tell = () => {} } = {}) {
  const until = Date.now() + patience, made = []; let trouble = null, tried = 0;
  // A quick look at every member first: does the thing the question asks about really happen? The best ones get the full test.
  const quick = genes => { try { const { design } = write(plan, { ...GENES, ...genes }); return happens(design, build(design).run()); } catch { return null; } }, family = plan.happens && plan.plan === 'system' ? [...FAMILY, ...LEANING].map(g => ({ g, h: quick(g) ?? -1 })).sort((a, b) => Math.min(b.h, 0.8) - Math.min(a.h, 0.8)).slice(0, 8) : FAMILY.map(g => ({ g, h: 0 }));
  for (const { g: genes, h } of family) {
    if (made.length && Date.now() > until) break; if (['choice', 'game', 'machine'].includes(plan.plan) && tried) break; tried++;
    try { const w = write(plan, { ...GENES, ...genes }), s = settle(w.design), found = discover(s.universe); made.push({ s, w, found, h, at: tried, score: liveliness(s.universe, found) + 8 * Math.min(h, 0.8) }); tell({ version: tried, of: family.length, ok: true }); } catch (e) { if (!(e instanceof BadUniverse)) throw e; trouble ??= e; tell({ version: tried, of: family.length, ok: false }); }
  }
  if (!made.length) throw trouble; const best = made.reduce((a, b) => (b.score > a.score + 0.05 ? b : a)), { s, w } = best;
  // A model where the opposite of the question happens would teach the wrong thing, however lively it is.
  if (plan.happens && plan.plan === 'system' && best.h < (last ? -0.1 : 0.15)) {
    const { amount, goes } = plan.happens, up = goes === 'up', on = s.universe.spec.entities.find(e => id(e.name) === id(amount)), into = (w.design.arrows ?? []).filter(a => a.to === on?.id), name = x => [...w.design.entities, ...w.design.parameters].find(e => e.id === x)?.name ?? x, list = way => into.filter(a => a.way === way).map(a => `"${name(a.from)}"`).join(', ') || 'nothing';
    throw new BadUniverse(`The question says "${amount}" goes ${up ? 'up' : 'down'}, but in this plan it doesn't. What pushes it up: ${list(1)}. What pushes it down: ${list(-1)}. Add a strong arrow from the real cause that pushes "${amount}" ${up ? 'up (same)' : 'down (opposite)'}, make sure that cause really rises, and turn round any arrow that points the wrong way`);
  }
  return { design: s.design, spec: s.universe.spec, fixes: [...w.fixes, ...s.fixes], discoveries: best.found, goals: setGoals(s.universe), bred: { tried, passed: made.length, kept: best.at, ...(plan.happens && { happens: +best.h.toFixed(2) }) } };
}
/** More is happening when things move at the start, keep moving, tip over, and answer to every slider. */
function liveliness(u, found) {
  const run = u.run(), all = Object.values(run.entities), moves = all.filter(s => (Math.max(...s) - Math.min(...s)) > 0.08 * Math.max(1e-9, ...s.map(Math.abs))).length / all.length, late = all.filter(s => { const half = s.slice(Math.floor(s.length / 2)); return Math.max(...half) - Math.min(...half) > 0.03 * Math.max(1e-9, ...s.map(Math.abs)); }).length / all.length;
  const empty = all.filter(s => s.at(-1) < 0.06 * Math.max(...s)).length / all.length, sliders = new Set(found.map(f => f.parameter)).size / Math.max(1, u.spec.parameters.length), kinds = new Set(found.map(f => f.kind)).size;
  // How much of the world each slider can change, end to end. A slider nobody notices teaches nothing.
  const reach = u.spec.parameters.map(p => { const [a, b] = [p.min, p.max].map(v => Object.values(u.run({ values: { [p.id]: v } }).entities)); return a.reduce((n, s, i) => { const x = s.at(-1), y = b[i].at(-1); return n + Math.min(1, Math.abs(x - y) / Math.max(1e-9, ...s.map(Math.abs), Math.abs(y))); }, 0) / a.length; }), felt = reach.length ? reach.reduce((n, x) => n + Math.min(0.5, x), 0) / reach.length : 0;
  return 7 * felt + 2 * moves + late + 1.5 * sliders + 0.5 * kinds + 0.6 * found.filter(f => ['tipping', 'sweet-spot', 'low-point', 'flip'].includes(f.kind)).length - 2 * empty;
}

/** Run the student's version beside the model and find where they disagree most. */
export function compare(design, change) {
  const model = build(design); let d, before, after;
  if (change.arrow) { ({ design: d, before, after } = redraw(design, change.arrow)); } else { const rule = model.rules.find(r => r.id === change.target); if (!rule) throw new BadUniverse(`There is no rule called "${change.target}"`); d = structuredClone(design); rule.set(d, change.formula); before = rule.formula; after = change.formula; }
  const yours = build(d, { wild: true }), first = model.run(), watch = watching(model, first), r = rng(3); yours.run();
  const inputs = [{}, ...Array.from({ length: 80 }, () => Object.fromEntries(model.spec.parameters.map(p => [p.id, p.min + r() * (p.max - p.min)])))], all = [];
  inputs.forEach((values, i) => { let a, b; try { a = model.run({ values }); b = yours.run({ values }); } catch (e) { if (e instanceof BadUniverse) return; throw e; } for (const w of watch) { if (!b[w.from][w.id]) continue; const x = read(a, w), y = read(b, w), gap = Math.abs(x - y) / Math.max(Math.abs(x), Math.abs(y), 0.15 * Math.max(...a[w.from][w.id].map(Math.abs)), 1e-9); all.push({ watch: w.id, name: w.name, unit: w.unit, model: x, yours: y, gap: gap * (i ? 1 : 3), values: a.values }); } });
  const best = all.sort((a, b) => b.gap - a.gap)[0]; if (!best || best.gap < 0.02) return { same: true, design: d, spec: yours.spec, before, after };
  const { gap, ...difference } = best; return { same: false, design: d, spec: yours.spec, before, after, difference, endless: Math.abs(best.yours) >= ENDLESS * 0.1, text: Math.abs(best.yours) >= ENDLESS * 0.1 ? `"${best.name}" ends at ${withUnit(best.model, best.unit)} in the model. In yours it grows without ever stopping.` : `"${best.name}" ends at ${withUnit(best.model, best.unit)} in the model and ${withUnit(best.yours, best.unit)} in yours.` };
}
export const describe = (u, input) => { const run = u.run(input); return watching(u, run).map(w => `${w.name}: ${withUnit(read(run, w), w.unit)}${w.swings ? ' on average' : ''}`); };
export { nice };
