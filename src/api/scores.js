// 점수·랭킹 API — /api/save-score, /api/my-scores, /api/ranking
import { request } from './client';

/** 장르별 최고 점수만 갱신. 반환: { isBest, prevBest, best } */
export const saveScore = (category, score) => request('/save-score', { method: 'POST', body: { category, score } });

export const getMyScores = () => request('/my-scores');

/** category: total | k_pop | j_pop | hip_pop | pop — 상위 10명 */
export const getRanking = (category = 'total') => request(`/ranking?category=${encodeURIComponent(category)}`);
