import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { radicalForms, type Lesson, type Radical, type Word } from '../lib/data';
import { hasStrokes } from '../lib/strokes';
import { t } from '../strings';
import { Writer, type WriterHandle } from './Writer';
import { Speaker, CopyButton } from './Buttons';
import { WordHanzi } from './WordHanzi';

const vw = () => Math.min(window.innerWidth, 480);

/** Slide 1: the radical, its forms and how it came about. */
function RadicalSlide({ r }: { r: Radical }) {
  const forms = radicalForms(r);
  const refs = useRef<(WriterHandle | null)[]>([]);
  const big = Math.min(240, Math.round(vw() * 0.58));
  const small = Math.round(big * 0.42);

  const playAll = async () => {
    for (const w of refs.current) await w?.animate();
  };

  return (
    <section className="slide radical">
      <div className="forms">
        {forms.map((f, i) => {
          const size = i === 0 ? big : small;
          return hasStrokes(f) ? (
            <button key={f} className="form" aria-label={`${t.xemThuTuNet} ${f}`} onClick={() => refs.current[i]?.animate()}>
              <Writer ref={(h) => { refs.current[i] = h; }} char={f} size={size} mode="show" grid={false} />
            </button>
          ) : (
            <span key={f} className="form form-text" lang="zh-CN" style={{ fontSize: size * 0.8, width: size, height: size }}>
              {f}
            </span>
          );
        })}
      </div>
      <p className="rad-name">
        <span className="hv">{r.hanViet}</span>
        <span className="py">{r.pinyin}</span>
      </p>
      <p className="rad-meaning">{r.meaning}</p>
      <button className="text-btn" onClick={playAll}>{t.xemThuTuNet}</button>
      <div className="note">
        <h3>{t.cauTao}</h3>
        <p>{r.origin}</p>
      </div>
    </section>
  );
}

/** Wraps every written form of today's radical in the text so it stands out. */
function markRadical(text: string, forms: string[]) {
  const re = new RegExp(`(${forms.map((f) => f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gu');
  return text.split(re).map((part, i) => (forms.includes(part) ? <b key={i} className="mark">{part}</b> : part));
}

/**
 * One word per card. Front: word, meaning, Cấu tạo. Back: example sentences.
 * Tapping the card flips it, unless the tap lands on a button or ends a text selection.
 */
function WordCard({ w, forms }: { w: Word; forms: string[] }) {
  const [flipped, setFlipped] = useState(false);

  const onTap = (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    if (getSelection()?.toString()) return;
    setFlipped((f) => !f);
  };

  return (
    <section className="slide">
      <div className={`card${flipped ? ' flipped' : ''}`} onClick={onTap}>
        <div className="face front" aria-hidden={flipped}>
          <div className="front-word">
            <WordHanzi hanzi={w.hanzi} syllables={w.syllables} className="word-hanzi" />
            <Speaker text={w.hanzi} />
          </div>
          <p className="word-gloss">
            <span className="hv">{w.hanViet}</span> {w.meaning}
          </p>
          <div className="note">
            <h3>{t.cauTao}</h3>
            <p>{markRadical(w.formation, forms)}</p>
          </div>
          <button className="text-btn flip-btn" onClick={() => setFlipped(true)}>
            {t.cauViDu}
          </button>
        </div>
        <div className="face back" aria-hidden={!flipped}>
          <p className="back-word" lang="zh-CN">{w.hanzi}</p>
          <ul className="sentences">
            {w.sentences.map((s) => (
              <li key={s.hanzi}>
                <div className="s-text">
                  <p className="s-hanzi" lang="zh-CN">{s.hanzi}</p>
                  <p className="s-pinyin">{s.pinyin}</p>
                  <p className="s-vi">{s.vi}</p>
                </div>
                <div className="s-actions">
                  <Speaker text={s.hanzi} />
                  <CopyButton text={s.hanzi} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function Learn({ lesson }: { lesson: Lesson }) {
  const forms = radicalForms(lesson.radical);
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const count = lesson.words.length + 1;

  useEffect(() => {
    const el = track.current!;
    const on = () => setActive(Math.round(el.scrollLeft / el.clientWidth));
    el.addEventListener('scroll', on, { passive: true });
    return () => el.removeEventListener('scroll', on);
  }, []);

  const go = (i: number) => {
    const el = track.current!;
    el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });
  };

  // Arrow keys move between cards on a computer.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(Math.min(active + 1, count - 1));
      if (e.key === 'ArrowLeft') go(Math.max(active - 1, 0));
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [active, count]);

  return (
    <div className="learn">
      <div className="track" ref={track}>
        <RadicalSlide r={lesson.radical} />
        {lesson.words.map((w) => (
          <WordCard key={w.hanzi} w={w} forms={forms} />
        ))}
      </div>
      <div className="dots">
        {Array.from({ length: count }, (_, i) => (
          <button key={i} className={i === active ? 'on' : ''} aria-label={`${t.the} ${i + 1}`} onClick={() => go(i)} />
        ))}
      </div>
    </div>
  );
}
