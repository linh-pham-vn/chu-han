import { useEffect, useRef, useState } from 'react';
import type { Radical, Word } from '../lib/data';
import { isCorrect } from '../lib/progress';
import { hasStrokes } from '../lib/strokes';
import { t } from '../strings';
import { Writer } from './Writer';
import { WordHanzi } from './WordHanzi';

/** One question: write `hanzi` from its meaning and Hán Việt. */
export type QuizItem = {
  hanzi: string;
  syllables: string[];
  meaning: string;
  hanViet: string;
  /** Set for words, so the result can go into the review schedule. */
  word?: Word;
  isRadical?: boolean;
};

export const wordItem = (w: Word): QuizItem => ({
  hanzi: w.hanzi,
  syllables: w.syllables,
  meaning: w.meaning,
  hanViet: w.hanViet,
  word: w,
});

export const radicalItem = (r: Radical): QuizItem => ({
  hanzi: r.writeAs,
  syllables: [r.pinyin],
  meaning: r.meaning,
  hanViet: r.hanViet,
  isRadical: true,
});

export function shuffle<T>(a: T[]) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

type Props = {
  items: QuizItem[];
  onResult: (item: QuizItem, mistakes: number, gaveUp: boolean) => void;
  onFinish: () => void;
};

/** Meaning + Hán Việt only; write the answer on a blank grid, one character at a time. */
export function Test({ items, onResult, onFinish }: Props) {
  const [pool] = useState(items);
  const [q, setQ] = useState(0);
  const [ci, setCi] = useState(0);
  const [phase, setPhase] = useState<'write' | 'reveal' | 'end'>('write');
  const [wrong, setWrong] = useState<QuizItem[]>([]);
  const mistakes = useRef(0);
  const size = Math.min(300, Math.min(window.innerWidth, 480) - 56);

  const it = pool[q];
  const chars = [...it.hanzi].filter(hasStrokes);

  const finishItem = (gaveUp: boolean) => {
    onResult(it, mistakes.current, gaveUp);
    if (!isCorrect(mistakes.current, gaveUp)) setWrong((l) => [...l, it]);
    setPhase('reveal');
  };

  const advance = () => {
    if (q < pool.length - 1) {
      setQ(q + 1);
      setCi(0);
      mistakes.current = 0;
      setPhase('write');
    } else {
      setPhase('end');
      onFinish();
    }
  };

  useEffect(() => {
    if (phase !== 'reveal') return;
    const id = setTimeout(advance, 2200);
    return () => clearTimeout(id);
  });

  if (phase === 'end') {
    return (
      <div className="result">
        <p className="score">
          {t.dung} {pool.length - wrong.length}/{pool.length}
        </p>
        {wrong.length > 0 && (
          <p className="wrong" lang="zh-CN">
            {wrong.map((x) => (
              <span key={x.hanzi}>{x.hanzi}</span>
            ))}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="practice">
      <p className="prompt">
        {it.meaning} <span className="dash">—</span>{' '}
        <span className="hv">
          {it.isRadical && `${t.bo} `}
          {it.hanViet}
        </span>
      </p>
      {phase === 'write' ? (
        <>
          {chars.length > 1 && (
            <p className="slots" lang="zh-CN">
              {chars.map((c, i) => (
                <span key={i} className={i === ci ? 'on' : ''}>{i < ci ? c : ''}</span>
              ))}
            </p>
          )}
          <Writer
            key={`${q}-${ci}`}
            char={chars[ci]}
            size={size}
            mode="recall"
            onComplete={(m) => {
              mistakes.current += m;
              if (ci < chars.length - 1) setCi(ci + 1);
              else finishItem(false);
            }}
          />
          <div className="actions">
            <button className="btn" onClick={() => finishItem(true)}>
              {t.khongNho}
            </button>
          </div>
        </>
      ) : (
        <button className="reveal" onClick={advance}>
          <WordHanzi hanzi={it.hanzi} syllables={it.syllables} className="reveal-hanzi" />
        </button>
      )}
    </div>
  );
}
