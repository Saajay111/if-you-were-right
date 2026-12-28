// The AI says what things are and what causes what. This file writes the maths.
// Light models are good at causes and bad at equations. Every rule made here has a floor and a ceiling, points the way its
// arrow points, and gives every slider something to do, so a universe can't explode, freeze or contradict its own map.
import { settingFor } from './settings.js';
import { kindOf, thing } from './things.js';
import { BadUniverse, clamp, id, unit, words } from './util.js';

const n4 = x => String(+Number(x).toPrecision(4)), num = (x, or) => (x !== null && x !== '' && Number.isFinite(Number(x)) ? Number(x) : or), list = x => (Array.isArray(x) ? x : []), sum = a => a.reduce((x, y) => x + y, 0);
export const KINDS = ['settles', 'living', 'grows', 'drains', 'piles_up'], STRENGTHS = ['weak', 'medium', 'strong'], DOES = ['more_flow', 'less_flow', 'harder_to_start', 'fades_faster', 'makes_more', 'uses_up'];
const FORCE = { weak: 0.5, medium: 1, strong: 2.3 };
/** What a universe is bred on: how hard arrows push, how fast things react, how far from calm it starts, and how far the
    sliders start towards whatever the question says happened. */
export const GENES = { gain: 1, speed: 1, nudge: 0, lean: 0, rules: 3 };

/** Give everything an id, and find things again by the names the AI uses for them, even when it's a little off. */
function register() {
  const taken = new Set(['t', 'self', 'start', 'from', 'to', 'strength', 'inflow', 'outflow', 'links', 'total', 'average', 'highest', 'lowest', 'active', 'min', 'max', 'abs', 'sqrt', 'exp', 'log', 'floor', 'round', 'sin', 'cos', 'if']), all = [];
  return {
    all, add(x, what) { const name = words(x.name, 40); if (!id(name) || all.some(o => o.key === id(name))) return null; const cut = (s, n) => s.slice(0, n).replace(/_+$/, ''); let i = cut(id(name), 20); for (let k = 2; taken.has(i); k++) i = `${cut(id(name), 17)}_${k}`; taken.add(i); const made = { ...x, name, id: i, key: id(name), what }; all.push(made); return made; },
    find(name, what) {
      const k = id(name), pool = all.filter(o => !what || o.what === what), bits = k.split('_').filter(w => w.length > 2); if (!k) return null;
      const near = pool.map(o => [o, o.key.split('_').filter(w => bits.includes(w)).length / Math.max(1, Math.max(bits.length, o.key.split('_').length))]).sort((a, b) => b[1] - a[1]);
      return pool.find(o => o.key === k || o.id === k) ?? pool.find(o => o.key.startsWith(k) || k.startsWith(o.key)) ?? (near[0]?.[1] >= 0.5 && near[0][1] > (near[1]?.[1] ?? 0) ? near[0][0] : null);
    },
  };
}
/** A unit that only repeats the name ("Iceberg size: 30 size") says nothing. Neither do "50 time steps" of war or "200 people" of wolves. */
const plainUnit = x => { const u = String(x.unit ?? '').trim(); if (/^(time )?(steps?|ticks?)$/i.test(u) || (/^(people|persons?)$/i.test(u) && ['animal', 'fish', 'bug'].includes(kindOf(thing(x.look, x.name))))) return ''; return u && id(x.name).split('_').some(w => w === id(u) || `${w}s` === id(u) || w === `${id(u)}s`) ? '' : x.unit; };
/** Sliders with sensible ends. A start outside its range, or at a dead end, is pulled in. */
function sliders(plan, book) {
  return list(plan.sliders).slice(0, 5).map(p => { let min = num(p.min, 0), max = num(p.max, 100); if (min > max) [min, max] = [max, min]; if (max - min < 1e-9) max = min + 1; return book.add({ ...p, unit: plainUnit(p), min, max, start: clamp(num(p.start, (min + max) / 2), min, max) }, 'slider'); }).filter(Boolean);
}
const asParameter = p => ({ id: p.id, name: p.name, unit: p.unit, min: p.min, max: p.max, start: p.start }), share = p => `((${p.id}-${n4(p.min)})/${n4(p.max - p.min)})`;
/** The names in a map say where it belongs more reliably than the AI does, so its pick is only used when no word helps. */
const place = plan => settingFor(null, [[plan.title, ...[plan.amounts, plan.places, plan.options, plan.sliders].flatMap(list).map(x => x?.name ?? x)].join(' ')], plan.setting);
const head = plan => ({ title: plan.title, metaphor: plan.metaphor, setting: place(plan), assumptions: list(plan.leaves_out) });
const and = names => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);

