import { isReviewDay, lessons, type Word } from './data';

/** Days until the next review, by step. */
export const INTERVALS = [1, 3, 7, 14, 30];

export type Review = { step: number; due: string };
export type Progress = {
  /** Highest day that is open. Finishing that day's test opens the next one. */
  unlocked: number;
  /** Review schedule, keyed by word. */
  reviews: Record<string, Review>;
  /** Days whose Kiểm tra is finished. */
  doneTests: number[];
  /** Review days whose Ôn tập is finished. */
  doneQuizzes: number[];
};

const KEY = 'chu-han-moi-ngay';

export function today(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function addDays(day: string, n: number) {
  const [y, m, d] = day.split('-').map(Number);
  return today(new Date(y, m - 1, d + n));
}

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Progress;
      if (p.unlocked >= 1 && p.reviews) {
        // Older saves have no step records: every day before the open one counts as done.
        const before = Array.from({ length: p.unlocked - 1 }, (_, i) => i + 1);
        return { ...p, doneTests: p.doneTests ?? before, doneQuizzes: p.doneQuizzes ?? before.filter(isReviewDay) };
      }
    }
  } catch {
    /* fall through */
  }
  return { unlocked: 1, reviews: {}, doneTests: [], doneQuizzes: [] };
}

export function saveProgress(p: Progress) {
  localStorage.setItem(KEY, JSON.stringify(p));
}

/**
 * 0–1 mistakes: correct, move to the next interval (1 → 3 → 7 → 14 → 30 days).
 * 2–3 mistakes: shaky, repeat the current interval.
 * 4+ mistakes or "Không nhớ": wrong, back to 1 day.
 * A correct answer before the word is due does not move it forward.
 */
export function schedule(prev: Review | undefined, mistakes: number, gaveUp: boolean, now = today()): Review {
  if (gaveUp || mistakes >= 4) return { step: 0, due: addDays(now, INTERVALS[0]) };
  if (prev && prev.due > now) return prev;
  let step = prev ? prev.step : 0;
  if (mistakes <= 1 && prev) step = Math.min(step + 1, INTERVALS.length - 1);
  return { step, due: addDays(now, INTERVALS[step]) };
}

export const isCorrect = (mistakes: number, gaveUp: boolean) => !gaveUp && mistakes < 4;

/** Words from other open days whose review is due today or earlier. */
export function dueWords(p: Progress, day: number, now = today()): Word[] {
  const out: Word[] = [];
  for (const l of lessons) {
    if (l.day === day || l.day > p.unlocked) continue;
    for (const w of l.words) {
      const r = p.reviews[w.hanzi];
      if (r && r.due <= now) out.push(w);
    }
  }
  return out;
}

/** The next day opens once the day's Kiểm tra (and, on review days, its Ôn tập) is done. */
export function withUnlock(p: Progress, day: number, last: number): Progress {
  const done = p.doneTests.includes(day) && (!isReviewDay(day) || p.doneQuizzes.includes(day));
  return done && day === p.unlocked && day < last ? { ...p, unlocked: day + 1 } : p;
}
