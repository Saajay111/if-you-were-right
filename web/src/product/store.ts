import gsap from 'gsap';
import { create } from 'zustand';
import { build, settings } from '@core/universe.js';
import { tell } from '@core/story.js';
import { ENDLESS, withUnit } from '@core/util.js';
import { clock, seek } from './clock';
import { add, drop, follow, keep, kept } from './kept';

export type Say = { part: string; says: string; why?: string; step?: number };
/** One cause and what it did, measured by core/story.js. */
export type Step = { id: string; says: string; parts: string[]; from: number; to: number; change?: { from: number; to: number; end?: number; unit: string } };
export type Saved = { id: string; question: string; title: string | null; icon?: string };
type Ask = { part: string; x: number; y: number };
type State = {
  list: Saved[]; id: string | null; question: string; view: any | null; feed: any[]; error: string | null; refused: { question: string; answer: string | null; note: string | null; retry: boolean; harmful?: boolean } | null;
  u: any | null; run: any | null; values: Record<string, number>; off: string[]; cut: string[]; ghost: { n: number; u: any; run: any; says: string } | null;
  found: number[]; story: Step[]; step: number | null; base: any | null;
  lines: Say[]; line: number; thinking: boolean; mood: string; ask: Ask | null; offer: { parameter: string; value: number }[]; reading: boolean;
  begin(q: string): Promise<void>; open(id: string): Promise<void>; fresh(): void; retry(): Promise<void>; forget(id: string): void;
  change(v: Record<string, number>): void; toggle(kind: 'off' | 'cut', id: string): void; reset(): void;
  say(lines: Say[], offer?: State['offer']): void; walk(from?: number): void; next(): void; hush(): void; askIffy(text: string, about?: string): Promise<boolean>; takeOffer(): void; whatIf(text: string): Promise<boolean>; show(n: number | null): void; set(p: Partial<State>): void;
};
/** Questions saved before the app was renamed are still found under its old name. */
const KEY = 'stranger-worlds.sessions', OLD_KEY = 'if-you-were-right.sessions', load = (): Saved[] => { try { const l = JSON.parse(localStorage.getItem(KEY) ?? localStorage.getItem(OLD_KEY) ?? '[]'); return Array.isArray(l) ? l.filter(x => typeof x?.id === 'string' && typeof x.question === 'string') : []; } catch { return []; } };
const nap = (ms: number) => new Promise(r => setTimeout(r, ms));
const none = { view: null, feed: [], u: null, run: null, values: {}, off: [], cut: [], ghost: null, found: [], story: [], step: null, base: null, lines: [], line: 0, offer: [], ask: null, thinking: false, mood: 'idle', error: null, refused: null };
let stream: EventSource | ReturnType<typeof follow> | null = null, travelled: Record<string, [number, number]> = {}, news: number | null = null, visit = 0, touched = false;
const LOST = 'I can’t reach the server. Is it still running?';
/** Change the address without going anywhere, so that the same question can be clicked again. */
const leave = () => { if (location.hash.startsWith('#product/')) history.replaceState(null, '', '#product'); };

