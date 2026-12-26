// Physics: how do things move near this star? Prove it by hitting a planet with one launch.
export const FIELD = { w: 800, h: 500, star: { x: 430, y: 250 }, starR: 18, planetR: 26, seconds: 6, dt: 1 / 60 };
const o = (id, label) => ({ id, label });

const physics = {
  id: 'physics', field: 'Physics', budget: 8,
  controls: ['angle', 'speed', 'mass', 'material'],
  parts: [
    { id: 'star', ask: 'What does the star do?', hint: 'Do you know what the star does to a probe?', options: [o('pull', 'Pulls probes in'), o('push', 'Pushes probes away')] },
    { id: 'strength', ask: 'How strong is it?', hint: 'Do your theory’s paths bend as much as the real ones?', options: [o(1, 'Weak'), o(2, 'Medium'), o(4, 'Strong')] },
    { id: 'distance', ask: 'What happens farther away?', hint: 'Does the star act the same up close and far away?', options: [o('weaker', 'It gets weaker'), o('same', 'It stays the same'), o('stronger', 'It gets stronger')] },
    { id: 'mass', ask: 'What about heavy probes?', hint: 'Have you compared a light probe with a heavy one?', options: [o('same', 'They move the same'), o('more', 'The star moves them more'), o('less', 'The star moves them less')] },
    { id: 'copper', ask: 'What about copper probes?', hint: 'Have you compared glass with copper?', options: [o('same', 'Same as glass'), o('opposite', 'The star does the opposite'), o('ignored', 'The star ignores them')] },
    { id: 'wind', ask: 'Is there a hidden wind?', hint: 'Does anything push probes even when the star doesn’t?', options: [o('none', 'No wind'), o('up', 'It blows up'), o('down', 'It blows down')] },
  ],
  setup: r => ({ padY: 130 + Math.round(r() * 240) }),
  // At least two surprises, so no planet is just like home.
  interesting: l => (l.star === 'push') + (l.distance !== 'weaker') + (l.mass !== 'same') + (l.copper !== 'same') + (l.wind !== 'none') >= 2,
  checkInput(i) {
    if (!(i.angle >= -80 && i.angle <= 80)) return 'Angle must be between -80 and 80';
    if (!(i.speed >= 80 && i.speed <= 260)) return 'Speed must be between 80 and 260';
    if (!['light', 'heavy'].includes(i.mass) || !['glass', 'copper'].includes(i.material)) return 'Unknown probe';
    return null;
  },
  /** The path as [x, y] points, 10 per second. Stops at the star or the edge. Angle is in degrees, positive = up. */
  run(law, i, setup) {
    const { star, starR, seconds, dt, w, h } = FIELD, a = (i.angle * Math.PI) / 180;
    let x = 50, y = setup.padY, vx = i.speed * Math.cos(a), vy = -i.speed * Math.sin(a);
    const m = i.mass === 'heavy' ? 2 : 1;
    const g = 25 * law.strength * (law.star === 'pull' ? 1 : -1) * (law.mass === 'more' ? m : law.mass === 'less' ? 1 / m : 1)
      * (i.material === 'glass' || law.copper === 'same' ? 1 : law.copper === 'opposite' ? -1 : 0);
    const wind = law.wind === 'up' ? -25 : law.wind === 'down' ? 25 : 0;
    const path = [[x, y]], steps = Math.round(seconds / dt);
    for (let s = 1; s <= steps; s++) {
      const dx = star.x - x, dy = star.y - y, d = Math.max(Math.hypot(dx, dy), 1), near = Math.max(d, 40);
      const f = g * (law.distance === 'weaker' ? 200 / near : law.distance === 'stronger' ? d / 200 : 1);
      vx += (f * dx / d) * dt; vy += (f * dy / d + wind) * dt; x += vx * dt; y += vy * dt;
      const end = Math.hypot(star.x - x, star.y - y) < starR || x < 0 || y < 0 || x > w || y > h;
      if (end || s % 6 === 0) path.push([x, y]);
      if (end) break;
    }
    return path;
  },
  /** Two paths look the same if they never differ by more than 8 units. */
  same(p, q) {
    for (let k = 0; k < Math.max(p.length, q.length); k++) {
      const a = p[Math.min(k, p.length - 1)], b = q[Math.min(k, q.length - 1)];
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 8) return false;
    }
    return true;
  },
  randomInput: r => ({ angle: Math.round(r() * 120 - 60), speed: 100 + Math.round(r() * 14) * 10, mass: r.pick(['light', 'heavy']), material: r.pick(['glass', 'copper']) }),
  /** Uses a probe type the player hasn't tried, if there is one. The planet is always reachable. */
  mission(law, setup, tests, r) {
    const kinds = ['heavy copper', 'light copper', 'heavy glass', 'light glass'].map(k => k.split(' '));
    const [mass, material] = kinds.find(([m, t]) => !tests.some(x => x.input.mass === m && x.input.material === t)) || kinds[0];
    const { star, w, h, planetR } = FIELD; let planet;
    for (let n = 0; n < 500; n++) {
      const path = physics.run(law, { ...physics.randomInput(r), mass, material }, setup), p = r.pick(path);
      if (p[0] < 260 || p[0] > w - 40 || p[1] < 40 || p[1] > h - 40 || Math.hypot(p[0] - star.x, p[1] - star.y) < 80) continue;
      planet = { x: Math.round(p[0]), y: Math.round(p[1]), r: planetR }; break;
    }
    // Backup: a slow-star world can keep every path short, so aim at any point far enough from the pad.
    if (!planet) { const p = physics.run(law, { angle: 0, speed: 200, mass, material }, setup).at(-2); planet = { x: Math.round(p[0]), y: Math.round(p[1]), r: planetR }; }
    return { mass, material, planet, text: `Hit the planet with a ${mass} ${material} probe. You get one launch.` };
  },
  succeeds(law, action, m, setup) {
    const path = physics.run(law, { ...action, mass: m.mass, material: m.material }, setup), { x, y, r } = m.planet;
    for (let k = 1; k < path.length; k++) {
      const [ax, ay] = path[k - 1], [bx, by] = path[k], dx = bx - ax, dy = by - ay;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      if (Math.hypot(ax + t * dx - x, ay + t * dy - y) <= r) return true;
    }
    return false;
  },
  /** The action a player would take if they trusted this law. Used by simulated players. */
  plan(law, m, setup) {
    for (let speed = 100; speed <= 260; speed += 20) for (let angle = -80; angle <= 80; angle += 1) if (physics.succeeds(law, { angle, speed }, m, setup)) return { angle, speed };
    return { angle: 0, speed: 180 };
  },
};
export default physics;
