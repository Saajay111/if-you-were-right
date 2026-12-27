// A tiny, safe formula language. The AI writes rules in it, so nothing it writes is ever run as real code.
// Allowed: numbers, named variables, + - * / ^, comparisons, brackets and the functions below.
const FUNCS = {
  min: [2, Math.min], max: [2, Math.max], abs: [1, Math.abs], sqrt: [1, x => Math.sqrt(Math.max(0, x))],
  exp: [1, x => Math.exp(Math.min(x, 60))], log: [1, x => Math.log(Math.max(x, 1e-12))], floor: [1, Math.floor], round: [1, Math.round], sin: [1, Math.sin], cos: [1, Math.cos], if: [3, (c, a, b) => (c ? a : b)],
};
const POWER = { '<': 1, '>': 1, '<=': 1, '>=': 1, '==': 1, '+': 2, '-': 2, '*': 3, '/': 3, '^': 5 };
const DO = {
  '<': (a, b) => +(a < b), '>': (a, b) => +(a > b), '<=': (a, b) => +(a <= b), '>=': (a, b) => +(a >= b), '==': (a, b) => +(a === b),
  '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => (b === 0 ? 0 : a / b), // nothing divided by nothing is nothing, so empty worlds don't crash
  '^': (a, b) => Math.pow(a, b),
};
const MAX_LENGTH = 1800, MAX_PARTS = 640;
/** Names a formula can't use for its own things. */
export const TAKEN = Object.keys(FUNCS);

/** Turn a formula into a function of its variables. Throws a readable error if it uses anything not allowed. */
export function compile(source, variables) {
  if (typeof source !== 'string' || !source.trim()) throw new Error('Formula is empty');
  if (source.length > MAX_LENGTH) throw new Error('Formula is too long');
  const tokens = [], re = /\s*(?:(\d+\.?\d*(?:e[+-]?\d+)?|\.\d+)|([a-z][a-z0-9_]*)|(<=|>=|==|[-+*/^(),<>]))/iy;
  while (re.lastIndex < source.trimEnd().length) {
    const at = re.lastIndex, m = re.exec(source);
    if (!m) throw new Error(`Unexpected "${source.slice(at, at + 8).trim()}"`);
    tokens.push(m[1] !== undefined ? { num: Number(m[1]) } : m[2] ? { name: m[2] } : { sym: m[3] });
  }
  if (tokens.length > MAX_PARTS) throw new Error('Formula has too many parts');
  let i = 0;
  const isSym = s => tokens[i]?.sym === s;
  const need = s => { if (!isSym(s)) throw new Error(`Expected "${s}"`); i++; };

  function unit() {
    const t = tokens[i++];
    if (!t) throw new Error('Formula ends too early');
    if (t.num !== undefined) return () => t.num;
    if (t.sym === '-') { const a = binary(4); return v => -a(v); }
    if (t.sym === '+') return binary(4);
    if (t.sym === '(') { const a = binary(1); need(')'); return a; }
    if (t.name && isSym('(')) {
      if (!Object.hasOwn(FUNCS, t.name)) throw new Error(`Unknown function "${t.name}"`);
      const [count, run] = FUNCS[t.name], args = [];
      i++;
      do args.push(binary(1)); while (isSym(',') && ++i);
      need(')');
      if (args.length !== count) throw new Error(`${t.name} needs ${count} values`);
      return v => run(...args.map(a => a(v)));
    }
    if (t.name) {
      if (!variables.includes(t.name)) throw new Error(`Unknown name "${t.name}". You can use: ${variables.join(', ')}`);
      return v => v[t.name];
    }
    throw new Error(`Unexpected "${t.sym}"`);
  }
  function binary(min) {
    let left = unit();
    for (;;) {
      const op = tokens[i]?.sym, power = POWER[op];
      if (!power || power < min) return left;
      i++;
      const a = left, b = binary(op === '^' ? power : power + 1), f = DO[op];
      left = v => f(a(v), b(v));
    }
  }
  const run = binary(1);
  if (i < tokens.length) throw new Error(`Unexpected "${tokens[i].sym ?? tokens[i].name ?? tokens[i].num}"`);
  return run;
}
