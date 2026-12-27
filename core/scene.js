// Turns a universe into a stage. The AI gives directions ("trust topples like a bank, money bags travel to it") and this
// file decides where everything stands. Whatever the directions leave out is worked out from the universe itself, so every
// question gets its own scene even when the AI is busy. Nothing here changes what happens in the universe.
import { kindOf, search, thing, THINGS } from './things.js';
import { id, words } from './util.js';

/** What a viewer sees as an amount changes. */
export const HOWS = ['crowd', 'pile', 'grows', 'fills', 'floats_up', 'sinks', 'topples', 'loses_colour', 'spreads', 'spins', 'heats', 'wall', 'dial'];
export const LAYOUTS = ['loop', 'chain', 'terraces', 'hub', 'sides'];

const FLAT = new Set(['country', 'sign', 'glyph', 'hand', 'face']);
/** A picture of something solid enough to stand on a stage. Symbols and silhouettes don't count. */
const prop = (text, used = new Set(), least = 0.62) => { const best = search(text).find(([l, s]) => s >= least && !FLAT.has(kindOf(l)))?.[0]; return best && !used.has(best) ? best : null; };

/** Keeps only the directions that make sense for this universe, and swaps names for ids and words for pictures. */
export function directions(raw, spec, used = new Set()) {
  if (!raw || typeof raw !== 'object') return null; const all = [...spec.entities, ...spec.parameters], find = (n, l) => l.find(e => id(e.name) === id(n)) ?? l.find(e => id(e.name) && id(n) && (id(e.name).includes(id(n)) || id(n).includes(id(e.name)))), picture = w => prop(words(w, 40), used), parts = {}, order = [];
  for (const p of Array.isArray(raw.parts) ? raw.parts : []) { const e = find(p?.name, spec.entities); if (!e || parts[e.id]) continue; const beside = []; for (const w of (Array.isArray(p.beside) ? p.beside : []).slice(0, 3)) { const l = picture(w); if (l && l !== e.look && !beside.includes(l) && !used.has(l)) { beside.push(l); used.add(l); } } parts[e.id] = { how: HOWS.includes(p.how) ? p.how : null, beside }; order.push(e.id); }
  const moves = (Array.isArray(raw.moves) ? raw.moves : []).slice(0, 8).map(m => ({ from: find(m?.from, all)?.id, to: find(m?.to, spec.entities)?.id, carries: prop(words(m?.carries, 40)) })).filter(m => m.from && m.to && m.from !== m.to);
  return order.length || moves.length ? { layout: LAYOUTS.includes(raw.layout) ? raw.layout : null, order, parts, moves } : null;
}

const HINTS = [[/temperat|\bheat|warm|fever|anger|\benergy|sunlight/i, 'heats floats_up'], [/pric|cost|inflation|pressure|height|altitude|tension|stress|hype|demand/i, 'floats_up grows'], [/trust|confiden|stabil|strength|support|health|peace|order|security/i, 'topples loses_colour'], [/coral|colou?r|bleach|soil|diversity|mood|happi/i, 'loses_colour spreads'], [/water|\boil\b|blood|fuel|\bco2|carbon|sugar|glucose|insulin|reserve|storage|savings/i, 'fills pile'], [/pollut|fire|desert|\bice\b|territor|algae|grass|forest|disease|infect|weed/i, 'spreads crowd'], [/\brules?\b|\blaws?\b|protect|immun|defen|barrier|regulat/i, 'wall pile'], [/speed|\brate\b|growth|trade|traffic|activity|spending|econom|lending|production/i, 'spins dial'], [/jobs?|people|worker|population|student|voter|crowd/i, 'crowd'], [/loan|debt|money|goods|waste|book|product|weapon|supply/i, 'pile crowd'], [/risk|chance|probab|percent|share/i, 'dial grows']];
const BY_KIND = { animal: 'crowd', bird: 'crowd', fish: 'crowd', bug: 'spreads crowd', person: 'crowd', plant: 'spreads crowd', food: 'pile', money: 'pile', paper: 'pile', building: 'topples grows', place: 'grows sinks', vehicle: 'spins crowd', boat: 'sinks crowd', flyer: 'floats_up', sky: 'heats floats_up', country: 'grows', object: 'pile grows' };
const spare = ['grows', 'floats_up', 'spins', 'dial', 'pile', 'sinks', 'loses_colour'];
/** What would suit this amount, best first. A light model sometimes picks a picture that says nothing, so its pick has to be on this list when the name is clear. */
const suits = e => HINTS.filter(([r]) => r.test(e.name)).flatMap(([, l]) => l.split(' '));
const chosen = (e, count) => { const list = [...HINTS.filter(([r]) => r.test(e.name)).flatMap(([, l]) => l.split(' ')), ...(BY_KIND[kindOf(e.look)] ?? '').split(' ').filter(Boolean), ...spare]; return list.find(h => !count[h]) ?? list[0]; };
const SMALL = new Set(['animal', 'bird', 'fish', 'bug', 'person', 'food', 'money', 'paper', 'vehicle', 'boat', 'flyer', 'object', 'plant']);

