// The engines and the inspector, with no AI involved.
import test from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../core/formula.js';
import { build, ENGINES } from '../core/universe.js';
import { checkGoal, compare, inspect, settle } from '../core/inspect.js';
import { redraw, write } from '../core/plan.js';
import { actors, compose, HOWS, KINDS, KIT } from '../core/build.js';
import { thing, THINGS } from '../core/things.js';
import { settingFor } from '../core/settings.js';
import { outcome, tell } from '../core/story.js';
import { rng } from '../core/util.js';
import { BadUniverse, nice, unit, withUnit, words } from '../core/util.js';
import * as maps from './plans.js';
import { lake, bank, war, dilemma, trolley, sorting } from './designs.js';
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e * Math.max(1, Math.abs(b)), `${a} is not close to ${b}`), change = (d, f) => { const c = structuredClone(d); f(c); return c; };

test('formulas do sums and nothing else', () => {
  assert.equal(compile('2+3*4^2', [])({}), 50); assert.equal(compile('-2^2', [])({}), -4); assert.equal(compile('if(a>1,a*2,0)', ['a'])({ a: 3 }), 6); assert.equal(compile('5/0', [])({}), 0); near(compile('log(exp(2))', [])({}), 2);
  for (const bad of ['process.exit()', 'constructor', 'a.b', 'fetch(1)', '__proto__', 'x=1', '`1`', 'min(1)', '', 'toString()']) assert.throws(() => compile(bad, ['a']), undefined, bad);
});
test('stepped time matches yearly interest and smooth time matches the exact curve', () => {
  near(build(bank).run().end.saved, 1000 * 1.05 ** 10); near(build(change(bank, d => { d.time.smooth = true; })).run().end.saved, 1000 * Math.exp(0.5), 1e-6);
  const fall = build({ engine: 'system', parameters: [{ id: 'g', name: 'Gravity', min: 1, max: 25, start: 9.8 }], entities: [{ id: 'speed', start: '0', rule: 'g' }, { id: 'height', start: '100', rule: '-speed', can_go_negative: true }], time: { unit: 'seconds', length: 5, smooth: true } }).run(); near(fall.entities.height.at(-1), 100 - 0.5 * 9.8 * 25);
});
test('events happen once and can be switched off', () => { const u = build(lake), on = u.run(), off = u.run({ off: ['event_algae_bloom'] }); assert.equal(on.marks.length, 1); assert.equal(off.marks.length, 0); assert.ok(Math.min(...on.entities.fish) < Math.min(...off.entities.fish)); });
test('a network spreads, stops when links are cut, and never makes things from nothing', () => {
  const u = build(war); assert.equal(u.run().end.at_war, 4); assert.equal(u.run({ cut: ['serbia-austria'] }).end.at_war, 1);
  const goods = build(change(war, d => { d.moves = true; d.flow = 'from*strength*3'; d.change = '0'; d.parameters = []; d.meters = [{ id: 'all', formula: 'total', good: 'none' }]; })).run(); goods.meters.all.forEach(x => near(x, 60, 1e-9)); const twice = f => build(change(war, d => { d.moves = true; d.flow = 'from*strength*0.2'; d.change = f; d.parameters = []; d.meters = [{ id: 'all', formula: 'total', good: 'none' }]; })); twice('inflow - outflow').run().meters.all.forEach(x => near(x, 60, 1e-9)); assert.throws(() => twice('0.5*inflow-outflow'), /already counted/); assert.ok(Object.values(goods.entities).flat().every(x => x >= 0));
});
test('the prisoner\'s dilemma is a trap, and copycat beats betraying when people meet again', () => { const r = build(dilemma).run(); assert.equal(r.trap, true); assert.deepEqual(r.table.filter(t => t.stable).map(t => t.first_picks), ['betray']); assert.ok(r.end.share < 10); const place = id => r.tournament.findIndex(x => x.id === id); assert.ok(place('copycat') < place('always_betray')); assert.equal(build(dilemma).run({ values: { punishment: 6 } }).trap, false); });
test('a choice follows the student\'s priorities and can flip', () => { const u = build(trolley); assert.equal(u.run({ values: { care_lives: 10, care_harm: 0 } }).winner, 'pull'); assert.equal(u.run({ values: { care_lives: 0, care_harm: 10 } }).winner, 'wait'); assert.ok(inspect(trolley).discoveries.some(d => d.kind === 'flip')); });
test('people listed as options are left out', () => { const u = build(change(trolley, d => d.entities.push({ id: 'five_people', name: 'Five people' }))); assert.equal(u.spec.entities.length, 2); });
test('every sort sorts, every search finds, and counts grow the way they should', () => {
  const make = (method, values) => build({ engine: 'steps', method }).run({ values });
  for (const m of ['bubble_sort', 'insertion_sort', 'selection_sort', 'merge_sort', 'quick_sort']) for (const size of [3, 17, 40]) for (const shuffle of [1, 9]) { const r = make(m, { size, shuffle }); assert.deepEqual(r.result, Array.from({ length: size }, (_, i) => i + 1), m); r.steps.forEach(s => assert.equal(new Set(s.state).size <= size, true)); }
  for (const m of ['linear_search', 'binary_search']) for (const where of [0, 33, 100]) assert.equal(make(m, { where }).steps.at(-1).do, 'found'); assert.ok(make('binary_search', { size: 200 }).end.steps <= 8); assert.ok(make('merge_sort', { size: 40 }).end.steps < make('selection_sort', { size: 40 }).end.steps / 3);
});
test('shortest path finds the shortest path, even when a road gets slow or closes', () => {
  const d = { engine: 'steps', method: 'shortest_path', entities: ['a', 'b', 'c', 'd'].map(i => ({ id: i })), links: [['a', 'b', 1], ['b', 'd', 1], ['a', 'c', 2], ['c', 'd', 2]].map(([from, to, strength]) => ({ from, to, strength })) }, u = build(d);
  assert.deepEqual(u.run().result, ['a', 'b', 'd']); assert.deepEqual(u.run({ values: { detour: 9 } }).result, ['a', 'c', 'd']); assert.deepEqual(u.run({ cut: ['a-b'] }).result, ['a', 'c', 'd']); assert.deepEqual(u.run({ cut: ['a-b', 'a-c'] }).result, []);
});
test('ciphers can be undone', () => { for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) for (const s of build({ engine: 'steps', method: 'rsa', message: 'HI 5' }).run({ values: { first_prime: i, second_prime: j } }).steps.slice(1)) assert.equal(s.back, s.number); assert.equal(build({ engine: 'steps', method: 'caesar_cipher', message: 'xyz' }).run().result.join(''), 'ABC'); });

