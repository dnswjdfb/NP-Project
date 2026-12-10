/**
 * 턴테이블. 재생 중에는 판이 돌고 톤암이 내려옵니다.
 * 정답 공개 시 가운데 라벨에 앨범 커버가 나타납니다. (peek 힌트: 흐릿하게 미리 보기)
 */
export default function Vinyl({ artwork, revealed, peek, spinning, color, progress = 0 }) {
  return (
    <div className={`turntable ${spinning ? 'is-playing' : ''}`} style={{ '--cat': color, '--p': progress }}>
      <div className="vinyl">
        <div className="vinyl__disc">
          <div className={`vinyl__label ${revealed ? 'is-revealed' : peek ? 'is-peek' : ''}`}>
            {revealed || peek ? <img src={artwork} alt={revealed ? '정답 앨범 커버' : ''} /> : <span>?</span>}
          </div>
        </div>
        <span className="vinyl__sheen" />
      </div>

      <svg className="tonearm" viewBox="0 0 60 200" aria-hidden="true">
        <circle cx="42" cy="18" r="13" className="tonearm__base" />
        <circle cx="42" cy="18" r="5" className="tonearm__pivot" />
        <path d="M42 18 L42 140 L24 176" className="tonearm__arm" />
        <rect x="14" y="170" width="16" height="22" rx="3" transform="rotate(28 22 181)" className="tonearm__head" />
      </svg>

      <div className="turntable__progress" aria-hidden="true">
        <span />
      </div>
    </div>
  );
}

/** 재생 중 출렁이는 이퀄라이저 막대 */
export function Equalizer({ playing }) {
  return (
    <span className={`eq ${playing ? 'is-playing' : ''}`} aria-hidden="true">
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} />
      ))}
    </span>
  );
}
