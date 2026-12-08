/**
 * Builds src/data/lessons.json (1 radical per day) from
 *   data/source/du-lieu-chu-han.xlsx      (sheets "Bộ thủ" and "Từ vựng")
 *   data/source/content-overrides.json    (hand-written content; always wins)
 * and src/data/strokes.json (only the Hanzi Writer stroke data the app needs).
 *
 * Run: npm run lessons
 */
import ExcelJS from 'exceljs';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const XLSX = resolve(root, 'data/source/du-lieu-chu-han.xlsx');
const OVERRIDES = resolve(root, 'data/source/content-overrides.json');
const OUT_LESSONS = resolve(root, 'src/data/lessons.json');
const OUT_STROKES = resolve(root, 'src/data/strokes.json');
const STROKE_DIR = resolve(root, 'node_modules/hanzi-writer-data');

type Sentence = { hanzi: string; pinyin: string; vi: string };
type WordOverride = Partial<{
  pinyin: string; // syllables separated by spaces, e.g. "mā ma"
  hanViet: string;
  meaning: string;
  formation: string;
  sentences: Sentence[];
}>;
type RadicalOverride = Partial<{
  char: string;
  variants: string[];
  hanViet: string;
  pinyin: string;
  meaning: string;
  origin: string;
  /** Form asked for in the review quiz when the main form isn't what simplified text uses (門 → 门). */
  writeAs: string;
}> & { words: string[] };
type Overrides = {
  radicals: Record<string, RadicalOverride>;
  words: Record<string, WordOverride>;
};

const errors: string[] = [];
const warnings: string[] = [];

function cellText(v: ExcelJS.CellValue): string {
  if (v == null) return '';
  if (typeof v === 'object') {
    if ('richText' in v) return v.richText.map((t) => t.text).join('');
    if ('result' in v) return String(v.result ?? '');
    if ('text' in v) return String(v.text);
  }
  return String(v).trim();
}

async function readSheet(wb: ExcelJS.Workbook, name: string) {
  const ws = wb.getWorksheet(name);
  if (!ws) throw new Error(`Không thấy sheet "${name}" trong ${XLSX}`);
  const rows: Record<string, string>[] = [];
  let header: string[] = [];
  ws.eachRow((row, i) => {
    const vals = (row.values as ExcelJS.CellValue[]).slice(1).map(cellText);
    if (i === 1) header = vals;
    else if (vals.some((v) => v)) {
      rows.push(Object.fromEntries(header.map((h, j) => [h, vals[j] ?? ''])));
    }
  });
  return rows;
}

const hanziOnly = (s: string) => [...s].filter((c) => /\p{Script=Han}/u.test(c));