// ---------------------------------------------------------------- Amounts that push each other
function system(plan, genes) {
  const book = register(), amounts = list(plan.amounts).slice(0, 7).map(a => {
    const percent = unit(a.unit) === '%' && num(a.highest, 100) <= 100; let normal = Math.abs(num(a.normal, 50)), high = Math.abs(num(a.highest, normal * 3)) || Math.abs(num(a.start, 0)) * 3 || 100, start = Math.abs(num(a.start, normal));
    // Some things aren't there at all until something causes them: water in a hull, smoke, debt. Zero is their normal, so they are measured against how much there could be.
    const none = normal <= 0.02 * high; if (none) { if (a.kind === 'drains' && start > 0.3 * high) normal = start; else if (a.kind === 'living') { normal = 0.35 * high; start = Math.max(start, 0.02 * high); } else { normal = 0; if (a.kind === 'grows') start = Math.max(start, 0.02 * high); } }
    if (percent && normal > 85) { if (Math.abs(start - normal) < 6) start = 85; normal = 85; } // leaves room above, and what starts calm stays calm
    // The ceiling leaves room to rise, or an arrow pointing up would do nothing.
    high = Math.max(high, normal * 1.4, start * 1.05); if (percent && high > 100) { high = 100; start = Math.min(start, 98); }
    return book.add({ ...a, unit: plainUnit(a), normal, high, start, absent: !normal, kind: KINDS.includes(a.kind) ? a.kind : 'settles' }, 'amount');
  }).filter(Boolean), knobs = sliders(plan, book), fixes = [];
  if (amounts.length < 2) throw new BadUniverse('Give at least 2 amounts with different names');
  // An arrow into a slider ("Strict rules lower Easy lending") can't work, because only the student moves sliders. It acts on whatever that slider changes instead.
  const drawn = list(plan.arrows).flatMap(a => { const s = book.find(a.to); return s?.what !== 'slider' ? [a] : list(plan.arrows).filter(b => book.find(b.from) === s && book.find(a.from) !== s).map(b => ({ ...b, from: a.from, effect: turned(a) === turned(b) ? 'up' : 'down', strength: 'medium', tips_at: null })); });
  const arrows = []; for (const a of drawn) { const from = book.find(a.from), to = book.find(a.to, 'amount'); if (!from || !to || from === to || arrows.some(x => x.from === from && x.to === to)) continue; arrows.push({ from, to, way: turned(a), strength: STRENGTHS.includes(a.strength) ? a.strength : 'medium', at: tip(a, from) }); if (arrows.length === 20) break; }
  // What the question says happened has to be possible. Something that only ever runs out can't rise, and something that only ever grows can't fall. Threats and corruption don't fade away by themselves either.
  const aim = goal(plan, book); for (const a of amounts) { const way = aim?.on === a ? aim.way : 0; if (genes.rules > 1 && (a.kind === 'drains' && (way > 0 || (a.good === 'low' && !way))) || genes.rules > 1 && way < 0 && ['grows', 'piles_up'].includes(a.kind)) a.kind = 'settles'; }
  for (const a of amounts) if (a.kind === 'drains' && arrows.some(x => x.to === a && x.way > 0)) a.kind = 'settles'; // something refills it, so it doesn't just run out
  // Trade, jobs and trust can't crash if they start at nothing. A good thing that something pushes down was there to begin with, and so was whatever depends on it.
  const lost = a => genes.rules > 2 && a.absent && a.kind === 'settles' && a.good !== 'low', dropped = a => list(plan.shocks).some(x => jolt(x) < 0 && book.find(x.amount, 'amount') === a), pushed = (a, way, what) => arrows.some(x => x.to === a && x.way === way && x.from.what === what), lifted = new Set(amounts.filter(a => lost(a) && (list(plan.lifted).includes(a.name) || dropped(a) || (a.good === 'high' && (pushed(a, -1, 'amount') || (pushed(a, -1, 'slider') && !pushed(a, 1, 'slider')))))));
  for (let more = true; more;) { more = false; for (const a of amounts) if (lost(a) && a.good === 'high' && !lifted.has(a) && !pushed(a, 1, 'slider') && arrows.some(x => x.to === a && x.way > 0 && lifted.has(x.from))) { lifted.add(a); more = true; } }
  plan.lifted = [...lifted].map(a => a.name); // remembered, so a student's idea starts from the same place
  for (const a of lifted) { if (a.start < 0.1 * a.high) a.start = n4(0.7 * a.high); a.normal = n4(0.7 * a.high); a.absent = false; fixes.push(`"${a.name}" starts at its usual level instead of zero`); }
  if (!arrows.some(a => a.from.what === 'amount')) throw new BadUniverse('No arrow joins two amounts. Use the exact names of amounts in "from" and "to"');
  const used = knobs.filter(p => arrows.some(a => a.from === p)); if (!used.length) throw new BadUniverse('No arrow starts at a slider. Every slider needs an arrow to the amount it changes'); for (const p of knobs) if (!used.includes(p)) fixes.push(`Left out the slider "${p.name}", which pointed at nothing`);
  const kept = amounts.filter(a => arrows.some(x => x.from === a || x.to === a)), length = clamp(Math.round(num(plan.time_length, 60)), 10, 200), rate = x => n4((x * genes.speed) / length);
  const shocks = list(plan.shocks).slice(0, 2).map(s => ({ s, on: book.find(s.amount, 'amount') })).filter(x => x.on && kept.includes(x.on) && jolt(x.s));
  // The question asks why something happened, so it has to happen before anyone touches a slider. Leaning moves each slider's start towards causing it. "calm" stays the level at which a slider does nothing.
  const wayTo = p => { const seen = new Set([p]); let edge = [[p, 1]]; while (edge.length) { const next = []; for (const [x, w] of edge) for (const a of arrows) if (a.from === x && !seen.has(a.to)) { if (a.to === aim.on) return w * a.way; seen.add(a.to); next.push([a.to, w * a.way]); } edge = next; } return 0; };
  for (const p of used) { p.calm = p.start; const w = aim && genes.lean ? wayTo(p) * aim.way : 0; if (w) { const step = (p.max - p.min) / 20, to = w > 0 ? p.max : p.min; p.start = clamp(p.min + Math.round((p.start + genes.lean * 0.85 * (to - p.start) - p.min) / step) * step, p.min, p.max); } }
  // Someone has to make the first move. If everything would start calm, the amount that pushes the most starts out of balance.
  const calm = kept.every(a => ['settles', 'living'].includes(a.kind) && Math.abs(a.start - a.normal) < 0.04 * (a.normal || a.high)), pusher = [...kept].sort((a, b) => arrows.filter(x => x.from === b).length - arrows.filter(x => x.from === a).length)[0];
  if (calm && (!shocks.length || genes.nudge)) pusher.start = pusher.absent ? (genes.nudge || 0.4) * pusher.high : pusher.normal * (1 - (genes.nudge || 0.4));
  const pushOf = a => { // how hard one arrow pushes right now: 0 when its cause is normal
    const force = n4(FORCE[a.strength] * genes.gain), c = a.from; if (a.at === null && c.absent) return `${a.way > 0 ? '+' : '-'}${force}*min(${c.id}/${n4(c.high / 2)},2)`; // none of it, no push
    if (a.at === null && c.what === 'slider' && a.to.absent && a.way > 0) return `+${force}*(${c.id}-${n4(c.min)})/${n4(c.max - c.min)}`; // a cause at zero makes none of it
    const span = c.what === 'slider' ? Math.max(c.max - c.calm, c.calm - c.min) : c.normal, calmAt = c.what === 'slider' ? c.calm : c.normal;
    return `${a.way > 0 ? '+' : '-'}${a.at !== null ? `${n4(3 * FORCE[a.strength] * genes.gain)}/(1+exp(${n4(36 / (c.what === 'slider' ? c.max - c.min : c.high))}*(${n4(a.at)}-${c.id})))` : `${force}*${c.what === 'slider' ? `(${c.id}-${n4(calmAt)})/${n4(span)}` : `min(${c.id}/${n4(span)}-1,2.5)`}`}`;
  };
  const entities = kept.map(a => {
    const mine = arrows.filter(x => x.to === a), push = mine.map(pushOf).join('').replace(/^\+/, '') || '0', fed = mine.filter(m => m.way > 0 && m.from.what === 'amount'), low = n4(unit(a.unit) === '%' && a.high <= 100 ? 0 : Math.max(genes.rules > 1 && a.kind === 'settles' ? 0.12 * a.normal : 0, a.normal - 2.5 * (a.high - a.normal))), x = a.id, H = n4(a.high), quick = { slow: 0.45, medium: 1, fast: 2.4 }[a.speed] ?? 1, grow = `(${push}-0.07*(${x}/${n4(a.normal)}-1))`;
    const rule = a.kind === 'living' ? `${rate(22 * quick)}*${x}*min(${grow},${grow}*(1-${x}/${H}))` // growth slows to nothing at the ceiling, dying doesn't
      : a.kind === 'grows' ? `${rate(clamp(Math.log(a.high / Math.max(a.start, a.high / 200)), 0.8, 5) * quick)}*${x}*(1+${push})*(1-${x}/${H})`
      : a.kind === 'drains' ? `-${rate(1.6 * quick)}*${x}*max(0,1+${push})`
      : a.kind === 'piles_up' ? `${rate((a.high - a.start) * 0.6 * quick)}*${a.absent && fed.length && fed.every(m => m.from.absent) ? `max(0,${push})` : `(1+${push})`}*(1-${x}/${n4(a.high * 1.5)})`
      : a.absent ? `${rate(10 * quick)}*(${H}*(1-exp(-0.9*max(0,${push})))-${x})`
      : `${rate(10 * quick)}*(${low === '0' ? '' : `${low}+`}${n4(a.high - low)}/(1+${n4((a.high - low) / (a.normal - low) - 1)}*exp(-(${push})))-${x})`; // an amount that never rises far above normal doesn't fall far below it either
    const by = w => and(mine.filter(m => m.way === w).map(m => `${m.from.name}${m.at !== null ? ` (once it passes ${n4(m.at)}${unit(m.from.unit) === '%' ? '%' : unit(m.from.unit) ? ` ${unit(m.from.unit)}` : ''})` : m.strength === 'strong' ? ' (strongly)' : ''}`));
    const says = [mine.some(m => m.way > 0) && `${by(1)} ${mine.filter(m => m.way > 0).length > 1 ? 'push' : 'pushes'} it up.`, mine.some(m => m.way < 0) && `${by(-1)} ${mine.filter(m => m.way < 0).length > 1 ? 'push' : 'pushes'} it down.`, { settles: 'Left alone, it drifts back to normal.', living: 'It breeds or shrinks by itself.', grows: 'It snowballs: the more there is, the faster it grows.', drains: 'It runs out over time.', piles_up: 'It keeps piling up.' }[a.kind]].filter(Boolean).join(' ');
    return { id: x, name: a.name, unit: a.unit, look: a.look, start: n4(a.start), rule, says, can_go_negative: false };
  });
  const watch = [...kept].sort((a, b) => (b.good && b.good !== 'none') - (a.good && a.good !== 'none')).slice(0, 4);
  return { design: { engine: 'system', ...head(plan), parameters: used.map(asParameter), entities, arrows: arrows.map(a => ({ from: a.from.id, to: a.to.id, way: a.way, force: FORCE[a.strength] })), meters: watch.map((a, i) => ({ id: `now_${i}`, name: a.name, unit: a.unit, formula: a.id, good: a.good })),
    events: shocks.map(({ s, on }) => ({ name: s.name, at: (length * clamp(num(s.at_percent, 40), 5, 90)) / 100, entity: on.id, formula: on.absent && jolt(s) > 0 ? `min(${n4(on.high)},self+${n4((on.high * clamp(jolt(s) * (1 + genes.lean), 0, 90)) / 100)})` : `min(${n4(on.high)},self*${n4(1 + clamp(jolt(s) * (1 + genes.lean), -95, 300) / 100)})` })), time: { unit: plan.time_unit, length, smooth: true, fine: kept.some(a => a.kind === 'living') ? 320 : kept.some(a => a.kind === 'grows') ? 220 : 140 } }, fixes };
}
/** A tipping point only makes sense inside the range its cause can reach. */
function tip(a, from) { const at = a.tips_at === null || a.tips_at === undefined ? null : num(a.tips_at, null); if (at === null) return null; const [lo, hi] = from.what === 'slider' ? [from.min, from.max] : [0, from.high]; return at > lo + 0.05 * (hi - lo) && at < hi - 0.03 * (hi - lo) ? at : null; }

