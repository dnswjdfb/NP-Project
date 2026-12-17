// 퀴즈 문제 만들기 — 기존에는 브라우저에서 iTunes 검색 API를 직접 호출했습니다.
// 지금은 iTunes에서 미리 받아둔 실제 곡 목록(src/data/songs.json)으로 문제를 만듭니다.
// 미리듣기 음원과 앨범 커버는 Apple 서버에서 그대로 불러옵니다.
import SONGS from '../data/songs.json';
import { QUESTIONS_PER_GAME } from '../data/categories';
const delay = (ms = 250) => new Promise((r) => setTimeout(r, ms));

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export function getSongs(category) {
  return SONGS[category] ?? [];
}

/** 카테고리 대표 앨범 커버 (홈 화면용) */
export function getCovers(category, n = 4) {
  return getSongs(category).filter((_, i) => i % 3 === 0).slice(0, n).map((s) => s.artwork);
}

/**
 * GET /quiz?category=... — 문제 10개.
 * 오답 보기는 가능한 한 다른 아티스트의 곡으로 골라 정답이 애매해지지 않게 합니다.
 */
export async function createQuiz(category) {
  await delay();
  const songs = getSongs(category);
  if (songs.length < 4) throw new Error('문제를 만들 곡이 부족해요.');

  return shuffle(songs)
    .slice(0, QUESTIONS_PER_GAME)
    .map((answer) => {
      const others = shuffle(songs.filter((s) => s.id !== answer.id));
      const diffArtist = others.filter((s) => s.artist !== answer.artist);
      const wrong = [...diffArtist, ...others.filter((s) => !diffArtist.includes(s))].slice(0, 3);
      return { answer, choices: shuffle([answer, ...wrong]) };
    });
}

/** 홈 배경·마퀴용 앨범 커버 (장르를 섞어서, 매번 같은 순서) */
export function getMixedCovers(n = 24, size = 200) {
  const lists = Object.values(SONGS);
  const out = [];
  for (let i = 0; out.length < n && i < 200; i++) {
    const list = lists[i % lists.length];
    const song = list[(i * 7) % list.length];
    const url = song.artwork.replace('600x600', `${size}x${size}`);
    if (!out.includes(url)) out.push(url);
  }
  return out;
}
