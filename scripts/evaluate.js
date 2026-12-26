// Simulated players, not people. Run: npm run evaluate
import worlds from '../src/worlds/index.js';
import { rng, startWorld, runTest, getMission, takeShot } from '../src/engine.js';
const PLANETS = 100;
const groups = (g, input, sample) => { const seen = [], n = []; for (const l of sample) { const out = g.world.run(l, input, g.setup); let k = seen.findIndex(s => g.world.same(s, out)); if (k < 0) { k = seen.push(out) - 1; n[k] = 0; } n[k]++; } return n; };
const players = {
  // Picks the test expected to rule out most, and stops when only one law is left.
  careful(g, r) { while (g.tests.length < g.world.budget && g.surviving.length > 1) {
    const sample = g.surviving.length > 60 ? Array.from({ length: 60 }, () => r.pick(g.surviving)) : g.surviving; let best, bs = Infinity;
    for (let k = 0; k < 25; k++) { const i = g.world.randomInput(r, g.tests), s = groups(g, i, sample).reduce((a, x) => a + x * x, 0); if (s < bs) { bs = s; best = i; } }
    runTest(g, best); } },
  random(g, r) { for (let k = 0; k < 4; k++) runTest(g, g.world.randomInput(r, g.tests)); },
  rushed(g, r) { runTest(g, g.world.randomInput(r, g.tests)); },
};
for (const w of worlds) for (const [name, go] of Object.entries(players)) {
  let tests = 0, ok = 0; const v = {};
  for (let p = 0; p < PLANETS; p++) {
    const g = startWorld(w, 'E' + p), r = rng(`${name}${p}`); go(g, r);
    const theory = r.pick(g.surviving), mission = getMission(g), res = takeShot(g, { theory, action: w.plan(theory, mission, g.setup), mission, confidence: 0.8 });
    tests += g.tests.length; ok += res.success; v[res.verdict] = (v[res.verdict] || 0) + 1;
  }
  console.log(`${w.id.padEnd(9)} ${name.padEnd(8)} avg tests ${(tests / PLANETS).toFixed(1)} | mission done ${ok}% |`, JSON.stringify(v));
}