export const useApp = create<State>((set, get) => {
  async function call(path: string, body?: unknown): Promise<any> {
    const log = kept(path.split('/')[1] ?? ''); if (log) body = { ...(body as object), log };
    try { const r = await fetch(`/api/session${path}`, body ? { method: 'POST', body: JSON.stringify(body) } : undefined), d = await r.json().catch(() => ({ error: 'The server sent something I couldn’t read.' })); return r.ok ? d : { error: d.error, status: r.status }; } catch { return { error: LOST }; }
  }
  const save = (list: Saved[]) => { set({ list }); try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* storage is full or switched off: the list lasts until the page closes */ } };
  const input = () => ({ values: get().values, off: get().off, cut: get().cut });
  const still = (id: string) => get().id === id;
  let ride: gsap.core.Tween | null = null, slide: gsap.core.Tween | null = null;
  /** Stop everything that is still moving, so nothing from one question runs on into the next. */
  const settle = () => { stream?.close(); ride?.kill(); slide?.kill(); if (news) clearTimeout(news); news = null; touched = false; return ++visit; };
  const older = () => get().list.map(x => x.id);
  function listen(id: string, again = false) {
    stream?.close(); const mine = kept(id), es = stream = mine ? follow(id, again, older()) : new EventSource(`/api/session/${id}/events`), queue: any[] = []; let going = false, lost = 0;
    es.onopen = () => { clearTimeout(lost); lost = 0; if (still(id) && get().error === LOST) set({ error: null }); };
    es.onerror = () => { if (!still(id) || stream !== es) return es.close(); if (es.readyState === 2) void (mine ? regain(id) : arrive(id)); else lost ||= window.setTimeout(() => { if (still(id) && stream === es) set({ error: LOST }); }, 5000); }; // it keeps trying by itself
    es.onmessage = m => { queue.push(JSON.parse(m.data)); if (!going) void drain(); };
    // Agents can be quicker than anyone can follow, so each step stays up for a moment.
    async function drain() {
      going = true;
      while (queue.length && still(id)) {
        const e = queue.shift(), over = Boolean(get().u) || queue.some(x => x.type === 'designing'); if (stream !== es) break; // a new attempt starts with a clean page
        set({ feed: [...(e.type === 'designing' ? get().feed.filter(x => ['question', 'routed', 'answer'].includes(x.type)) : get().feed), e] }); await nap(over ? 0 : ({ routed: 900, designing: 700, draft: 1500, checked: 1300, trial: 160, problems: 1900, repaired: 600, tested: 1100, staged: 1400 } as any)[e.type] ?? 0); if (!still(id) || stream !== es) break;
        if (!get().u && e.type === 'phase' && ['ready', 'answered', 'stuck'].includes(e.phase)) await arrive(id);
        if (e.type === 'guide') { es.close(); if (get().u) { const v = get().view; set({ view: { ...v, universe: { ...v.universe, guide: e.guide } } }); greet(e.guide); } }
      }
      going = false;
    }
  }
  /** Online, a connection that broke doesn't come back by itself. */
  async function regain(id: string) {
    if (get().u) return; // the model is already open, only the reasons are missing
    if (kept(id)?.length === 1) { set({ error: LOST }); await nap(3000); if (still(id)) listen(id); return; }
    await arrive(id); if (still(id) && get().error === LOST) { await nap(3000); if (still(id)) void regain(id); }
  }
  async function arrive(id: string) {
    const v = await call(`/${id}`); if (!still(id)) return; if (v.error) { if (v.status === 404) { settle(); leave(); set({ ...none, id: null, error: 'I can’t find that session any more.' }); } else set({ error: v.error }); return; }
    if (v.phase === 'ready') enter(v);
    else if (['answered', 'stuck'].includes(v.phase)) { stream?.close(); const retry = v.phase === 'stuck' || Boolean(v.route?.launch); if (!retry) { drop(id); save(get().list.filter(x => x.id !== id)); leave(); } set({ ...none, id: retry ? id : null, question: v.question, refused: { question: v.question, answer: v.answer, note: v.trouble?.message ?? null, retry, harmful: Boolean(v.route?.harmful) } }); }
  }
  function enter(v: any) {
    let u: any, values: any, run: any; try { u = build(v.universe.design); values = settings(u.spec, {}); run = u.run({ values }); } catch { leave(); set({ ...none, id: null, error: 'That one was made by an older version and can’t be opened any more. Ask it again to build a new one.' }); return; }
    travelled = {}; clock.timed = u.spec.engine !== 'choice'; seek(clock.timed ? 0 : 1, clock.timed);
    save(get().list.map(x => (x.id === v.id ? { ...x, title: v.universe.title, icon: u.spec.icon } : x)));
    set({ view: v, u, run, base: run, values, story: tell(u, run), step: null, mood: 'idle', thinking: false, ghost: null, off: [], cut: [], found: [], refused: null });
  }
  const lines = (from = 0): Say[] => { const why = get().view.universe.guide?.why ?? {}; return get().story.slice(from).map((s, i) => ({ part: s.parts[0], says: s.says, why: why[s.id], step: from + i })); };
  const greet = (g: any) => {
    if (touched || get().ask) { set({ lines: get().lines.map(l => (l.step === undefined ? l : { ...l, why: g.why?.[get().story[l.step]?.id] })) }); return; } // never talk over someone who has already started
    get().say([...(hello(g) ? [{ part: 'stage', says: hello(g) }] : []), ...lines(), ...(g.first_move ? [{ part: `slider:${g.first_move.parameter}`, says: `Your turn. ${g.first_move.why}` }] : [])]);
  };
  /** Iffy opens by saying what it built and why it has that shape. */
  const hello = (g: any): string => get().u.spec.scene?.what || g.welcome;
  /** Shows a line. If it explains a step, the run plays through exactly the moments that step is about. */
  const show = (i: number) => {
    const { lines: all, story } = get(), n = all[i]?.step ?? null, s = n === null ? null : story[n]; ride?.kill(); set({ line: i, step: n }); if (!s || !clock.timed) return;
    const o = { k: s.from }; seek(s.from, false); ride = gsap.to(o, { k: s.to, delay: 0.7, duration: Math.min(4.5, 1.6 + (s.to - s.from) * 5), ease: 'sine.inOut', onUpdate: () => seek(o.k, false) });
  };
  function recount(changed: boolean) {
    const { u, view, ghost, found, values } = get(); let run: any; try { run = u.run(input()); } catch { return; }
    let other = ghost; if (ghost) try { other = { ...ghost, run: ghost.u.run(input()) }; } catch { /* keep the last run that worked */ }
    set({ run, ghost: other, story: tell(u, run) }); if (!changed) return;
    // Sudden surprises are worth saying out loud. Plain "more of this, less of that" is already in the panel.
    const fresh = view.universe.discoveries.map((_: any, i: number) => i).filter((i: number) => { const d = view.universe.discoveries[i], seen = travelled[d.parameter]; return !found.includes(i) && d.at !== undefined && seen && seen[0] <= d.at && seen[1] >= d.at && u.spec.parameters.some((p: any) => p.id === d.parameter); });
    if (fresh.length) { set({ found: [...found, ...fresh] }); if (news) clearTimeout(news); const said = fresh.map((i: number) => { const d = view.universe.discoveries[i], hit = u.spec.entities?.find((e: any) => e.id === d.watch || e.name === d.name); return { part: hit ? `entity:${hit.id}` : `slider:${d.parameter}`, says: d.text.replace(/"([^"]+)"/g, '**$1**') }; }); news = window.setTimeout(() => { if (!get().lines.length && !get().thinking) get().say(said); }, 900); }
    void values;
  }
  return {
    ...none, list: load(), id: null, question: '', reading: false,
    set: p => set(p),
    async begin(q) {
      const mine = settle(); set({ ...none, id: null, question: q, feed: [], thinking: true, mood: 'thinking' }); const v = await call('', { question: q }); if (v.log) keep(v.id, v.log, older()); if (visit !== mine) { if (!v.error) save([{ id: v.id, question: q, title: null }, ...get().list]); return; } if (v.error) { leave(); set({ thinking: false, mood: 'idle', error: v.error }); return; }
      set({ id: v.id }); save([{ id: v.id, question: q, title: null }, ...get().list]); location.hash = `product/${v.id}`; listen(v.id);
    },
    async open(id) {
      settle(); set({ ...none, id, question: get().list.find(x => x.id === id)?.question ?? '', mood: 'thinking' }); const v = await call(`/${id}`); if (!still(id)) return;
      if (v.error) { leave(); set({ ...none, id: null, error: v.status === 404 ? 'I can’t find that session any more.' : v.error }); return; }
      set({ question: v.question }); if (!get().list.some(x => x.id === id)) save([{ id, question: v.question, title: v.universe?.title ?? null }, ...get().list]); if (v.phase === 'ready') { enter(v); if (!v.universe.guide && still(id)) listen(id); } else if (['answered', 'stuck'].includes(v.phase)) await arrive(id); else listen(id);
    },
    fresh() { settle(); set({ ...none, id: null, question: '' }); location.hash = 'product'; },
    async retry() { const id = get().id!; settle(); set({ ...none, id, question: get().question, mood: 'thinking' }); if (kept(id)) { listen(id, true); return; } const v = await call(`/${id}/launch`, {}); if (!still(id)) return; if (v.error) { set({ error: v.error }); await arrive(id); return; } listen(id); },
    forget(id) { drop(id); save(get().list.filter(x => x.id !== id)); if (get().id === id) get().fresh(); },
    change(v) { touched = true; slide?.kill(); if (get().lines.length) { set({ lines: [], line: 0, step: null, offer: [], mood: 'idle' }); } ride?.kill(); for (const [k, x] of Object.entries(v)) { const now = get().values[k], t = travelled[k] ?? [now, now]; travelled[k] = [Math.min(t[0], x), Math.max(t[1], x)]; } set({ values: { ...get().values, ...v } }); recount(true); if (clock.timed) seek(get().u.spec.engine === 'steps' ? 0 : 1, get().u.spec.engine === 'steps'); }, // the end of the run answers at once
    toggle(kind, id) { touched = true; slide?.kill(); const a = get()[kind]; set({ [kind]: a.includes(id) ? a.filter(x => x !== id) : [...a, id] } as any); recount(true); if (clock.k >= 1 && clock.timed) seek(0, true); },
    reset() { slide?.kill(); set({ values: settings(get().u.spec, {}), off: [], cut: [] }); recount(false); },
    say(lines, offer = []) { set({ lines, line: 0, offer, mood: 'talking', ask: null }); show(0); },
    walk(from = 0) { touched = true; get().say(lines(from)); },
    next() { const { line, lines } = get(); if (line + 1 < lines.length) show(line + 1); else get().hush(); },
    hush() { touched = true; const was = get().step; ride?.kill(); set({ lines: [], line: 0, step: null, offer: [], mood: 'idle' }); if (was !== null && clock.timed && clock.k < 1) seek(clock.k, true); },
    async askIffy(text, about) {
      const { id, view } = get(); touched = true; ride?.kill(); set({ thinking: true, mood: 'thinking', lines: [], line: 0, step: null, offer: [], error: null }); const r = await call(`/${id}/ask`, { text, ...(about && { about }), ...input() }); if (!still(id!)) return true; set({ thinking: false, mood: 'idle' }); if (r.error) { set({ error: r.error }); return false; }
      add(id!, { type: 'reply', ...r }, older()); set({ view: { ...get().view, chat: [...view.chat, r] } }); get().say(r.steps, r.set); return true;
    },
    takeOffer() { const { offer, values } = get(); const o = Object.fromEntries(offer.map(x => [x.parameter, values[x.parameter]])); set({ offer: [] }); const id = get().id!, move = (v: Record<string, number>) => { if (still(id) && get().u) { const t = slide; slide = null; get().change(v); slide = t; } }; slide?.kill(); slide = gsap.to(o, { ...Object.fromEntries(offer.map(x => [x.parameter, x.value])), duration: 1.3, ease: 'power2.inOut', onUpdate: () => move({ ...o }), onComplete: () => { move(Object.fromEntries(offer.map(x => [x.parameter, x.value]))); if (still(id) && clock.timed) seek(0, true); } }); },
    async whatIf(text) {
      const { id, view } = get(); touched = true; ride?.kill(); set({ thinking: true, mood: 'working', lines: [], line: 0, step: null, offer: [], error: null }); const r = await call(`/${id}/whatif`, { text }); if (!still(id!)) return true; set({ thinking: false, mood: 'idle' }); if (r.error) { set({ error: r.error }); return false; }
      add(id!, { type: 'idea', ...r }, older()); set({ view: { ...get().view, ideas: [...view.ideas, r] } }); if (r.difference) get().change(Object.fromEntries(Object.entries(r.difference.values as Record<string, number>).filter(([k]) => get().u.spec.parameters.some((p: any) => p.id === k)))); if (!r.same) get().show(r.n);
      get().say([{ part: r.difference ? `meter:${r.difference.watch}` : 'stage', says: r.story }, ...(r.question ? [{ part: 'stage', says: r.question }] : [])]); return true;
    },
    show(n) { if (n === null) { set({ ghost: null }); return; } const i = get().view.ideas.find((x: any) => x.n === n); try { const u = build(i.design, { wild: true }); set({ ghost: { n, u, run: u.run(input()), says: i.says } }); if (clock.timed) seek(0, true); } catch { set({ error: 'That idea won’t run with these settings.' }); } },
  };
});
/** A number with its unit, or the truth about numbers that never stop. */
export const amount = (v: number, unit?: string): string => (Math.abs(v) >= ENDLESS * 0.5 ? 'endless' : withUnit(v, unit));
/** Colours for whatever is on screen, always the same for the same thing. */
export const PALETTE = ['#2b24ff', '#0b0d17', '#7c86ff', '#8c8078', '#17128c', '#5b5f75', '#a9b0ff', '#b8a999', '#4b45ff', '#343749', '#5b62c9', '#c9bdb1', '#2a2f55', '#8b90b8'];
export const tint = (spec: any, id: string) => PALETTE[Math.max(0, spec.entities.findIndex((e: any) => e.id === id)) % PALETTE.length];
export const meterTint = (spec: any, m: any) => { const e = spec.entities.find((x: any) => x.id === m.formula); return e ? tint(spec, e.id) : m.id === 'first_payoff' ? PALETTE[1] : m.id === 'second_payoff' ? PALETTE[0] : m.id.startsWith('rival') ? PALETTE[1] : PALETTE[0]; };
/** The parts Iffy is explaining right now. Everything else steps back. */
export const useFocus = () => useApp(s => (s.step === null ? null : s.story[s.step]?.parts ?? null));