// ---------------------------------------------------------------- Places where something travels or spreads
function network(plan, genes) {
  const book = register(), places = list(plan.places).slice(0, 10).map(p => book.add({ ...p, start: clamp(num(p.start, 0), 0, 100) }, 'place')).filter(Boolean), knobs = sliders(plan, book), travels = plan.kind === 'travels';
  const links = []; for (const l of list(plan.links)) { const a = book.find(l.from, 'place'), b = book.find(l.to, 'place'); if (a && b && a !== b && !links.some(x => x.from === a.id && x.to === b.id)) links.push({ from: a.id, to: b.id, strength: FORCE[l.strength] ?? 1 }); }
  if (places.length < 3 || links.length < 2) throw new BadUniverse('Give at least 3 places and 2 links. Links must use the exact names of places');
  const kept = places.filter(p => links.some(l => l.from === p.id || l.to === p.id)), goes = p => links.filter(l => l.from === p.id).length;
  if (!kept.some(p => p.start > 5 && goes(p))) { const first = [...kept].sort((a, b) => goes(b) - goes(a) || b.start - a.start).find(p => !links.some(l => l.to === p.id) && goes(p)) ?? [...kept].sort((a, b) => goes(b) - goes(a))[0]; first.start = 60; }
  if (!travels && kept.every(p => p.start > 5)) kept.slice(1).forEach(p => { p.start = 0; }); // if it's everywhere already, there's nothing to watch
  const role = does => knobs.filter(k => k.does === does), times = (does, f) => role(does).map(k => `*${f(share(k))}`).join(''), plus = (does, f) => role(does).map(k => `+${f(share(k))}`).join('');
  const speed = `${times('more_flow', s => `(0.1+1.8*${s})`)}${travels ? '' : times('makes_more', s => `(0.1+1.8*${s})`)}${times('less_flow', s => `(1.5-1.45*${s})`)}`, hard = role('harder_to_start').map(k => `45*${share(k)}`).join('+');
  const flow = `if(from>${hard || (travels ? '0' : '3')},from*strength*${n4((travels ? 0.12 : 0.22) * genes.gain * genes.speed)}${speed},0)`, fade = `(${n4(travels ? 0.05 : 0.015)}${plus('fades_faster', s => `0.3*${s}`)}${plus('uses_up', s => `0.3*${s}`)})*self`;
  const change = travels ? `0.09*start${times('makes_more', s => `(0.1+1.8*${s})`)}-${fade}` : `inflow*(1-self/100)-${fade}`, good = ['high', 'low'].includes(plan.good) ? plan.good : 'none';
  const count = words(plan.count_name || (travels ? 'Total' : 'Places reached'), 34);
  return { design: { engine: 'network', ...head(plan), unit: travels ? plainUnit(plan) : '%', limit: 100, moves: travels, parameters: knobs.filter(k => DOES.includes(k.does)).map(asParameter), entities: kept.map(p => ({ id: p.id, name: p.name, look: p.look, x: p.x, y: p.y, start: p.start })), links, flow, change,
    meters: travels ? [{ id: 'all_of_it', name: count, unit: plainUnit(plan), formula: 'total', good }, { id: 'the_gap', name: 'Gap between most and least', unit: plainUnit(plan), formula: 'highest-lowest', good: 'none' }] : [{ id: 'reached', name: count, unit: '', formula: 'active', good }, { id: 'strength_now', name: 'Average strength', unit: '%', formula: 'average', good }], time: { unit: plan.time_unit, length: 40 } }, fixes: [] };
}
// ---------------------------------------------------------------- Options weighed on several concerns
function choice(plan) {
  const book = register(), concerns = list(plan.concerns).slice(0, 5).map(c => book.add({ name: c }, 'concern')).filter(Boolean), options = list(plan.options).slice(0, 4).map(o => book.add(o, 'option')).filter(Boolean), knobs = sliders(plan, book), used = new Set();
  if (options.length < 2 || concerns.length < 2) throw new BadUniverse('Give at least 2 options and 2 concerns with different names');
  const effects = options.flatMap(o => concerns.map(c => { const s = list(o.scores).find(x => book.find(x.concern, 'concern') === c), k = s && s.changes_with ? book.find(s.changes_with, 'slider') : null; if (k) used.add(k); return { option: o.id, concern: c.id, formula: `${n4(clamp(num(s?.score, 0), -10, 10))}${k ? `${s.way === 'down' ? '-' : '+'}10*(${k.id}-${n4(k.start)})/${n4(k.max - k.min)}` : ''}` }; }));
  return { design: { engine: 'choice', ...head(plan), parameters: knobs.filter(k => used.has(k)).map(asParameter), entities: options.map(o => ({ id: o.id, name: o.name, look: o.look })), concerns: concerns.map(c => ({ id: c.id, name: c.name })), effects }, fixes: [] };
}
// ---------------------------------------------------------------- Two sides choosing at the same time
function game(plan) {
  const book = register(), sides = list(plan.sides).slice(0, 2).map(s => book.add(s, 'side')).filter(Boolean), options = list(plan.options).slice(0, 3).map(o => book.add({ name: typeof o === 'string' ? o : o?.name }, 'option')).filter(Boolean), knobs = sliders(plan, book), used = new Set();
  if (sides.length !== 2 || options.length < 2) throw new BadUniverse('Give exactly 2 sides and 2 or 3 options, all with different names');
  const hits = knobs.map(k => ({ k, who: book.find(k.for_who_picks, 'option'), when: book.find(k.when_other_picks, 'option') })).filter(h => h.who);
  const pay = (value, me, other) => `${n4(num(value, 0))}${hits.filter(h => h.who === me && (!h.when || h.when === other)).map(h => { used.add(h.k); return `${h.k.effect === 'down' ? '-' : '+'}(${h.k.id}-${n4(h.k.start)})${h.k.max - h.k.min > 12 ? `*${n4(10 / (h.k.max - h.k.min))}` : ''}`; }).join('')}`;
  const payoffs = options.flatMap(a => options.map(b => { const p = list(plan.payoffs).find(x => book.find(x.first_picks, 'option') === a && book.find(x.second_picks, 'option') === b); if (!p) throw new BadUniverse(`There is no payoff for ${a.name} against ${b.name}. Give one row for every pair of options`); return { first_picks: a.id, second_picks: b.id, first_gets: pay(p.first_gets, a, b), second_gets: pay(p.second_gets, b, a) }; }));
  return { design: { engine: 'game', ...head(plan), unit: 'points', parameters: knobs.filter(k => used.has(k)).map(asParameter), entities: sides.map(s => ({ id: s.id, name: s.name, look: s.look })), options: options.map(o => ({ id: o.id, name: o.name })), payoffs }, fixes: [] };
}
// ---------------------------------------------------------------- Parts that each do a job
export const ACTS = ['speeds_up', 'slows_down', 'more_comes_in', 'more_sent_back'];
/** More agents or workers means more hands at that part, not more work arriving. */
const HELPERS = /\b(agents?|workers?|staff|helpers?|servers?|machines?|teams?|robots?|lanes?|judges?|teachers?|doctors?|nurses?)\b/i, HARDER = /complex|strict|difficult|delay|distance|friction|resistance|damage/i;
function machine(plan) {
  const book = register(), made = list(plan.parts).slice(0, 9).map(p => book.add(p, 'part')).filter(Boolean), knobs = sliders(plan, book), used = new Set(), fixes = []; if (made.length < 3) throw new BadUniverse('Give at least 3 parts with different names');
  const place = p => made.indexOf(p), links = []; let enter = book.find(plan.starts_at, 'part') ?? made[0], leave = book.find(plan.ends_at, 'part') ?? made.at(-1); if (enter === leave) leave = made.at(-1) === enter ? made[0] : made.at(-1);
  const add = (a, b, strength) => { if (a && b && a !== b && !links.some(l => l.a === a && l.b === b)) links.push({ a, b, w: FORCE[strength] ?? 1 }); }; for (const l of list(plan.flows)) add(book.find(l.from, 'part'), book.find(l.to, 'part'), l.strength);
  // Every part has to be on the way from where things come in to where they leave.
  const reach = (from, k, m) => { const seen = new Set([from]); for (let grew = true; grew;) { grew = false; for (const l of links) if (seen.has(l[k]) && !seen.has(l[m])) { seen.add(l[m]); grew = true; } } return seen; };
  for (const p of made) if (p !== enter && !reach(enter, 'a', 'b').has(p)) { const from = made[Math.max(0, place(p) - 1)]; add(from === p || from === leave ? enter : from, p, 'medium'); if (!reach(enter, 'a', 'b').has(p)) add(enter, p, 'medium'); fixes.push(`Joined "${p.name}" to the rest`); }
  for (const p of made) if (p !== leave && !reach(leave, 'b', 'a').has(p)) { const to = made.slice(place(p) + 1).find(x => reach(leave, 'b', 'a').has(x)) ?? leave; add(p, to, 'medium'); fixes.push(`Gave "${p.name}" a way out`); }
  // How far each part is along the way. A link to an earlier part sends things back.
  const far = new Map([[enter, 0]]); for (let i = 0; i < made.length; i++) for (const l of links) if (far.has(l.a) && !far.has(l.b)) far.set(l.b, far.get(l.a) + 1); for (const l of links) l.back = l.a === leave || far.get(l.b) < far.get(l.a); const onward = from => { const seen = new Set([from]); for (let grew = true; grew;) { grew = false; for (const l of links) if (!l.back && seen.has(l.a) && !seen.has(l.b)) { seen.add(l.b); grew = true; } } return seen; }; for (const l of links) if (!l.back && onward(l.b).has(l.a)) l.back = true; for (const l of links) if (l.back) l.w = Math.min(l.w, 1) * 0.7;
  const act = knobs.map(k => { const p = book.find(k.part, 'part'), does = ACTS.includes(k.does) ? k.does : 'speeds_up'; return { k, p, does: does === 'more_comes_in' && p && (HELPERS.test(k.name) || p !== enter) ? (HARDER.test(k.name) ? 'slows_down' : 'speeds_up') : does }; }).map(x => (['speeds_up', 'slows_down'].includes(x.does) && !x.p ? { ...x, does: 'more_comes_in' } : x)).map(x => { if (x.does !== 'more_sent_back') return x; const l = links.find(l => l.back && l.a === x.p) ?? links.find(l => l.back); return l ? { ...x, l } : { ...x, does: x.p ? 'slows_down' : 'more_comes_in' }; });
  // Each part can just about keep up at the start, so whatever the student changes has a visible result.
  const share = (l, all = links.filter(x => x.a === l.a)) => l.w / (all.reduce((s, x) => s + x.w, 0) + (l.a === leave ? 1 : 0)); let load = new Map(made.map(p => [p, 0])); for (let i = 0; i < 200; i++) { const next = new Map(made.map(p => [p, p === enter ? 1 : 0])); for (const l of links) next.set(l.b, next.get(l.b) + load.get(l.a) * share(l)); load = next; }
  const COMES = 6, spare = { slow: 1.08, medium: 1.3, fast: 2 }, turn = (k, way, top = 2.2) => { used.add(k); const mid = (k.start - k.min) / (k.max - k.min); const m = way > 0 ? Math.min(0.95 / Math.max(mid, 0.01), top / Math.max(1 - mid, 0.01)) : -Math.min(0.82 / Math.max(1 - mid, 0.01), 2.2 / Math.max(mid, 0.01)); return `*(${n4(1 - m * mid)}${m < 0 ? '-' : '+'}${n4(Math.abs(m))}*${share_(k)})`; }; // 1 where the slider starts, close to nothing at one end, a lot at the other
  const again = k => { const mid = (k.start - k.min) / (k.max - k.min); used.add(k); return mid > 0.05 ? `*(${share_(k)}/${n4(mid)})^1.6` : `*(1+6*${share_(k)})`; }; // none sent back at zero, most of it at the top
  const on = (does, p) => act.filter(x => x.does === does && (!p || x.p === p)).map(x => x.k), power = p => `${n4(Math.max(0.3, load.get(p)) * COMES * (spare[p.speed] ?? 1.3))}${on('speeds_up', p).map(k => turn(k, 1)).join('')}${on('slows_down', p).map(k => turn(k, -1)).join('')}`;
  const item = words(plan.moving, 20) || 'things', back = links.some(l => l.back);
  const design = { engine: 'machine', ...head(plan), unit: item, entities: made.map(p => ({ id: p.id, name: p.name, look: p.look, job: verbal(p.job, p.name), vital: p.needed !== false, power: power(p) })), links: links.map(l => ({ from: l.a.id, to: l.b.id, back: l.back, share: `${n4(l.w)}${act.filter(x => x.l === l).map(x => again(x.k)).join('')}` })), enter: enter.id, leave: leave.id, arrive: `${COMES}${on('more_comes_in').map(k => turn(k, 1)).join('')}`,
    meters: [{ id: 'done', name: `Finished ${item}`, unit: item, formula: 'finished', good: 'high' }, { id: 'waiting', name: `${item} still inside`.replace(/^./, c => c.toUpperCase()), unit: item, formula: 'inside', good: 'low' }, { id: 'time_taken', name: 'Time from start to finish', unit: plan.time_unit, formula: 'trip', good: 'low' }], time: { unit: plan.time_unit, length: 40 } };
  return { design: { ...design, parameters: knobs.filter(k => used.has(k)).map(asParameter) }, fixes, back };
}
const share_ = k => `(${k.id}-${n4(k.min)})/${n4(k.max - k.min)}`;
/** "Breaks the goal into tasks." reads on from a name: Planner breaks the goal into tasks. */
const verbal = (job, name) => { let t = words(job, 150).replace(/[.\s]+$/, ''); if (id(name) && t.toLowerCase().startsWith(name.toLowerCase())) t = t.slice(name.length).trim(); t = t.replace(/^(it|they|this|the part that|the part)\s+/i, ''); return /^[A-Z]{2}/.test(t) ? t : t.replace(/^./, c => c.toLowerCase()) || 'does its part'; };
/** What the question says happened: which amount, and which way it went. */
function goal(plan, book) { const on = plan.happens && book.find(plan.happens.amount, 'amount'); return on ? { on, way: turned({ effect: plan.happens.goes }) } : null; }
/** How clearly it happens with nobody touching anything: 1 is a big change that lasts, 0 is nothing, below 0 is the opposite. */
export function happens(design, run) { const book = register(); list(design.map?.amounts).slice(0, 7).forEach(a => book.add(a, 'amount')); const g = design.map?.plan === 'system' && goal(design.map, book), s = g && run.entities[g.on.id]; if (!s) return null; const far = g.way > 0 ? Math.max(...s) : Math.min(...s), size = Math.max(...s.map(Math.abs), 0.3 * Math.abs(num(g.on.highest, 0)), 1e-9), part = x => Math.max(-1, Math.min(1, (g.way * (x - s[0])) / (0.5 * size))); return 0.4 * part(far) + 0.6 * part(s.at(-1)); }
const WRITE = { system, network, choice, game, machine };
const turned = a => (['down', 'opposite'].includes(a.effect) ? -1 : 1);
/** How hard a sudden event hits, in percent: down for drops, up for jumps. */
const jolt = s => (s.then ? (s.then === 'drops' ? -1 : 1) * Math.abs(num(s.by_percent, 40)) : num(s.change_percent, 0));
/** Turn a plan into a design the engines can run. Anything that isn't a plan is already a design. */
export function write(plan, genes = plan.genes) { if (!plan.plan) return { design: plan, fixes: [] }; genes = { ...GENES, ...(plan.genes && { rules: 1 }), ...genes }; // universes saved by older versions keep the rules they were made with, so an idea is compared with the same model
  const own = structuredClone(plan), { design, fixes } = WRITE[plan.plan](own, genes); return { design: { ...design, map: { ...plan, ...(own.lifted?.length && { lifted: own.lifted }), genes } }, fixes }; }