/** Follow the strongest pushes from the first cause, so neighbours on stage are neighbours in the story. */
function story(ids, arrows) { const left = new Set(ids), into = i => arrows.filter(a => a.to === i && ids.includes(a.from)).length, out = []; let at = [...ids].sort((a, b) => into(a) - into(b))[0]; while (at) { out.push(at); left.delete(at); at = arrows.filter(a => a.from === at && left.has(a.to)).sort((a, b) => b.force - a.force)[0]?.to ?? [...left].sort((a, b) => into(a) - into(b))[0]; } return out; }
function shape(ids, arrows, order) {
  const n = ids.length, inner = arrows.filter(a => ids.includes(a.from)), has = (a, b) => inner.some(x => x.from === a && x.to === b), busy = ids.map(i => [i, new Set(inner.filter(a => a.from === i || a.to === i).map(a => (a.from === i ? a.to : a.from))).size]).sort((a, b) => b[1] - a[1]);
  if (n >= 4 && busy[0][1] === n - 1 && busy[1][1] < n - 1) return ['hub', [busy[0][0], ...order.filter(i => i !== busy[0][0])]];
  const joined = order.slice(1).filter((x, i) => has(order[i], x)).length; if (n <= 3 || (has(order.at(-1), order[0]) && joined >= n - 2)) return ['loop', order];
  return [joined >= n - 1 ? 'chain' : 'terraces', order];
}
const spread = (n, wide) => Array.from({ length: n }, (_, i) => (n === 1 ? 0 : (i / (n - 1) - 0.5) * wide));
/** Where each thing stands: x to the right, z towards the viewer, y up. */
const PLACE = {
  loop: l => l.map((_, i) => { const n = l.length, a = (i / n) * Math.PI * 2 - (n === 2 ? Math.PI : 2.4); return n === 1 ? [0, 0, 0] : [Math.cos(a) * (n > 3 ? 4.5 : n === 2 ? 3.3 : 3.9), 0, Math.sin(a) * (n > 3 ? 3.1 : 2.5)]; }),
  chain: l => { const x = spread(l.length, 10.4); return l.map((_, i) => [x[i], (l.length - 1 - i) * 0.24, i % 2 ? 1.5 : -1.1]); },
  terraces: l => { const rows = l.length > 4 ? 3 : 2, per = Array.from({ length: rows }, (_, r) => Math.floor(l.length / rows) + (r >= rows - (l.length % rows) ? 1 : 0)); return per.flatMap((n, r) => spread(n, n === 1 ? 0 : n === 2 ? 6.4 : 9).map(x => [x + (n === 1 ? (r % 2 ? 2.2 : -2.2) : 0), (rows - 1 - r) * 0.75, rows === 3 ? (r - 1) * 2.85 : r ? 1.7 : -1.7])); },
  hub: l => l.map((_, i) => { if (!i) return [0, 0.5, 0]; const n = l.length - 1, a = ((i - 1) / n) * Math.PI * 2 + (n % 2 ? -Math.PI / 2 : Math.PI / n); return [Math.cos(a) * 4.7, 0, Math.sin(a) * 2.95]; }),
  sides: l => { const h = Math.ceil(l.length / 2); return l.map((_, i) => { const left = i < h, k = left ? i : i - h, n = left ? h : l.length - h, z = spread(n, n > 2 ? 5.6 : 3.2)[k]; return [(left ? -1 : 1) * (n > 2 && k === 1 ? 5.2 : 3.4), 0.3, z]; }); },
};
/** Names must never sit on top of each other, so places on a map are pushed apart a little at a time. */
export function apart(at, w, h, gx = 2.5, gz = 2.15) { for (let n = 0; n < 160; n++) for (let i = 0; i < at.length; i++) for (let j = 0; j < i; j++) { const a = at[i], b = at[j], dx = (a.x - b.x) / gx, dz = (a.z - b.z) / gz, d = Math.hypot(dx, dz); if (d >= 1) continue; const k = (1 - d) * 0.25, ux = d > 1e-3 ? dx / d : 1, uz = d > 1e-3 ? dz / d : 0; a.x += ux * k * gx; b.x -= ux * k * gx; a.z += uz * k * gz; b.z -= uz * k * gz; for (const p of [a, b]) { const wide = w - Math.max(0, p.z) * 0.4; p.x = Math.max(-wide, Math.min(wide, p.x)); p.z = Math.max(-h - 0.4, Math.min(h - 0.6, p.z)); } } return at; }
function map(entities) { const few = entities.length < 9; const fit = (k, s) => { const v = entities.map(e => e[k]), lo = Math.min(...v), hi = Math.max(...v); return v.map(x => (hi - lo < 1 ? 0 : ((x - lo) / (hi - lo) - 0.5) * s)); }, x = fit('x', 11), z = fit('y', 6); return apart(entities.map((_, i) => ({ x: x[i], z: z[i] })), 5.6, 3.1, few ? 3.5 : 2.7, few ? 2.7 : 2.3).map(p => [p.x, 0, p.z]); }

