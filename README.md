# 노티의 음악퀴즈 — 노래 듣고 제목 맞히기

장르(K-POP · J-POP · HIPHOP · POP)를 고르고 30초 미리듣기를 들은 뒤 4개의 보기 중 제목을 맞히는 음악 퀴즈 게임입니다.
프론트는 React + Vite, 백엔드는 Express + MySQL 입니다. (회원, 장르별 최고 점수, 랭킹, 플레이 기록을 DB 에 저장)

## 실행

MySQL 8 이 켜져 있어야 합니다.

```bash
npm install
cp server/.env.example server/.env   # DB 계정, SESSION_SECRET 입력
npm run server   # API 서버 http://localhost:3000 (DB·테이블이 없으면 자동 생성)
npm run dev      # 화면 http://localhost:5173 (/api 는 3000 번 서버로 프록시)
```

배포할 때는 `npm run build` 후 `npm run server` 하나만 띄우면 서버가 `dist/` 화면까지 같이 제공합니다.

### 환경변수 (`server/.env`)

| 이름 | 기본값 | 설명 |
|---|---|---|
| `PORT` | 3000 | API 서버 포트 |
| `DB_HOST` / `DB_PORT` | localhost / 3306 | MySQL 주소 |
| `DB_USER` / `DB_PASSWORD` | root / (없음) | MySQL 계정 |
| `DB_NAME` | music_quiz | 사용할 DB. 없으면 만듭니다 |
| `SESSION_SECRET` | (임시 키) | 로그인 세션 서명 키. 비우면 재시작 때 로그인이 풀립니다 |

## 마스코트 '노티'

헤드폰을 쓴 음표 캐릭터 노티가 퀴즈 진행자로 등장합니다. (`src/components/Noti.jsx`, SVG + CSS 애니메이션)

| 상황 | 노티의 반응 |
|---|---|
| 평소 | 숨쉬듯 살짝 움직임, 눈 깜빡임, 깃발 살랑 |
| 말할 때 | 입을 움직이며 말풍선에 한 글자씩 대사 |
| 노래 재생 중 | 눈을 감고 고개를 까딱이며 리듬 타기, 음표가 떠오름 |
| 정답 | 웃으며 폴짝 |
| 오답 | 시무룩 + 눈물 |
| 로그인 화면 | 손 흔들기 |

노티의 몸은 흰색이고, 장르마다 헤드폰 쿠션과 떠다니는 음표 색만 바뀝니다 (K-POP 로즈 · J-POP 블루 · HIPHOP 골드 · POP 민트). 홈 화면 뒤에는 흐린 앨범 커버 배경과 두 줄로 흐르는 커버 띠가 깔립니다.

## 디자인

늦은 밤 음악 감상실 콘셉트의 다크 테마입니다. 명조체(Noto Serif KR) 제목, 얇은 선, 은은한 조명과 필름 그레인을 사용합니다.

- 장르 선택: LP 뒷면 트랙리스트 형태, 겹쳐 꽂힌 앨범 커버가 마우스를 올리면 부채꼴로 펼쳐짐. 난이도는 턴테이블 속도 스위치처럼 생긴 "재생 길이" 스위치(30s · 10s · 3s)
- 퀴즈: 톤암이 달린 턴테이블, 재생 중 이퀄라이저, 정답 공개 시 앨범 색이 배경에 번짐
- 랭킹: 음악 차트 스타일 TOP 10

## 기능

