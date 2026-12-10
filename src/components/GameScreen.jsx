import { useCallback, useEffect, useState } from 'react';
import { createQuiz } from '../api/quiz';
import { getCategory, getDifficulty, HINTS, QUESTIONS_PER_GAME, scoreAnswer } from '../data/categories';
import { useAudio } from '../hooks/useAudio';
import { sfx } from '../lib/sfx';
import Host from './Host';
import Vinyl, { Equalizer } from './Vinyl';

const CORRECT_LINES = ['정답. 역시 귀가 좋네.', '맞아, 이 노래야.', '바로 알아챘구나.', '정답이야. 이 정도면 고수인데?'];
const WRONG_LINES = (title) => [`아쉽다. 정답은 「${title}」였어.`, `이 노래는 「${title}」야.`, `헷갈렸지? 「${title}」였어.`];
const HINT_LINES = {
  peek: '커버를 살짝만 보여 줄게. 흐릿하지?',
  fifty: '둘은 확실히 아니야. 남은 둘 중에 골라 봐.',
};

function askLine(index) {
  if (index === 0) return '첫 곡이야. 잘 들어 봐.';
  if (index === QUESTIONS_PER_GAME - 1) return '마지막 곡이야.';
  return ['다음 곡, 어떤 노래일까?', '이건 알 것 같아?', '눈 감고 들어 봐.'][index % 3];
}

