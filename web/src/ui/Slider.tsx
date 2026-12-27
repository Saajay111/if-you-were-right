import { withUnit } from '@core/util.js';
export function Slider({ p, value, onChange, color = 'var(--night)' }: { p: any; value: number; onChange: (v: number) => void; color?: string }) {
  return <input className="slider" type="range" aria-label={p.name} aria-valuetext={withUnit(value, p.unit)} min={p.min} max={p.max} step={p.step} value={value} onChange={e => onChange(Number(e.target.value))} style={{ ['--c' as any]: color, ['--at' as any]: `${((value - p.min) / (p.max - p.min)) * 100}%` }} />;
}
