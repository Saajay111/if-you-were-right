import { useLayoutEffect, useRef, useState } from 'react';
import { nice, withUnit } from '@core/util.js';
/** Axis numbers have little room. */
const short = (v: number) => nice(v).replace(/ (m|b|tr)illion/, (_, k) => k[0].toUpperCase());

export type Series = { id: string; name: string; color: string; values: number[]; dashed?: boolean };
type Props = { times: number[]; series: Series[]; unit?: string; timeUnit?: string; marks?: { t: number; name: string }[]; now?: number; height?: number; most?: number; zero?: boolean; onScrub?: (k: number) => void };
export function ticks(lo: number, hi: number, n = 4) { const raw = (hi - lo) / n || 1, p = 10 ** Math.floor(Math.log10(raw)), s = [1, 2, 2.5, 5, 10].map(k => k * p).find(k => k >= raw) ?? raw; const out: number[] = []; for (let v = Math.ceil(lo / s - 1e-9) * s; v <= hi + s * 1e-6; v += s) out.push(Math.abs(v) < s * 1e-6 ? 0 : v); return out; }
/** Value of a list at a point between 0 and 1 along it. */
export const along = (a: number[], k: number) => { const x = Math.min(1, Math.max(0, k)) * (a.length - 1), i = Math.floor(x); return a[i] + ((a[i + 1] ?? a[i]) - a[i]) * (x - i); };

/** A line chart that draws up to `now`, with the rest of the run faint ahead of it. Drag to move through time. */
export function Chart({ times, series, unit = '', timeUnit = '', marks = [], now = 1, height = 220, most = Infinity, zero = true, onScrub }: Props) {
  const box = useRef<HTMLDivElement>(null), [w, setW] = useState(600), [hover, setHover] = useState<number | null>(null);
  useLayoutEffect(() => { const ro = new ResizeObserver(([e]) => setW(e.contentRect.width)); ro.observe(box.current!); return () => ro.disconnect(); }, []);
  const all = series.flatMap(s => s.values); let lo = Math.max(-most, Math.min(...all)), hi = Math.min(most, Math.max(...all)); if (zero && lo > 0 && lo < hi * 0.6) lo = 0; if (hi - lo < Math.max(1e-9, Math.abs(hi) * 0.02)) { /* nearly flat: show it as flat */ lo -= Math.abs(lo) * 0.1 + 0.5; hi += Math.abs(hi) * 0.1 + 0.5; } hi += (hi - lo) * 0.07;
  const L = 52, R = 14, T = 10, B = 26, end = times.at(-1) || 1, X = (t: number) => L + (t / end) * (w - L - R), Y = (v: number) => height - B - Math.max(-0.05, Math.min(1.04, (v - lo) / (hi - lo))) * (height - T - B), path = (v: number[]) => v.map((y, i) => `${i ? 'L' : 'M'}${X(times[i]).toFixed(1)} ${Y(y).toFixed(1)}`).join('');
  const at = hover ?? now, pick = (e: React.PointerEvent) => { const r = box.current!.getBoundingClientRect(), k = Math.min(1, Math.max(0, (e.clientX - r.left - L) / (w - L - R))); setHover(k); if (e.buttons) onScrub?.(k); };
  const clip = useRef(`c${Math.random().toString(36).slice(2)}`).current, tip = X(at * end) > w * 0.62;
  return (
    <div ref={box} className="chart" style={{ position: 'relative', touchAction: 'pan-y' }} onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => setHover(null)}>
      <svg width={w} height={height} style={{ display: 'block' }}>
        <clipPath id={clip}><rect x="0" y="0" width={X(now * end)} height={height} /></clipPath>
        {ticks(lo, hi).map(v => <g key={v}><line x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} stroke="#ddd0c3" /><text x={L - 8} y={Y(v) + 4} textAnchor="end">{short(v)}</text></g>)}
        {ticks(0, end, Math.max(2, Math.min(6, w / 110))).map(v => <text key={v} x={X(v)} y={height - 8} textAnchor="middle">{nice(v)}</text>)}
        <line x1={L} x2={w - R} y1={height - B} y2={height - B} stroke="#0b0d17" strokeWidth="1.5" />
        {marks.map((m, i) => <g key={i}><line x1={X(m.t)} x2={X(m.t)} y1={T} y2={height - B} stroke="#2b24ff" strokeDasharray="3 4" />{w > 300 ? <text x={X(m.t) + (X(m.t) > w * 0.5 ? -5 : 5)} y={T + 10} textAnchor={X(m.t) > w * 0.5 ? 'end' : 'start'} style={{ fill: '#2b24ff' }}>{m.name}</text> : <path d={`M${X(m.t) - 5} ${T}h10l-5 7z`} fill="#2b24ff"><title>{m.name}</title></path>}</g>)}
        {series.map(s => <g key={s.id} fill="none" strokeLinejoin="round" strokeLinecap="round"><path d={path(s.values)} stroke={s.color} strokeWidth="1.5" opacity=".28" /><path d={path(s.values)} stroke={s.color} strokeWidth="3" strokeDasharray={s.dashed ? '1 7' : undefined} clipPath={`url(#${clip})`} /></g>)}
        <line x1={X(at * end)} x2={X(at * end)} y1={T} y2={height - B} stroke="#0b0d17" strokeWidth="1" opacity={hover === null && now >= 1 ? 0 : 0.5} />
        {series.map(s => <circle key={s.id} cx={X(at * end)} cy={Y(along(s.values, at))} r="4.5" fill="#fff" stroke={s.color} strokeWidth="3" />)}
      </svg>
      {hover !== null && <div className="num" style={{ position: 'absolute', top: 6, [tip ? 'right' : 'left']: tip ? w - X(at * end) + 12 : X(at * end) + 12, background: '#0b0d17', color: '#fff', borderRadius: 8, padding: '7px 10px', fontSize: 12, lineHeight: 1.6, pointerEvents: 'none', whiteSpace: 'nowrap', zIndex: 5 }}><div style={{ opacity: 0.75 }}>{nice(at * end)} {timeUnit}</div>{series.map(s => <div key={s.id}><i style={{ display: 'inline-block', width: 9, height: 9, borderRadius: 9, background: s.color, marginRight: 7 }} />{s.name} {withUnit(along(s.values, at), unit)}</div>)}</div>}
    </div>
  );
}
