/** The person who waves. An original drawing: every line is a path, so nothing has to load. */
const INK = '#0c0e24';
const Finger = ({ d }: { d: string }) => <><path d={d} stroke={INK} strokeWidth="31" /><path d={d} stroke="#fff" strokeWidth="20" /></>;
export function Waver() {
  return (
    <svg className="who" viewBox="-14 0 460 720" preserveAspectRatio="xMidYMax meet" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <g className="w-body">
        {/* legs */}
        <path d="M118 560h186l10 170H222l-9-96-10 96h-98Z" fill={INK} stroke={INK} strokeWidth="6" />
        {/* raised arm, turning at the shoulder */}
        <g className="w-arm">
          <path d="M292 352c36 22 52 14 60-22l14-92" stroke={INK} strokeWidth="68" /><path d="M292 352c36 22 52 14 60-22l14-92" stroke="#1b3bff" strokeWidth="56" />
          <g className="w-hand">
            <path d="M366 236v-36" stroke={INK} strokeWidth="46" /><path d="M366 242v-42" stroke="#fff" strokeWidth="34" />
            <path d="M343 236h47" stroke={INK} strokeWidth="26" /><path d="M343 236h47" stroke="#ff1e8a" strokeWidth="15" />
            <Finger d="M346 166l-19-62" /><Finger d="M362 160l-5-74" /><Finger d="M379 160l9-71" /><Finger d="M394 168l24-56" /><Finger d="M344 192l-34-20" />
            <path d="M344 164h50l6 20c0 20-12 32-31 32s-31-12-31-32Z" fill="#fff" stroke="#fff" strokeWidth="14" /><path d="M334 200c4 17 17 26 35 26 20 0 34-12 38-34M352 190c10 8 22 8 32-2" stroke={INK} strokeWidth="5.5" />
          </g>
        </g>
        {/* jumper */}
        <path d="M150 318c-36 10-54 34-58 74l-8 92c10 10 26 12 34 6v82h188l2-160c10-40-8-82-50-94l-44-12h-26Z" fill="#1b3bff" stroke={INK} strokeWidth="6.5" />
        <path d="M118 536h188M112 402l6 90" stroke={INK} strokeWidth="5.5" />
        <g className="w-dots" fill="#fff">{[[160, 372], [204, 396], [250, 366], [276, 420], [150, 440], [214, 462], [262, 492], [176, 502], [234, 420], [286, 372]].map(([x, y], i) => (i % 3 ? <circle key={i} cx={x} cy={y} r="6" /> : <path key={i} d={`M${x - 10} ${y}h20M${x} ${y - 10}v20`} stroke="#fff" strokeWidth="6" />))}</g>
        {/* the other arm holds a small planet */}
        <path d="M112 366c-46 34-62 74-42 102 14 18 40 14 72-4" stroke={INK} strokeWidth="64" /><path d="M112 366c-46 34-62 74-42 102 14 18 40 14 72-4" stroke="#1b3bff" strokeWidth="52" />
        <path d="M140 464c14-10 30-16 48-16" stroke={INK} strokeWidth="42" /><path d="M140 464c14-10 30-16 48-16" stroke="#fff" strokeWidth="31" /><path d="M128 446l12 36" stroke={INK} strokeWidth="6" />
        {/* neck and head */}
        <path d="M184 322v-54h52v54c-6 20-46 20-52 0Z" fill="#fff" stroke={INK} strokeWidth="6" /><path d="M168 312c18 26 66 28 84 0" stroke={INK} strokeWidth="13" /><path d="M170 312c18 23 62 24 80 0" stroke="#ff1e8a" strokeWidth="6" />
        <g className="w-head">
          <path d="M128 176c-22-70 26-128 88-124 64 2 100 54 84 126-6 30 10 48 2 70-22 26-58 20-60-8l-68 2c-8 28-46 30-62 2-6-22 20-40 16-68Z" fill="#e10600" stroke={INK} strokeWidth="6.5" />
          <path d="M150 158c0-30 24-48 62-48s62 20 62 52v36c0 50-28 86-62 86s-62-36-62-86Z" fill="#fff" stroke={INK} strokeWidth="6" />
          <path d="M146 172c-4-58 30-86 70-84 44 2 66 32 62 82-20-6-36-20-46-40-16 24-46 40-86 42Z" fill="#e10600" stroke={INK} strokeWidth="6" />
          <path d="M184 86c10-10 26-14 40-10M170 104c6-8 12-12 18-14" stroke="#fff" strokeWidth="5" />
          <g className="w-eyes"><ellipse cx="188" cy="202" rx="6.5" ry="9" fill={INK} /><ellipse cx="238" cy="202" rx="6.5" ry="9" fill={INK} /></g>
          <path d="M176 184c6-6 16-7 23-3M227 177c8-6 18-5 25 2M212 206l-6 24c2 5 8 6 13 4" stroke={INK} strokeWidth="5" />
          <path d="M190 247c12 15 34 14 44-3-12 4-32 6-44 3Z" fill={INK} stroke={INK} strokeWidth="5" />
          <circle cx="172" cy="228" r="9" fill="#ff1e8a" opacity=".55" /><circle cx="254" cy="226" r="9" fill="#ff1e8a" opacity=".55" />
        </g>
        <g className="w-planet"><circle cx="196" cy="398" r="29" fill="#ff1e8a" stroke={INK} strokeWidth="6" /><path d="M172 407c-19 11-29 21-25 28 6 9 43-4 74-24 25-16 38-33 32-40-4-5-17-2-33 6" stroke={INK} strokeWidth="13" /><path d="M172 407c-19 11-29 21-25 28 6 9 43-4 74-24 25-16 38-33 32-40-4-5-17-2-33 6" stroke="#fff" strokeWidth="4.5" /><path d="M182 386c4-6 9-9 16-10" stroke="#fff" strokeWidth="5" /></g>
      </g>
    </svg>
  );
}
