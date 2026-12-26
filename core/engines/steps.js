// Step-by-step methods. These are written by hand, not by the AI, so every step shown is one the real method takes.
import { look } from '../universe.js';
import { clamp, id, rng, thin, words } from '../util.js';
export const RESERVED = [], OWN_PARAMETERS = true;
const SORTS = ['bubble_sort', 'insertion_sort', 'selection_sort', 'merge_sort', 'quick_sort'], SEARCHES = ['linear_search', 'binary_search'], PATHS = ['breadth_first', 'depth_first', 'shortest_path'], SECRETS = ['caesar_cipher', 'xor_cipher', 'rsa'];
export const METHODS = [...SORTS, ...SEARCHES, ...PATHS, ...SECRETS];
const family = m => [SORTS, SEARCHES, PATHS, SECRETS].find(f => f.includes(m)) ?? [], PRIMES = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43];
const slide = (i, name, min, max, start, step = 1) => ({ id: i, name, unit: '', min, max, start, step });
export function parameters(d) {
  const m = d.method;
  if (SORTS.includes(m)) return [slide('size', 'How many things to sort', 3, 40, 12), slide('mess', 'How mixed up they start', 0, 100, 100), slide('shuffle', 'Try another shuffle', 1, 20, 1)];
  if (SEARCHES.includes(m)) return [slide('size', 'How many things to search', 4, 200, 32), slide('where', 'Where the answer hides (%)', 0, 100, 70)];
  if (PATHS.includes(m)) return [slide('detour', 'How slow the first road is', 1, 10, 1, 0.5), slide('goal', 'Which place to reach', 1, Math.max(2, (d.entities?.length ?? 4) - 1), Math.max(2, (d.entities?.length ?? 4) - 1))];
  return m === 'rsa' ? [slide('first_prime', 'First secret prime', 0, 9, 3), slide('second_prime', 'Second secret prime', 0, 9, 6)] : [slide('key', 'Secret key', 1, m === 'caesar_cipher' ? 25 : 255, m === 'caesar_cipher' ? 3 : 42)];
}
export function build(d, { c, used }) {
  c.need(METHODS.includes(d.method), `"method" must be one of: ${METHODS.join(', ')}`); const m = d.method, kin = family(m), rival = kin.includes(d.compare_with) && d.compare_with !== m ? d.compare_with : kin.find(x => x !== m) ?? null, graph = PATHS.includes(m);
  const entities = graph ? c.ids(d.entities, 'place', used).slice(0, 12).map((e, i, a) => ({ id: e.id, name: e.name, look: look(e.look), x: clamp(Number(e.x ?? 50 + 40 * Math.cos((i / a.length) * 6.283)), 0, 100), y: clamp(Number(e.y ?? 50 + 40 * Math.sin((i / a.length) * 6.283)), 0, 100) })) : [{ id: 'item', name: words(d.item_name || 'Item', 24), look: look(d.item_look) }];
  const seen = new Set(), links = graph ? (d.links ?? []).slice(0, 40).map(l => ({ from: id(l.from), to: id(l.to), strength: Math.max(0.1, Number(l.strength) || 1) })).filter(l => { c.need(entities.some(e => e.id === l.from) && entities.some(e => e.id === l.to), `Road ${l.from} to ${l.to} uses a place that doesn't exist`); const k = [l.from, l.to].sort().join('-'), ok = l.from !== l.to && !seen.has(k); seen.add(k); return ok; }).map(l => ({ id: `${l.from}-${l.to}`, ...l })) : [];
  if (graph) { c.need(entities.length >= 4, 'A path needs at least 4 places'); c.need(links.length >= entities.length - 1, 'There are too few roads to join every place'); }
  const text = words(d.message || 'MEET AT NOON', 24).toUpperCase().replace(/[^A-Z0-9 ]/g, '') || 'HELLO', secret = SECRETS.includes(m);
  const watch = secret ? [['work', 'Keys a spy must try', 'high'], ['steps', 'Steps taken', 'low']] : graph ? [['steps', 'Places checked', 'low'], ['distance', 'Length of the route found', 'low'], ['rival_steps', 'Places the other method checks', 'none'], ['rival_distance', 'Length of the other route', 'none']] : [['steps', 'Comparisons', 'low'], ['moves', 'Moves', 'low'], ['rival_steps', 'Comparisons by the other method', 'none']];
  const meters = watch.map(([i, name, good]) => ({ id: i, name, unit: '', good, formula: '' })), go = (method, p, cut) => (SORTS.includes(method) ? sort(method, p) : SEARCHES.includes(method) ? search(method, p) : graph ? path(method, p, entities, links.filter(l => !cut.has(l.id))) : cipher(method, p, text));
  const facts = SORTS.includes(m) ? ['Only comparisons and moves are counted. Real computers differ in how long each one takes.', 'Bubble sort stops early once everything is in order, and quicksort splits around the middle item.'] : SEARCHES.includes(m) ? ['Everything is already in order, which binary search needs.', 'Every look costs the same.'] : graph ? ['Roads can be used in both directions.', 'The route is planned before anyone moves, so traffic doesn\'t change on the way.'] : [m === 'rsa' ? 'Real RSA uses primes hundreds of digits long, so guessing them would take longer than the universe has existed.' : 'This lock is a toy. Real ones have so many keys that nobody could try them all.', 'Each letter is locked on its own here, which real systems avoid.'];
  return {
    spec: { assumptions: facts, time: { unit: 'steps', length: null, smooth: false }, method: m, compare_with: rival, entities, links, message: secret ? text : null, meters }, rules: [{ id: 'method', says: 'which method is used', formula: m, choices: METHODS, set: (x, f) => { x.method = f; } }],
    run(p, { cut }) {
      const main = go(m, p, cut), other = rival && !secret ? go(rival, p, cut) : null, all = { ...main.count, rival_steps: other?.count.steps ?? 0, rival_distance: other?.count.distance ?? 0 };
      return { times: [0], entities: {}, meters: Object.fromEntries(meters.map(x => [x.id, [all[x.id] ?? 0]])), marks: [], steps: thin(main.steps, 400), shown_all: main.steps.length <= 400, result: main.result, rival: other && { method: rival, steps: thin(other.steps, 400), result: other.result } };
    },
  };
}
function sort(method, { size, mess, shuffle }) {
  const n = Math.round(size), r = rng(Math.round(shuffle) * 7919), a = Array.from({ length: n }, (_, i) => i + 1), swaps = Math.round((mess / 100) * n * 1.5);
  for (let i = 0; i < swaps; i++) { const x = Math.floor(r() * n), y = Math.floor(r() * n); [a[x], a[y]] = [a[y], a[x]]; }
  const steps = [{ do: 'start', at: [], state: a.slice() }], count = { steps: 0, moves: 0 };
  const less = (i, j) => { count.steps++; steps.push({ do: 'compare', at: [i, j], state: a.slice() }); return a[i] < a[j]; }, swap = (i, j) => { if (i === j) return; [a[i], a[j]] = [a[j], a[i]]; count.moves++; steps.push({ do: 'swap', at: [i, j], state: a.slice() }); };
  if (method === 'bubble_sort') for (let e = n - 1, again = true; e > 0 && again; e--) { again = false; for (let i = 0; i < e; i++) if (less(i + 1, i)) { swap(i, i + 1); again = true; } }
  if (method === 'insertion_sort') for (let i = 1; i < n; i++) for (let j = i; j > 0 && less(j, j - 1); j--) swap(j, j - 1);
  if (method === 'selection_sort') for (let i = 0; i < n - 1; i++) { let k = i; for (let j = i + 1; j < n; j++) if (less(j, k)) k = j; swap(i, k); }
  if (method === 'quick_sort') (function go(lo, hi) { if (lo >= hi) return; swap((lo + hi) >> 1, hi); let k = lo; for (let i = lo; i < hi; i++) if (less(i, hi)) swap(i, k++); swap(k, hi); go(lo, k - 1); go(k + 1, hi); })(0, n - 1);
  if (method === 'merge_sort') (function go(lo, hi) { if (hi - lo < 1) return; const mid = (lo + hi) >> 1; go(lo, mid); go(mid + 1, hi); const out = []; let i = lo, j = mid + 1; while (i <= mid && j <= hi) out.push(less(j, i) ? a[j++] : a[i++]); while (i <= mid) out.push(a[i++]); while (j <= hi) out.push(a[j++]); out.forEach((v, k) => { if (a[lo + k] !== v) { a[lo + k] = v; count.moves++; steps.push({ do: 'place', at: [lo + k], state: a.slice() }); } }); })(0, n - 1);
  steps.push({ do: 'done', at: [], state: a.slice() }); return { steps, count, result: a };
}
function search(method, { size, where }) {
  const n = Math.round(size), goal = Math.round((where / 100) * (n - 1)), steps = [], count = { steps: 0, moves: 0 };
  const look_ = (i, lo, hi) => { count.steps++; steps.push({ do: i === goal ? 'found' : 'look', at: [i], left: [lo, hi] }); return i === goal; };
  if (method === 'linear_search') for (let i = 0; i < n && !look_(i, i, n - 1); i++); else for (let lo = 0, hi = n - 1; lo <= hi;) { const mid = (lo + hi) >> 1; if (look_(mid, lo, hi)) break; if (mid < goal) lo = mid + 1; else hi = mid - 1; }
  return { steps, count, result: goal };
}
function path(method, { detour, goal }, places, links) {
  const target = places[clamp(Math.round(goal), 1, places.length - 1)].id, first = places[0].id, long = links.map((l, i) => ({ ...l, cost: l.strength * (i === 0 ? detour : 1) })), next = p => long.filter(l => l.from === p || l.to === p).map(l => ({ to: l.from === p ? l.to : l.from, cost: l.cost, link: l.id }));
  const far = new Map([[first, 0]]), from = new Map(), done = new Set(), steps = [], count = { steps: 0, distance: 0 }; let open = [first];
  while (open.length) {
    if (method === 'shortest_path') open.sort((a, b) => far.get(a) - far.get(b)); const p = method === 'depth_first' ? open.pop() : open.shift(); if (done.has(p)) continue;
    done.add(p); count.steps++; steps.push({ do: p === target ? 'found' : 'visit', at: [p], waiting: [...new Set(open)] }); if (p === target) break;
    for (const e of next(p)) { if (done.has(e.to)) continue; const d = far.get(p) + e.cost, better = method === 'shortest_path' ? d < (far.get(e.to) ?? Infinity) : method === 'depth_first' || !far.has(e.to); if (better) { far.set(e.to, d); from.set(e.to, p); open.push(e.to); } }
  }
  const route = []; if (done.has(target)) { for (let p = target; p; p = from.get(p)) route.unshift(p); count.distance = route.slice(1).reduce((s, p, i) => s + next(route[i]).find(e => e.to === p).cost, 0); }
  return { steps, count, result: route };
}
function cipher(method, p, text) {
  const steps = [], count = { steps: 0, work: 0 }; let out;
  if (method === 'rsa') {
    const P = PRIMES[Math.round(p.first_prime)], pick = PRIMES[Math.round(p.second_prime)], Q = pick === P ? PRIMES[(PRIMES.indexOf(P) + 1) % PRIMES.length] : pick, n = P * Q, phi = (P - 1) * (Q - 1), gcd = (a, b) => (b ? gcd(b, a % b) : a); let e = 3; while (gcd(e, phi) !== 1) e += 2; let k = 1; while ((e * k) % phi !== 1) k++;
    const power = (b, x) => { let r = 1n, y = BigInt(b) % BigInt(n), q = x; while (q) { if (q & 1) r = (r * y) % BigInt(n); y = (y * y) % BigInt(n); q >>= 1; } return Number(r); };
    steps.push({ do: 'keys', at: [], public: { n, e }, secret: { p: P, q: Q, d: k } }); out = [...text].map((ch, i) => { const m = ch.charCodeAt(0) % n, s = power(m, e); steps.push({ do: 'lock', at: [i], from: ch, number: m, to: s, back: power(s, k) }); return s; }); count.work = Math.min(P, Q) - 1;
  } else { const key = Math.round(p.key), letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; out = [...text].map((ch, i) => { const at = letters.indexOf(ch), to = method === 'xor_cipher' ? (ch.charCodeAt(0) ^ key).toString(16).padStart(2, '0') : at < 0 ? ch : letters[(at + key) % 26]; steps.push({ do: 'lock', at: [i], from: ch, to }); return to; }); count.work = method === 'xor_cipher' ? 255 : 25; }
  count.steps = steps.length; return { steps, count, result: out };
}
