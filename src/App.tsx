import { useEffect, useRef, useState } from 'react';
import { isReviewDay, lessons, lastDay, reviewBlock } from './lib/data';
import { dueWords, loadProgress, saveProgress, schedule, withUnlock } from './lib/progress';
import { t } from './strings';
import { Learn } from './components/Learn';
import { Trace } from './components/Trace';
import { Test, radicalItem, shuffle, wordItem, type QuizItem } from './components/Test';

type Tab = 'hoc' | 'tap' | 'kiem' | 'on';
const TABS: [Tab, string][] = [
  ['hoc', t.hoc],
  ['tap', t.tapViet],
  ['kiem', t.kiemTra],
  ['on', t.onTap],
];

export function App() {
  const [progress, setProgress] = useState(loadProgress);
  const [day, setDay] = useState(progress.unlocked);
  const [tab, setTab] = useState<Tab>('hoc');
  const lesson = lessons[day - 1];
  const header = useRef<HTMLElement>(null);

  // Học fills the screen below the header, so keep its height in a CSS variable.
  useEffect(() => {
    const el = header.current!;
    const ro = new ResizeObserver(() =>
      document.documentElement.style.setProperty('--top-h', `${el.offsetHeight}px`),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [day, tab]);

  const goDay = (d: number) => {
    setDay(d);
    setTab('hoc');
  };

  const tabs = TABS.filter(([id]) => id !== 'on' || isReviewDay(day));

  // Words go into the review schedule; radicals are only scored.
  const onResult = ({ word }: QuizItem, mistakes: number, gaveUp: boolean) => {
    if (!word) return;
    setProgress((p) => ({
      ...p,
      reviews: { ...p.reviews, [word.hanzi]: schedule(p.reviews[word.hanzi], mistakes, gaveUp) },
    }));
  };

  const finishTest = () =>
    setProgress((p) => withUnlock({ ...p, doneTests: [...new Set([...p.doneTests, day])] }, day, lastDay));
  const finishQuiz = () =>
    setProgress((p) => withUnlock({ ...p, doneQuizzes: [...new Set([...p.doneQuizzes, day])] }, day, lastDay));

  // Kiểm tra: today's words + words due for review. Ôn tập: the block's radicals, then its words.
  const testItems = () => shuffle([...lesson.words, ...dueWords(progress, day)]).map(wordItem);
  const quizItems = () => {
    const block = reviewBlock(day);
    return [
      ...shuffle(block.map((l) => radicalItem(l.radical))),
      ...shuffle(block.flatMap((l) => l.words)).map(wordItem),
    ];
  };

  return (
    <>
      <header className="top" ref={header}>
        <div className="daynav">
          <button className="arrow" aria-label={t.ngayTruoc} disabled={day <= 1} onClick={() => goDay(day - 1)}>
            ‹
          </button>
          <h1>
            {t.ngay} {day}
          </h1>
          <button className="arrow" aria-label={t.ngaySau} disabled={day >= progress.unlocked} onClick={() => goDay(day + 1)}>
            ›
          </button>
        </div>
        <nav className="seg" aria-label={t.cacBuoc}>
          {tabs.map(([id, label]) => (
            <button key={id} className={tab === id ? 'on' : ''} aria-current={tab === id} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </nav>
      </header>
      <main key={`${day}-${tab}`} className={tab === 'hoc' ? 'full' : ''}>
        {tab === 'hoc' && <Learn lesson={lesson} />}
        {tab === 'tap' && <Trace lesson={lesson} onDone={() => setTab('kiem')} />}
        {tab === 'kiem' && <Test items={testItems()} onResult={onResult} onFinish={finishTest} />}
        {tab === 'on' && <Test items={quizItems()} onResult={onResult} onFinish={finishQuiz} />}
      </main>
    </>
  );
}
