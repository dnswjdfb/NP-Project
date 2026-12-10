// 목업 플레이 기록 API — 실제 서버라면 POST /history, GET /stats 에 해당합니다.
import { CATEGORIES } from '../data/categories';
import { ApiError, delay, read, write } from './storage';

const KEEP = 100; // 사용자당 최근 100판까지만 보관

/** POST /history — 한 판의 결과 저장. 같은 id 는 한 번만 저장됨 */
export async function addGame(user, game) {
  await delay(80);
  if (!user) throw new ApiError(401, '로그인이 필요해요.');
  const all = read('history', {});
  const mine = all[user] ?? [];
  if (mine.some((g) => g.id === game.id)) return game;
  all[user] = [game, ...mine].slice(0, KEEP);
  write('history', all);
  return game;
}

/** GET /stats — 내 기록 요약 */
export async function getStats(user) {
  await delay(150);
  const games = read('history', {})[user] ?? [];
  const answers = games.flatMap((g) => g.tracks);
  const correct = answers.filter((t) => t.correct).length;

  const byCategory = CATEGORIES.map((c) => {
    const list = games.filter((g) => g.category === c.key);
    const tracks = list.flatMap((g) => g.tracks);
    return {
      ...c,
      games: list.length,
      accuracy: tracks.length ? tracks.filter((t) => t.correct).length / tracks.length : 0,
      best: Math.max(0, ...list.map((g) => g.score)),
    };
  });

  // 자주 틀린 가수
  const missed = {};
  answers.filter((t) => !t.correct).forEach((t) => (missed[t.artist] = (missed[t.artist] ?? 0) + 1));
  const missedArtists = Object.entries(missed)
    .map(([artist, count]) => ({ artist, count }))
    .sort((a, b) => b.count - a.count || a.artist.localeCompare(b.artist))
    .slice(0, 5);

  return {
    totalGames: games.length,
    totalTracks: answers.length,
    accuracy: answers.length ? correct / answers.length : 0,
    bestCombo: Math.max(0, ...games.map((g) => g.maxCombo)),
    bestScore: Math.max(0, ...games.map((g) => g.score)),
    hintsUsed: games.reduce((sum, g) => sum + g.hintsUsed, 0),
    byCategory,
    missedArtists,
    recent: games.slice(0, 8),
  };
}
