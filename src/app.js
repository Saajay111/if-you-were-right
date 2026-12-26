import worlds from './worlds/index.js';
import { startWorld, runTest, explains, hint, getMission, takeShot, openParts, allLaws } from './engine.js';
import physics from './ui/physics.js';
import biology from './ui/biology.js';
import language from './ui/language.js';

const ui = { physics, biology, language }, app = document.getElementById('app');
const PLACES = { physics: ['The Drift', 'Work out how things move here, then hit a planet with one launch.'], biology: ['The Hatchery', 'Work out how creatures pass on traits, then breed what the village needs.'], language: ['The Murmur', 'Work out how they build a sentence, then say something new.'] };
const VERDICT = {
  knew: ['You knew', 'It worked, and your tests had already ruled out the explanations where it wouldn’t.'],
  lucky: ['Right, but lucky', 'It worked, but your evidence hadn’t settled it yet.'],
  'ignored-evidence': ['Your notes disagreed', 'It didn’t work. At least one of your own tests already didn’t fit your theory.'],
  'not-settled': ['Not settled yet', 'It didn’t work. Your theory fit your notes, but so did other explanations.'],
};
const THINK = { fairTests: 'Changed one thing at a time', usefulTests: 'Ran tests that ruled something out', patience: 'Settled the law before the shot', judgement: 'Knew how sure to be' };
const newCode = () => Array.from({ length: 5 }, () => 'BCDFGHJKLMNPQRSTVWXZ'[Math.floor(Math.random() * 20)]).join('');
const save = () => { try { localStorage.setItem('strange-worlds', JSON.stringify({ code: S.code, saved: Object.fromEntries(Object.entries(S.play).map(([id, p]) => [id, { inputs: p.game.tests.map(t => t.input), theory: p.theory, shot: p.shot, hints: p.game.hints }])) })); } catch { /* private browsing */ } };

function open(id, old) {
  const world = worlds.find(w => w.id === id), game = startWorld(world, S.code);
  const p = { game, draft: ui[id].draft(), theory: old?.theory || {}, view: null, mission: null, confidence: null, tip: '', shot: null };
  for (const i of old?.inputs || []) runTest(game, i);
  game.hints = old?.hints || 0;
  if (old?.shot) { p.mission = getMission(game); p.shot = old.shot; takeShot(game, { ...old.shot, mission: p.mission }); }
  return p;
}
const S = { code: newCode(), play: {}, at: null };
try { const o = JSON.parse(localStorage.getItem('strange-worlds')); if (o?.code) { S.code = o.code; for (const id in o.saved) if (ui[id]) S.play[id] = open(id, o.saved[id]); } } catch { S.play = {}; }

const full = p => p.game.world.parts.every(x => p.theory[x.id] !== undefined);
const bar = v => `<div class="bar" role="img" aria-label="${Math.round(v * 100)} out of 100"><i style="width:${Math.max(0, v) * 100}%"></i></div>`;

function home() {
  const done = Object.values(S.play).filter(p => p.game.result);
  app.innerHTML = `<header><h1>Strange Worlds</h1><p>You’ve landed on a planet nobody has ever seen. Everything here follows hidden rules. Nobody can tell you the answer, so you’ll have to find out.</p>
    <form id="codeform"><label>Planet code <input id="code" value="${S.code}" maxlength="12" autocomplete="off"></label><button>Go to this planet</button><button type="button" id="fresh">New planet</button></form><p class="note">Share the code and a friend gets the same planet.</p></header>
    <div class="places">${worlds.map(w => `<button class="place" data-open="${w.id}"><small>${w.field}</small><b>${PLACES[w.id][0]}</b><span>${PLACES[w.id][1]}</span><em>${S.play[w.id]?.game.result ? VERDICT[S.play[w.id].game.result.verdict][0] : S.play[w.id]?.game.tests.length ? 'In progress' : 'Not explored'}</em></button>`).join('')}</div>
    ${done.length ? `<section class="think"><h2>How you worked</h2><p class="note">From ${done.length} finished ${done.length === 1 ? 'world' : 'worlds'}. This describes what you did here, not how smart you are.</p>${Object.entries(THINK).map(([k, n]) => `<div class="line"><span>${n}</span>${bar(done.reduce((a, p) => a + p.game.result.thinking[k], 0) / done.length)}</div>`).join('')}</section>` : ''}`;
}

