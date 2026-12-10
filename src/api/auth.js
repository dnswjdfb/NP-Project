// 인증 API — server/index.js 의 /api/register, /api/login, /api/logout, /api/me
import { request } from './client';

export const register = (name, pw) => request('/register', { method: 'POST', body: { name: name.trim(), pw } });
export const login = (name, pw) => request('/login', { method: 'POST', body: { name: name.trim(), pw } });
export const logout = () => request('/logout', { method: 'POST' });

/** 새로고침해도 로그인 유지 — 세션 쿠키로 현재 사용자 확인 */
export const getSession = () => request('/me').then((d) => d.user);
