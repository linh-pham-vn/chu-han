import { useMemo, useRef, useState } from 'react';
import { hanVietOf, type Lesson } from '../lib/data';
import { hasStrokes } from '../lib/strokes';
import { t } from '../strings';
import { Writer, type WriterHandle, type WriterMode } from './Writer';

const MODES: WriterMode[] = ['animate', 'trace', 'recall'];

/** Every character of today's words, once each: watch → trace → write from memory. */
export function Trace({ lesson, onDone }: { lesson: Lesson; onDone: () => void }) {
  const items = useMemo(() => {
    const seen = new Set<string>();
    const out: { c: string; hv: string }[] = [];
    for (const w of lesson.words) {
      const hv = hanVietOf(w);
      [...w.hanzi].forEach((c, i) => {
        if (!seen.has(c) && hasStrokes(c)) {
          seen.add(c);
          out.push({ c, hv: hv[i] ?? '' });
        }
      });
    }
    return out;
  }, [lesson]);

  const [i, setI] = useState(0);
  const [step, setStep] = useState(0);
  const writer = useRef<WriterHandle>(null);
  const size = Math.min(300, Math.min(window.innerWidth, 480) - 56);
  const item = items[i];

  const next = () => {
    if (step < 2) setStep(step + 1);
    else if (i < items.length - 1) {
      setI(i + 1);
      setStep(0);
    } else onDone();
  };

  return (
    <div className="practice">
      <p className="practice-hv">{item.hv}</p>
      <p className="steps">
        {[0, 1, 2].map((n) => (
          <span key={n} className={n === step ? 'on' : ''}>
            {n + 1}/3
          </span>
        ))}
      </p>
      <Writer key={`${i}-${step}`} ref={writer} char={item.c} size={size} mode={MODES[step]} />
      <div className="actions">
        {step === 0 && (
          <button className="btn" onClick={() => writer.current?.animate()}>
            {t.xemLai}
          </button>
        )}
        <button className="btn primary" onClick={next}>
          {t.tiep}
        </button>
      </div>
    </div>
  );
}
