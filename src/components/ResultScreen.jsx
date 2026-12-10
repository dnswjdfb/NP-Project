import { useEffect, useRef, useState } from 'react';
import { addGame } from '../api/history';
import { saveScore } from '../api/scores';
import { getCategory, getDifficulty, QUESTIONS_PER_GAME } from '../data/categories';
import { sfx } from '../lib/sfx';
import Host from './Host';

function reaction(correct) {
  if (correct === QUESTIONS_PER_GAME) return ['전곡 정답. 너, 혹시 플레이리스트 그 자체야?', 'happy'];
  if (correct >= 8) return ['거의 다 맞혔네. 귀가 정말 좋다.', 'happy'];
  if (correct >= 5) return ['절반은 넘겼어. 한 판 더 걸어 볼까?', 'dance'];
  if (correct >= 1) return ['괜찮아, 다음 판은 더 잘 들릴 거야.', 'idle'];
  return ['오늘은 귀가 좀 쉬고 싶었나 봐.', 'sad'];
}

export default function ResultScreen({ user, game, onRetry, onHome, onRanking }) {
  const { id, category, difficulty, results, maxCombo } = game;
  const cat = getCategory(category);
  const diff = getDifficulty(difficulty);
  const correct = results.filter((r) => r.correct).length;
  const score = results.reduce((sum, r) => sum + r.points, 0);
  const hintsUsed = results.reduce((sum, r) => sum + r.hints.length, 0);
  const comboBonus = results.reduce((sum, r) => sum + r.bonus, 0);
  const [saved, setSaved] = useState(null);
  const [saveError, setSaveError] = useState('');
  const [line, mood] = reaction(correct);
  const once = useRef(false);

  useEffect(() => {
    if (once.current) return; // StrictMode 에서 두 번 실행되지 않도록
    once.current = true;
    sfx.finish(correct >= 5);
    saveScore(category, score)
      .then(setSaved)
      .catch((err) => setSaveError(err.message));
    addGame({
      id,
      date: Date.now(),
      category,
      difficulty,
      score,
      correct,
      maxCombo,
      hintsUsed,
      tracks: results.map((r) => ({ id: r.song.id, title: r.song.title, artist: r.song.artist, correct: r.correct })),
    }).catch(() => {}); // 기록 저장 실패는 점수 저장 안내로 충분
  }, [id, category, difficulty, score, correct, maxCombo, hintsUsed, results]);

  return (
    <div className="container result" style={{ '--cat': cat.color }}>
      <section className="result__main">
        <Host text={line} mood={mood} color={cat.color} size={130} layout="stack" />

        <div className="scorecard">
          <p className="eyebrow">
            {cat.label} · {diff.label} · Final Score
          </p>
          <p className="scorecard__score">{score}</p>
          <p className="scorecard__sub">
            {QUESTIONS_PER_GAME}곡 중 {correct}곡 정답
          </p>
          <dl className="scorecard__stats">
            <div>
              <dt>최대 콤보</dt>
              <dd>{maxCombo}</dd>
            </div>
            <div>
              <dt>콤보 보너스</dt>
              <dd>+{comboBonus}</dd>
            </div>
            <div>
              <dt>힌트</dt>
              <dd>{hintsUsed}회</dd>
            </div>
            <div>
              <dt>배율</dt>
              <dd>×{diff.mult}</dd>
            </div>
          </dl>
          {saved && (
            <p className={`scorecard__best ${saved.isBest ? 'is-new' : ''}`}>
              {saved.isBest
                ? saved.prevBest
                  ? `최고 기록 갱신 · 이전 ${saved.prevBest}점`
                  : '첫 기록이 저장됐어요'
                : `최고 기록 ${saved.best}점`}
            </p>
          )}
          {saveError && <p className="scorecard__best is-error">기록을 저장하지 못했어요 · {saveError}</p>}
          <div className="scorecard__actions">
            <button type="button" className="btn btn--primary" onClick={onRetry}>
              한 판 더
            </button>
            <button type="button" className="btn" onClick={onHome}>
              다른 장르
            </button>
            <button type="button" className="btn" onClick={onRanking}>
              차트 보기
            </button>
          </div>
        </div>
      </section>

      <section className="tracklist">
        <h2 className="tracklist__head">
          Tracklist <span>이번 판에 나온 곡</span>
        </h2>
        <ol>
          {results.map((r, i) => (
            <li key={r.song.id} className={`tracklist__item ${r.correct ? 'ok' : 'no'}`}>
              <span className="tracklist__no">{String(i + 1).padStart(2, '0')}</span>
              <img src={r.song.artwork.replace('600x600', '200x200')} alt="" loading="lazy" />
              <span className="tracklist__text">
                <span className="tracklist__title">{r.song.title}</span>
                <span className="tracklist__artist">
                  {r.song.artist}
                  {!r.correct && <em> · 내 답: {r.picked.title}</em>}
                  {r.correct && r.combo >= 2 && <i> · {r.combo}콤보</i>}
                  {r.hints.length > 0 && <i> · 힌트 {r.hints.length}</i>}
                </span>
              </span>
              <span className="tracklist__mark">{r.correct ? `+${r.points}` : '오답'}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
