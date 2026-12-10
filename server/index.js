// 음악퀴즈 API 서버 — Express + MySQL
// 실행: npm run server  (개발 중에는 npm run dev 와 함께 띄우면 Vite 가 /api 를 이 서버로 넘겨줍니다)
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import './env.js';
import express from 'express';
import session from 'express-session';
import bcrypt from 'bcryptjs';
import { pool, init } from './db.js';

const here = path.dirname(fileURLToPath(import.meta.url));

const CATEGORIES = ['k_pop', 'j_pop', 'hip_pop', 'pop'];
const DIFFICULTIES = ['easy', 'normal', 'hard'];
const KEEP_HISTORY = 100; // 사용자당 최근 100판만 보관
const NAME_RE = /^[a-zA-Z0-9가-힣_]{2,12}$/;

const app = express();
app.use(express.json({ limit: '50kb' }));

if (!process.env.SESSION_SECRET) {
  console.warn('[warn] SESSION_SECRET 이 없어 임시 키를 씁니다. 서버를 재시작하면 로그인이 풀려요.');
}
app.use(
  session({
    name: 'music.sid',
    secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 24 * 7 },
  })
);

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// async 핸들러의 에러를 한곳에서 처리
const route = (fn) => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);

const requireUser = (req) => {
  const name = req.session.user;
  if (!name) throw new HttpError(401, '로그인이 필요해요.');
  return name;
};

const toInt = (v, min, max) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw new HttpError(400, '잘못된 값이 있어요.');
  return n;
};

// ===== 인증 =====
app.post(
  '/api/register',
  route(async (req, res) => {
    const name = String(req.body?.name ?? '').trim();
    const pw = String(req.body?.pw ?? '');
    if (!name || !pw) throw new HttpError(400, '아이디와 비밀번호를 입력해 주세요.');
    if (!NAME_RE.test(name)) throw new HttpError(400, '아이디는 2~12자의 한글, 영문, 숫자만 쓸 수 있어요.');
    if (pw.length < 4 || pw.length > 64) throw new HttpError(400, '비밀번호는 4~64자로 정해 주세요.');

    const hash = await bcrypt.hash(pw, 10);
    try {
      await pool.execute('INSERT INTO musictable (name, pw) VALUES (?, ?)', [name, hash]);
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') throw new HttpError(409, '이미 사용 중인 아이디예요.');
      throw err;
    }
    req.session.user = name;
    res.status(201).json({ name });
  })
);

app.post(
  '/api/login',
  route(async (req, res) => {
    const name = String(req.body?.name ?? '').trim();
    const pw = String(req.body?.pw ?? '');
    if (!name || !pw) throw new HttpError(400, '아이디와 비밀번호를 입력해 주세요.');

    const [rows] = await pool.execute('SELECT pw FROM musictable WHERE name = ?', [name]);
    const stored = rows[0]?.pw;
    let ok = false;
    if (stored?.startsWith('$2')) {
      ok = await bcrypt.compare(pw, stored);
    } else if (stored != null && stored === pw) {
      // 예전 서버가 평문으로 저장한 계정 → 이번 로그인에서 해시로 바꿔 둡니다
      ok = true;
      await pool.execute('UPDATE musictable SET pw = ? WHERE name = ?', [await bcrypt.hash(pw, 10), name]);
    }
    if (!ok) throw new HttpError(401, '아이디 또는 비밀번호가 맞지 않아요.');

    req.session.regenerate((err) => {
      if (err) return res.status(500).json({ error: '로그인 처리 중 오류가 났어요.' });
      req.session.user = name;
      res.json({ name });
    });
  })
);

app.post('/api/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('music.sid');
    res.json({ ok: true });
  });
});

// 새로고침해도 로그인 유지
app.get('/api/me', (req, res) => {
  res.json({ user: req.session.user ? { name: req.session.user } : null });
});

// ===== 점수 =====
// 장르별 최고 점수만 갱신 (예전에는 마지막 점수로 덮어써서 기록이 내려갔음)
app.post(
  '/api/save-score',
  route(async (req, res) => {
    const name = requireUser(req);
    const { category } = req.body ?? {};
    if (!CATEGORIES.includes(category)) throw new HttpError(400, '알 수 없는 장르예요.');
    const score = toInt(req.body?.score, 0, 5000);

    // 컬럼명은 위 화이트리스트로 검증된 값만 들어갑니다 (SQL 인젝션 방지)
    const [rows] = await pool.execute(`SELECT ${category} AS best FROM musictable WHERE name = ?`, [name]);
    if (!rows.length) throw new HttpError(401, '로그인이 필요해요.');
    const prevBest = rows[0].best ?? 0;
    const isBest = score > prevBest;
    if (isBest) await pool.execute(`UPDATE musictable SET ${category} = ? WHERE name = ?`, [score, name]);
    res.json({ isBest, prevBest, best: Math.max(score, prevBest) });
  })
);

app.get(
  '/api/my-scores',
  route(async (req, res) => {
    const name = requireUser(req);
    const [rows] = await pool.execute(`SELECT ${CATEGORIES.join(', ')} FROM musictable WHERE name = ?`, [name]);
    res.json(rows[0] ?? {});
  })
);

