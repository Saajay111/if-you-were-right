import { FIELD } from '../worlds/physics.js';
const pts = path => path.map(p => p.map(n => n.toFixed(1)).join(',')).join(' ');
export default {
  draft: () => ({ angle: 0, speed: 160, mass: 'light', material: 'glass' }),
  label: i => `${i.mass} ${i.material}, angle ${i.angle}, speed ${i.speed}`,
  form(d, game, mission) {
    const slide = (k, name, a, b) => `<label>${name} <output>${d[k]}</output><input type="range" id="f-${k}" data-k="${k}" min="${a}" max="${b}" value="${d[k]}"></label>`;
    const pick = (k, name, opts) => `<label>${name}<select id="f-${k}" data-k="${k}">${opts.map(x => `<option ${d[k] === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>`;
    return slide('angle', 'Angle', -80, 80) + slide('speed', 'Speed', 80, 260) + (mission ? `<p>Probe: <b>${mission.mass} ${mission.material}</b></p>` : pick('mass', 'Weight', ['light', 'heavy']) + pick('material', 'Material', ['glass', 'copper']));
  },
  numbers: ['angle', 'speed'],
  prepare: (d, mission) => (mission ? { ...d, mass: mission.mass, material: mission.material } : d),
  picture(game, d, { seen, guess, mission }) {
    const { w, h, star, starR } = FIELD, y = game.setup.padY, a = (d.angle * Math.PI) / 180, L = d.speed / 3;
    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Star, launch pad and probe paths"><rect width="${w}" height="${h}" class="sky"/>
      ${mission ? `<circle cx="${mission.planet.x}" cy="${mission.planet.y}" r="${mission.planet.r}" class="planet"/>` : ''}
      <circle cx="${star.x}" cy="${star.y}" r="${starR + 14}" class="glow"/><circle cx="${star.x}" cy="${star.y}" r="${starR}" class="star"/>
      ${guess ? `<polyline points="${pts(guess)}" class="guess"/>` : ''}${seen ? `<polyline points="${pts(seen)}" class="seen" pathLength="1"/>` : ''}
      <circle cx="50" cy="${y}" r="9" class="pad"/><line x1="50" y1="${y}" x2="${50 + L * Math.cos(a)}" y2="${y - L * Math.sin(a)}" class="aim"/></svg>`;
  },
};
