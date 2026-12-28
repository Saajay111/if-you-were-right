// Talks to Groq. Light models, short prompts, saved replies, and a second model when the first is busy.
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const URL_ = 'https://api.groq.com/openai/v1/chat/completions';
export const MODELS = (process.env.GROQ_MODELS || 'openai/gpt-oss-20b,qwen/qwen3.8-27b').split(',').map(s => s.trim());
/** Sorting questions is a small job, so it gets its own small model and leaves the others' daily quota alone. */
export const ROUTER_MODEL = process.env.GROQ_ROUTER || (process.env.GROQ_MODELS ? MODELS[0] : 'openai/gpt-oss-safeguard-20b');
const CACHE = process.env.GROQ_CACHE || process.env.VERCEL ? pathToFileURL(`${process.env.GROQ_CACHE || `${tmpdir()}/groq`}/`) : new URL('../data/cache/', import.meta.url);
const resting = new Map(); // model -> time it can be used again
export const usage = { calls: 0, saved: 0, tokens: 0, failed: 0, why: {} };
/** Tests pretend that a busy spell is over. */
export const resetForTests = () => resting.clear();
export const ready = () => Boolean(process.env.GROQ_API_KEY);

/** The AI couldn't answer. `retryIn` is how many seconds to wait. */
export class AIBusy extends Error { constructor(message, retryIn) { super(message); this.retryIn = retryIn; } }

/** Ask for JSON in a fixed shape. Throws AIBusy if every model fails. */
export async function ask({ name, system, user, schema, model = MODELS[0], maxTokens = 1500, backup = true, patience = 0 }) {
  if (!ready()) throw new AIBusy('GROQ_API_KEY is not set', 0);
  const small = (system.length + user.length + JSON.stringify(schema).length) / 3.6 + maxTokens < 1900; // the router's model takes short requests only
  const order = Array.isArray(backup) ? [model, ...backup] : backup ? [...new Set([model, ...MODELS, ...(small && !process.env.GROQ_MODELS ? [ROUTER_MODEL] : [])])] : [model];
  const file = new URL(`${createHash('sha256').update(JSON.stringify([order[0], system, user, schema])).digest('hex')}.json`, CACHE);
  try { const hit = JSON.parse(await readFile(file, 'utf8')); usage.saved++; return { ...hit, cached: true }; } catch { /* not saved yet */ }
  let last; const problems = [], giveUp = Date.now() + patience;
  const nextFree = () => Math.min(...order.map(m => (resting.get(m) ?? 0) - Date.now()));
  for (;;) {
    // A malformed reply is usually bad luck, so the first model gets a second go.
    for (const m of [order[0], ...order]) {
      if (last && m === order[0] && !/answered 400|JSON/.test(last.message)) continue;
      if ((resting.get(m) ?? 0) > Date.now()) { last = new Error(`${m} is resting`); continue; }
      try {
        usage.calls++;
        const res = await fetch(URL_, {
          method: 'POST', signal: AbortSignal.timeout(20000),
          headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.GROQ_API_KEY}` },
          body: JSON.stringify({
            model: m, temperature: 0.4, max_completion_tokens: maxTokens, ...(m.includes('gpt-oss') && { reasoning_effort: 'low' }), ...(m.includes('qwen') && { reasoning_effort: 'none' }),
            messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
            response_format: { type: 'json_schema', json_schema: { name, strict: true, schema } },
          }),
        });
        if (res.status === 429) resting.set(m, Date.now() + 1000 * Math.min(900, Number(res.headers.get('retry-after')) || 20));
        if (!res.ok) throw new Error(`${m} answered ${res.status}: ${(await res.text()).replace(/org_\w+/g, 'org').slice(0, 400)}`);
        const body = await res.json(), data = JSON.parse(body.choices[0].message.content);
        usage.tokens += body.usage?.total_tokens ?? 0;
        const reply = { data, model: m };
        await mkdir(CACHE, { recursive: true }); await writeFile(file, JSON.stringify(reply));
        return reply;
      } catch (e) { usage.failed++; const why = `${m} ${e.message.match(/answered (\d+)/)?.[1] ?? e.name}`; usage.why[why] = (usage.why[why] ?? 0) + 1; last = e; problems.push(e.message); }
    }
    // Groq allows few requests a minute, so if a model is free again soon, a short wait beats an error.
    const wait = nextFree();
    if (!/ is resting| answered 429/.test(last.message) || Date.now() + wait > giveUp) break;
    last = null; await new Promise(r => setTimeout(r, Math.max(wait, 0) + 100));
  }
  throw new AIBusy(problems.join(' | ') || last.message, Math.max(1, Math.ceil(nextFree() / 1000)));
}
