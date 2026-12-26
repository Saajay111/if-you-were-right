import { stock } from '../worlds/biology.js';
const nice = n => n.replace(' x ', ' × ').replace(/ @(\w+)/, ' ($1 nest)').replace(/-/g, ' ');
const creature = k => { const [c, h, g] = k.split(' ');
  return `<svg viewBox="0 0 60 60" aria-hidden="true">${g === 'glowing' ? '<circle cx="30" cy="34" r="25" class="halo"/>' : ''}${h === 'horned' ? '<path d="M18 22L13 6L26 17M42 22L47 6L34 17" class="horn"/>' : ''}<ellipse cx="30" cy="35" rx="18" ry="16" class="c-${c}"/><circle cx="24" cy="32" r="3" class="eye"/><circle cx="36" cy="32" r="3" class="eye"/></svg>`; };
const clutch = (out, name) => `<div class="clutch"><h4>${name}</h4>${Object.entries(out).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<div class="kind"><div>${creature(k).repeat(n)}</div><span>${n} ${k.replace(' plain', '')}</span></div>`).join('')}</div>`;
export default {
  draft: () => ({ mother: 'red-horned', father: 'blue-smooth', nest: 'warm' }),
  label: i => `${nice(i.mother)} mother, ${nice(i.father)} father, ${i.nest} nest`,
  form(d, game) {
    const s = stock(game.tests), pick = (k, name, opts) => `<label>${name}<select id="f-${k}" data-k="${k}">${opts.map(x => `<option value="${x}" ${d[k] === x ? 'selected' : ''}>${nice(x)}</option>`).join('')}</select></label>`;
    return pick('mother', 'Mother', s) + pick('father', 'Father', s) + pick('nest', 'Nest', ['warm', 'cold']) + '<p class="note">Cross two different pure lines and their young can be parents too. Every clutch has 16 eggs in perfectly even proportions.</p>';
  },
  numbers: [], prepare: d => d,
  picture: (game, d, { seen, guess }) => `<div class="clutches">${seen ? clutch(seen, 'What hatched') : ''}${guess ? clutch(guess, 'What your theory predicts') : ''}${!seen && !guess ? '<p>Choose two parents and a nest, then run the test to see their young.</p>' : ''}</div>`,
};
