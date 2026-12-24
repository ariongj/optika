// The nine words of /syze-inteligjente and how wide each one is (in em, Montserrat 800, tracking -0.04em, measured): so each
// is set exactly as wide as the window. The static first screen (scripts/openings/machine.mjs) has the same number for its word.
import { lineWidth } from '@/site/look/Title';

const WIDTH: Record<string, number> = { SHOHIN: 4.01, DËGJOJNË: 5.37, TREGOJNË: 5.36, SEE: 1.87, HEAR: 2.84, SHOW: 3.3, VIDE: 2.43, ČUJU: 2.6, POKAZUJU: 5.58 };
export const wordWidth = (word: string) => WIDTH[word] ?? lineWidth(word, 1) * 1.1;
