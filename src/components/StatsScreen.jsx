import { useEffect, useState } from 'react';
import { getStats } from '../api/history';
import { categoryLabel, getCategory, getDifficulty, QUESTIONS_PER_GAME } from '../data/categories';
import Host from './Host';

const pct = (v) => `${Math.round(v * 100)}%`;

function formatDate(ms) {
  const d = new Date(ms);
  return `${d.getMonth() + 1}.${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function hostLine(user, s) {
  if (!s) return ['기록을 넘겨 보는 중이야…', 'think'];
  if (!s.totalGames) return ['아직 기록이 없어. 첫 판을 걸어 볼까?', 'wave'];
  const fav = [...s.byCategory].sort((a, b) => b.games - a.games)[0];
  if (s.accuracy >= 0.8) return [`정답률 ${pct(s.accuracy)}. ${user}, 귀가 정말 좋다.`, 'happy'];
  return [`${fav.label}을 제일 많이 들었네. 지금 정답률은 ${pct(s.accuracy)}야.`, 'idle'];
}

export default function StatsScreen({ user, onPlay }) {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getStats()
      .then(setStats)
      .catch((err) => setError(err.message));
  }, [user.name]);

  const [line, mood] = error ? [`기록을 못 불러왔어. ${error}`, 'sad'] : hostLine(user.name, stats);

  return (
    <div className="container stats">
      <header className="ranking__head">
        <div>
          <p className="eyebrow">Listening Log</p>
          <h1 className="page-title">내 기록</h1>
        </div>
        <Host text={line} mood={mood} size={92} />
      </header>

      {stats && !stats.totalGames && (
        <div className="stats__empty">
          <button type="button" className="btn btn--primary" onClick={onPlay}>
            한 판 하러 가기 →
          </button>
        </div>
      )}

      {stats?.totalGames > 0 && (
        <>
          <dl className="tiles">
            <div className="tile">
              <dt>플레이</dt>
              <dd>
                {stats.totalGames}
                <small>판</small>
              </dd>
            </div>
            <div className="tile">
              <dt>정답률</dt>
              <dd>{pct(stats.accuracy)}</dd>
            </div>
            <div className="tile">
              <dt>최고 점수</dt>
              <dd>{stats.bestScore}</dd>
            </div>
            <div className="tile">
              <dt>최대 콤보</dt>
              <dd>{stats.bestCombo}</dd>
            </div>
          </dl>

          <div className="stats__grid">
            <section className="panel">
              <h2 className="panel__title">장르별 정답률</h2>
              <ul className="genre-bars">
                {stats.byCategory.map((c) => (
                  <li key={c.key} style={{ '--cat': c.color, '--w': c.accuracy }}>
                    <span className="genre-bars__name">{c.label}</span>
                    <span className="genre-bars__bar">
                      <span />
                    </span>
                    <span className="genre-bars__value">{c.games ? pct(c.accuracy) : '–'}</span>
                    <span className="genre-bars__meta">
                      {c.games ? `${c.games}판 · 최고 ${c.best}` : '아직 안 들음'}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="panel">
              <h2 className="panel__title">자주 헷갈린 가수</h2>
              {stats.missedArtists.length ? (
                <ol className="missed">
                  {stats.missedArtists.map((m, i) => (
                    <li key={m.artist}>
                      <span className="missed__no">{i + 1}</span>
                      <span className="missed__name">{m.artist}</span>
                      <span className="missed__count">{m.count}번</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="panel__empty">틀린 곡이 하나도 없어요.</p>
              )}
              <p className="panel__foot">
                지금까지 {stats.totalTracks}곡을 들었고 힌트를 {stats.hintsUsed}번 썼어요.
              </p>
            </section>
          </div>

          <section className="panel panel--wide">
            <h2 className="panel__title">최근 플레이</h2>
            <ol className="recent">
              {stats.recent.map((g) => (
                <li key={g.id} style={{ '--cat': getCategory(g.category)?.color }}>
                  <span className="recent__date">{formatDate(g.date)}</span>
                  <span className="recent__cat">{categoryLabel(g.category)}</span>
                  <span className="recent__level">{getDifficulty(g.difficulty).label}</span>
                  <span className="recent__dots" aria-label={`${QUESTIONS_PER_GAME}곡 중 ${g.correct}곡 정답`}>
                    {g.tracks.map((t, i) => (
                      <i key={i} className={t.correct ? 'ok' : 'no'} />
                    ))}
                  </span>
                  <span className="recent__score">{g.score}</span>
                </li>
              ))}
            </ol>
          </section>
        </>
      )}
    </div>
  );
}