test('bad designs are refused, with every problem listed', () => {
  const problems = d => { try { settle(d); } catch (e) { assert.ok(e instanceof BadUniverse, e.stack); return e.problems.join(' '); } return ''; };
  assert.match(problems({ engine: 'magic' }), /no engine/); assert.match(problems(change(lake, d => { d.entities[0].rule = 'fish*sharks'; d.meters[0].formula = 'whales'; })), /sharks.*whales/); assert.match(problems(change(lake, d => { d.entities[1].id = 'fish'; })), /used twice/);
  assert.match(problems(change(lake, d => { d.entities[0].start = '0'; d.entities.pop(); d.meters = []; d.events = []; d.truths = []; })), /every rule gives 0/); assert.match(problems(change(war, d => { d.entities[0].start = 0; })), /with a limit of 100/);
  assert.match(problems(change(dilemma, d => d.payoffs.pop())), /no payoff/); assert.match(problems(change(lake, d => { d.entities[0].rule = '-fish'; d.truths = []; })), /dies out/); assert.match(problems(null ?? {}), /no engine/);
});
test('a rule that feeds itself is sent back, but honest savings are not', () => { assert.throws(() => settle(change(bank, d => { d.entities[0].rule = '0.4*savings*rate/5'; d.time.length = 60; }), { lenient: false }), /out of control/); assert.doesNotThrow(() => settle(change(bank, d => { d.time.length = 60; }), { lenient: false })); });
test('designs that get cause and effect backwards are caught', () => { assert.throws(() => settle(change(lake, d => { d.entities[1].rule = '5-0.01*fish'; })), /More "Fish" should make "Money" go up/); assert.throws(() => settle(change(lake, d => { d.truths = [{ cause: 'boats', effect: 'fish_left', goes: 'up' }]; })), /More "Boats"/); assert.doesNotThrow(() => settle(lake)); });
test('code fixes what it can: explosive ranges and useless sliders', () => {
  const wild = settle(change(bank, d => { d.parameters[0].max = 90000; d.time.length = 60; })); assert.match(wild.fixes[0], /Shortened/); assert.ok(Number.isFinite(wild.universe.run({ values: { rate: 1e9 } }).end.saved));
  const extra = change(lake, d => d.parameters.push({ id: 'moon', name: 'Moon phase', min: 0, max: 1, start: 0 })); assert.match(settle(extra).fixes[0], /Moon phase/); assert.ok(!settle(extra).universe.spec.parameters.some(p => p.id === 'moon'));
});
test('goals can be reached, are not already done, and discoveries are true', () => {
  for (const d of [lake, bank, war, dilemma, trolley, sorting, { engine: 'steps', method: 'binary_search' }]) { const s = settle(d), { goals } = inspect(d); assert.ok(goals.length, d.engine); for (const g of goals) { assert.equal(checkGoal(s.universe, g, { values: g.answer }).met, true, g.text); assert.equal(checkGoal(s.universe, g, {}).met, false, g.text); } }
  assert.ok(inspect(lake).discoveries.length); const tip = inspect(war).discoveries.find(x => x.kind === 'tipping'); assert.ok(tip); const u = settle(war).universe, at = v => u.run({ values: { [tip.parameter]: v } }).end[tip.watch]; assert.notEqual(Math.round(at(tip.at * 0.6)), Math.round(at(tip.at * 1.6)));
});
test('the student\'s idea runs beside the model', () => { const c = compare(lake, { target: 'fish', formula: '0.4*fish*(1-fish/500)' }); assert.equal(c.same, false); assert.ok(c.difference.yours !== c.difference.model); assert.equal(compare(lake, { target: 'fish', formula: '(0.4*fish)*(1-fish/500)-0.01*boats*fish' }).same, true); const twice = structuredClone(lake); twice.meters.push({ ...twice.meters[0], id: 'again', name: 'Again' }); assert.equal(build(twice).spec.meters.length, build(lake).spec.meters.length); const wild = compare(lake, { target: 'fish', formula: '0.9*fish' }); assert.equal(wild.endless, true); assert.match(wild.text, /without ever stopping/); assert.ok(build(wild.design, { wild: true }).run().entities.fish.every(Number.isFinite)); assert.throws(() => compare(lake, { target: 'nope', formula: '1' }), BadUniverse); assert.throws(() => compare(lake, { target: 'fish', formula: 'alert(1)' }), BadUniverse); });
test('sliders can\'t be pushed out of range, and runs repeat exactly', () => { const u = build(lake); assert.equal(u.run({ values: { boats: 1e9 } }).values.boats, 50); assert.equal(u.run({ values: { boats: 'lots' } }).values.boats, 10); assert.deepEqual(u.run(), u.run()); assert.equal(Object.keys(ENGINES).length, 6); });
test('numbers and names read well', () => { assert.equal(withUnit(1234.5, '$'), '$1,235'); assert.equal(withUnit(-5, '$'), '-$5'); assert.equal(withUnit(12.345, '%'), '12.3%'); assert.equal(nice(4.8e-285), '0'); assert.equal(nice(2.5e6), '2.5 million'); assert.equal(unit('percentage'), '%'); assert.equal(unit('arbitrary'), ''); assert.equal(words('Cooperate (share the food)', 18), 'Cooperate (share'); });

