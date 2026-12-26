import { SUBJECTS, VERBS, OBJECTS, EXTRAS } from '../worlds/language.js';
const NAMES = { many: 'more than one', red: 'red', past: 'already happened', not: 'did not happen' };
const say = (list, name) => `<div class="speech"><h4>${name}</h4><p>${list.join(' ') || '…'}</p></div>`;
export default {
  draft: () => ({ subject: 'bird', verb: 'eats', object: 'fruit', many: false, red: false, past: false, not: false, words: [] }),
  label: i => `${i.subject} ${i.verb} ${i.object}${EXTRAS.filter(e => i[e]).map(e => `, ${NAMES[e]}`).join('')}`,
  form(d, game, mission) {
    const { words, small } = game.setup;
    if (mission) return `<p>Tap words to build your message.</p><div class="tiles">${[...Object.values(words), ...Object.values(small)].map(w => `<button type="button" data-word="${w}">${w}</button>`).join('')}</div><button type="button" data-undo>Remove last word</button>`;
    const pick = (k, name, opts) => `<label>${name}<select id="f-${k}" data-k="${k}">${opts.map(x => `<option ${d[k] === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>`;
    return pick('subject', 'Who', SUBJECTS) + pick('verb', 'Does what', VERBS) + pick('object', 'To what', OBJECTS) + `<fieldset><legend>Up to two extras</legend>${EXTRAS.map(e => `<label class="check"><input type="checkbox" id="f-${e}" data-k="${e}" ${d[e] ? 'checked' : ''}>${NAMES[e]}</label>`).join('')}</fieldset>`;
  },
  numbers: [], prepare: (d, mission) => (mission ? { ...mission.scene, words: d.words } : d),
  picture(game, d, { seen, guess, mission }) {
    const dict = Object.entries(game.setup.words).map(([en, w]) => `<li><b>${w}</b> ${en}</li>`).join('');
    return `${mission ? say(d.words, 'Your message') : ''}${seen ? say(seen, 'They say') : ''}${guess ? say(guess, 'Your theory would say') : ''}<h4>Words you already know</h4><ul class="dict">${dict}</ul><p class="note">Any other word you hear is a small word whose job you have to work out.</p>`;
  },
};