/** What moves between places, for the questions people ask most. */
const TRAVELS = [[/\bwars?\b|battle|alliance|mobili|invasion|conflict/i, 'crossed-swords'], [/plague|disease|virus|infect|epidemic|pandemic|\bflu\b|black death|outbreak/i, 'microbe'], [/rumou?r|gossip|news|language|word/i, 'speech-balloon'], [/packet|e-?mail|message|internet|letter/i, 'envelope'], [/\bfires?\b|wildfire|burn/i, 'fire'], [/bank|money|debt|credit|financ|crisis/i, 'money-bag'], [/neuron|signal|electric|power|grid|blackout/i, 'high-voltage'], [/idea|invention|knowledge|religion|belief/i, 'light-bulb'], [/migrat|refugee|people|crowd|traveller/i, 'person'], [/water|river|flood/i, 'droplet'], [/book|printing/i, 'books'], [/trade|goods|cargo|silk|spice|supply|ship/i, 'package']].filter(([, l]) => THINGS[l]);
/** What stands next to something: what the set designer asked for, or else what its own name brings to mind. */
function company(e, given, used) { const beside = [...(given ?? [])]; if (!beside.length) for (const [l, s] of search(e.name)) { if (beside.length === 2 || s < 0.62) break; if (!used.has(l) && l !== e.look && !FLAT.has(kindOf(l)) && !l.split('-').some(w => w.length > 3 && String(e.look).split('-').includes(w))) { beside.push(l); used.add(l); } } return beside; }
/** Who and what to show in a universe of choices: company for each side or option, and a picture for each concern. */
export function cast(spec) {
  const used = new Set([...spec.entities, ...spec.parameters, ...(spec.options ?? [])].map(e => e.look).filter(Boolean)); for (const p of Object.values(spec.scene?.parts ?? {})) p.beside.forEach(b => used.add(b));
  return { beside: Object.fromEntries(spec.entities.map(e => [e.id, company(e, spec.scene?.parts?.[e.id]?.beside, used)])), concerns: Object.fromEntries((spec.concerns ?? []).map(c => { const l = prop(c.name, used, 0.6); if (l) used.add(l); return [c.id, l]; })) };
}
/** How big each thing can be drawn when this many share the stage. */
export const sizeFor = n => (n > 7 ? 0.68 : n > 5 ? 0.84 : n > 3 ? 1.08 : n === 2 ? 1.45 : 1.25);
/** Pass the model's own stage as `like` when drawing a what-if, so both sides look the same and only the numbers and arrows differ. */
/** The whole stage for a system or a network. `run` is only used to see which way things push in universes without a drawn map. */
export function compose(u, run, like = null) {
  const { spec } = u, given = spec.scene, ids = spec.entities.map(e => e.id), used = new Set([...spec.entities, ...spec.parameters].map(e => e.look).filter(Boolean)); for (const p of Object.values(given?.parts ?? {})) p.beside.forEach(b => used.add(b));
  const uses = (rule, i) => new RegExp(`\\b${i}\\b`).test(rule ?? ''), net = spec.engine === 'network';
  const arrows = net ? spec.links.map(l => ({ ...l, way: 1, force: l.strength })) : ids.flatMap(a => ids.filter(b => a !== b).map(b => ({ from: a, to: b, way: u.pushes(a, b, run), force: u.force?.(a, b) ?? 1 }))).filter(a => a.way);
  const guess = (given?.order ?? []).filter(i => ids.includes(i)), order = guess.length ? [...guess, ...ids.filter(i => !guess.includes(i))] : story(ids, arrows), [own, line] = net ? ['map', ids] : guess.length && given.layout ? [given.layout, order] : shape(ids, arrows, order);
  const layout = own === 'sides' && ids.length < 4 ? 'loop' : own === 'hub' && ids.length < 4 ? 'loop' : own, spots = net ? map(spec.entities) : PLACE[layout](line), at = Object.fromEntries(line.map((i, k) => [i, spots[k]]));
  const same = like && ids.every(i => like.parts[i]); if (same) line.sort((a, b) => like.order.indexOf(a) - like.order.indexOf(b));
  const count = {}, parts = {}; for (const i of line) { if (same) { parts[i] = like.parts[i]; continue; } const e = spec.entities.find(x => x.id === i), g = given?.parts?.[i]; const fit = suits(e); let how = g?.how; if (!how || count[how] >= 2 || (fit.length && !fit.includes(how))) how = chosen(e, count); count[how] = (count[how] ?? 0) + 1; const beside = company(e, g?.beside, used); parts[i] = { how, beside, at: at[i] }; }
  // Only the arrows that carry the story get a road. The rest stay as thin lines.
  const move = (a, b) => given?.moves?.find(m => m.from === a && m.to === b), main = new Set(arrows.filter(a => net || move(a.from, a.to)).map(a => `${a.from}>${a.to}`)), touch = (i, k) => arrows.some(a => a[k] === i && main.has(`${a.from}>${a.to}`));
  for (const i of ids) for (const k of ['to', 'from']) if (!touch(i, k)) { const best = arrows.filter(a => a[k] === i).sort((a, b) => b.force - a.force)[0]; if (best) main.add(`${best.from}>${best.to}`); }
  const goods = i => { const l = spec.entities.find(e => e.id === i)?.look; return SMALL.has(kindOf(l)) ? l : null; };
  const roads = arrows.map(a => ({ id: a.id ?? `${a.from}-${a.to}`, from: a.from, to: a.to, way: a.way, force: a.force, main: main.has(`${a.from}>${a.to}`), carries: move(a.from, a.to)?.carries ?? (net ? spec.cargo ?? null : goods(a.from)) }));
  // On a map every place holds the same stuff, so it looks the same everywhere: what the question is plainly about, or else what most arrows carry.
  const tally = {}; for (const m of given?.moves ?? []) if (m.carries) tally[m.carries] = (tally[m.carries] ?? 0) + 1;
  const most = Object.entries(tally).sort((a, b) => b[1] - a[1])[0], about = [spec.title, spec.unit, spec.metaphor, ...spec.meters.map(m => m.name)].join(' '), stuff = net ? TRAVELS.find(([r]) => r.test(about))?.[1] ?? most?.[0] ?? spec.cargo ?? 'glowing-star' : null;
  if (net) for (const p of Object.values(parts)) p.how = 'holds'; if (net) for (const r of roads) r.carries = stuff;
  const x = spread(spec.parameters.length, Math.min(10.6, 3 * spec.parameters.length)), controls = spec.parameters.map((p, k) => ({ id: p.id, look: p.look ?? null, x: x[k], to: net ? [] : spec.entities.filter(e => uses(e.rule, p.id)).map(e => e.id).slice(0, 2) }));
  const events = (spec.events ?? []).map(e => ({ id: e.id, name: e.name, at: e.at / spec.time.length, entity: e.entity, look: thing('', e.name, new Set(), 0.45) ?? (THINGS['high-voltage'] ? 'high-voltage' : null) }));
  if (same) return { ...like, order: line, parts, roads: roads.map(r => { const was = like.roads.find(x => x.id === r.id); return { ...r, main: was?.main ?? true, carries: was?.carries ?? r.carries }; }) };
  return { layout, size: sizeFor(line.length), stuff, order: line, parts, roads, controls, events };
}
