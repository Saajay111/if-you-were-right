// The engines and the inspector, with no AI involved.
import test from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../core/formula.js';
import { build, ENGINES } from '../core/universe.js';
import { checkGoal, compare, inspect, settle } from '../core/inspect.js';
import { BadUniverse, nice, unit, withUnit, words } from '../core/util.js';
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
test('sliders can\'t be pushed out of range, and runs repeat exactly', () => { const u = build(lake); assert.equal(u.run({ values: { boats: 1e9 } }).values.boats, 50); assert.equal(u.run({ values: { boats: 'lots' } }).values.boats, 10); assert.deepEqual(u.run(), u.run()); assert.equal(Object.keys(ENGINES).length, 5); });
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
