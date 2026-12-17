// 플레이 기록 API — /api/history, /api/stats
import { CATEGORIES } from '../data/categories';
import { request } from './client';

/** 한 판의 결과 저장. 같은 id 는 서버에서 한 번만 저장됨 */
export const addGame = (game) => request('/history', { method: 'POST', body: game });

/** 내 기록 요약 (장르 이름·색은 화면용 데이터와 합쳐서 돌려줌) */
export async function getStats() {
  const stats = await request('/stats');
  return {
    ...stats,
    byCategory: stats.byCategory.map((s) => ({ ...CATEGORIES.find((c) => c.key === s.key), ...s })),
  };
}
