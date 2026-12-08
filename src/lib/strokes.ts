import strokesJson from '../data/strokes.json';

type CharData = { strokes: string[]; medians: number[][][]; radStrokes?: number[] };
const strokes = strokesJson as Record<string, CharData>;

export const hasStrokes = (c: string) => c in strokes;
export const getStrokes = (c: string) => strokes[c];

/** Hanzi Writer loader: all data is bundled, so it works offline. */
export function charDataLoader(c: string, onLoad: (d: CharData) => void, onError: (e?: unknown) => void) {
  const d = strokes[c];
  if (d) onLoad(d);
  else onError(new Error(c));
}
