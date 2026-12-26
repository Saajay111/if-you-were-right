import gsap from 'gsap';
import { create } from 'zustand';
import { build, settings } from '@core/universe.js';
import { checkGoal } from '@core/inspect.js';
import { ENDLESS, withUnit } from '@core/util.js';
import { clock, seek } from './clock';

export type Say = { part: string; says: string };
export type Saved = { id: string; question: string; title: string | null; icon?: string };
type Ask = { part: string; x: number; y: number };
type State = {
  list: Saved[]; id: string | null; question: string; view: any | null; feed: any[]; error: string | null; refused: { question: string; answer: string | null; note: string | null; retry: boolean } | null;
  u: any | null; run: any | null; values: Record<string, number>; off: string[]; cut: string[]; ghost: { n: number; u: any; run: any; says: string } | null;
  found: number[]; done: string[]; moved: boolean; goals: any[]; active: string | null;
  lines: Say[]; line: number; thinking: boolean; mood: string; ask: Ask | null; offer: { parameter: string; value: number }[]; reading: boolean;
  begin(q: string): Promise<void>; open(id: string): Promise<void>; fresh(): void; retry(): Promise<void>; forget(id: string): void;
  change(v: Record<string, number>): void; toggle(kind: 'off' | 'cut', id: string): void; reset(): void;
  say(lines: Say[], offer?: State['offer']): void; next(): void; hush(): void; askIffy(text: string, about?: string): Promise<boolean>; takeOffer(): void; whatIf(text: string): Promise<boolean>; show(n: number | null): void; set(p: Partial<State>): void;
};
const KEY = 'if-you-were-right.sessions', load = (): Saved[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]'); } catch { return []; } };
const nap = (ms: number) => new Promise(r => setTimeout(r, ms));
const none = { view: null, feed: [], u: null, run: null, values: {}, off: [], cut: [], ghost: null, found: [], done: [], moved: false, goals: [], active: null, lines: [], line: 0, offer: [], ask: null, thinking: false, mood: 'idle', error: null, refused: null };
let stream: EventSource | null = null, travelled: Record<string, [number, number]> = {}, news: number | null = null, firstWinner: any = null;

