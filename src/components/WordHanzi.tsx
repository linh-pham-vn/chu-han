/**
 * A word with pinyin above each character. The pinyin is drawn by CSS
 * (::before), so selecting and copying the word gives only the characters.
 */
export function WordHanzi({ hanzi, syllables, className = '' }: { hanzi: string; syllables: string[]; className?: string }) {
  return (
    <span className={`ruby ${className}`} lang="zh-CN">
      {[...hanzi].map((c, i) => (
        <span key={i} className="ch" data-py={syllables[i] ?? ''}>
          {c}
        </span>
      ))}
    </span>
  );
}
