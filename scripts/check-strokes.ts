/**
 * Checks that every character in src/data/lessons.json has stroke data in
 * hanzi-writer-data. Lists any that don't.
 *   - word characters: needed for tracing and the test (missing = error)
 *   - radical forms:   needed for the stroke-order animation (missing = shown as plain text)
 *   - sentence characters: only displayed as text, listed for information
 * Run: npm run check:strokes
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const lessons = JSON.parse(readFileSync(resolve(root, 'src/data/lessons.json'), 'utf8'));
const has = (c: string) => existsSync(resolve(root, 'node_modules/hanzi-writer-data', `${c}.json`));
const han = (s: string) => [...s].filter((c) => /\p{Script=Han}|[⺀-⿟]/u.test(c));

const groups = { word: new Map<string, number>(), radical: new Map<string, number>(), sentence: new Map<string, number>() };
for (const l of lessons) {
  for (const c of [...l.radical.char.split('/').map((s: string) => s.trim()), ...l.radical.variants]) groups.radical.set(c, l.day);
  for (const w of l.words) {
    for (const c of han(w.hanzi)) if (!groups.word.has(c)) groups.word.set(c, l.day);
    for (const s of w.sentences) for (const c of han(s.hanzi)) if (!groups.sentence.has(c)) groups.sentence.set(c, l.day);
  }
}

const report = (label: string, m: Map<string, number>) => {
  const missing = [...m].filter(([c]) => !has(c));
  console.log(`${missing.length ? '!' : '✓'} ${label}: ${m.size} chữ, thiếu ${missing.length}`);
  for (const [c, day] of missing) console.log(`    ${c}  (ngày ${day})`);
  return missing.length;
};

const wordMissing = report('Chữ trong từ (tập viết, kiểm tra)', groups.word);
report('Bộ thủ và biến thể (xem thứ tự nét)', groups.radical);
report('Chữ trong câu ví dụ (chỉ hiển thị)', groups.sentence);
if (wordMissing) process.exit(1);
