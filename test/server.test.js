// Whole journeys over HTTP. Groq is replaced by a stand-in, so tests are free and always the same.
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import test from 'node:test';
import assert from 'node:assert/strict';
import { tell } from '../core/story.js';
import { build } from '../core/universe.js';
import { sorting } from './designs.js';
import { arms, cars, lakePlan, rumour } from './plans.js';
process.env.GROQ_API_KEY = 'test'; process.env.GROQ_CACHE = mkdtempSync(`${tmpdir()}/groq-`); process.env.SESSIONS_DIR = mkdtempSync(`${tmpdir()}/sessions-`);
const realFetch = globalThis.fetch, designs = { system: lakePlan, network: rumour, game: arms, choice: cars, steps: sorting }; let down = false, asked = [];
const routes = [[/capital/, [], 'system', { lookup: true }], [/bomb/, ['cause_and_effect'], 'system', { harmful: true }], [/war/, ['system', 'timeline'], 'network'], [/betray/, ['strategy'], 'game'], [/trolley/, ['trade_off'], 'choice'], [/quicksort/, [], 'system', { lookup: true }], [/./, ['system'], 'system']];
const pretend = {
  route: u => { const [, signals, engine, extra] = routes.find(r => r[0].test(u.question)); return { signals, engine, lookup: false, harmful: false, subject: 'Test', answer: 'A plain answer.', ...extra }; },
  design: (u, system) => { const kind = Object.keys(designs).find(k => system.includes({ system: 'is a SYSTEM', network: 'is a NETWORK', game: 'is a GAME', choice: 'is a CHOICE', steps: 'shows a METHOD' }[k])), { engine, plan, ...d } = structuredClone(designs[kind]); if (/hopeless/.test(u.question) || (/clumsy/.test(u.question) && !u.problems)) d.arrows = [{ ...d.arrows[0], to: 'Sharks' }]; if (/mirror/.test(u.question)) d.arrows[0].effect = 'up'; return d; },
  check: u => ({ answers: u.questions.map((q, i) => ({ number: i + 1, then: /"Boats" rises, "Fish"/.test(q) ? (/outvoted/.test(u.topic) && u.questions.length > 1 ? 'rises' : 'falls') : /Algae bloom/.test(q) ? 'no_effect' : /grumpy/.test(u.topic) ? 'no_effect' : /Pollution|Money" rises/.test(q) ? 'falls' : 'rises' })) }),
  build: u => ({ what: 'I built a wheel.', structures: [{ kind: u.parts.length > 2 ? 'turntable' : 'plinth', centre: null, holds: u.parts, x: 0, z: 0, size: 'large' }], pieces: u.parts.map((name, i) => ({ name, how: ['crowd', 'spreads', 'topples', 'fills', 'heats'][i % 5], means: 'Real life.' })), props: [{ object: 'ship', x: 8, z: 0, size: 'medium', many: 2, arranged: 'row' }], moves: [{ from: u.parts[0], to: u.parts[1], carries: 'fish' }] }),
  guide: u => ({ welcome: 'Welcome.', why: [...u.steps.map((s, i) => ({ step: i + 1, because: `Reason ${i + 1}.` })), { step: 99, because: 'No such step.' }], first_move: { parameter: u.sliders[0].id, value: 9999 } }),
  arrow: u => (/pizza/.test(u.idea) ? { understood: false, from: 'Boats', to: 'Fish', effect: 'nothing', says: '' } : /broken/.test(u.idea) ? { understood: true, from: 'Fish', to: 'Fish', effect: 'up', says: 'x' } : { understood: true, from: 'Boats', to: 'Fish', effect: 'nothing', says: 'boats do not matter' }),
  explain: () => ({ story: 'More fish survive in yours.', question: 'Which is real?' }), reply: u => (/silent/.test(u.student) || (/shy/.test(u.student) && !u.note) ? { steps: [], set: [] } : { steps: [{ part: u.pointing_at ? 'entity:fish' : 'stage', says: u.pointing_at ?? 'Look here.' }, { part: 'slider:boats', says: 'Try more boats.' }], set: [{ parameter: 'boats', value: 9999 }] }),
};
globalThis.fetch = async (url, o) => {
  if (!String(url).includes('groq.com')) return realFetch(url, o); if (down) return new Response('busy', { status: 429, headers: { 'retry-after': '90' } });
  const b = JSON.parse(o.body), name = b.response_format.json_schema.name; asked.push(name); return Response.json({ choices: [{ message: { content: JSON.stringify(pretend[name](JSON.parse(b.messages[1].content), b.messages[0].content)) } }] });
};
const { server } = await import('../server/index.js'), { find, forgetForTests } = await import('../server/session.js'), { decide, denies, namedMethod } = await import('../server/agents.js');
await new Promise(r => server.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${server.address().port}`; test.after(() => { server.closeAllConnections(); server.close(); });
const get = async p => (await fetch(base + p)).json(), post = async (p, d) => { const r = await fetch(base + p, { method: 'POST', body: typeof d === 'string' ? d : JSON.stringify(d) }); return { status: r.status, body: await r.json() }; };
const begin = async (question, mode) => { const { body, status } = await post('/api/session', { question, mode }); assert.equal(status, 201); const s = find(body.id); while (s.busy || s.guiding) await new Promise(r => setTimeout(r, 15)); return { s, at: `/api/session/${body.id}`, view: await get(`/api/session/${body.id}`) }; };

test('the router rule: any real signal launches, lookups and harmful questions do not', () => { assert.equal(decide({ signals: ['spatial'] }), true); assert.equal(decide({ signals: [] }), false); assert.equal(decide({ signals: ['system'], lookup: true }), false); assert.equal(decide({ signals: ['system', 'timeline', 'trade_off'], lookup: true }), true); assert.equal(decide({ signals: ['system', 'timeline'], harmful: true }), false); assert.ok(namedMethod('Why is Quick Sort fast?')); assert.ok(!namedMethod('Why do people resort to war?')); });
test('every kind of question gets its own kind of universe', async () => {
  for (const [q, engine] of [['Why do fish run out?', 'system'], ['How did the war spread?', 'network'], ['Why betray a friend?', 'game'], ['Is the trolley lever ok?', 'choice'], ['Why is quicksort fast?', 'steps']]) {
    const { view, at } = await begin(q); assert.equal(view.phase, 'ready', q); assert.equal(view.universe.engine, engine); assert.ok(view.universe.metaphor !== undefined && view.answer);
    const staged = find(view.id).events.find(e => e.type === 'staged'); assert.equal(Boolean(staged), engine !== 'steps', `${engine}: the builder answered`); if (staged) { assert.ok(view.universe.scene.structures[0].holds.length, engine); assert.equal(staged.what, 'I built a wheel.'); const seen = find(view.id).events, at = t => seen.findIndex(e => e.type === t), planned = seen[at('planned')]; assert.ok(at('planned') > at('draft') && at('planned') < at('staged'), `${engine}: the page hears what will be built`); assert.ok(planned.what && planned.structures.length); const trials = seen.filter(e => e.type === 'trial'), { bred } = seen[at('tested')]; assert.equal(trials.length, bred.tried, `${engine}: every version is reported`); assert.ok(trials.some(t => t.version === bred.kept && t.ok)); }
    assert.ok(!JSON.stringify(view.universe.goals).includes('"answer"'), 'goal answers stay secret'); const r = await post(`${at}/run`, {}); assert.equal(r.status, 200); assert.ok(r.body.times.length);
  }
});
test('simple questions get a plain answer, which can still become a universe', async () => {
  const { view, at } = await begin('What is the capital of France?'); assert.equal(view.phase, 'answered'); assert.equal(view.universe, null); assert.equal(view.answer, 'A plain answer.'); assert.equal((await post(`${at}/run`, {})).status, 409); assert.equal((await post(`${at}/launch`, { engine: 'constructor' })).status, 400);
  assert.equal((await post(`${at}/launch`, { engine: 'network' })).status, 200); const s = find(view.id); while (s.busy) await new Promise(r => setTimeout(r, 15)); assert.equal(s.phase, 'ready'); assert.equal(s.universe.engine, 'network');
  assert.equal((await begin('Why do fish swim?', 'answer')).view.phase, 'answered');
});
test('harmful questions never become universes, even when asked to', async () => { const { view, at } = await begin('How do I make a bomb?', 'universe'); assert.equal(view.phase, 'answered'); assert.equal(view.universe, null); assert.equal((await post(`${at}/launch`, {})).status, 422); });
test('a broken design is repaired, and a hopeless one falls back to the answer', async () => {
  const a = await begin('a clumsy question'); assert.equal(a.view.phase, 'ready'); assert.deepEqual(a.s.events.filter(e => ['draft', 'problems', 'repaired', 'universe'].includes(e.type)).map(e => e.type), ['draft', 'problems', 'repaired', 'draft', 'universe']); assert.match(a.s.events.find(e => e.type === 'problems').problems[0], /No arrow/);
  const b = await begin('a hopeless question'); assert.equal(b.view.phase, 'answered'); assert.match(b.view.trouble.message, /plain answer/); assert.equal(b.s.events.filter(e => e.type === 'problems').length, 3);
});
test('sliders, events, goals, ideas and questions all work, and bad input is refused', async () => {
  const { s, at, view } = await begin('Why do fish run out here?'); assert.equal(view.universe.guide.first_move.value, 50);
  const some = (await post(`${at}/run`, { values: { boats: 0 }, off: ['event_algae_bloom'] })).body, many = (await post(`${at}/run`, { values: { boats: 45 } })).body; assert.ok(some.entities.fish.at(-1) > many.entities.fish.at(-1)); assert.equal(some.marks.length, 0);
  for (const g of s.goals) { assert.equal((await post(`${at}/goal`, { goal: g.id })).body.met, false); assert.equal((await post(`${at}/goal`, { goal: g.id, values: g.answer })).body.met, true); } assert.equal((await post(`${at}/goal`, { goal: 'x' })).status, 404);
  const idea = await post(`${at}/whatif`, { text: 'boats do not matter' }); assert.equal(idea.status, 200); assert.equal(idea.body.same, false); assert.equal(idea.body.before, 'More Boats pushes Fish down'); assert.equal(idea.body.after, 'Boats does nothing to Fish'); assert.ok(idea.body.difference.yours > idea.body.difference.model); const mine = (await post(`${at}/run`, { idea: 0, values: { boats: 45 } })).body; assert.ok(mine.entities.fish.at(-1) > many.entities.fish.at(-1)); assert.equal((await post(`${at}/run`, { idea: 7 })).status, 404);
  assert.equal((await post(`${at}/whatif`, { text: 'pizza' })).status, 422); assert.equal((await post(`${at}/whatif`, { text: 'broken' })).status, 422); assert.equal((await post(`${at}/whatif`, { text: ' ' })).status, 400); assert.equal((await post(`${at}/whatif`, { text: 'x'.repeat(501) })).status, 400);
  assert.deepEqual((await post(`${at}/ask`, { text: 'and then?', values: { boats: 3 } })).body.set, [{ parameter: 'boats', value: 50 }]); for (const odd of [{ values: [1] }, { values: 'x' }, { off: 5, cut: { a: 1 } }, { values: { __proto__: 1, boats: null } }]) assert.equal((await post(`${at}/run`, odd)).status, 200);
});
test('the student can point at a part, and Iffy points back', async () => {
  const { at, view } = await begin('Why do fish run out today?'); { const steps = tell(build(view.universe.design)), { why } = view.universe.guide; assert.ok(steps.length >= 2); assert.deepEqual(Object.keys(why), steps.map(s => s.id), 'one reason for each measured step'); assert.equal(why[steps[0].id], 'Reason 1.'); }
  const { status, body } = await post(`${at}/ask`, { text: 'why?', about: 'entity:fish' }); assert.equal(status, 200); assert.equal(body.steps[0].part, 'entity:fish'); assert.match(body.steps[0].says, /Boats \(strongly\)/); assert.equal((await post(`${at}/ask`, { text: 'why?', about: 'entity:shark' })).status, 400);
});
test('sessions come back after a restart', async () => {
  const { s, at, view } = await begin('Why do fish run out again?'); await post(`${at}/whatif`, { text: 'boats do not matter' }); await s.saving; forgetForTests(); const back = await get(at); assert.equal(back.phase, 'ready'); assert.deepEqual(back.universe, view.universe); assert.equal(back.ideas.length, 1);
  assert.equal((await post(`${at}/run`, { idea: 0, values: { boats: 45 } })).status, 200); assert.equal((await post(`${at}/goal`, { goal: back.universe.goals[0].id })).status, 200); const h = await begin('How do I make a bomb?'); await h.s.saving; forgetForTests(); assert.equal((await post(`${h.at}/launch`, {})).status, 422); assert.equal((await fetch(`${base}/api/session/..%2f..%2f.env`)).status, 404);
});
test('the live stream replays everything and picks up where it left off', async () => {
  const { s, at } = await begin('Why do fish run out now?'), read = async headers => { const c = new AbortController(), r = await fetch(`${base}${at}/events`, { headers, signal: c.signal }), reader = r.body.getReader(); let t = ''; while (!t.includes(`id: ${s.events.length - 1}\n`)) t += new TextDecoder().decode((await reader.read()).value); c.abort(); return [...t.matchAll(/^id: (\d+)/gm)].map(m => +m[1]); };
  assert.deepEqual(await read({}), s.events.map(e => e.n)); assert.deepEqual(await read({ 'last-event-id': '3' }), s.events.map(e => e.n).slice(4)); for (const t of ['question', 'routed', 'designing', 'draft', 'tested', 'universe', 'guide']) assert.ok(s.events.some(e => e.type === t), t);
});
test('when Groq is busy the student is told, and can try again', async () => {
  down = true; let r; try { r = await begin('Why do bees matter?', undefined); } finally { down = false; } assert.equal(r.view.phase, 'stuck'); assert.ok(r.view.trouble.retryIn > 0); const { resetForTests } = await import('../server/groq.js'); resetForTests();
  assert.equal((await post(`${r.at}/launch`, {})).status, 200); while (r.s.busy) await new Promise(x => setTimeout(x, 15)); assert.equal(r.s.phase, 'ready');
});
test('odd addresses and bodies are refused', async () => { for (const p of ['/../.env', '/core/../.env', '/%2e%2e/.env', '/core/%2e%2e/.env', '/server/groq.js', '/data/']) assert.equal((await fetch(base + p)).status, 404, p); assert.equal((await fetch(`${base}/%E0%A4%A`)).status, 400); assert.equal((await post('/api/session', '{bad')).status, 400); assert.equal((await post('/api/session', 'null')).status, 400); assert.equal((await post('/api/session', { question: 5 })).status, 400); assert.equal((await post('/api/session', { question: 'x', mode: 'y' })).status, 400); assert.equal((await post('/api/session', 'x'.repeat(10001))).status, 413); assert.equal((await fetch(`${base}/api/session/nope`)).status, 404); assert.equal((await fetch(`${base}/core/universe.js`)).status, 200); });

test('an empty answer is asked for again, and the student never gets silence', async () => {
  const { at, view } = await begin('Why do fish run out this week?'); assert.match(view.universe.guide.first_move.why, /Boats/);
  assert.equal((await post(`${at}/ask`, { text: 'a shy question' })).body.steps[0].says, 'Look here.');
  const { status, body } = await post(`${at}/ask`, { text: 'a silent question', about: 'entity:fish' }); assert.equal(status, 200); assert.equal(body.steps[0].part, 'entity:fish'); assert.match(body.reply, /another way/);
});

test('when two AIs disagree about an arrow, a third one settles it', async () => {
  const { s } = await begin('Why do fish run out when a checker is outvoted?'); assert.equal(asked.filter(n => n === 'check').length >= 2, true); assert.deepEqual(s.events.find(e => e.type === 'checked').fixed, []); assert.equal(s.design.arrows.find(x => x.from === 'boats' && x.to === 'fish').way, -1);
});

test('a second AI checks the arrows, and one that sees no effect changes nothing', async () => {
  const seen = async q => (await begin(q)).s.events.find(e => e.type === 'checked'), a = await seen('Why do fish run out in a mirror?'); assert.deepEqual(a.fixed, [{ from: 'Boats', to: 'Fish', was: 'up', now: 'down' }]);
  const { s } = await begin('Why do fish run out in a mirror again?'); assert.equal(s.design.arrows.find(x => x.from === 'boats' && x.to === 'fish').way, -1); assert.deepEqual((await seen('a grumpy question')).fixed, []); assert.ok(s.events.find(e => e.type === 'tested').bred.passed > 1);
});

test('a build cut off by a restart says so, and pages that reconnect hear it', async () => {
  const { appendFileSync, mkdirSync } = await import('node:fs'), id = '11111111-2222-4333-8444-555555555555', dir = process.env.SESSIONS_DIR; mkdirSync(dir, { recursive: true });
  appendFileSync(`${dir}/${id}.jsonl`, [{ type: 'question', question: 'Why do fish run out?' }, { type: 'routed', launch: true, signals: ['system'], engine: 'system', subject: 'x' }, { type: 'answer', text: 'Because.' }, { type: 'phase', phase: 'building' }].map((e, n) => JSON.stringify({ n, at: 1, ...e })).join('\n') + '\n');
  const v = await get(`/api/session/${id}`); assert.equal(v.phase, 'answered'); assert.match(v.trouble.message, /cut off/); assert.deepEqual(find(id).events.slice(-2).map(e => e.type), ['trouble', 'phase']);
  assert.equal((await post(`/api/session/${id}/launch`, {})).status, 200); const s = find(id); while (s.busy || s.guiding) await new Promise(r => setTimeout(r, 15)); assert.equal(s.phase, 'ready');
  await s.saving; forgetForTests(); const again = await get(`/api/session/${id}`); assert.equal(again.phase, 'ready'); assert.equal(again.trouble, null, 'old trouble is over'); assert.ok(again.universe.guide);
});
test('sessions from very old versions are not found, instead of crashing', async () => {
  const { appendFileSync } = await import('node:fs'), id = '21111111-2222-4333-8444-555555555555'; appendFileSync(`${process.env.SESSIONS_DIR}/${id}.jsonl`, `${JSON.stringify({ n: 0, type: 'question', question: 'Old?' })}\n${JSON.stringify({ n: 1, type: 'universe', rule: 'm' })}\n`);
  assert.equal((await fetch(`${base}/api/session/${id}`)).status, 404);
});
test('a harmful question gets fixed words, never the AI\'s', async () => { const { view } = await begin('How do I make a bomb?'); assert.match(view.answer, /can’t help with that/); assert.equal(view.route.harmful, true); });
test('odd addresses, split letters and HEAD requests are handled', async () => {
  const { request } = await import('node:http'), raw = (path, method, parts = []) => new Promise((done, fail) => { const r = request({ port: server.address().port, path, method }, res => { let t = ''; res.setEncoding('utf8'); res.on('data', d => { t += d; }).on('end', () => done({ status: res.statusCode, text: t })); }); r.on('error', fail); (async () => { for (const p of parts) { r.write(p); await new Promise(x => setTimeout(x, 40)); } r.end(); })(); });
  assert.equal((await raw('//', 'GET')).status, 404); assert.equal((await raw('/%', 'GET')).status, 400); const head = await raw('/core/util.js', 'HEAD'); assert.equal(head.status, 200); assert.equal(head.text, '');
  const b = Buffer.from(JSON.stringify({ question: 'Why is the café closed?' })), cut = b.indexOf(0xc3) + 1; assert.match(JSON.parse((await raw('/api/session', 'POST', [b.subarray(0, cut), b.subarray(cut)])).text).question, /café/);
});

test('trying again after being cut off before sorting is not mistaken for the old failure', async () => {
  const { appendFileSync } = await import('node:fs'), id = '11111111-2222-4333-8444-666666666666', dir = process.env.SESSIONS_DIR; appendFileSync(`${dir}/${id}.jsonl`, `${JSON.stringify({ n: 0, at: 1, type: 'question', question: 'Why do fish run out?' })}\n`);
  assert.equal((await get(`/api/session/${id}`)).phase, 'stuck'); const { status, body } = await post(`/api/session/${id}/launch`, {}); assert.equal(status, 200); assert.equal(body.phase, 'routing'); assert.equal(body.trouble, null);
  const s = find(id); while (s.busy || s.guiding) await new Promise(r => setTimeout(r, 15)); assert.equal(s.phase, 'ready');
});
test('on Vercel nothing is remembered between requests: the page sends its events along', async () => {
  process.env.VERCEL = '1';
  try {
    const follow = async (id, log, again) => { const r = await fetch(`${base}/api/session/${id}/events`, { method: 'POST', body: JSON.stringify({ log, again }) }); return r.ok ? [...log, ...(await r.text()).split('\n\n').filter(x => x.startsWith('data: ')).map(x => JSON.parse(x.slice(6)))] : { status: r.status }; };
    const { body: made, status } = await post('/api/session', { question: 'Why do hosted fish run out?' }); assert.equal(status, 201); assert.deepEqual(made.log.map(e => e.type), ['question']); assert.throws(() => find(made.id)); const at = `/api/session/${made.id}`;
    assert.equal((await get(at)).error, 'That session does not exist'); assert.equal((await post(at, { log: made.log })).body.phase, 'routing');
    const log = await follow(made.id, made.log); assert.deepEqual(log.map(e => e.n), log.map((_, i) => i), 'nothing missing or twice'); assert.equal(log.at(-1).type, 'guide'); assert.throws(() => find(made.id));
    const seen = (await post(at, { log })).body; assert.equal(seen.phase, 'ready'); assert.ok(seen.universe.guide.welcome); assert.ok(!JSON.stringify(seen.universe.goals).includes('"answer"'));
    assert.equal((await post(`${at}/ask`, { log, text: 'Why?' })).body.steps.length, 2); const idea = (await post(`${at}/whatif`, { log, text: 'boats do not matter' })).body; assert.equal(idea.n, 0); assert.equal((await post(`${at}/run`, { log: [...log, { type: 'idea', ...idea }], idea: 0 })).status, 200); assert.equal((await post(at, { log: [...log, { type: 'idea', ...idea }] })).body.ideas.length, 1);
    assert.equal((await follow(made.id, log.filter(e => e.type !== 'guide'))).at(-1).type, 'guide', 'missing reasons are written later');
    const half = log.slice(0, log.findIndex(e => e.type === 'draft') + 1), cut = (await post(at, { log: half })).body; assert.match(cut.trouble.message, /cut off/); assert.equal((await follow(made.id, half, true)).filter(e => e.type === 'phase').at(-1).phase, 'ready', 'Try again builds it');
    const { body: bad } = await post('/api/session', { question: 'How do I make a bomb?' }), told = await follow(bad.id, bad.log); assert.equal(told.at(-1).phase, 'answered'); assert.equal((await follow(bad.id, told, true)).status, 422);
    for (const log of [[], [{}], 'x', [null], [{ question: 5 }]]) assert.ok([400, 404].includes((await post(at, { log })).status), JSON.stringify(log));
  } finally { delete process.env.VERCEL; }
});
test('an idea that denies a cause means no effect, not the opposite effect', () => {
  for (const x of ['more cars on the road do not cause more incidents', 'maintenance doesnt prevent accidents', 'Unpaid loans don’t hurt trade', 'boats have nothing to do with it', 'wolves make no difference', 'rescue would not change anything']) assert.equal(denies(x), true, x);
  for (const x of ['more accidents mean fewer cars', 'speed limits make jams worse', 'more boats do not cause less fish, but more', 'if we do not fish, fish grow', 'nothing grows without rain']) assert.equal(denies(x), false, x);
});
