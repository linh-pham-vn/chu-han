/**
 * Flags interface text that isn't Vietnamese.
 * Scans: JSX text and aria-label/title/alt/placeholder in src/**, every string in
 * src/strings.ts, index.html, the PWA manifest in vite.config.ts, and the
 * Vietnamese fields of src/data/lessons.json.
 * A string is flagged if it contains a common English word, or (for interface
 * strings) a letter Vietnamese doesn't use: f, j, w, z.
 * Run: npm run check:lang
 */
import ts from 'ts5'; // TypeScript 7 has no JS compiler API
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve, relative } from 'node:path';

const root = resolve(import.meta.dirname, '..');

// Common English words, minus ones that are also plain Vietnamese words
// (an, to, do, no, con, can, hay, ban, mang, me, the, tin...).
const ENGLISH = new Set(`
a about after again all also am are as at back be because been before being best both but by
call cancel check click close come copy correct could day days delete did does done down each
edit else end english error every false find first for from get give go good got had has have
he help her here him his home how i if into is it its just know last learn learning lesson
let like list listen load loading look made make many menu more most much must my new next
not now of off ok okay one only open or other our out over page play please previous quit
read ready repeat reset retry review right save say score see settings she should show skip
some sound speak start step stop submit such take tap test than thank thanks that their them
then there these they this those through time today trace try two up us very wait want was
watch way we well were what when where which while who why will with word words would write
wrong yes you your stroke strokes radical meaning example sentence pinyin translation level
progress unlock unlocked locked streak badge welcome tip tips next previous continue finish
finished complete completed
`.trim().split(/\s+/));

type Hit = { where: string; text: string; why: string };
const hits: Hit[] = [];

function check(where: string, text: string, ui: boolean) {
  const words = text.normalize('NFC').match(/[A-Za-z]+/g) ?? [];
  for (const w of words) {
    if (ENGLISH.has(w.toLowerCase()) && w.length > 1) hits.push({ where, text, why: `"${w}"` });
    else if (ui && /[fjwz]/i.test(w)) hits.push({ where, text, why: `"${w}" có chữ f/j/w/z` });
  }
}

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = resolve(dir, f);
    return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(f) ? [p] : [];
  });
}

const UI_ATTRS = new Set(['aria-label', 'title', 'alt', 'placeholder']);
for (const file of walk(resolve(root, 'src'))) {
  const src = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  const rel = relative(root, file);
  const isStrings = rel.endsWith('strings.ts');
  const visit = (n: ts.Node) => {
    const line = () => `${rel}:${src.getLineAndCharacterOfPosition(n.getStart()).line + 1}`;
    if (ts.isJsxText(n) && n.text.trim()) check(line(), n.text.trim(), true);
    if (ts.isJsxAttribute(n) && UI_ATTRS.has(n.name.getText()) && n.initializer && ts.isStringLiteral(n.initializer))
      check(line(), n.initializer.text, true);
    if (isStrings && ts.isStringLiteral(n)) check(line(), n.text, true);
    ts.forEachChild(n, visit);
  };
  visit(src);
}

// index.html: visible text, <title>, meta content
const html = readFileSync(resolve(root, 'index.html'), 'utf8');
for (const m of html.matchAll(/<title>(.*?)<\/title>|content="([^"]*)"/g)) {
  const s = m[1] ?? m[2];
  if (s && !/^[#\d]|width=/.test(s) && s !== 'yes') check('index.html', s, true);
}

// PWA manifest
const vite = readFileSync(resolve(root, 'vite.config.ts'), 'utf8');
for (const m of vite.matchAll(/\b(name|short_name|description): '([^']*)'/g)) check('vite.config.ts (manifest)', m[2], true);

// Lesson content (Vietnamese fields only; pinyin is skipped)
const lessons = JSON.parse(readFileSync(resolve(root, 'src/data/lessons.json'), 'utf8'));
for (const l of lessons) {
  const r = l.radical;
  for (const k of ['hanViet', 'meaning', 'origin']) check(`lessons.json ngày ${l.day} bộ ${r.char}.${k}`, r[k], false);
  for (const w of l.words) {
    for (const k of ['hanViet', 'meaning', 'formation']) check(`lessons.json ${w.hanzi}.${k}`, w[k], false);
    for (const s of w.sentences) check(`lessons.json ${w.hanzi} câu "${s.hanzi}"`, s.vi, false);
  }
}

if (hits.length) {
  console.log(`! ${hits.length} chuỗi có thể không phải tiếng Việt:`);
  for (const h of hits) console.log(`  ${h.where}  ${h.why}  — ${h.text}`);
  process.exit(1);
}
console.log('✓ Không thấy chữ tiếng Anh trong giao diện và nội dung.');