function world() {
  const p = S.play[S.at], { game, mission, theory } = p, w = game.world, u = ui[w.id], res = game.result, input = u.prepare(p.draft, mission), T = full(p) ? theory : null;
  const shown = p.view !== null ? game.tests[p.view] : null, left = w.budget - game.tests.length, at = shown ? shown.input : input;
  const pic = u.picture(game, at, { seen: shown?.outcome || (res && w.id !== 'language' ? w.run(game.law, input, game.setup) : null), guess: T ? w.run(T, at, game.setup) : null, mission: shown ? null : mission });
  const total = allLaws(w).length;
  app.innerHTML = `<header class="small"><button id="home">Back to the planet</button><h1>${PLACES[w.id][0]}</h1><p>${mission ? mission.text : PLACES[w.id][1]}</p></header>
  ${res ? result(p) : ''}
  <div class="cols"><section><h2>${mission ? 'Your one shot' : 'Run a test'}</h2><div class="stage">${pic}</div>${T && !res ? '<p class="note">The dashed or second result is what your theory predicts.</p>' : ''}
    ${res ? '' : `<form id="run">${u.form(p.draft, game, mission)}${mission ? `<fieldset><legend>How sure are you that this will work?</legend>${[[.25, 'Guessing'], [.6, 'Fairly sure'], [.95, 'Certain']].map(([v, n]) => `<label class="check"><input type="radio" name="sure" value="${v}" ${p.confidence === v ? 'checked' : ''}>${n}</label>`).join('')}</fieldset>` : ''}<button class="go" ${mission ? (p.confidence === null ? 'disabled' : '') : left ? '' : 'disabled'}>${mission ? 'Take the shot' : `Run test (${left} left)`}</button></form>`}</section>
  <section><h2>Notebook</h2><p class="fits"><b>${game.surviving.length}</b> of ${total} possible explanations still fit</p>${bar(game.surviving.length / total)}
    <h3>Your theory</h3>${w.parts.map(x => `<label>${x.ask}<select id="t-${x.id}" data-part="${x.id}" ${mission ? 'disabled' : ''}><option value="">Not sure yet</option>${x.options.map((o, i) => `<option value="${i}" ${theory[x.id] === o.id ? 'selected' : ''}>${o.label}</option>`).join('')}</select></label>`).join('')}
    <h3>Your tests</h3>${game.tests.length ? `<ol class="tests">${game.tests.map((t, i) => `<li><button data-view="${i}" aria-pressed="${p.view === i}">${u.label(t.input)}<em>${T ? (explains(game, T, t) ? 'Fits your theory' : 'Doesn’t fit your theory') : ''}</em></button></li>`).join('')}</ol>` : '<p>No tests yet.</p>'}
    ${mission ? '' : `<div class="row"><button id="hint">What haven’t I tested?</button><button class="go" id="lock" ${T && game.tests.length ? '' : 'disabled'}>Lock my theory</button></div><p class="note">${p.tip || 'Fill in every part of your theory to lock it. After that you get your mission and no more tests.'}</p>`}</section></div>`;
}

function result(p) {
  const r = p.game.result, w = p.game.world, [t, d] = VERDICT[r.verdict], n = p.game.surviving.length, name = (x, v) => x.options.find(o => o.id === v).label;
  return `<section class="result ${r.success ? 'won' : ''}"><h2>${t}</h2><p>${d} This shot would have worked under ${Math.round(r.support * n)} of the ${n} ${n === 1 ? 'explanation' : 'explanations'} your tests left open.</p>
    <ul>${r.parts.map(x => { const q = w.parts.find(y => y.id === x.id); return `<li><b>${q.ask}</b> ${name(q, x.truth)}. <em>${x.right ? (x.settled ? 'You had this, and proved it.' : 'You had this, but hadn’t proved it.') : `You said: ${name(q, x.theory)}.`}</em></li>`; }).join('')}</ul></section>`;
}
const draw = () => { const f = document.activeElement?.id; S.at ? world() : home(); if (f) document.getElementById(f)?.focus(); save(); };
// Results appear in the stage, so bring it into view if the player has scrolled past it.
const showStage = () => { document.activeElement?.blur(); if (app.querySelector('.stage').getBoundingClientRect().top < 0) app.querySelector('.stage').scrollIntoView({ block: 'start' }); };
const planet = code => { S.code = code; S.play = {}; S.at = null; draw(); };

app.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const p = S.play[S.at];
  if (b.dataset.open) { S.at = b.dataset.open; S.play[S.at] ||= open(S.at); draw(); scrollTo(0, 0); }
  else if (b.id === 'fresh') planet(newCode());
  else if (b.id === 'home') { S.at = null; draw(); }
  else if (b.id === 'hint') { p.tip = hint(p.game) || 'Your tests have settled every part. Does your theory match them?'; draw(); }
  else if (b.id === 'lock') { p.mission = getMission(p.game); p.view = null; draw(); scrollTo(0, 0); }
  else if (b.dataset.view) { p.view = p.view === +b.dataset.view ? null : +b.dataset.view; draw(); showStage(); }
  else if (b.dataset.word) { p.draft.words.push(b.dataset.word); draw(); }
  else if ('undo' in b.dataset) { p.draft.words.pop(); draw(); }
});
app.addEventListener('input', e => {
  const t = e.target, p = S.play[S.at], k = t.dataset.k; if (!p) return;
  if (k) {
    if (t.type === 'checkbox' && t.checked && ['many', 'red', 'past', 'not'].filter(x => p.draft[x]).length >= 2) { t.checked = false; return; }
    p.draft[k] = t.type === 'checkbox' ? t.checked : t.type === 'range' ? +t.value : t.value; p.view = null;
    if (t.type === 'range') { // redraw only the picture, so dragging a slider stays smooth
      t.previousElementSibling.value = t.value; const u = ui[S.at], i = u.prepare(p.draft, p.mission);
      app.querySelector('.stage').innerHTML = u.picture(p.game, i, { guess: full(p) ? p.game.world.run(p.theory, i, p.game.setup) : null, mission: p.mission });
    } else draw();
  } else if (t.dataset.part) { const q = p.game.world.parts.find(x => x.id === t.dataset.part); if (t.value === '') delete p.theory[q.id]; else p.theory[q.id] = q.options[t.value].id; draw(); }
  else if (t.name === 'sure') { p.confidence = +t.value; draw(); }
});
app.addEventListener('submit', e => {
  e.preventDefault(); const p = S.play[S.at];
  if (e.target.id === 'codeform') return planet(document.getElementById('code').value.trim().toUpperCase() || newCode());
  const input = ui[S.at].prepare(p.draft, p.mission);
  if (p.mission) { p.shot = { theory: { ...p.theory }, action: JSON.parse(JSON.stringify(input)), confidence: p.confidence }; takeShot(p.game, { ...p.shot, mission: p.mission }); p.view = null; draw(); scrollTo(0, 0); }
  else { const { words, ...clean } = input; runTest(p.game, clean); p.view = p.game.tests.length - 1; p.tip = ''; draw(); showStage(); }
});
draw();