// 종합(장르별 최고 점수 합) 또는 장르별 상위 10명
app.get(
  '/api/ranking',
  route(async (req, res) => {
    const category = req.query.category ?? 'total';
    let expr;
    if (category === 'total') expr = CATEGORIES.map((c) => `COALESCE(${c},0)`).join(' + ');
    else if (CATEGORIES.includes(category)) expr = `COALESCE(${category},0)`;
    else throw new HttpError(400, '알 수 없는 장르예요.');

    const [rows] = await pool.query(
      `SELECT name, ${expr} AS score FROM musictable
       WHERE ${expr} > 0 ORDER BY score DESC, name ASC LIMIT 10`
    );
    res.json(rows.map((r) => ({ name: r.name, score: Number(r.score) })));
  })
);

// ===== 플레이 기록 =====
app.post(
  '/api/history',
  route(async (req, res) => {
    const name = requireUser(req);
    const g = req.body ?? {};
    const id = String(g.id ?? '');
    if (!/^[\w-]{1,64}$/.test(id)) throw new HttpError(400, '잘못된 기록이에요.');
    if (!CATEGORIES.includes(g.category)) throw new HttpError(400, '알 수 없는 장르예요.');
    if (!DIFFICULTIES.includes(g.difficulty)) throw new HttpError(400, '알 수 없는 난이도예요.');
    if (!Array.isArray(g.tracks) || g.tracks.length > 20) throw new HttpError(400, '잘못된 기록이에요.');
    const tracks = g.tracks.map((t) => ({
      id: String(t.id ?? '').slice(0, 40),
      title: String(t.title ?? '').slice(0, 200),
      artist: String(t.artist ?? '').slice(0, 200),
      correct: Boolean(t.correct),
    }));

    // 같은 id 는 한 번만 저장 (StrictMode·재전송 대비)
    await pool.execute(
      `INSERT IGNORE INTO play_history
        (id, name, category, difficulty, score, correct, max_combo, hints_used, tracks)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        name,
        g.category,
        g.difficulty,
        toInt(g.score, 0, 5000),
        toInt(g.correct, 0, 20),
        toInt(g.maxCombo, 0, 20),
        toInt(g.hintsUsed, 0, 40),
        JSON.stringify(tracks),
      ]
    );
    // 오래된 기록 정리
    await pool.query(
      `DELETE FROM play_history WHERE name = ? AND id NOT IN (
         SELECT id FROM (SELECT id FROM play_history WHERE name = ? ORDER BY played_at DESC LIMIT ?) AS keep)`,
      [name, name, KEEP_HISTORY]
    );
    res.status(201).json({ ok: true });
  })
);

app.get(
  '/api/stats',
  route(async (req, res) => {
    const name = requireUser(req);
    const [rows] = await pool.execute(
      `SELECT id, category, difficulty, score, correct, max_combo, hints_used, tracks, played_at
       FROM play_history WHERE name = ? ORDER BY played_at DESC`,
      [name]
    );
    const games = rows.map((r) => ({
      id: r.id,
      date: new Date(r.played_at).getTime(),
      category: r.category,
      difficulty: r.difficulty,
      score: r.score,
      correct: r.correct,
      maxCombo: r.max_combo,
      hintsUsed: r.hints_used,
      tracks: typeof r.tracks === 'string' ? JSON.parse(r.tracks) : r.tracks,
    }));
    res.json(summarize(games));
  })
);

function summarize(games) {
  const answers = games.flatMap((g) => g.tracks);
  const rate = (list) => (list.length ? list.filter((t) => t.correct).length / list.length : 0);

  const byCategory = CATEGORIES.map((key) => {
    const list = games.filter((g) => g.category === key);
    return {
      key,
      games: list.length,
      accuracy: rate(list.flatMap((g) => g.tracks)),
      best: Math.max(0, ...list.map((g) => g.score)),
    };
  });

  const missed = {};
  for (const t of answers) if (!t.correct) missed[t.artist] = (missed[t.artist] ?? 0) + 1;
  const missedArtists = Object.entries(missed)
    .map(([artist, count]) => ({ artist, count }))
    .sort((a, b) => b.count - a.count || a.artist.localeCompare(b.artist))
    .slice(0, 5);

  return {
    totalGames: games.length,
    totalTracks: answers.length,
    accuracy: rate(answers),
    bestCombo: Math.max(0, ...games.map((g) => g.maxCombo)),
    bestScore: Math.max(0, ...games.map((g) => g.score)),
    hintsUsed: games.reduce((sum, g) => sum + g.hintsUsed, 0),
    byCategory,
    missedArtists,
    recent: games.slice(0, 8),
  };
}

// ===== 빌드된 화면 (npm run build 후) =====
const dist = path.join(here, '..', 'dist');
app.use(express.static(dist));
app.use('/api', (req, res) => res.status(404).json({ error: '없는 API 예요.' }));
app.get(/.*/, (req, res, next) => res.sendFile(path.join(dist, 'index.html'), (err) => err && next()));

// 에러 응답은 항상 JSON
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: '요청 형식이 잘못됐어요.' });
  console.error(err);
  res.status(500).json({ error: '서버 오류가 났어요. 잠시 후 다시 시도해 주세요.' });
});

const PORT = Number(process.env.PORT) || 3000;
init()
  .then(() => app.listen(PORT, () => console.log(`음악퀴즈 서버: http://localhost:${PORT}`)))
  .catch((err) => {
    console.error('DB 연결 실패 — server/.env 의 DB 설정을 확인하세요.\n', err.message);
    process.exit(1);
  });
