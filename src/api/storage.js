// 목업 백엔드용 저장소 — 브라우저 localStorage 를 DB 테이블처럼 사용합니다.
const PREFIX = 'music-quiz:';

export const delay = (ms = 250 + Math.random() * 250) => new Promise((r) => setTimeout(r, ms));

export function read(table, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + table);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function write(table, value) {
  localStorage.setItem(PREFIX + table, JSON.stringify(value));
}

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
