import { useEffect, useState } from 'react';

let voice: SpeechSynthesisVoice | null = null;

function pickVoice() {
  if (!('speechSynthesis' in window)) return null;
  const vs = speechSynthesis.getVoices();
  const norm = (l: string) => l.replace('_', '-').toLowerCase();
  voice =
    vs.find((v) => norm(v.lang) === 'zh-cn') ??
    vs.find((v) => norm(v.lang).startsWith('zh') && !/hk|tw|yue/.test(norm(v.lang))) ??
    null;
  return voice;
}

/** True once a zh-CN voice is known to exist. */
export function useZhVoice() {
  const [ok, setOk] = useState(() => !!pickVoice());
  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    const on = () => setOk(!!pickVoice());
    speechSynthesis.addEventListener('voiceschanged', on);
    on();
    return () => speechSynthesis.removeEventListener('voiceschanged', on);
  }, []);
  return ok;
}

export function speak(text: string) {
  if (!voice && !pickVoice()) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.lang = 'zh-CN';
  u.rate = 0.8;
  speechSynthesis.speak(u);
}
