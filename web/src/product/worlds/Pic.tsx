import { useEffect, useState } from 'react';
import { isFlag, tonedUrl } from './tone';

/** The same picture as in the scene, for lists and labels. */
export function Pic({ look, size = 22, className = '' }: { look?: string | null; size?: number; className?: string }) {
  const [src, setSrc] = useState<string>();
  useEffect(() => { let on = true; setSrc(undefined); if (look) { if (isFlag(look)) setSrc(`/things/${look}.svg`); else void tonedUrl(look).then(u => { if (on) setSrc(u); }); } return () => { on = false; }; }, [look]);
  return look ? <img className={`pic ${className}`} src={src} width={size} height={size} alt="" draggable={false} style={src ? undefined : { visibility: 'hidden' }} /> : null;
}
