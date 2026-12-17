import { useId } from 'react';

/**
 * 노티 — 헤드폰을 쓴 음표 마스코트.
 * mood: idle | talk | dance | happy | sad | wave | think
 * color: 헤드폰 쿠션과 떠오르는 음표 색 (장르별로 바뀜). 몸은 항상 흰색.
 */
const INK = '#1b1720';
const BLUSH = '#f3a3a6';
const WHITE = '#f7f4ee';

function Eyes({ mood }) {
  // 노래 들으며 눈 감고 리듬 타기
  if (mood === 'dance') {
    return (
      <g>
        <path d="M58 143 q6 5 12 0" className="noti__stroke" />
        <path d="M86 138 q6 5 12 0" className="noti__stroke" />
      </g>
    );
  }
  if (mood === 'happy') {
    return (
      <g>
        <path d="M58 145 q6 -8 12 0" className="noti__stroke" />
        <path d="M86 140 q6 -8 12 0" className="noti__stroke" />
      </g>
    );
  }
  if (mood === 'sad') {
    return (
      <g>
        <path d="M57 136 l11 -3" className="noti__stroke noti__stroke--thin" />
        <path d="M88 130 l11 3" className="noti__stroke noti__stroke--thin" />
        <ellipse cx="64" cy="145" rx="3.6" ry="4.4" fill={INK} />
        <ellipse cx="92" cy="140" rx="3.6" ry="4.4" fill={INK} />
        <path className="noti__tear" d="M60 152 q3 6 0 9 q-3 -3 0 -9z" fill="#9cc7f0" />
      </g>
    );
  }
  const lookUp = mood === 'think' ? -3 : 0;
  return (
    <g className="noti__eyes">
      <ellipse cx="64" cy={144 + lookUp} rx="4.2" ry="5.4" fill={INK} />
      <ellipse cx="92" cy={139 + lookUp} rx="4.2" ry="5.4" fill={INK} />
      <circle cx="65.6" cy={141.8 + lookUp} r="1.5" fill="#fff" />
      <circle cx="93.6" cy={136.8 + lookUp} r="1.5" fill="#fff" />
    </g>
  );
}

function Mouth({ mood }) {
  if (mood === 'talk') {
    return <ellipse className="noti__mouth--talk" cx="78" cy="154" rx="3.6" ry="3.2" fill="#7a3434" />;
  }
  if (mood === 'happy') {
    return <path d="M72 151 q6 8 12 -1 z" fill="#7a3434" />;
  }
  if (mood === 'sad') {
    return <path d="M73 157 q5 -4 10 0" className="noti__stroke noti__stroke--thin" />;
  }
  if (mood === 'think') {
    return <circle cx="80" cy="154" r="2.4" fill="none" stroke={INK} strokeWidth="2.2" />;
  }
  // ω 모양 입
  return <path d="M72 152 q3 4 6 0 q3 4 6 0" className="noti__stroke noti__stroke--thin" />;
}

export default function Noti({ mood = 'idle', color = '#f7f4ee', size = 160, className = '', label = '노티' }) {
  const id = useId().replace(/:/g, '');
  const raised = mood === 'wave' || mood === 'happy';

  return (
    <svg
      className={`noti noti--${mood} ${className}`}
      viewBox="0 0 160 200"
      width={size}
      height={(size * 200) / 160}
      role="img"
      aria-label={label}
      style={{ '--noti': color }}
    >
      <defs>
        <radialGradient id={`head-${id}`} cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.6" stopColor="#f3f0ea" />
          <stop offset="1" stopColor="#d8d3ca" />
        </radialGradient>
        <linearGradient id={`stem-${id}`} x1="0" x2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#d8d3ca" />
        </linearGradient>
      </defs>

      <ellipse className="noti__shadow" cx="80" cy="192" rx="36" ry="4.5" />

      <g className="noti__float" aria-hidden="true">
        <text x="10" y="78">♪</text>
        <text x="134" y="112">♫</text>
        <text x="24" y="122">♪</text>
      </g>

      <g className="noti__body">
        {/* 팔 */}
        {raised ? (
          <path className="noti__arm noti__arm--wave" d="M44 142 q-14 -10 -12 -28" />
        ) : (
          <path className="noti__arm" d="M42 156 q-12 0 -16 -10" />
        )}
        <path className="noti__arm" d="M116 158 q12 2 17 -8" />

        {/* 기둥 + 깃발 */}
        <rect x="104" y="30" width="9" height="112" rx="4.5" fill={`url(#stem-${id})`} />
        <path
          className="noti__flag"
          d="M109 31 C134 37 150 58 143 90 C139 74 130 64 112 61 Z"
          fill={WHITE}
        />

        {/* 발 */}
        <ellipse cx="64" cy="182" rx="9" ry="5" fill="#cfc9be" />
        <ellipse cx="94" cy="180" rx="9" ry="5" fill="#cfc9be" />

        {/* 머리 */}
        <ellipse cx="78" cy="146" rx="42" ry="35" transform="rotate(-12 78 146)" fill={`url(#head-${id})`} />

        {/* 헤드폰 */}
        <g className="noti__phones">
          <path d="M40 140 C40 96 112 88 118 128" fill="none" stroke="#2a2531" strokeWidth="6" strokeLinecap="round" />
          <path d="M40 140 C40 96 112 88 118 128" fill="none" stroke="#4a4354" strokeWidth="2" strokeLinecap="round" />
          <rect x="30" y="128" width="15" height="26" rx="7" fill="#2a2531" transform="rotate(-8 37 141)" />
          <rect x="34" y="131" width="7" height="20" rx="3.5" fill="var(--noti)" transform="rotate(-8 37 141)" />
          <rect x="112" y="118" width="15" height="26" rx="7" fill="#2a2531" transform="rotate(-14 119 131)" />
          <rect x="116" y="121" width="7" height="20" rx="3.5" fill="var(--noti)" transform="rotate(-14 119 131)" />
        </g>

        {/* 얼굴 */}
        <ellipse cx="54" cy="153" rx="6.5" ry="3.6" fill={BLUSH} opacity="0.75" />
        <ellipse cx="102" cy="147" rx="6.5" ry="3.6" fill={BLUSH} opacity="0.75" />
        <Eyes mood={mood} />
        <Mouth mood={mood} />
      </g>
    </svg>
  );
}
