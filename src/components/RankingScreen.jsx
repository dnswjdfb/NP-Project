import { useEffect, useState } from 'react';
import { getRanking } from '../api/scores';
import { CATEGORIES, GOLD } from '../data/categories';
import Host from './Host';

const TABS = [{ key: 'total', label: '종합', color: GOLD }, ...CATEGORIES];

export default function RankingScreen({ user }) {
  const [tab, setTab] = useState('total');
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    setRows(null);
    setError('');
    getRanking(tab)
      .then((r) => alive && setRows(r))
      .catch((err) => {
        if (!alive) return;
        setError(err.message);
        setRows([]);
      });
    return () => {
      alive = false;
    };
  }, [tab]);

  const current = TABS.find((t) => t.key === tab);
  const myRank = rows?.findIndex((r) => r.name === user.name) ?? -1;
  const line = error
    ? `차트를 못 불러왔어. ${error}`
    : rows === null
      ? '순위를 정리하는 중이야…'
      : myRank === 0
        ? `${user.name}, 지금 차트 1위야.`
        : myRank > 0
          ? `${user.name}은 지금 ${myRank + 1}위. 조금만 더 올라가 보자.`
          : '아직 차트에 이름이 없네. 한 판 해 볼까?';
  const top = rows?.[0]?.score || 1;

  return (
    <div className="container ranking" style={{ '--cat': current.color }}>
      <header className="ranking__head">
        <div>
          <p className="eyebrow">Weekly Chart</p>
          <h1 className="page-title">노티 차트 TOP 10</h1>
        </div>
        <Host text={line} mood={rows === null ? 'think' : myRank === 0 ? 'happy' : 'idle'} color={tab === 'total' ? undefined : current.color} size={92} />
      </header>

      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            style={{ '--cat': t.color }}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <ol className="chart">
        {rows === null
          ? Array.from({ length: 6 }, (_, i) => <li key={i} className="chart__row chart__row--skeleton" />)
          : rows.length === 0
            ? <li className="chart__empty">아직 기록이 없어요.</li>
            : rows.map((r, i) => (
                <li
                  key={r.name}
                  className={`chart__row ${i < 3 ? 'is-top' : ''} ${r.name === user.name ? 'is-me' : ''}`}
                  style={{ '--w': r.score / top, animationDelay: `${i * 40}ms` }}
                >
                  <span className="chart__rank">{i + 1}</span>
                  <span className="chart__name">
                    {r.name}
                    {r.name === user.name && <em>나</em>}
                  </span>
                  <span className="chart__bar" aria-hidden="true">
                    <span />
                  </span>
                  <span className="chart__score">{r.score.toLocaleString()}</span>
                </li>
              ))}
      </ol>
    </div>
  );
}
