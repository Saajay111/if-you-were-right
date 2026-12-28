/**
 * Online, the server forgets everything between requests, so this page keeps each question's events and sends them along.
 * On a laptop the server remembers by itself. It never asks for this, and nothing here is used.
 */
const KEY = 'stranger-worlds.log.', memory = new Map<string, any[]>();
const read = (id: string): any[] | null => { try { const l = JSON.parse(localStorage.getItem(KEY + id) ?? 'null'); return Array.isArray(l) ? l : null; } catch { return null; } };
export const kept = (id: string): any[] | null => { const l = memory.get(id) ?? read(id); if (l) memory.set(id, l); return l; };
export function drop(id: string) { memory.delete(id); try { localStorage.removeItem(KEY + id); } catch { /* storage is switched off */ } }
/** `older` are the questions that may be forgotten when storage is full, oldest last. */
export function keep(id: string, log: any[], older: string[] = []) {
  memory.set(id, log);
  for (const spare = older.filter(x => x !== id); ;) try { localStorage.setItem(KEY + id, JSON.stringify(log)); return; } catch { const last = spare.pop(); if (!last) return; try { localStorage.removeItem(KEY + last); } catch { return; } }
}
export const add = (id: string, event: any, older?: string[]) => { const l = kept(id); if (l) keep(id, [...l, event], older); };

/** Acts like an EventSource, but sends the kept events first. The answer is the work itself, done while we listen. */
export function follow(id: string, again: boolean, older: string[]) {
  const stop = new AbortController(), es = { readyState: 0, onopen: null as null | (() => void), onerror: null as null | (() => void), onmessage: null as null | ((m: { data: string }) => void), close() { es.readyState = 2; stop.abort(); } };
  void (async () => {
    await null; const log = kept(id) ?? []; // whoever called gets to attach its listeners first
    for (const e of log) if (['question', 'routed', 'answer'].includes(e.type)) es.onmessage?.({ data: JSON.stringify(e) });
    try {
      const r = await fetch(`/api/session/${id}/events`, { method: 'POST', body: JSON.stringify({ log, again }), signal: stop.signal }); if (!r.ok || !r.body) throw new Error(String(r.status));
      es.readyState = 1; es.onopen?.(); const from = r.body.pipeThrough(new TextDecoderStream()).getReader(); let text = '', over = false;
      for (;;) {
        const { done, value } = await from.read(); if (done) break; text += value; const parts = text.split('\n\n'); text = parts.pop()!;
        for (const p of parts) if (p.startsWith('data: ')) { const data = p.slice(6), e = JSON.parse(data); add(id, e, older); over = e.type === 'guide' || (e.type === 'phase' && ['ready', 'answered', 'stuck'].includes(e.phase)) || (over && e.type !== 'phase'); es.onmessage?.({ data }); }
      }
      if (!over) throw new Error('cut off'); es.readyState = 2;
    } catch { if (es.readyState !== 2) { es.readyState = 2; es.onerror?.(); } }
  })();
  return es;
}