function splitVariants(raw: string): string[] {
  return raw
    .replace(/\(.*?\)/g, '')
    .split(/[,;、/]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

async function main() {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(XLSX);
  const radicalRows = await readSheet(wb, 'Bộ thủ');
  const wordRows = await readSheet(wb, 'Từ vựng');
  const ov: Overrides = JSON.parse(readFileSync(OVERRIDES, 'utf8'));

  const sheetWords = new Map(wordRows.map((r) => [r['Chữ Hán'], r]));
  const seen = new Map<string, number>();
  const lessons = [];

  for (const [i, r] of radicalRows.entries()) {
    const day = i + 1;
    const key = r['Bộ thủ'];
    const ro = ov.radicals[key];
    if (!ro) {
      errors.push(`Ngày ${day}: bộ ${key} chưa có mục trong content-overrides.json`);
      continue;
    }
    const radical = {
      char: ro.char ?? key,
      variants: ro.variants ?? splitVariants(r['Biến thể'] ?? ''),
      hanViet: ro.hanViet ?? r['Hán Việt'],
      pinyin: ro.pinyin ?? '',
      meaning: ro.meaning ?? r['Nghĩa'],
      origin: ro.origin ?? '',
      writeAs: ro.writeAs ?? (ro.char ?? key).split('/')[0].trim(),
    };
    if (!radical.pinyin) errors.push(`Ngày ${day}: bộ ${key} thiếu pinyin`);
    if (!radical.origin) errors.push(`Ngày ${day}: bộ ${key} thiếu cấu tạo (origin)`);
    if (ro.words.length < 3 || ro.words.length > 4)
      warnings.push(`Ngày ${day}: có ${ro.words.length} từ (nên 3–4)`);

    const words = ro.words.map((hanzi) => {
      if (seen.has(hanzi)) errors.push(`Từ ${hanzi} lặp lại ở ngày ${seen.get(hanzi)} và ngày ${day}`);
      seen.set(hanzi, day);
      const s = sheetWords.get(hanzi);
      const w = ov.words[hanzi] ?? {};
      const chars = [...hanzi];
      const rawPinyin = (w.pinyin ?? s?.['Pinyin'] ?? '').trim();
      const syllables = rawPinyin.includes(' ') || chars.length === 1 ? rawPinyin.split(/\s+/) : [];
      if (syllables.length !== chars.length)
        errors.push(`${hanzi}: pinyin "${rawPinyin}" phải tách theo từng âm tiết (cách nhau bằng dấu cách)`);
      const hanViet = w.hanViet ?? s?.['Hán Việt'] ?? '';
      if (hanViet.split(/\s+/).length !== chars.length)
        errors.push(`${hanzi}: Hán Việt "${hanViet}" không khớp số chữ`);
      const formation =
        w.formation ?? (s ? [s['Bộ kiện'], s['Gợi nhớ']].filter(Boolean).join(': ') : '');
      const meaning = w.meaning ?? s?.['Nghĩa'] ?? '';
      const sentences = w.sentences ?? [];
      if (!meaning) errors.push(`${hanzi}: thiếu nghĩa`);
      if (!formation) errors.push(`${hanzi}: thiếu cấu tạo`);
      if (!sentences.length) errors.push(`${hanzi}: thiếu câu ví dụ`);
      for (const st of sentences) {
        if (hanziOnly(st.hanzi).length > 9)
          warnings.push(`${hanzi}: câu "${st.hanzi}" dài hơn ~8 chữ`);
        if (!st.pinyin || !st.vi) errors.push(`${hanzi}: câu "${st.hanzi}" thiếu pinyin hoặc nghĩa`);
      }
      return {
        hanzi,
        pinyin: syllables.join(''),
        syllables,
        hanViet,
        meaning,
        formation,
        sentences,
      };
    });
    lessons.push({ day, radical, words });
  }

  for (const k of Object.keys(ov.radicals))
    if (!radicalRows.some((r) => r['Bộ thủ'] === k))
      warnings.push(`content-overrides có bộ "${k}" nhưng bảng tính không có`);

  // Stroke data for every character the app may draw.
  const chars = new Set<string>();
  for (const l of lessons) {
    for (const c of l.radical.char.split('/').map((s) => s.trim())) chars.add(c);
    for (const v of l.radical.variants) chars.add(v);
    chars.add(l.radical.writeAs);
    for (const w of l.words) for (const c of hanziOnly(w.hanzi)) chars.add(c);
  }
  const strokes: Record<string, unknown> = {};
  const missing: string[] = [];
  for (const c of chars) {
    const f = resolve(STROKE_DIR, `${c}.json`);
    if (existsSync(f)) strokes[c] = JSON.parse(readFileSync(f, 'utf8'));
    else missing.push(c);
  }

  writeFileSync(OUT_LESSONS, JSON.stringify(lessons, null, 2) + '\n');
  writeFileSync(OUT_STROKES, JSON.stringify(strokes));

  const nWords = lessons.reduce((n, l) => n + l.words.length, 0);
  console.log(`✓ ${lessons.length} ngày, ${nWords} từ → src/data/lessons.json`);
  console.log(`✓ ${Object.keys(strokes).length} chữ có dữ liệu nét → src/data/strokes.json`);
  if (missing.length) console.log(`! Không có dữ liệu nét: ${missing.join(' ')} (sẽ hiện chữ tĩnh)`);
  for (const w of warnings) console.log(`! ${w}`);
  for (const e of errors) console.error(`✗ ${e}`);
  if (errors.length) process.exit(1);
}

main();
