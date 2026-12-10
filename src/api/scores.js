// 목업 점수·랭킹 API — 기존 server.js 의 /save-score, /ranking 과 같은 역할.
import { CATEGORIES } from '../data/categories';
import { ApiError, delay, read, write } from './storage';

// 랭킹이 비어 보이지 않도록 미리 넣어둔 다른 플레이어 기록
const SEED = {
  멜로디헌터: { k_pop: 900, j_pop: 600, hip_pop: 500, pop: 800 },
  goldenear: { k_pop: 700, j_pop: 400, hip_pop: 900, pop: 900 },
  새벽감성: { k_pop: 800, j_pop: 900, hip_pop: 300, pop: 600 },
  bpm128: { k_pop: 600, j_pop: 500, hip_pop: 800, pop: 700 },
  인트로장인: { k_pop: 1000, j_pop: 300, hip_pop: 400, pop: 500 },
  citypop_lover: { k_pop: 400, j_pop: 1000, hip_pop: 200, pop: 600 },
  플레이리스트: { k_pop: 500, j_pop: 500, hip_pop: 600, pop: 500 },
  lofi_kid: { k_pop: 300, j_pop: 600, hip_pop: 700, pop: 400 },
};

const allScores = () => ({ ...SEED, ...read('scores', {}) });

/**
 * POST /save-score — 카테고리별 최고 점수만 갱신합니다.
 * (기존 서버는 마지막 점수로 덮어써서 낮은 점수로 기록이 내려가는 문제가 있었음)
 */
export async function saveScore(user, category, score) {
  await delay();
  if (!user) throw new ApiError(401, '로그인이 필요해요.');
  if (!CATEGORIES.some((c) => c.key === category)) throw new ApiError(400, '알 수 없는 카테고리예요.');
  const scores = read('scores', {});
  const mine = scores[user] ?? {};
  const prevBest = mine[category] ?? 0;
  const isBest = score > prevBest;
  if (isBest) {
    scores[user] = { ...mine, [category]: score };
    write('scores', scores);
  }
  return { isBest, prevBest, best: Math.max(score, prevBest) };
}

/** GET /my-scores */
export async function getMyScores(user) {
  await delay(120);
  return read('scores', {})[user] ?? {};
}

/** GET /ranking?category=total|k_pop|... — 상위 10명 */
export async function getRanking(category = 'total') {
  await delay();
  return Object.entries(allScores())
    .map(([name, s]) => ({
      name,
      score: category === 'total' ? CATEGORIES.reduce((sum, c) => sum + (s[c.key] ?? 0), 0) : s[category] ?? 0,
    }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .slice(0, 10);
}
