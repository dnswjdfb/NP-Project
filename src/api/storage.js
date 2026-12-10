// 브라우저에만 두는 작은 설정값(난이도, 효과음 켜짐 여부) 저장소
const PREFIX = 'music-quiz:';

export function read(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function write(key, value) {
  localStorage.setItem(PREFIX + key, JSON.stringify(value));
}
