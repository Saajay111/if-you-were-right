// The web server: a small API, a live event stream, and the files the browser needs. No packages.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { askMore, create, follow, hosted, launch, open, Problem, reopen, run, tryGoal, view, whatIf } from './session.js';
import { MODELS, usage, ready } from './groq.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.woff': 'font/woff', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.txt': 'text/plain' };
const send = (res, status, data) => res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(data));

async function body(req) {
  let text = ''; req.setEncoding('utf8'); // letters like é or 你 can arrive split between two parts
  for await (const part of req) { text += part; if (text.length > (hosted() ? 2e6 : 10000)) /* on Vercel the page sends its events along */ throw new Problem('Too much text', 413); }
  let data; try { data = JSON.parse(text || '{}'); } catch { throw new Problem('That was not valid JSON'); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Problem('That was not valid JSON');
  return data;
}
function stream(req, res, s) {
  res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' });
  const write = e => res.write(`id: ${e.n}\ndata: ${JSON.stringify(e)}\n\n`), last = Number(req.headers['last-event-id'] ?? -1);
  s.events.filter(e => e.n > last).forEach(write);
  s.bus.on('event', write);
  const beat = setInterval(() => res.write(': still here\n\n'), 15000);
  res.on('close', () => { clearInterval(beat); s.bus.off('event', write); });
}
/** The same for Vercel: the work happens while the page listens, and the page sends what it already has. */
async function live(res, s, had, again) {
  if (again && s.route?.harmful) throw new Problem('I can’t build a universe for that one.', 422);
  res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store, no-transform', 'x-accel-buffering': 'no' });
  const write = e => res.write(`data: ${JSON.stringify(e)}\n\n`), beat = setInterval(() => res.write(': still here\n\n'), 10000);
  if (!again) s.events.slice(had).forEach(write);
  s.bus.on('event', write); try { await follow(s, again); } finally { clearInterval(beat); s.bus.off('event', write); res.end(); }
}
/** Only public/ and core/ can be read. core/ is shared so the browser runs the same universes. */
async function file(res, path, onlyHead) {
  const wanted = resolve(ROOT, `.${path.startsWith('/core/') ? path : `/public${path === '/' ? '/index.html' : path}`}`);
  if (!['core', 'public'].some(d => wanted.startsWith(resolve(ROOT, d) + sep))) throw new Problem('Not found', 404);
  let data; try { data = await readFile(wanted); } catch { throw new Problem('Not found', 404); }
  res.writeHead(200, { 'content-type': TYPES[extname(wanted)] ?? 'application/octet-stream', 'content-length': data.length }).end(onlyHead ? undefined : data);
}

export const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(req.url.split(/[?#]/)[0]), [, api, thing, id, action] = path.split('/'), post = req.method === 'POST';
    if (api !== 'api') { if (!['GET', 'HEAD'].includes(req.method)) throw new Problem('Not found', 404); return await file(res, path, req.method === 'HEAD'); }
    if (thing === 'health') return send(res, 200, { ok: true, ai: ready(), models: MODELS, usage });
    if (thing !== 'session') throw new Problem('Not found', 404);
    if (!id && post) { const b = await body(req); return send(res, 201, create(b.question, b.mode)); }
    const b = post ? await body(req) : {}, s = hosted() && b.log ? reopen(id, b.log) : await open(id);
    if (hosted() && action === 'events' && post) return await live(res, s, b.log?.length ?? 0, Boolean(b.again));
    if (!action && (!post || hosted())) return send(res, 200, view(s));
    if (action === 'events' && !post) return stream(req, res, s);
    if (post && action === 'whatif') return send(res, 200, await whatIf(s, b.text));
    if (post && action === 'run') return send(res, 200, run(s, b));
    if (post && action === 'goal') return send(res, 200, tryGoal(s, b));
    if (post && action === 'ask') return send(res, 200, await askMore(s, b));
    if (post && action === 'launch') return send(res, 200, launch(s, b.engine));
    throw new Problem('Not found', 404);
  } catch (e) {
    if (res.headersSent) return res.end();
    if (e instanceof Problem) return send(res, e.status, { error: e.message, ...(e.retryIn && { retryIn: e.retryIn }) });
    if (e instanceof URIError) return send(res, 400, { error: 'Bad address' });
    console.error(e); send(res, 500, { error: 'Something went wrong on our side' });
  }
});
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  if (!ready()) { console.error('This app needs AI. Add GROQ_API_KEY=your-key to the .env file, then run npm start again.'); process.exit(1); }
  const port = Number(process.env.PORT) || 8000, host = process.env.HOST || '127.0.0.1';
  server.listen(port, host, () => console.log(`Stranger Worlds is running at http://localhost:${port}`));
}
