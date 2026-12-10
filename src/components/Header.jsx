import { setMuted, useMuted } from '../lib/sfx';
import Noti from './Noti';

const NAV = [
  { key: 'home', label: '플레이' },
  { key: 'ranking', label: '차트' },
  { key: 'stats', label: '기록' },
];

export default function Header({ user, screen, onHome, onRanking, onStats, onLogout }) {
  const muted = useMuted();
  const handlers = { home: onHome, ranking: onRanking, stats: onStats };

  return (
    <header className="header">
      <div className="container header__inner">
        <button type="button" className="logo" onClick={onHome}>
          <Noti size={26} label="" />
          <span className="logo__text">노티의 음악퀴즈</span>
        </button>
        <nav className="header__nav">
          {NAV.map((n) => (
            <button
              key={n.key}
              type="button"
              className={screen === n.key ? 'is-active' : ''}
              onClick={handlers[n.key]}
            >
              {n.label}
            </button>
          ))}
        </nav>
        <div className="header__user">
          <button
            type="button"
            className={`sound ${muted ? 'is-muted' : ''}`}
            onClick={() => setMuted(!muted)}
            aria-pressed={!muted}
            title={muted ? '효과음 켜기' : '효과음 끄기'}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 9h4l5-4v14l-5-4H4z" />
              {muted ? <path d="M17 9l5 6M22 9l-5 6" /> : <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />}
            </svg>
            <span className="sr-only">효과음 {muted ? '꺼짐' : '켜짐'}</span>
          </button>
          <span className="header__name">{user.name}</span>
          <button type="button" className="link" onClick={onLogout}>
            로그아웃
          </button>
        </div>
      </div>
    </header>
  );
}
