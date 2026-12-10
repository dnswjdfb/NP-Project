// 카테고리 키는 기존 DB 컬럼명(k_pop, j_pop, hip_pop, pop)을 그대로 사용합니다.
// color: 장르 대표색 (은은한 조명, 노티의 헤드폰 색)
export const CATEGORIES = [
  { key: 'k_pop', label: 'K-POP', desc: '아이돌부터 솔로까지', color: '#e891a8' },
  { key: 'j_pop', label: 'J-POP', desc: '애니 주제가와 감성 발라드', color: '#8db4e6' },
  { key: 'hip_pop', label: 'HIPHOP', desc: '트랩, 붐뱁, 멜로딕 랩', color: '#e2b062' },
  { key: 'pop', label: 'POP', desc: '빌보드 차트 단골들', color: '#86d1b5' },
];

export const getCategory = (key) => CATEGORIES.find((c) => c.key === key);
export const categoryLabel = (key) => getCategory(key)?.label ?? key;

export const QUESTIONS_PER_GAME = 10;
export const POINTS_PER_ANSWER = 100;

export const GOLD = '#e2b062';

// 난이도: 미리듣기를 몇 초까지 들려줄지(clip, null = 끝까지)와 점수 배율
export const DIFFICULTIES = [
  { key: 'easy', label: '입문', clip: null, seconds: 30, mult: 1, desc: '30초 전부' },
  { key: 'normal', label: '보통', clip: 10, seconds: 10, mult: 1.5, desc: '10초만' },
  { key: 'hard', label: '고수', clip: 3, seconds: 3, mult: 2, desc: '인트로 3초' },
];
export const getDifficulty = (key) => DIFFICULTIES.find((d) => d.key === key) ?? DIFFICULTIES[0];

// 힌트: 쓰면 그 문제를 맞혀도 cost 만큼 덜 받음
export const HINTS = {
  peek: { label: '커버 엿보기', cost: 30 },
  fifty: { label: '보기 2개 지우기', cost: 50 },
};

// 콤보: 2연속부터 한 단계마다 +20, 최대 +100
export const COMBO_STEP = 20;
export const COMBO_MAX = 100;

/** 한 문제의 점수 계산 */
export function scoreAnswer({ correct, difficulty, combo, hints }) {
  const base = Math.round(POINTS_PER_ANSWER * getDifficulty(difficulty).mult);
  if (!correct) return { base, bonus: 0, penalty: 0, points: 0 };
  const penalty = hints.reduce((sum, h) => sum + HINTS[h].cost, 0);
  const bonus = combo >= 2 ? Math.min((combo - 1) * COMBO_STEP, COMBO_MAX) : 0;
  return { base, bonus, penalty, points: Math.max(0, base - penalty) + bonus };
}