/** The student's idea is an arrow: this pushes that up, down or not at all. */
export function redraw(design, { from, to, effect }) {
  const plan = structuredClone(design.map), name = i => design.entities.find(e => e.id === i)?.name ?? design.parameters.find(p => p.id === i)?.name, a = name(from), b = name(to), same = x => id(words(x.from, 40)) === id(a) && id(words(x.to, 40)) === id(b); if (!a || !b || from === to) throw new BadUniverse('That arrow has no beginning or end');
  const old = design.arrows.find(x => x.from === from && x.to === to), tell = w => (w ? `More ${a} pushes ${b} ${w > 0 ? 'up' : 'down'}` : `${a} does nothing to ${b}`), way = { up: 1, down: -1 }[effect] ?? 0;
  const book = register(); [...list(plan.amounts).slice(0, 7)].forEach(x => book.add(x, 'amount')); list(plan.sliders).slice(0, 5).forEach(x => book.add(x, 'slider'));
  const was = plan.arrows.find(x => same(x) || (id(book.find(x.from)?.name) === id(a) && id(book.find(x.to, 'amount')?.name) === id(b))); plan.arrows = plan.arrows.filter(x => x !== was); if (way) plan.arrows.push({ from: a, to: b, effect: way > 0 ? 'up' : 'down', strength: was?.strength ?? 'strong', tips_at: was?.tips_at ?? null });
  // Without this arrow a slider may point at nothing. Its line stays in the map with no force, so the slider stays on screen.
  const { design: made } = write(plan, plan.genes); for (const p of design.parameters) if (!made.parameters.some(x => x.id === p.id)) made.parameters.push(p);
  for (const e of design.entities) if (!made.entities.some(x => x.id === e.id)) made.entities.push({ ...e, rule: '0' }); made.entities.sort((x, y) => design.entities.findIndex(e => e.id === x.id) - design.entities.findIndex(e => e.id === y.id));
  return { design: made, before: tell(old?.way ?? 0), after: tell(way), same: (old?.way ?? 0) === way };
}
