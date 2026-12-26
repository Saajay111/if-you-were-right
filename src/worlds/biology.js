// Biology: how do these creatures pass on traits? Prove it by breeding a clutch you've never bred.
// Simplification to tell players: clutches always have 16 eggs in perfectly even proportions.
const o = (id, label) => ({ id, label });
const LINES = { 'red-horned': ['R', 'H'], 'red-smooth': ['R', 'h'], 'blue-horned': ['r', 'H'], 'blue-smooth': ['r', 'h'] };
const look = (law, side, a, b, mum, dad, nest) => {
  if (side === 'colour') {
    if (law.colour === 'mother') return mum.colour; if (law.colour === 'father') return dad.colour;
    if (a === b) return a === 'R' ? 'red' : 'blue';
    return law.colour === 'mix' ? 'purple' : law.colour;
  }
  if (law.horns === 'mother') return mum.horns; if (law.horns === 'father') return dad.horns;
  if (law.horns === 'warm') return nest === 'warm';
  return a === b ? a === 'H' : law.horns === 'horned';
};
/** Parents are pure lines ("red-horned") or first crosses of two pure lines ("red-horned x blue-smooth @cold"). */
function parent(law, name) {
  if (LINES[name]) { const [c, h] = LINES[name]; return { eggs: [c + h], colour: c === 'R' ? 'red' : 'blue', horns: h === 'H' }; }
  const [m, rest] = name.split(' x '), [d, nest] = rest.split(' @'), mum = parent(law, m), dad = parent(law, d);
  const [c1, h1] = LINES[m], [c2, h2] = LINES[d];
  const eggs = law.link === 'together' ? [c1 + h1, c2 + h2] : [c1 + h1, c1 + h2, c2 + h1, c2 + h2];
  return { eggs, colour: look(law, 'colour', c1, c2, mum, dad, nest), horns: look(law, 'horns', h1, h2, mum, dad, nest) };
}
const isLine = n => !!LINES[n];
const childName = i => (isLine(i.mother) && isLine(i.father) && i.mother !== i.father ? `${i.mother} x ${i.father} @${i.nest}` : null);
/** Who can be a parent right now: the four pure lines, plus the young of any pure cross already made. */
export const stock = tests => [...Object.keys(LINES), ...new Set(tests.map(t => childName(t.input)).filter(Boolean))];

const biology = {
  id: 'biology', field: 'Biology', budget: 8,
  controls: ['mother', 'father', 'nest'],
  parts: [
    { id: 'colour', ask: 'How is colour passed on?', hint: 'Have you crossed red with blue, and then swapped which one is the mother?', options: [o('red', 'Red wins over blue'), o('blue', 'Blue wins over red'), o('mix', 'They mix to purple'), o('mother', 'Young match their mother'), o('father', 'Young match their father')] },
    { id: 'horns', ask: 'How are horns passed on?', hint: 'Have you crossed horned with smooth, both ways round, in both nests?', options: [o('horned', 'Horns win'), o('smooth', 'Smooth wins'), o('mother', 'Young match their mother'), o('father', 'Young match their father'), o('warm', 'Only a warm nest grows horns')] },
    { id: 'link', ask: 'Do colour and horns travel together?', hint: 'Have you bred the young of two different lines with each other?', options: [o('separate', 'No sign of it'), o('together', 'Yes, as a pair')] },
    { id: 'glow', ask: 'What makes young glow?', hint: 'Have you compared parents that look alike with parents that don’t, in both nests?', options: [o('never', 'Nothing, they never glow'), o('unlike', 'Parents of different colours'), o('horned', 'Two horned parents'), o('cold', 'A cold nest')] },
  ],
  setup: () => ({}),
  /** Traits only travel together if both come from genes. Otherwise nobody could ever see it. */
  tidy: l => (['mother', 'father'].includes(l.colour) || ['mother', 'father', 'warm'].includes(l.horns) ? { ...l, link: 'separate' } : l),
  interesting: l => l.glow !== 'never' || l.horns === 'warm' || l.colour === 'mix',
  checkInput(i) { return i.mother && i.father && ['warm', 'cold'].includes(i.nest) ? null : 'Choose two parents and a nest'; },
  /** Counts out of 16, such as { "purple horned glowing": 12, ... }. */
  run(law, i) {
    const mum = parent(law, i.mother), dad = parent(law, i.father), out = {};
    const glow = law.glow === 'unlike' ? mum.colour !== dad.colour : law.glow === 'horned' ? mum.horns && dad.horns : law.glow === 'cold' && i.nest === 'cold';
    const each = 16 / (mum.eggs.length * dad.eggs.length);
    for (const a of mum.eggs) for (const b of dad.eggs) {
      const k = [look(law, 'colour', a[0], b[0], mum, dad, i.nest), look(law, 'horns', a[1], b[1], mum, dad, i.nest) ? 'horned' : 'smooth', glow ? 'glowing' : 'plain'].join(' ');
      out[k] = (out[k] || 0) + each;
    }
    return out;
  },
  same: (a, b) => { const k = Object.keys(a); return k.length === Object.keys(b).length && k.every(x => a[x] === b[x]); },
  randomInput: (r, tests) => { const s = stock(tests); return { mother: r.pick(s), father: r.pick(s), nest: r.pick(['warm', 'cold']) }; },
  /** Asks for a look that some untried cross can produce in at least half the clutch, and few can. */
  mission(law, setup, tests, r) {
    const tried = new Set(tests.map(t => JSON.stringify([t.input.mother, t.input.father, t.input.nest]))), s = stock(tests), hits = {}; let n = 0;
    for (const mother of s) for (const father of s) for (const nest of ['warm', 'cold']) {
      if (tried.has(JSON.stringify([mother, father, nest]))) continue; n++;
      for (const [k, c] of Object.entries(biology.run(law, { mother, father, nest }))) if (c >= 8) hits[k] = (hits[k] || 0) + 1;
    }
    const all = Object.entries(hits).sort((a, b) => a[1] - b[1]), rare = all.filter(([, c]) => c / n <= 0.25);
    const target = r.pick((rare.length ? rare : all.slice(0, 1)).map(([k]) => k));
    return { target, tried: [...tried], stock: s, text: `The village needs at least 8 ${target} young from one clutch. Use a cross you haven’t tried.` };
  },
  succeeds(law, a, m) { return !m.tried.includes(JSON.stringify([a.mother, a.father, a.nest])) && (biology.run(law, a)[m.target] || 0) >= 8; },
  plan(law, m) {
    for (const mother of m.stock) for (const father of m.stock) for (const nest of ['warm', 'cold']) if (biology.succeeds(law, { mother, father, nest }, m)) return { mother, father, nest };
    return { mother: m.stock[0], father: m.stock[1], nest: 'warm' };
  },
};
export default biology;
