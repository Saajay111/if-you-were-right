/** Iffy, drawn flat. The product has the 3D one. A small planet with a question-mark curl. */
export function IffyMark({ title }: { title?: string }) {
  return (
    <svg viewBox="0 0 120 120" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true} className="iffy-mark">
      <g className="i-curl"><path d="M58 33c-1-9 11-10 11-18 0-9-13-10-16-3" fill="none" stroke="#0b0d17" strokeWidth="5" strokeLinecap="round" /><circle cx="53" cy="11" r="5" fill="#2b24ff" /></g>
      <path d="M17 77c-9 9-11 16-7 19 10 7 46-6 73-26 24-18 32-34 26-39-3-3-10-1-19 4" fill="none" stroke="#0b0d17" strokeWidth="7" strokeLinecap="round" />
      <circle cx="60" cy="68" r="37" fill="#2b24ff" />
      <path d="M29 90c22 0 57-19 77-43" fill="none" stroke="#0b0d17" strokeWidth="7" strokeLinecap="round" />
      <g className="i-eyes" fill="#faf0e6"><ellipse cx="48" cy="61" rx="5" ry="9" /><ellipse cx="72" cy="61" rx="5" ry="9" /></g>
    </svg>
  );
}
