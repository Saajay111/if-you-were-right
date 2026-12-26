/** The same picture as in the scene, for lists and labels. */
export const Pic = ({ look, size = 22, className = '' }: { look?: string | null; size?: number; className?: string }) => (look ? <img className={`pic ${className}`} src={`/things/${look}.svg`} width={size} height={size} alt="" draggable={false} loading="lazy" /> : null);
