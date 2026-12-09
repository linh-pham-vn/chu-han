import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import HanziWriter from 'hanzi-writer';
import { charDataLoader } from '../lib/strokes';
import { attachBrush } from '../lib/brush';

/**
 * show    – the character, static (tap to animate)
 * animate – plays the stroke order once over a faint outline
 * trace   – quiz over the outline, hint after 1 miss
 * recall  – quiz on a blank grid, hint after 3 misses
 */
export type WriterMode = 'show' | 'animate' | 'trace' | 'recall';
export type WriterHandle = { animate: () => Promise<void> };

type Props = {
  char: string;
  size: number;
  mode: WriterMode;
  grid?: boolean;
  onMistake?: () => void;
  onComplete?: (totalMistakes: number) => void;
};

export const Writer = forwardRef<WriterHandle, Props>(function Writer(
  { char, size, mode, grid = true, onMistake, onComplete },
  ref,
) {
  const pad = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const writer = useRef<HanziWriter | null>(null);
  const cbs = useRef({ onMistake, onComplete });
  cbs.current = { onMistake, onComplete };

  useEffect(() => {
    const node = host.current!;
    node.innerHTML = '';
    const w = HanziWriter.create(node, char, {
      width: size,
      height: size,
      padding: Math.round(size * 0.07),
      showCharacter: mode === 'show',
      showOutline: mode === 'animate' || mode === 'trace',
      strokeColor: '#1f1d1a',
      outlineColor: '#e3ddd2',
      // The learner's ink is painted by attachBrush; Hanzi Writer's own thin line stays invisible.
      drawingColor: 'rgba(0,0,0,0)',
      highlightColor: '#c0503d',
      strokeAnimationSpeed: 1,
      delayBetweenStrokes: 220,
      charDataLoader,
    });
    writer.current = w;
    if (mode === 'animate') w.animateCharacter();
    let detachBrush: (() => void) | undefined;
    if (mode === 'trace' || mode === 'recall') {
      detachBrush = attachBrush(pad.current!, size);
      w.quiz({
        showHintAfterMisses: mode === 'trace' ? 1 : 3,
        onMistake: () => cbs.current.onMistake?.(),
        onComplete: (s) => cbs.current.onComplete?.(s.totalMistakes),
      });
    }
    return () => {
      detachBrush?.();
      w.cancelQuiz();
      writer.current = null;
      node.innerHTML = '';
    };
  }, [char, size, mode]);

  useImperativeHandle(
    ref,
    () => ({
      animate: () =>
        new Promise<void>((resolve) => {
          const w = writer.current;
          if (!w) return resolve();
          w.animateCharacter({ onComplete: () => resolve() });
        }),
    }),
    [],
  );

  return (
    <div ref={pad} className={`writer${mode === 'trace' || mode === 'recall' ? ' drawing' : ''}`} style={{ width: size, height: size }}>
      {grid && (
        <svg className="grid" viewBox="0 0 100 100" aria-hidden="true">
          <rect x="0.5" y="0.5" width="99" height="99" />
          <line x1="50" y1="0" x2="50" y2="100" />
          <line x1="0" y1="50" x2="100" y2="50" />
          <line x1="0" y1="0" x2="100" y2="100" />
          <line x1="100" y1="0" x2="0" y2="100" />
        </svg>
      )}
      <div ref={host} />
    </div>
  );
});
