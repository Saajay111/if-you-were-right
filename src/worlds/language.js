// Language: how does this language build a sentence? Prove it by saying something nobody has said to you.
const o = (id, label) => ({ id, label });
export const SUBJECTS = ['bird', 'child', 'beast'], VERBS = ['eats', 'sees', 'carries'], OBJECTS = ['fruit', 'stone', 'fish'], EXTRAS = ['many', 'red', 'past', 'not'];
const PLACE = { SVO: 'doer, action, thing', SOV: 'doer, thing, action', VSO: 'action, doer, thing', VOS: 'action, thing, doer', OVS: 'thing, action, doer', OSV: 'thing, doer, action' };

const language = {
  id: 'language', field: 'Language', budget: 7,
  controls: ['subject', 'verb', 'object', ...EXTRAS],
  parts: [
    { id: 'order', ask: 'What order do the main words go in?', hint: 'Have you heard a plain sentence, with nothing extra?', options: Object.entries(PLACE).map(([k, v]) => o(k, v)) },
    { id: 'many', ask: 'How do they say there is more than one?', hint: 'Have you compared one with many?', options: [o('twice', 'Say the word twice'), o('after', 'A small word after it'), o('before', 'A small word before it')] },
    { id: 'red', ask: 'Where does “red” go?', hint: 'Have you heard about something red?', options: [o('before', 'Before the thing'), o('after', 'After the thing')] },
    { id: 'past', ask: 'How do they show it already happened?', hint: 'Have you compared now with the past?', options: [o('verb', 'A small word before the action'), o('start', 'A small word at the very start'), o('end', 'A small word at the very end')] },
    { id: 'not', ask: 'How do they say it did not happen?', hint: 'Have you heard a sentence with “not” in it?', options: [o('verb', 'A small word before the action'), o('end', 'A small word at the very end'), o('reverse', 'Say the whole sentence backwards')] },
  ],
  /** Invents the words. `small` holds the three marker words. */
  setup(r) {
    const used = new Set(), make = n => { let w; do w = Array.from({ length: n }, () => r.pick([...'bdgklmnprstvz']) + r.pick([...'aeiou'])).join(''); while (used.has(w)); used.add(w); return w; };
    const words = Object.fromEntries([...SUBJECTS, ...VERBS, ...OBJECTS, 'red'].map(w => [w, make(2)]));
    return { words, small: { many: make(1), past: make(1), not: make(1) } };
  },
  /** If the action comes first, "before the action" and "at the start" are the same place. */
  tidy: l => (l.order[0] === 'V' && l.past === 'verb' ? { ...l, past: 'start' } : l),
  interesting: l => l.order !== 'SVO',
  checkInput(i) {
    if (!SUBJECTS.includes(i.subject) || !VERBS.includes(i.verb) || !OBJECTS.includes(i.object)) return 'Choose who, what they do, and to what';
    return EXTRAS.filter(e => i[e]).length > 2 ? 'They only answer scenes with up to two extras' : null;
  },
  /** The sentence as a list of alien words. */
  run(law, i, { words, small }) {
    const s = words[i.subject], S = !i.many ? [s] : law.many === 'twice' ? [s, s] : law.many === 'after' ? [s, small.many] : [small.many, s];
    const O = !i.red ? [words[i.object]] : law.red === 'before' ? [words.red, words[i.object]] : [words[i.object], words.red];
    const V = [words[i.verb]];
    if (i.not && law.not === 'verb') V.unshift(small.not);
    if (i.past && law.past === 'verb') V.unshift(small.past);
    let out = [...law.order].flatMap(k => ({ S, V, O })[k]);
    if (i.past && law.past === 'start') out.unshift(small.past);
    if (i.past && law.past === 'end') out.push(small.past);
    if (i.not && law.not === 'end') out.push(small.not);
    if (i.not && law.not === 'reverse') out.reverse();
    return out;
  },
  same: (a, b) => a.join(' ') === b.join(' '),
  randomInput(r) {
    const i = { subject: r.pick(SUBJECTS), verb: r.pick(VERBS), object: r.pick(OBJECTS) }, on = [r.pick(EXTRAS), r.pick(EXTRAS), null].slice(Math.floor(r() * 3));
    for (const e of EXTRAS) i[e] = on.includes(e); return i;
  },
  mission(law, setup, tests, r) {
    const scene = { subject: r.pick(SUBJECTS), verb: r.pick(VERBS), object: r.pick(OBJECTS), many: true, red: true, past: true, not: true };
    const verb = { eats: 'eat', sees: 'see', carries: 'carry' }[scene.verb], who = { bird: 'birds', child: 'children', beast: 'beasts' }[scene.subject];
    return { scene, text: `Tell them: “Many ${who} did not ${verb} the red ${scene.object}.” You get one try.` };
  },
  /** action = { words: [...] } */
  succeeds: (law, a, m, setup) => language.same(language.run(law, m.scene, setup), a.words),
  plan: (law, m, setup) => ({ words: language.run(law, m.scene, setup) }),
};
export default language;
