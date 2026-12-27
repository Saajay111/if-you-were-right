/** Text with **names** in bold. */
export const Bold = ({ text }: { text: string }) => <>{text.split('**').map((t, i) => (i % 2 ? <b key={i}>{t}</b> : t))}</>;