export const useApp = create<State>((set, get) => {
  async function call(path: string, body?: unknown): Promise<any> {
    try { const r = await fetch(`/api/session${path}`, body ? { method: 'POST', body: JSON.stringify(body) } : undefined), d = await r.json().catch(() => ({ error: 'The server sent something I couldn’t read.' })); return r.ok ? d : { error: d.error, status: r.status }; } catch { return { error: 'I can’t reach the server. Is it still running?' }; }
  }
  const save = (list: Saved[]) => { set({ list }); localStorage.setItem(KEY, JSON.stringify(list)); };
  const input = () => ({ values: get().values, off: get().off, cut: get().cut });
  const still = (id: string) => get().id === id;
  function listen(id: string) {
    stream?.close(); const es = stream = new EventSource(`/api/session/${id}/events`), queue: any[] = []; let going = false;
    es.onmessage = m => { queue.push(JSON.parse(m.data)); if (!going) void drain(); };
    // Agents can be quicker than anyone can follow, so each step stays up for a moment.
    async function drain() {
      going = true;
      while (queue.length && still(id)) {
        const e = queue.shift(); set({ feed: [...get().feed, e] }); await nap(({ routed: 1100, draft: 1500, problems: 1500, repaired: 500, tested: 700 } as any)[e.type] ?? 0); if (!still(id)) break;
        if (e.type === 'phase' && ['ready', 'answered', 'stuck'].includes(e.phase)) await arrive(id);
        if (e.type === 'guide') { es.close(); if (get().u) { const v = get().view; set({ view: { ...v, universe: { ...v.universe, guide: e.guide } } }); greet(e.guide); } }
      }
      going = false;
    }
  }
  async function arrive(id: string) {
    const v = await call(`/${id}`); if (!still(id)) return; if (v.error) { set({ error: v.error }); return; }
    if (v.phase === 'ready') enter(v);
    else if (['answered', 'stuck'].includes(v.phase)) { stream?.close(); const retry = v.phase === 'stuck' || Boolean(v.route?.launch); if (!retry) save(get().list.filter(x => x.id !== id)); set({ ...none, id: retry ? id : null, question: v.question, refused: { question: v.question, answer: v.answer, note: v.trouble?.message ?? null, retry } }); }
  }
  function enter(v: any) {
    const u = build(v.universe.design), values = settings(u.spec, {}), run = u.run({ values }), fits = (g: any) => { try { checkGoal(u, g, { values }); return true; } catch { return false; } }; v.universe.goals = v.universe.goals.filter(fits); // older sessions can have goals about a number that no longer exists
    travelled = {}; firstWinner = run.winner; clock.timed = u.spec.engine !== 'choice'; seek(clock.timed ? 0 : 1, clock.timed);
    save(get().list.map(x => (x.id === v.id ? { ...x, title: v.universe.title, icon: u.spec.icon } : x)));
    set({ view: v, u, run, values, goals: v.universe.goals.map((g: any) => checkGoal(u, g, { values })), mood: 'idle', thinking: false, active: u.spec.parameters[0]?.id ?? null, ghost: null, off: [], cut: [], found: [], done: [], refused: null });
  }
  const greet = (g: any) => get().say([...g.tour, ...(g.first_move ? [{ part: `slider:${g.first_move.parameter}`, says: `Your turn. ${g.first_move.why}` }] : [])]);
  function recount(changed: boolean) {
    const { u, view, ghost, found, done, values } = get(); let run: any; try { run = u.run(input()); } catch { return; }
    const goals = view.universe.goals.map((g: any) => checkGoal(u, g, input())), won = view.universe.goals.filter((g: any, i: number) => goals[i].met && !done.includes(g.id));
    let other = ghost; if (ghost) try { other = { ...ghost, run: ghost.u.run(input()) }; } catch { /* keep the last run that worked */ }
    set({ run, goals, ghost: other }); if (!changed) return; set({ moved: true });
    const fresh = view.universe.discoveries.map((d: any, i: number) => i).filter((i: number) => { if (found.includes(i)) return false; const d = view.universe.discoveries[i], p = u.spec.parameters.find((x: any) => x.id === d.parameter), seen = travelled[d.parameter]; if (d.kind === 'flip' && d.at === undefined) return run.winner && run.winner !== firstWinner; if (!p || !seen) return ['trap', 'steady'].includes(d.kind) && Object.keys(travelled).length > 0; return d.at !== undefined ? seen[0] <= d.at && seen[1] >= d.at : seen[1] - seen[0] >= 0.6 * (p.max - p.min); });
    if (fresh.length || won.length) { set({ found: [...found, ...fresh], done: [...done, ...won.map((g: any) => g.id)] }); if (news) clearTimeout(news); const lines = [...won.map((g: any) => ({ part: `goal:${g.id}`, says: `You did it! ${g.text}` })), ...fresh.map((i: number) => ({ part: view.universe.discoveries[i].parameter ? `slider:${view.universe.discoveries[i].parameter}` : 'stage', says: view.universe.discoveries[i].text }))]; news = window.setTimeout(() => { if (!get().lines.length && !get().thinking) { get().say(lines); if (won.length) { set({ mood: 'done' }); setTimeout(() => get().mood === 'done' && set({ mood: 'talking' }), 1800); } } }, 550); }
    void values;
  }
  return {
    ...none, list: load(), id: null, question: '', reading: false,
    set: p => set(p),
    async begin(q) {
      set({ ...none, id: null, question: q, feed: [], thinking: true, mood: 'thinking' }); const v = await call('', { question: q }); if (v.error) { set({ thinking: false, mood: 'idle', error: v.error }); return; }
      set({ id: v.id }); save([{ id: v.id, question: q, title: null }, ...get().list]); location.hash = `product/${v.id}`; listen(v.id);
    },
    async open(id) {
      stream?.close(); set({ ...none, id, question: get().list.find(x => x.id === id)?.question ?? '', mood: 'thinking' }); const v = await call(`/${id}`); if (!still(id)) return;
      if (v.error) { set({ ...none, id: null, error: v.status === 404 ? 'I can’t find that session any more.' : v.error }); return; }
      set({ question: v.question }); if (!get().list.some(x => x.id === id)) save([{ id, question: v.question, title: v.universe?.title ?? null }, ...get().list]); if (v.phase === 'ready') enter(v); else if (['answered', 'stuck'].includes(v.phase)) await arrive(id); else listen(id);
    },
    fresh() { stream?.close(); set({ ...none, id: null, question: '' }); location.hash = 'product'; },
    async retry() { const id = get().id!; set({ ...none, id, question: get().question, mood: 'thinking' }); const v = await call(`/${id}/launch`, {}); if (v.error) { set({ error: v.error }); await arrive(id); return; } listen(id); },
    forget(id) { save(get().list.filter(x => x.id !== id)); if (get().id === id) get().fresh(); },
    change(v) { for (const [k, x] of Object.entries(v)) { const now = get().values[k], t = travelled[k] ?? [now, now]; travelled[k] = [Math.min(t[0], x), Math.max(t[1], x)]; } set({ values: { ...get().values, ...v }, active: Object.keys(v)[0] }); recount(true); if (clock.timed && !clock.playing && clock.k < 1) seek(clock.k); },
    toggle(kind, id) { const a = get()[kind]; set({ [kind]: a.includes(id) ? a.filter(x => x !== id) : [...a, id] } as any); recount(true); if (clock.k >= 1 && clock.timed) seek(0, true); },
    reset() { set({ values: settings(get().u.spec, {}), off: [], cut: [] }); recount(false); },
    say(lines, offer = []) { set({ lines, line: 0, offer, mood: 'talking', ask: null }); },
    next() { const { line, lines } = get(); if (line + 1 < lines.length) set({ line: line + 1 }); else get().hush(); },
    hush() { set({ lines: [], line: 0, offer: [], mood: 'idle' }); },
    async askIffy(text, about) {
      const { id, view } = get(); set({ thinking: true, mood: 'thinking', lines: [], error: null }); const r = await call(`/${id}/ask`, { text, ...(about && !about.startsWith('goal') && { about }), ...input() }); if (!still(id!)) return true; set({ thinking: false, mood: 'idle' }); if (r.error) { set({ error: r.error }); return false; }
      set({ view: { ...get().view, chat: [...view.chat, r] } }); get().say(r.steps, r.set); return true;
    },
    takeOffer() { const { offer, values } = get(); const o = Object.fromEntries(offer.map(x => [x.parameter, values[x.parameter]])); set({ offer: [] }); gsap.to(o, { ...Object.fromEntries(offer.map(x => [x.parameter, x.value])), duration: 1.3, ease: 'power2.inOut', onUpdate: () => get().change({ ...o }), onComplete: () => { get().change(Object.fromEntries(offer.map(x => [x.parameter, x.value]))); if (clock.timed) seek(0, true); } }); },
    async whatIf(text) {
      const { id, view } = get(); set({ thinking: true, mood: 'working', lines: [], error: null }); const r = await call(`/${id}/whatif`, { text }); if (!still(id!)) return true; set({ thinking: false, mood: 'idle' }); if (r.error) { set({ error: r.error }); return false; }
      set({ view: { ...get().view, ideas: [...view.ideas, r] } }); if (r.difference) get().change(Object.fromEntries(Object.entries(r.difference.values as Record<string, number>).filter(([k]) => get().u.spec.parameters.some((p: any) => p.id === k)))); if (!r.same) get().show(r.n);
      get().say([{ part: r.difference ? `meter:${r.difference.watch}` : 'stage', says: r.story }, ...(r.question ? [{ part: 'stage', says: r.question }] : [])]); return true;
    },
    show(n) { if (n === null) { set({ ghost: null }); return; } const i = get().view.ideas.find((x: any) => x.n === n); try { const u = build(i.design, { wild: true }); set({ ghost: { n, u, run: u.run(input()), says: i.says } }); if (clock.timed) seek(0, true); } catch { set({ error: 'That idea won’t run with these settings.' }); } },
  };
});
/** A number with its unit, or the truth about numbers that never stop. */
export const amount = (v: number, unit?: string): string => (Math.abs(v) >= ENDLESS * 0.5 ? 'endless' : withUnit(v, unit));
/** Colours for whatever is on screen, always the same for the same thing. */
export const PALETTE = ['#28485c', '#a8321a', '#d9853b', '#12130f', '#5f8299', '#cd7a55', '#ecb87c', '#5d5a47', '#16303f', '#6e1d0d', '#7c3f0c', '#93acb8', '#3f3d30', '#c4552f'];
export const tint = (spec: any, id: string) => PALETTE[Math.max(0, spec.entities.findIndex((e: any) => e.id === id)) % PALETTE.length];
export const meterTint = (spec: any, m: any) => { const e = spec.entities.find((x: any) => x.id === m.formula); return e ? tint(spec, e.id) : m.id === 'first_payoff' ? PALETTE[1] : m.id === 'second_payoff' ? PALETTE[0] : m.id.startsWith('rival') ? PALETTE[1] : PALETTE[0]; };
