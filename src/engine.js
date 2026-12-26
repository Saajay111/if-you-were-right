// The shared engine. It knows nothing about physics, biology or language.
// A "world" gives it hidden rules (laws), tests to run, and a mission. See docs/ADDING_A_WORLD.md.

/** Seeded random numbers, so the same planet code always makes the same planet. */
export function rng(seed) {
  let h = 2166136261;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const next = () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.pick = list => list[Math.floor(next() * list.length)];
  return next;
}

/** Some parts can't matter given the others. `world.tidy` turns laws that always behave the same into one law. */
const tidy = (world, law) => (world.tidy ? world.tidy(law) : law);

/** Every possible law: one choice for each part, without doubles. */
export function allLaws(world) {
  const every = world.parts.reduce((laws, p) => laws.flatMap(l => p.options.map(o => ({ ...l, [p.id]: o.id }))), [{}]);
  return [...new Map(every.map(l => tidy(world, l)).map(l => [JSON.stringify(l), l])).values()];
}

/** Start one world on one planet. Same code + same world = same hidden law. */
export function startWorld(world, code) {
  const r = rng(`${code}/${world.id}`);
  const setup = world.setup(r);
  const law = r.pick(allLaws(world).filter(l => world.interesting(l)));
  return { world, code, setup, law, tests: [], surviving: allLaws(world), hints: 0, result: null };
}

/** Would this law have produced what we saw? */
export const explains = (game, law, t) => game.world.same(game.world.run(law, t.input, game.setup), t.outcome);

/** Run one experiment. Returns the test, including how many laws it ruled out. */
export function runTest(game, input) {
  if (game.result) throw new Error('This world is finished');
  if (game.tests.length >= game.world.budget) throw new Error('No tests left');
  const problem = game.world.checkInput(input, game.setup);
  if (problem) throw new Error(problem);
  const test = { input, outcome: game.world.run(game.law, input, game.setup) };
  const before = game.surviving.length;
  game.surviving = game.surviving.filter(l => explains(game, l, test));
  test.ruledOut = before - game.surviving.length;
  test.fair = isFairTest(game, input);
  game.tests.push(test);
  return test;
}

/** A fair test changes exactly one thing compared with an earlier test. The first test has nothing to compare with. */
function isFairTest(game, input) {
  if (!game.tests.length) return null;
  return game.tests.some(t => game.world.controls.filter(c => JSON.stringify(t.input[c]) !== JSON.stringify(input[c])).length === 1);
}

/** Which parts of the law has the evidence settled? Safe to use for hints: it never says what the answer is. */
export function openParts(game) {
  return game.world.parts.filter(p => new Set(game.surviving.map(l => l[p.id])).size > 1);
}

/** Tests the player's own theory cannot explain. */
export const contradictions = (game, theory) => game.tests.filter(t => !explains(game, theory, t));

/** A question about the least settled part, without the answer. */
export function hint(game) {
  const open = openParts(game);
  if (!open.length) return null;
  game.hints++;
  const spread = p => new Set(game.surviving.map(l => l[p.id])).size;
  return open.sort((a, b) => spread(b) - spread(a))[0].hint;
}

/** The mission appears only after the theory is locked, so it can't be practised. */
export const getMission = game => game.world.mission(game.law, game.setup, game.tests, rng(`${game.code}/${game.world.id}/mission`));

/**
 * One shot. `confidence` is the player's own estimate from 0 to 1.
 * `support` = the share of still-possible laws under which this same action would have worked.
 */
export function takeShot(game, { theory, action, mission, confidence }) {
  if (game.result) throw new Error('This world is finished');
  theory = tidy(game.world, theory);
  const works = law => game.world.succeeds(law, action, mission, game.setup);
  const success = works(game.law);
  const support = game.surviving.filter(works).length / game.surviving.length;
  const wrongTests = contradictions(game, theory).length;
  const verdict = success ? (support >= 0.95 ? 'knew' : 'lucky') : wrongTests ? 'ignored-evidence' : 'not-settled';
  const open = new Set(openParts(game).map(p => p.id));
  const parts = game.world.parts.map(p => ({
    id: p.id, theory: theory[p.id], truth: game.law[p.id], right: theory[p.id] === game.law[p.id], settled: !open.has(p.id),
  }));
  game.result = { success, support, verdict, parts, confidence, thinking: thinking(game, support, confidence) };
  return game.result;
}

/** How the player worked, each 0 to 1. The first test has nothing to compare with, so it isn't judged as fair or unfair. */
function thinking(game, support, confidence) {
  const n = game.tests.length, share = f => game.tests.filter(f).length / n;
  return {
    fairTests: n > 1 ? game.tests.filter(t => t.fair).length / (n - 1) : 0,
    usefulTests: n ? share(t => t.ruledOut > 0) : 0,
    patience: 1 - openParts(game).length / game.world.parts.length,
    judgement: 1 - Math.abs(confidence - support),
  };
}
