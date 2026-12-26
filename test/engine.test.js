import test from 'node:test';
import assert from 'node:assert/strict';
import worlds from '../src/worlds/index.js';
import { rng, allLaws, startWorld, runTest, openParts, contradictions, getMission, takeShot, hint } from '../src/engine.js';

const play = (w, code, n) => { const g = startWorld(w, code), r = rng(code + 'p'); for (let i = 0; i < n; i++) runTest(g, w.randomInput(r, g.tests)); return g; };

for (const w of worlds) {
  test(`${w.id}: the same planet code gives the same planet`, () => assert.deepEqual(startWorld(w, 'A').law, startWorld(w, 'A').law));

  test(`${w.id}: the true law always survives, and the true action always works`, () => {
    for (let k = 0; k < 40; k++) {
      const g = play(w, 'T' + k, 3 + (k % 3));
      assert.ok(g.surviving.some(l => JSON.stringify(l) === JSON.stringify(g.law)));
      assert.equal(contradictions(g, g.law).length, 0);
      const mission = getMission(g), action = w.plan(g.law, mission, g.setup);
      assert.ok(w.succeeds(g.law, action, mission, g.setup), `planet T${k} has no solution`);
    }
  });

  test(`${w.id}: no tests means nothing is settled, and success is luck`, () => {
    const g = startWorld(w, 'luck'); assert.equal(openParts(g).length, w.parts.length); assert.ok(hint(g));
    const mission = getMission(g), res = takeShot(g, { theory: g.law, action: w.plan(g.law, mission, g.setup), mission, confidence: 0.9 });
    assert.equal(res.verdict, 'lucky'); assert.ok(res.support < 0.95);
  });

  test(`${w.id}: the test budget is enforced`, () => { const g = play(w, 'b', w.budget); assert.throws(() => runTest(g, w.randomInput(rng('x'), g.tests)), /No tests left/); });

  test(`${w.id}: every pair of laws can be told apart`, () => {
    const laws = allLaws(w), setup = w.setup(rng('d')), r = rng('e'), groups = new Map(laws.map(l => [l, '']));
    // Give each law a running signature; laws that never differ on many tests would share one.
    const tests = []; for (let i = 0; i < 120; i++) tests.push({ input: w.randomInput(r, tests) });
    for (const t of tests) { const seen = []; for (const l of laws) { const out = w.run(l, t.input, setup); let k = seen.findIndex(s => w.same(s, out)); if (k < 0) k = seen.push(out) - 1; groups.set(l, groups.get(l) + ',' + k); } }
    assert.equal(new Set(groups.values()).size, laws.length);
  });
}

test('language: a worked example', () => {
  const w = worlds[2], setup = { words: { bird: 'B', eats: 'E', fruit: 'F', red: 'R' }, small: { many: 'm', past: 'p', not: 'n' } };
  const i = { subject: 'bird', verb: 'eats', object: 'fruit', many: true, red: true, past: true, not: true };
  assert.equal(w.run({ order: 'SOV', many: 'after', red: 'before', past: 'end', not: 'verb' }, i, setup).join(' '), 'B m R F n E p');
});
test('biology: a hybrid cross gives 9:3:3:1', () => {
  const w = worlds[1], law = { colour: 'red', horns: 'horned', link: 'separate', glow: 'never' }, f1 = 'red-horned x blue-smooth @cold';
  assert.deepEqual(w.run(law, { mother: f1, father: f1, nest: 'cold' }), { 'red horned plain': 9, 'red smooth plain': 3, 'blue horned plain': 3, 'blue smooth plain': 1 });
});
