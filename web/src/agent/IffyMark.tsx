/** Iffy, drawn flat. The product has the 3D one. A small planet with a question-mark curl. */
export function IffyMark({ title }: { title?: string }) {
  return (
    <svg viewBox="0 0 120 120" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true} className="iffy-mark">
      <g className="i-curl"><path d="M58 33c-1-9 11-10 11-18 0-9-13-10-16-3" fill="none" stroke="#12130f" strokeWidth="5" strokeLinecap="round" /><circle cx="53" cy="11" r="5" fill="#a8321a" /></g>
      <path d="M17 77c-9 9-11 16-7 19 10 7 46-6 73-26 24-18 32-34 26-39-3-3-10-1-19 4" fill="none" stroke="#28485c" strokeWidth="8" strokeLinecap="round" />
      <path d="M60 32c23 0 37 15 37 36 0 22-15 37-37 37S23 90 23 68c0-21 14-36 37-36Z" fill="#d9853b" />
      <path d="M29 90c22 0 57-19 77-43" fill="none" stroke="#28485c" strokeWidth="8" strokeLinecap="round" />
      <g className="i-eyes"><ellipse cx="48" cy="62" rx="5.6" ry="9.5" fill="#12130f" /><ellipse cx="73" cy="62" rx="5.6" ry="9.5" fill="#12130f" /><circle cx="50" cy="58" r="2.2" fill="#fff" /><circle cx="75" cy="58" r="2.2" fill="#fff" /></g>
      <path d="M56 75c2 4 8 4 10 0" fill="none" stroke="#12130f" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}