test('pictures: words find the right thing, and nothing on screen repeats if it can be helped', async () => {
  const { dress, thing, THINGS } = await import('../core/things.js');
  for (const [words, want] of [['wolf', 'wolf'], ['Wolves', 'wolf'], ['cargo ship', 'cargo-ship'], ['price tag', 'label'], ['bacteria', 'microbe'], ['honeybee', 'honeybee']]) assert.equal(thing(words), want);
  assert.equal(thing('qwxz', 'zzqx'), null);
  const four = dress([{ name: 'Baghdad', look: 'building' }, { name: 'Kashgar', look: 'building' }, { name: 'Zzyzx', look: 'building' }, { name: 'Qqq', look: 'nonsense word' }]); assert.equal(new Set(four.map(e => e.look)).size, 4); assert.ok(four.every(e => THINGS[e.look]));
  assert.equal(dress([{ name: 'Rabbits', look: 'rabbit' }])[0].alive, true); assert.equal(dress([{ name: 'Infected people', look: 'person' }])[0].alive, false); assert.equal(dress([{ name: 'Price', look: 'price tag' }])[0].alive, false);
});
test('settings: a good pick is kept, and anything else is worked out from the words', async () => {
  const { settingFor } = await import('../core/settings.js');
  assert.equal(settingFor('sea', ['A bank']), 'sea'); assert.equal(settingFor('nowhere', ['Rabbits and wolves', 'grass']), 'meadow'); assert.equal(settingFor(undefined, ['Qwx']), 'city');
  assert.equal(build(lake).spec.setting, 'sea'); assert.ok(build(lake).spec.entities.every(e => e.kind));
});