const pad = (n) => String(n).padStart(2, '0');
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export default function GameScreen({ category, difficulty, onFinish, onQuit }) {
  const cat = getCategory(category);
  const diff = getDifficulty(difficulty);
  const [gameId] = useState(newId);
  const [quiz, setQuiz] = useState(null);
  const [error, setError] = useState('');
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState(null);
  const [results, setResults] = useState([]);
  const [hints, setHints] = useState([]); // 이번 문제에 쓴 힌트
  const [removed, setRemoved] = useState([]); // 지워진 보기 id

  useEffect(() => {
    createQuiz(category).then(setQuiz).catch((e) => setError(e.message));
  }, [category]);

  const q = quiz?.[index];
  const answered = picked !== null;
  // 정답을 고른 뒤에는 제한을 풀어 곡을 끝까지 들을 수 있음
  const audio = useAudio(q?.answer.preview, answered ? null : diff.clip);
  const last = results[results.length - 1];
  const correct = answered && last?.correct;
  const combo = last?.combo ?? 0;
  const score = results.reduce((sum, r) => sum + r.points, 0);
  const isLast = index === QUESTIONS_PER_GAME - 1;

  // 짧게 듣는 난이도에서 답을 고르면 이어서 재생
  useEffect(() => {
    if (answered && !audio.playing) audio.play();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answered]);

  const pick = useCallback(
    (choice) => {
      if (!q || answered || removed.includes(choice.id)) return;
      const ok = choice.id === q.answer.id;
      const nextCombo = ok ? combo + 1 : 0;
      const s = scoreAnswer({ correct: ok, difficulty: diff.key, combo: nextCombo, hints });
      setPicked(choice.id);
      setResults((r) => [...r, { song: q.answer, picked: choice, correct: ok, combo: nextCombo, hints, ...s }]);
      if (ok) {
        sfx.correct();
        if (nextCombo >= 2) sfx.combo(nextCombo);
      } else {
        sfx.wrong();
      }
    },
    [q, answered, removed, combo, diff.key, hints]
  );

  const takeHint = (type) => {
    if (!q || answered || hints.includes(type)) return;
    sfx.hint();
    setHints((h) => [...h, type]);
    if (type === 'fifty') {
      const wrong = q.choices.filter((c) => c.id !== q.answer.id).sort(() => Math.random() - 0.5);
      setRemoved(wrong.slice(0, 2).map((c) => c.id));
    }
  };

  const next = useCallback(() => {
    if (!answered) return;
    sfx.tap();
    if (isLast) {
      audio.stop();
      onFinish({
        id: gameId,
        category,
        difficulty: diff.key,
        results,
        maxCombo: Math.max(0, ...results.map((r) => r.combo)),
      });
      return;
    }
    setIndex((i) => i + 1);
    setPicked(null);
    setHints([]);
    setRemoved([]);
  }, [answered, isLast, audio, onFinish, gameId, category, diff.key, results]);

  // 키보드: 1~4 보기 선택, Enter 다음, Space 재생/일시정지
  useEffect(() => {
    const onKey = (e) => {
      if (!q) return;
      if (/^[1-4]$/.test(e.key)) pick(q.choices[Number(e.key) - 1]);
      else if (e.key === 'Enter' && answered) {
        e.preventDefault();
        next();
      } else if (e.key === ' ') {
        e.preventDefault();
        audio.toggle();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [q, pick, next, audio, answered]);

  if (error || !q) {
    return (
      <div className="container game game--center">
        <Host text={error || '판을 고르는 중이야…'} mood={error ? 'sad' : 'think'} color={cat.color} />
        {error && (
          <button type="button" className="btn" onClick={onQuit}>
            돌아가기
          </button>
        )}
      </div>
    );
  }

  const { answer, choices } = q;

  let line = askLine(index);
  let mood = audio.playing ? 'dance' : 'idle';
  if (!answered) {
    if (audio.blocked) line = '재생 버튼을 눌러 줘.';
    else if (audio.clipEnded) line = `${diff.seconds}초 끝. 다시 들으려면 재생을 눌러.`;
    if (hints.length) {
      line = HINT_LINES[hints[hints.length - 1]];
      mood = 'think';
    }
  } else if (correct) {
    line = combo >= 3 ? `${combo}연속 정답. 리듬 제대로 탔네.` : CORRECT_LINES[index % CORRECT_LINES.length];
    mood = combo >= 3 ? 'dance' : 'happy';
  } else {
    line = WRONG_LINES(answer.title)[index % 3];
    mood = 'sad';
  }

  return (
    <div className="game" style={{ '--cat': cat.color }}>
      {/* 정답 공개 후 앨범 색이 화면에 은은하게 번짐 */}
      <div className={`ambient ${answered ? 'is-on' : ''}`} aria-hidden="true">
        {answered && <img src={answer.artwork} alt="" />}
      </div>

      <div className="container game__inner">
        <div className="game__top">
          <button type="button" className="link" onClick={onQuit}>
            ← 나가기
          </button>
          <p className="game__count">
            <span className="game__cat">
              {cat.label} · {diff.label}
            </span>
            <b>{pad(index + 1)}</b> / {pad(QUESTIONS_PER_GAME)}
          </p>
          <div className="game__score">
            {combo >= 2 && (
              <span className="combo" key={`c${results.length}`}>
                <b>{combo}</b> COMBO
              </span>
            )}
            <p>
              <b>{score}</b> pts
            </p>
            {answered && last.points > 0 && (
              <span className="gain" key={`g${results.length}`}>
                +{last.points}
              </span>
            )}
          </div>
        </div>
        <ol className="progress" aria-hidden="true">
          {Array.from({ length: QUESTIONS_PER_GAME }, (_, i) => {
            const r = results[i];
            return <li key={i} className={r ? (r.correct ? 'ok' : 'no') : i === index ? 'now' : ''} />;
          })}
        </ol>

        <div className="game__stage">
          <section className="deck">
            <Vinyl
              artwork={answer.artwork}
              revealed={answered}
              peek={hints.includes('peek')}
              spinning={audio.playing}
              color={cat.color}
              progress={audio.progress}
            />
            <div className="deck__info">
              {answered ? (
                <>
                  <p className="deck__title">{answer.title}</p>
                  <p className="deck__artist">
                    {answer.artist}
                    {answer.year && ` · ${answer.year}`}
                  </p>
                </>
              ) : (
                <button type="button" className="play" onClick={audio.toggle}>
                  <span className="play__icon">{audio.playing ? '❚❚' : audio.clipEnded ? '↺' : '▶'}</span>
                  <span>{audio.playing ? '일시정지' : audio.clipEnded ? '다시 듣기' : '재생'}</span>
                  <Equalizer playing={audio.playing} />
                </button>
              )}
            </div>
          </section>

          <section className="quiz">
            <Host text={line} mood={mood} color={cat.color} size={100} className="quiz__host" />

            <div className="hints" aria-label="힌트">
              {Object.entries(HINTS).map(([type, h]) => (
                <button
                  key={type}
                  type="button"
                  className={`hint ${hints.includes(type) ? 'is-used' : ''}`}
                  onClick={() => takeHint(type)}
                  disabled={answered || hints.includes(type)}
                >
                  {h.label} <span>−{h.cost}</span>
                </button>
              ))}
            </div>

            <ol className="tracks">
              {choices.map((c, i) => {
                const out = removed.includes(c.id);
                let state = out ? 'is-out' : '';
                if (answered && c.id === answer.id) state = 'is-correct';
                else if (answered && c.id === picked) state = 'is-wrong';
                else if (answered) state = 'is-dim';
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      className={`track ${state}`}
                      onClick={() => pick(c)}
                      disabled={answered || out}
                    >
                      <span className="track__no">{i + 1}</span>
                      <span className="track__text">
                        <span className="track__title">{c.title}</span>
                        <span className="track__artist">{c.artist}</span>
                      </span>
                      <span className="track__mark" aria-hidden="true">
                        {state === 'is-correct' ? '정답' : state === 'is-wrong' ? '오답' : ''}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>

            <div className="quiz__foot">
              {answered && (
                <button type="button" className="btn btn--primary" onClick={next}>
                  {isLast ? '결과 보기' : '다음 곡'} →
                </button>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
