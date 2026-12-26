/** Something is wrong with a universe's design. The message is written so the AI can fix it. */
export class BadUniverse extends Error { constructor(problems) { super([problems].flat().join(' | ')); this.problems = [problems].flat(); } }
export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
export const id = s => String(s ?? '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/^(\d)/, 'n$1').slice(0, 24);
/** Tidy text, cut at the end of a word if it's too long. */
export const words = (s, max = 60) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length <= max ? t : t.slice(0, max + 1).replace(/\s+\S*$/, '').slice(0, max).replace(/[\s(,:;-]+$/, ''); };
/** A number the way a person would write it. */
export function nice(x) {
  if (!Number.isFinite(x)) return 'no limit';
  const a = Math.abs(x); if (a < 1e-4) return '0'; if (a >= 1e12) return `${+(x / 1e12).toPrecision(3)} trillion`; if (a >= 1e9) return `${+(x / 1e9).toPrecision(3)} billion`; if (a >= 1e6) return `${+(x / 1e6).toPrecision(3)} million`;
  return a >= 1000 ? Math.round(x).toLocaleString('en-US') : String(+x.toPrecision(3));
}
/** AIs like to write units such as "percentage" or "arbitrary". */
export const unit = s => { const u = words(s, 20).replace(/\s+(per|of|a|an|the|in)$/i, ''); return /^(percent|percentage|pct)$/i.test(u) ? '%' : /^(none|n\/?a|arbitrary.*|arb.*|unitless|boolean|bool|index|scale|factor|fraction|ratio|count|multiplier|number|units?|-|dollars?|usd)$/i.test(u) ? (/^(dollars?|usd)$/i.test(u) ? '$' : '') : u; };
const NEXT = { thousand: 'million', million: 'billion', billion: 'trillion' };
export const withUnit = (x, unit) => (Math.abs(x) >= 1000 && NEXT[unit] ? withUnit(x / 1000, NEXT[unit]) : unit === '$' ? `${x < 0 ? '-' : ''}$${nice(Math.abs(x))}` : unit === '%' ? `${nice(x)}%` : unit ? `${nice(x)} ${unit}` : nice(x));
/** Where a student's own universe stops counting. Bigger than this means it never stops growing. */
export const ENDLESS = 1e12;
/** The same seed always gives the same numbers, so every result can be repeated. */
export function rng(seed = 1) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** Keep at most `most` evenly spaced items, always including the first and last. */
export const thin = (list, most = 121) => (list.length <= most ? list : Array.from({ length: most }, (_, i) => list[Math.round((i * (list.length - 1)) / (most - 1))]));
