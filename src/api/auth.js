// 목업 인증 API — 기존 server.js 의 /register, /login 과 같은 역할.
// 비밀번호는 평문 대신 SHA-256 해시로 저장합니다. (실서버에서는 bcrypt 등 사용)
import { ApiError, delay, read, write } from './storage';

async function hash(name, pw) {
  const data = new TextEncoder().encode(`${name}:${pw}`);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function validate(name, pw) {
  if (!name || !pw) throw new ApiError(400, '아이디와 비밀번호를 입력해 주세요.');
  if (!/^[a-zA-Z0-9가-힣_]{2,12}$/.test(name)) throw new ApiError(400, '아이디는 2~12자의 한글, 영문, 숫자만 쓸 수 있어요.');
  if (pw.length < 4) throw new ApiError(400, '비밀번호는 4자 이상이어야 해요.');
}

/** POST /register */
export async function register(name, pw) {
  await delay();
  name = name.trim();
  validate(name, pw);
  const users = read('users', {});
  if (users[name]) throw new ApiError(409, '이미 사용 중인 아이디예요.');
  users[name] = { pwHash: await hash(name, pw), createdAt: Date.now() };
  write('users', users);
  return login(name, pw);
}

/** POST /login */
export async function login(name, pw) {
  await delay();
  name = name.trim();
  if (!name || !pw) throw new ApiError(400, '아이디와 비밀번호를 입력해 주세요.');
  const user = read('users', {})[name];
  if (!user || user.pwHash !== (await hash(name, pw))) {
    throw new ApiError(401, '아이디 또는 비밀번호가 맞지 않아요.');
  }
  write('session', { name });
  return { name };
}

/** POST /logout */
export async function logout() {
  write('session', null);
}

/** GET /me — 새로고침해도 로그인 유지 (express-session 역할) */
export function getSession() {
  return read('session', null);
}