- 로그인 / 회원가입 (새로고침해도 로그인 유지)
- 장르별 10문제, 진행 상황 표시
- 난이도: 입문(30초 전부 ×1) / 보통(10초만 ×1.5) / 고수(인트로 3초 ×2). 답을 고르면 곡을 끝까지 들을 수 있음
- 콤보: 2연속 정답부터 단계마다 +20점 (최대 +100), 노티가 신나서 춤을 춤
- 힌트: 커버 엿보기(−30, 흐릿한 앨범 커버) / 보기 2개 지우기(−50)
- 효과음: Web Audio 로 합성 (정답, 오답, 콤보, 힌트, 결과). 헤더 스피커 버튼으로 끄고 켜기
- 턴테이블이 돌아가며 노래 재생, 정답을 고르면 LP 라벨에 앨범 커버 공개
- 키보드 조작: `1`–`4` 보기 선택, `Space` 재생/일시정지, `Enter` 다음 문제
- 결과 화면: 문제별 정답/오답과 획득 점수, 최대 콤보·힌트 사용 수, 최고 기록 갱신 안내
- 내 기록: 플레이 수, 정답률, 최고 점수, 최대 콤보, 장르별 정답률, 자주 헷갈린 가수, 최근 플레이
- 차트(랭킹): 종합(장르별 최고 점수 합) / 장르별 상위 10명
- 반응형 (모바일 · 태블릿 · 데스크톱)

## 구조

```
server/
  index.js       # Express API (인증, 점수, 랭킹, 플레이 기록, 통계) + 빌드된 화면 제공
  db.js          # MySQL 연결 풀, 시작 시 DB·테이블 생성
  schema.sql     # musictable(기존) + play_history(추가)
  env.js         # server/.env 로드
src/
  api/
    client.js    # fetch 공통 처리 (에러 메시지)
    auth.js      # /api/register, /api/login, /api/logout, /api/me
    scores.js    # /api/save-score, /api/my-scores, /api/ranking
    history.js   # /api/history, /api/stats
    quiz.js      # 문제 생성
    storage.js   # 난이도·효과음 설정만 브라우저에 저장
  data/
    songs.json       # iTunes에서 미리 받아둔 실제 곡 199개 (제목·가수·앨범 커버·미리듣기 URL)
    categories.js    # 장르, 난이도, 힌트, 콤보 점수 규칙
  hooks/useAudio.js  # 미리듣기 재생 (난이도별 구간 제한)
  lib/sfx.js         # 효과음 합성
  components/    # Noti(마스코트), Host(노티+말풍선), Vinyl(턴테이블), 각 화면 컴포넌트
```

## API

| 메서드 | 경로 | 설명 |
|---|---|---|
| POST | `/api/register` | 회원가입 후 바로 로그인 |
| POST | `/api/login` / `/api/logout` | 로그인 / 로그아웃 (세션 쿠키) |
| GET | `/api/me` | 현재 로그인 사용자 |
| POST | `/api/save-score` | `{category, score}` 장르별 최고 점수만 갱신 → `{isBest, prevBest, best}` |
| GET | `/api/my-scores` | 내 장르별 최고 점수 |
| GET | `/api/ranking?category=total\|k_pop\|…` | 상위 10명 |
| POST | `/api/history` | 한 판 결과 저장 (같은 id 는 한 번만) |
| GET | `/api/stats` | 내 기록 요약 (정답률, 장르별 기록, 자주 틀린 가수, 최근 8판) |

## 예전 서버에서 고친 점

- 비밀번호 평문 저장 → bcrypt 해시. 예전 평문 계정은 로그인할 때 자동으로 해시로 바뀝니다
- `UPDATE musictable SET ${category}=?` 에 요청값이 그대로 들어가던 SQL 인젝션 → 허용된 장르만 통과
- 점수 저장 시 마지막 점수로 덮어쓰던 동작 → 장르별 최고 점수만 갱신
- 요청마다 DB 연결을 새로 열고 닫던 방식 → 연결 풀
- 세션 비밀키 하드코딩(`music-secret`) → 환경변수, 쿠키 HttpOnly·SameSite
- 로그인 시 세션 id 재발급 (세션 고정 공격 방지)
- 에러 응답을 JSON 한국어 메시지로 통일, 플레이 기록·통계 API 추가

## 참고

- 빌드 도구는 `@rollup/wasm-node` 를 사용합니다 (`package.json` 의 `overrides`).
  일부 Windows 환경(스마트 앱 컨트롤)에서 rollup 네이티브 바이너리 실행이 차단되는 문제를 피하기 위함입니다.
- 미리듣기 음원과 앨범 커버는 Apple iTunes 에서 제공되며, 재생하려면 인터넷 연결이 필요합니다.
