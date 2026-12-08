import lessonsJson from '../data/lessons.json';

export type Sentence = { hanzi: string; pinyin: string; vi: string };
export type Word = {
  hanzi: string;
  pinyin: string;
  syllables: string[];
  hanViet: string;
  meaning: string;
  formation: string;
  sentences: Sentence[];
};
export type Radical = {
  char: string;
  variants: string[];
  hanViet: string;
  pinyin: string;
  meaning: string;
  origin: string;
  /** The form asked for in the review quiz (门 rather than 門). */
  writeAs: string;
};
export type Lesson = { day: number; radical: Radical; words: Word[] };

export const lessons = lessonsJson as Lesson[];
export const lastDay = lessons.length;

/** Every written form of a radical, e.g. 人 亻, or 阜 邑 阝. */
export const radicalForms = (r: Radical) => [
  ...r.char.split('/').map((s) => s.trim()).filter(Boolean),
  ...r.variants,
];

/** Hán Việt syllable for each character of a word. */
export const hanVietOf = (w: Word) => w.hanViet.split(/\s+/);

/** A review quiz follows every 5th day, and the last day. */
export const isReviewDay = (day: number) => day % 5 === 0 || day === lastDay;

/** The days a review quiz covers: back to the previous review day. */
export function reviewBlock(day: number) {
  const from = day === lastDay && day % 5 ? day - (day % 5) + 1 : day - 4;
  return lessons.filter((l) => l.day >= from && l.day <= day);
}
