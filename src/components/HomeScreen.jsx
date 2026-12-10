import { useEffect, useState } from 'react';
import { CATEGORIES, DIFFICULTIES, getDifficulty, POINTS_PER_ANSWER, QUESTIONS_PER_GAME } from '../data/categories';
import { getCovers, getMixedCovers, getSongs } from '../api/quiz';
import { getMyScores } from '../api/scores';
import { read, write } from '../api/storage';
import { sfx } from '../lib/sfx';
import Host from './Host';

const BACKDROP = getMixedCovers(12, 300);
const MARQUEE = getMixedCovers(40);
const ROW_A = MARQUEE.slice(0, 20);
const ROW_B = MARQUEE.slice(20);

/** 앨범 커버가 천천히 흘러가는 띠. 같은 목록을 두 번 이어 붙여 끊김 없이 반복 */
function Marquee({ covers, reverse }) {
  return (
    <div className={`marquee ${reverse ? 'marquee--reverse' : ''}`} aria-hidden="true">
      <div className="marquee__track">
        {[...covers, ...covers].map((src, i) => (
          <img key={i} src={src} alt="" loading="lazy" />
        ))}
      </div>
    </div>
  );
}

export default function HomeScreen({ user, onStart }) {
  const [best, setBest] = useState({});
  const [hover, setHover] = useState(null);
  const [level, setLevel] = useState(() => getDifficulty(read('difficulty', 'easy')).key);
  const diff = getDifficulty(level);

  const chooseLevel = (key) => {
    sfx.tap();
    setLevel(key);
    write('difficulty', key);
  };

  useEffect(() => {
    getMyScores().then(setBest).catch(() => setBest({}));
  }, [user.name]);

  const hovered = CATEGORIES.find((c) => c.key === hover);
  const line = hovered
    ? best[hovered.key]
      ? `${hovered.label}. 지난번 최고 기록은 ${best[hovered.key]}점이었어.`
      : `${hovered.label}, 아직 한 번도 안 들어봤네.`
    : `${user.name}, 오늘은 어떤 판을 걸어 볼까?`;

  return (
    <div className="home">
      <div className="home__backdrop" aria-hidden="true">
        {BACKDROP.map((src) => (
          <img key={src} src={src} alt="" />
        ))}
      </div>

      <div className="container">
        <header className="home__head">
          <Host text={line} mood={hovered ? 'dance' : 'idle'} color={hovered?.color} size={84} />

          {/* 난이도 = 미리듣기 길이. 턴테이블 속도 스위치처럼 */}
          <div className="speed">
            <p className="speed__label">재생 길이</p>
            <div className="speed__switch" role="radiogroup" aria-label="난이도">
              {DIFFICULTIES.map((d) => (
                <button
                  key={d.key}
                  type="button"
                  role="radio"
                  aria-checked={d.key === level}
                  className={d.key === level ? 'is-on' : ''}
                  onClick={() => chooseLevel(d.key)}
                >
                  <b>{d.seconds}s</b>
                  <span>
                    {d.label} ×{d.mult}
                  </span>
                </button>
              ))}
            </div>
            <p className="speed__note">
              {QUESTIONS_PER_GAME}곡 · 정답당 +{Math.round(POINTS_PER_ANSWER * diff.mult)} · 2연속부터 콤보 보너스
            </p>
          </div>
        </header>
      </div>

      <section className="home__shelf" aria-label="수록곡 미리보기">
        <Marquee covers={ROW_A} />
        <Marquee covers={ROW_B} reverse />
      </section>

      {/* LP 뒷면 트랙리스트처럼: 장르 한 줄 = 한 트랙 */}
      <div className="container">
        <div className="side">
          <p className="side__head" aria-hidden="true">
            <span>Genre</span>
            <span>Tracks</span>
            <span>Best</span>
          </p>
          <ol>
            {CATEGORIES.map((c) => (
              <li key={c.key}>
                <button
                  type="button"
                  className="genre"
                  style={{ '--cat': c.color }}
                  onClick={() => onStart(c.key, level)}
                  onMouseEnter={() => setHover(c.key)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(c.key)}
                  onBlur={() => setHover(null)}
                >
                  <span className="genre__stack" aria-hidden="true">
                    {getCovers(c.key, 3).map((src) => (
                      <img key={src} src={src} alt="" loading="lazy" />
                    ))}
                  </span>
                  <span className="genre__title">
                    <span className="genre__name">{c.label}</span>
                    <span className="genre__desc">{c.desc}</span>
                  </span>
                  <span className="genre__count">{getSongs(c.key).length}곡</span>
                  <span className="genre__best">{best[c.key] ? `${best[c.key]}점` : '—'}</span>
                  <span className="genre__go" aria-hidden="true">
                    ▶
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
