import { useEffect, useState } from 'react';
import Noti from './Noti';

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** 말풍선 텍스트를 한 글자씩 보여줍니다 */
function useTypewriter(text, speed = 32) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!text) return;
    if (reduceMotion()) {
      setN(text.length);
      return;
    }
    setN(0);
    let i = 0;
    const t = setInterval(() => {
      i += 1;
      setN(i);
      if (i >= text.length) clearInterval(t);
    }, speed);
    return () => clearInterval(t);
  }, [text, speed]);
  return { shown: text?.slice(0, n) ?? '', typing: !!text && n < text.length };
}

/**
 * 노티 + 말풍선. 말하는 동안에는 입을 뻐끔거립니다.
 * layout: 'row'(옆에 말풍선) | 'stack'(위에 말풍선)
 */
export default function Host({ text, mood = 'idle', color, size = 120, layout = 'row', className = '' }) {
  const { shown, typing } = useTypewriter(text);
  const face = typing && !['happy', 'sad', 'wave'].includes(mood) ? 'talk' : mood;

  return (
    <div className={`host host--${layout} ${className}`}>
      <Noti mood={face} color={color} size={size} />
      {text && (
        <div className="bubble" aria-live="polite">
          {/* 자리를 미리 잡아서 글자가 늘어나도 말풍선 크기가 흔들리지 않게 */}
          <span className="bubble__ghost" aria-hidden="true">
            {text}
          </span>
          <span className="bubble__text">{shown}</span>
          <span className="sr-only">{text}</span>
        </div>
      )}
    </div>
  );
}
