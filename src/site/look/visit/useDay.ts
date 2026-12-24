// The bright room (look/light.css): a page or a section that is black on phones stands on a light ground from 1024 px.
import { useWide } from '@/site/look/ground';

/**
 * `<section data-ground={day.ground} className={cn('lk-ground …', day.tone)}>`: black below 1024 px, `light` from there on.
 * `lk-day` turns what the parts inside say about themselves for black the other way round.
 */
export function useDay(light: 'white' | 'soft' | 'grey' = 'white') {
  const day = useWide();
  return day ? { day, ground: light, tone: 'lk-day' } : { day, ground: 'dark' as const, tone: 'on-dark' };
}