test('common slips are fixed without another draft, and a runaway gets a ceiling only on the last try', () => {
  const slip = { ...structuredClone(lake), parameters: [...lake.parameters, { id: 'fish', name: 'Fish', min: 100, max: 500, start: 300 }], events: [{ name: 'Storm', at: 5, entity: 'price', formula: '0' }] }, fixed = settle(slip);
  assert.equal(fixed.design.entities[0].start, 'fish_start'); assert.equal(fixed.universe.spec.events.length, 0); assert.ok(fixed.universe.run({ values: { fish_start: 200 } }).entities.fish[0] === 200);
  const wild = { engine: 'system', title: 'Boom', parameters: [{ id: 'speed', name: 'Speed', min: 1, max: 2, start: 1 }], entities: [{ id: 'mice', name: 'Mice', look: 'mouse', start: '10', rule: 'speed*mice*mice*0.003' }], meters: [], time: { unit: 'days', length: 50, smooth: true } };
  assert.throws(() => settle(wild), BadUniverse); const calm = settle(wild, { last: true }); assert.ok(calm.universe.run().entities.mice.at(-1) <= 210); assert.match(calm.universe.spec.assumptions[0], /can't go past 200/);
});

test('every kind of map becomes a working universe on the first try', async () => {
  for (const [name, plan] of Object.entries(maps)) { const got = inspect(plan), u = build(got.design); assert.ok(got.spec.parameters.length >= 1, name); if (!['choice'].includes(plan.plan)) assert.ok(got.discoveries.length >= 1, `${name} has something to discover`); if (plan.plan === 'system') for (const a of got.design.arrows.filter(x => got.spec.entities.some(e => e.id === x.from))) assert.equal(u.pushes(a.from, a.to, u.run()), a.way); }
  const { coral } = maps, u = build(inspect(coral).design), at = temp => u.run({ values: { sea_temperature: temp } }).entities.coral_colour.at(-1); assert.ok(at(26) > 60 && at(32) < 30, 'coral really turns white past its limit'); assert.ok(Math.abs(at(22) - at(26)) < 5, 'and nothing happens before it');
});
test('random maps never explode, freeze or break', () => {
  const r = rng(77), pick = l => l[Math.floor(r() * l.length)], kinds = ['settles', 'living', 'grows', 'drains', 'piles_up']; const bad = [];
  for (let i = 0; i < 400; i++) {
    const n = 2 + Math.floor(r() * 5), k = 1 + Math.floor(r() * 4), amounts = Array.from({ length: n }, (_, j) => { const normal = 10 ** (r() * 6 - 1); return { name: `Thing ${j}`, look: 'box', unit: pick(['%', '$', '', 'tonnes']), kind: pick(kinds), normal, start: normal * r() * 2, highest: normal * r() * 6, good: 'high', speed: pick(['slow', 'medium', 'fast']) }; }), sliders = Array.from({ length: k }, (_, j) => ({ name: `Cause ${j}`, unit: '', min: r() * 10, start: r() * 20, max: r() * 30 }));
    const names = [...amounts, ...sliders].map(x => x.name), arrows = [...sliders.map(s => s.name), ...Array.from({ length: n * 2 }, () => pick(names)), 'Thing 0'].map(from => ({ from, to: from === 'Thing 0' ? 'Thing 1' : pick(amounts).name, effect: pick(['up', 'down']), strength: pick(['weak', 'medium', 'strong']), tips_at: r() < 0.2 ? r() * 30 : null }));
    const { design } = write({ plan: 'system', title: 'x', metaphor: 'x', amounts, sliders, arrows, shocks: [], leaves_out: [], time_length: 10 + r() * 190 }); const u = build(design);
    for (const end of ['min', 'start', 'max']) { const run = u.run({ values: Object.fromEntries(u.spec.parameters.map(p => [p.id, p[end]])) }); for (const e of u.spec.entities) { const a = design.map.amounts.find(x => x.name === e.name), top = Math.max(a.highest, a.normal * 1.4, a.start * 1.05); if (run.entities[e.id].some(x => !(x >= 0 && x <= top * 1.7))) bad.push(`${i} ${end} ${e.name} ${a.kind} ${a.speed} top ${top} got ${Math.max(...run.entities[e.id])} rule ${e.rule}`); } }
  }
  assert.deepEqual(bad, []);
});
test('an idea redraws one arrow and leaves the rest alone', async () => {
  const { crisis } = await import('./plans.js'), { design } = inspect(crisis), c = compare(design, { arrow: { from: 'interest_rate', to: 'house_prices', effect: 'nothing' } }); assert.equal(c.same, false); assert.equal(c.after, 'Interest rate does nothing to House prices'); assert.equal(c.design.arrows.length, design.arrows.length - 1); assert.equal(c.design.parameters.length, design.parameters.length);
  assert.equal(compare(design, { arrow: { from: 'interest_rate', to: 'house_prices', effect: 'down' } }).same, true); assert.throws(() => compare(design, { arrow: { from: 'jobs', to: 'jobs', effect: 'up' } }));
});
test('an arrow into a slider acts on what the slider changes, and a reserve that refills does not just run out', () => {
  const amount = (name, kind) => ({ name, look: 'box', unit: '%', kind, normal: 60, start: 60, highest: 100, good: 'high', speed: 'medium' }), slider = name => ({ name, unit: '%', min: 0, start: 50, max: 100 }), arrow = (from, to, effect) => ({ from, to, effect, strength: 'strong', tips_at: null });
  const { design } = write({ plan: 'system', title: 'Rules', metaphor: 'x', amounts: [amount('Loans', 'settles'), amount('Bank cash', 'drains')], sliders: [slider('Easy lending'), slider('Strict rules')], arrows: [arrow('Easy lending', 'Loans', 'same'), arrow('Strict rules', 'Easy lending', 'opposite'), arrow('Loans', 'Bank cash', 'same'), arrow('Bank cash', 'Loans', 'same')], shocks: [{ name: 'Panic', at_percent: 50, amount: 'Loans', then: 'drops', by_percent: 40 }], leaves_out: [] });
  assert.equal(design.arrows.find(a => a.from === 'strict_rules' && a.to === 'loans').way, -1); assert.equal(design.parameters.length, 2); assert.match(design.events[0].formula, /self\*0\.6/);
  const end = v => build(design).run({ values: v }).entities; assert.ok(end({ strict_rules: 100 }).loans.at(-1) < end({ strict_rules: 0 }).loans.at(-1)); assert.ok(end({}).bank_cash.at(-1) > 20);
});

test('Iffy builds something for every universe, with or without a blueprint', () => {
  const plain = build(lake), run = plain.run(), a = compose(plain, run), ids = plain.spec.entities.map(e => e.id), names = plain.spec.entities.map(e => e.name);
  assert.deepEqual(Object.keys(a.seats).sort(), [...ids].sort()); assert.deepEqual(a, compose(build(lake), run), 'the same universe always gets the same build');
  const scene = { what: 'I built scales.', structures: [{ kind: 'balance', centre: null, holds: [names[1], names[0], 'Nobody', names[0]], x: 0, z: 0, size: 'large' }, { kind: 'castle in the sky', holds: names }], pieces: [{ name: names[1], how: 'crowd', means: 'Real fish.' }, { name: names[0], how: 'explodes' }, null], props: [{ object: 'ship', x: 9, z: 0, size: 'large', many: 99, arranged: 'row' }, { object: 'zzqx vvkp' }], moves: [{ from: names[0], to: 'Nobody', carries: 'fish' }, null] }, told = build({ ...lake, scene }), b = compose(told, told.run()), kept = told.spec.scene;
  assert.equal(kept.structures.length, 1); assert.deepEqual(kept.structures[0].holds, [ids[1], ids[0]]); assert.equal(kept.pieces[ids[0]].how, null); assert.equal(kept.pieces[ids[1]].means, 'Real fish.'); assert.equal(kept.moves.length, 0); assert.ok(kept.props.length === 1 && kept.props[0].many <= 12); assert.equal(b.what, 'I built scales.'); assert.equal(b.structures[0].kind, 'balance');
  for (const junk of [null, 7, 'x', {}, { structures: 'no' }, { structures: [null], pieces: 3 }]) { const u = build({ ...lake, scene: junk }); assert.equal(u.spec.scene ?? null, null); assert.ok(compose(u, u.run()).structures.length); }
  assert.deepEqual(told.run().entities, run.entities, 'a build never changes what happens');
  const other = compose(plain, run, b); assert.deepEqual(other.seats, b.seats, 'a what-if stands on the same build'); assert.deepEqual(other.pieces, b.pieces); assert.deepEqual(other.roads.map(r => r.way), a.roads.map(r => r.way));
});
test('every structure gives every part a place of its own, at any size', () => {
  for (const kind of KINDS) for (let n = 1; n <= 9; n++) for (const size of ['small', 'large']) for (const mid of [false, true]) {
    const entities = Array.from({ length: n }, (_, i) => ({ id: `e${i}`, name: `Thing ${i}`, look: 'fish', start: '1', rule: '0' })), ids = entities.map(e => e.id), centre = mid && KIT[kind].middle && n > 1 ? ids[0] : null, at = `${kind} with ${n}${centre ? ' and a centre' : ''}`;
    const c = compose({ spec: { engine: 'system', entities, parameters: [], events: [], meters: [], title: 'T', time: { length: 10 }, scene: { what: '', structures: [{ kind, centre, holds: centre ? ids.slice(1) : ids, x: 0, z: 0, size }], pieces: {}, props: [], moves: [] } }, pushes: () => 0 }, {});
    assert.deepEqual(Object.keys(c.seats).sort(), ids, at); const spot = i => { const q = c.seats[i], s = c.structures[q.on]; return { x: s.at[0] + q.at[0] * s.size, y: q.at[1] * s.size, z: s.at[2] + q.at[2] * s.size, r: q.s * s.size }; }, all = ids.map(spot);
    for (const p of all) assert.ok([p.x, p.y, p.z, p.r].every(Number.isFinite) && p.y >= 0, at);
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { const a = all[i], b = all[j], d = Math.hypot(a.x - b.x, (a.y - b.y) * 1.15, a.z - b.z); assert.ok(d >= 1.0 * (a.r + b.r), `${at}: ${i} and ${j} are ${d.toFixed(2)} apart, sizes ${a.r.toFixed(2)} and ${b.r.toFixed(2)}`); }
    for (let i = 0; i < c.structures.length; i++) for (let j = 0; j < i; j++) { const a = c.structures[i], b = c.structures[j], ox = a.w + b.w - Math.abs(a.at[0] - b.at[0]), oz = a.d + b.d - Math.abs(a.at[2] - b.at[2]); assert.ok(ox < 0.05 || oz < 0.05, `${at}: two structures overlap`); }
  }
});
test('a machine passes work along, and taking a part away shows what it was for', () => {
  const { agents } = maps, u = build(inspect(agents).design), go = o => u.run(o).meters[u.spec.meters[0].id].at(-1), usual = go({}); assert.ok(usual > 10, 'work gets finished');
  assert.ok(go({ off: ['tools'] }) < usual * 0.1, 'nothing gets past a missing part that is needed'); const slow = go({ off: ['memory'] }); assert.ok(slow < usual * 0.95 && slow > usual * 0.2, 'without a helper it only gets slower');
  assert.ok(go({ values: { number_of_agents: 1 } }) < usual * 0.9, 'fewer agents finish less'); assert.ok(go({ values: { mistakes: 100 } }) < usual * 0.95, 'mistakes cost time');
  const steps = tell(u, u.run()); assert.deepEqual(steps.slice(0, 3).map(s => s.id), ['planner', 'ai_model', 'tools'], 'explained in the order things reach each part'); assert.ok(steps.some(s => s.id === 'back')); assert.match(outcome(u, u.run(), u.run({ off: ['tools'] })), /instead of/);
  assert.equal(actors(u.spec).length, 6); assert.ok(compose(u, u.run()).roads.every(r => r.carries), 'something real travels along every arrow');
});
test('on a map the same thing travels everywhere, and it fits the question', () => {
  const c = compose(build(war), build(war).run()); assert.equal(c.structures[0].kind, 'islands'); assert.equal(c.stuff, 'crossed-swords'); assert.ok(c.roads.every(r => r.carries === c.stuff)); assert.ok(Object.values(c.pieces).every(p => p.how === 'holds'));
});
test('names are pictured by what they are about, not by how it is measured', () => {
  const pic = w => thing('', w, new Set(), 0.45); assert.equal(pic('Lifeboat Capacity'), 'life-buoy'); assert.equal(pic('Hull Integrity'), 'ship'); assert.match(pic('Crew Efficiency'), /captain-hat|ship-wheel/); assert.ok(pic('Efficiency'), 'a measure alone still gets a picture');
  assert.equal(settingFor(null, ['Titanic: iceberg, lifeboats and hull']), 'sea');
});
test('the explanation is measured, so it always agrees with the run', () => {
  for (const [name, plan] of Object.entries(maps)) { const u = build(inspect(plan).design), run = u.run(), steps = tell(u, run); assert.ok(steps.length >= 1 && steps.length <= 9, name); assert.equal(new Set(steps.map(s => s.id)).size, steps.length, `${name}: every step has its own id`);
    for (const s of steps) { assert.ok(s.from >= 0 && s.to <= 1 && s.from <= s.to, `${name}: ${s.id}`); assert.ok(!/undefined|NaN|null/.test(s.says), s.says); for (const p of s.parts) { const [kind, i] = p.split(':'); if (kind === 'entity') assert.ok(u.spec.entities.some(e => e.id === i), p); } if (u.spec.engine === 'system' && s.change && s.says.includes(' falls')) assert.ok(s.change.to < s.change.from || !new RegExp(`${u.spec.entities.find(e => s.parts[0] === `entity:${e.id}`).name}\\*\\* falls`).test(s.says), s.says); } }
  const u = build(inspect(maps.coral).design), hot = u.run({ values: { sea_temperature: 33 } }); assert.match(tell(u, hot).map(s => s.says).join(' '), /Sea temperature\*\* at 33 °C, \*\*Algae in the coral\*\* falls/); assert.match(outcome(u, u.run(), hot), /Coral colour|Algae/); assert.match(outcome(u, u.run(), u.run()), /no difference/);
  for (const d of [dilemma]) assert.match(tell(build(d)).map(s => s.says).join(' '), /Whatever the other side does.*would give/);
});
test('what the question asks about happens before anyone touches a slider', () => {
  const sinks = goes => inspect({ ...maps.coral, happens: { amount: 'Coral colour', goes } }), whiter = sinks('down'), u = build(whiter.design), s = u.run().entities.coral_colour; assert.ok(whiter.bred.happens > 0.5, `happens: ${whiter.bred.happens}`); assert.ok(s.at(-1) < s[0] * 0.75, `${s[0]} to ${s.at(-1)}`);
  const temp = u.spec.parameters.find(p => p.id === 'sea_temperature'); assert.ok(temp.start > 26, 'it starts hot'); assert.ok(u.run({ values: { sea_temperature: 24 } }).entities.coral_colour.at(-1) > s.at(-1) * 1.25, 'cooling it down still helps');
});

test('good things that crash start at a healthy level, even if the AI starts them at zero', () => {
  const zero = { ...maps.crisis, amounts: maps.crisis.amounts.map(a => (a.name === 'Risky loans' ? a : { ...a, normal: 0, start: 0 })) }, { fixes } = write(zero), kept = inspect(zero).design, u = build(kept), r = u.run({}); assert.equal(fixes.filter(f => /usual level/.test(f)).length, 4);
  for (const e of u.spec.entities.filter(e => e.name !== 'Risky loans')) { const a = r.entities[e.id]; assert.ok(a[0] > 0, `${e.name} starts at zero`); assert.ok(Math.min(...a) < a[0] * 0.97, `${e.name} never falls`); }
  const yours = build(redraw(kept, { from: 'risky_loans', to: 'bank_strength', effect: 'nothing' }).design).run({}); for (const e of u.spec.entities) near(yours.entities[e.id][0], r.entities[e.id][0]); // a student's idea starts from the same place
});

test('things that are normally absent appear when something causes them', () => {
  const amount = (name, kind, unit, normal, start, highest) => ({ name, kind, unit, normal, start, highest, look: 'orb', good: 'none', speed: 'medium' }), arrow = (from, to, effect = 'same', strength = 'strong') => ({ from, to, effect, strength, tips_at: null });
  const ship = { ...maps.coral, title: 'Titanic', happens: { amount: 'Water in hull', goes: 'up' }, amounts: [amount('Hole in the hull', 'grows', 'm²', 0, 0, 50), amount('Water in hull', 'drains', 'tonnes', 0, 0, 5000), amount('Crew speed', 'settles', '%', 80, 80, 100), amount('People safe', 'settles', 'people', 1500, 1500, 2000)],
    sliders: [{ name: 'Iceberg size', unit: 'm', min: 0, max: 50, start: 30, changes: 'Hole in the hull', effect: 'same', strength: 'strong' }, { name: 'Crew training', unit: '', min: 0, max: 10, start: 5, changes: 'Crew speed', effect: 'same', strength: 'weak' }],
    arrows: [arrow('Iceberg size', 'Hole in the hull'), arrow('Hole in the hull', 'Water in hull'), arrow('Water in hull', 'Crew speed', 'opposite'), arrow('Crew speed', 'People safe', 'same', 'medium'), arrow('Crew training', 'Crew speed', 'same', 'weak'), arrow('Water in hull', 'People safe', 'opposite')], shocks: [{ name: 'Collision', at_percent: 20, amount: 'Hole in the hull', then: 'jumps', by_percent: 40 }] };
  const u = build(inspect(ship).design), s = u.run().entities; assert.ok(s.water_in_hull[0] < 100 && s.water_in_hull.at(-1) > 1500, `water ends at ${s.water_in_hull.at(-1)}`); assert.ok(s.people_safe.at(-1) < 1200, `safe ${s.people_safe.at(-1)}`); assert.ok(s.crew_speed.at(-1) < 60);
  assert.ok(tell(u, u.run()).some(x => /Water in hull/.test(x.says) && /Hole in the hull/.test(x.says)), 'the steps name the real cause');
});

test('an idea still works in a universe saved before the newer genes existed', () => {
  const { design } = inspect(maps.crisis), { lean, ...older } = design.map.genes, saved = structuredClone(design); saved.map.genes = older; const a = design.arrows.find(x => design.entities.some(e => e.id === x.from));
  const r = compare(saved, { arrow: { from: a.from, to: a.to, effect: 'nothing' } }); assert.ok(r.design.entities.length && !/NaN/.test(JSON.stringify(r.design)));
});

test('what the question says happened really happens, and a plan that does the opposite is sent back', async () => {
  const { breed } = await import('../core/inspect.js'), { BadUniverse } = await import('../core/util.js'), A = (name, kind, normal, highest, good) => ({ name, kind, look: 'flag', unit: '%', normal, start: normal, highest, good, speed: 'medium' }), arrow = (from, to, effect, strength = 'medium') => ({ from, to, effect, strength, tips_at: null });
  const rome = { plan: 'system', title: 'Rome', metaphor: 'x', time_unit: 'years', time_length: 100, amounts: [A('Stability', 'settles', 80, 100, 'high'), A('Threats', 'drains', 20, 80, 'low'), A('Army', 'settles', 80, 100, 'high'), A('Corruption', 'drains', 15, 60, 'low')], happens: { amount: 'Threats', goes: 'up' }, arrows: [arrow('Threats', 'Stability', 'opposite'), arrow('Stability', 'Army', 'same'), arrow('Army', 'Threats', 'opposite'), arrow('Corruption', 'Stability', 'opposite'), arrow('Recruiting', 'Army', 'same'), arrow('Honesty', 'Corruption', 'opposite')], sliders: [{ name: 'Recruiting', unit: '%', min: 0, start: 50, max: 100 }, { name: 'Honesty', unit: '%', min: 0, start: 50, max: 100 }], shocks: [{ name: 'Invasion', at_percent: 30, amount: 'Threats', then: 'jumps', by_percent: 40 }], leaves_out: [] };
  const got = breed(rome), run = build(got.design).run(); assert.ok(got.bred.happens > 0.2); assert.ok(run.entities.threats.at(-1) > 20); assert.ok(run.entities.stability.at(-1) < 80);
  const stuck = { ...rome, amounts: [A('Stability', 'settles', 50, 100, 'high'), { ...A('Trade', 'grows', 20, 100, 'high') }, A('Army', 'settles', 50, 100, 'high')], happens: { amount: 'Stability', goes: 'down' }, sliders: [{ name: 'Recruiting', unit: '%', min: 0, start: 50, max: 100 }], arrows: [arrow('Trade', 'Stability', 'same', 'strong'), arrow('Trade', 'Army', 'same'), arrow('Recruiting', 'Army', 'same')], shocks: [] };
  assert.throws(() => breed(stuck), e => e instanceof BadUniverse && /"Stability" goes down/.test(e.message) && /pushes it up: "Trade"/.test(e.message) && /pushes it down: nothing/.test(e.message)); assert.throws(() => breed(stuck, { last: true }), BadUniverse);
});
test('a part that only checks can be left out, and more workers means more hands', async () => {
  const { write } = await import('../core/plan.js'), { agents } = await import('./plans.js'), plan = structuredClone(agents), last = plan.parts.at(-1); plan.parts[2] = { ...plan.parts[2], needed: true }; const was = plan.parts[2].name; const named = JSON.parse(JSON.stringify(plan).replaceAll(was, 'Quality check')); named.parts[2].needed = true;
  const u = build(write(named).design), check = u.spec.entities.find(e => e.name === 'Quality check'); assert.equal(check.vital, false); const without = u.run({ off: [check.id] }).end.done; assert.ok(without > 0 && without < u.run().end.done);
  const more = structuredClone(agents); more.sliders = [{ name: 'Number of agents', unit: 'agents', min: 1, start: 4, max: 10, part: more.parts[2].name, does: 'more_comes_in' }]; const d = write(more).design; assert.doesNotMatch(String(d.arrive), /number_of_agents/); assert.ok(d.entities.some(e => /number_of_agents/.test(e.power)), 'it speeds that part up'); assert.ok(last);
});

test('units that make no sense are left out', async () => {
  const { write } = await import('../core/plan.js'), p = structuredClone(maps.wolves); for (const a of p.amounts) a.unit = 'people'; const d = write(p).design, u = n => d.entities.find(e => n.test(e.name)).unit;
  assert.equal(u(/wolves/i), ''); const s = structuredClone(maps.silk); s.unit = 'time steps'; assert.equal(write(s).design.unit, '');
});
