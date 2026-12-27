import { useMemo, useState } from 'react';
import { build } from '@core/universe.js';
import { nice } from '@core/util.js';
import { Chart } from '../ui/Chart';
import { Slider } from '../ui/Slider';

/** A real universe, run by the real engine in the page. The second line is a student's idea with its own rule. */
const LAKE = { engine: 'system', title: 'The lake', parameters: [{ id: 'boats', name: 'Fishing boats', unit: 'boats', min: 0, max: 50, start: 26 }], entities: [{ id: 'fish', name: 'Fish', unit: 'fish', look: 'animal', start: '300', rule: '0.4*fish*(1-fish/500)-0.01*boats*fish' }], time: { unit: 'years', length: 40, smooth: true } };
const model = build(LAKE), idea = build({ ...LAKE, entities: [{ ...LAKE.entities[0], rule: '0.4*fish*(1-fish/500)' }] });
export function TwoWorlds() {
  const [boats, set] = useState(26), [a, b] = useMemo(() => [model.run({ values: { boats } }), idea.run({ values: { boats } })], [boats]), left = a.entities.fish.at(-1);
  return (
    <div className="plate">
      <div style={{ display: 'flex', gap: 22, flexWrap: 'wrap', fontWeight: 600, marginBottom: 8 }}><span style={{ color: 'var(--night)' }}>The model</span><span style={{ color: '#2b24ff' }}>“There are always more fish”</span></div>
      <Chart times={a.times} timeUnit="years" unit="fish" height={290} series={[{ id: 'you', name: 'Your idea', color: '#7c86ff', values: b.entities.fish }, { id: 'model', name: 'The model', color: '#1a1f3d', values: a.entities.fish }]} />
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, marginTop: 14, fontWeight: 600 }}><span>Fishing boats <span className="num" style={{ fontWeight: 400 }}>{boats}</span></span><span className="num" style={{ fontWeight: 400 }}>{left < 1 ? 'No fish left' : `${nice(left)} fish left`}</span></div>
      <Slider p={{ ...model.spec.parameters[0], step: 1 }} value={boats} onChange={set} color="var(--accent)" />
    </div>
  );
}
