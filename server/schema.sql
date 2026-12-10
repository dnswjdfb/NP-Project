-- 음악퀴즈 DB 스키마 (MySQL 8)
-- 서버가 시작할 때 없는 테이블은 자동으로 만들지만, 직접 만들고 싶다면 이 파일을 실행하세요.

-- 기존 테이블: 사용자 + 장르별 최고 점수 (컬럼명은 예전 server.js 와 같음)
CREATE TABLE IF NOT EXISTS musictable (
  name     VARCHAR(20)  NOT NULL PRIMARY KEY,
  pw       VARCHAR(100) NOT NULL,          -- bcrypt 해시 (예전 평문 비밀번호는 로그인할 때 해시로 바뀜)
  k_pop    INT DEFAULT 0,
  j_pop    INT DEFAULT 0,
  hip_pop  INT DEFAULT 0,
  pop      INT DEFAULT 0
);

-- 추가 테이블: 한 판의 결과 (내 기록 화면용)
CREATE TABLE IF NOT EXISTS play_history (
  id          VARCHAR(64)  NOT NULL PRIMARY KEY,   -- 클라이언트가 만든 판 id (중복 저장 방지)
  name        VARCHAR(20)  NOT NULL,
  category    VARCHAR(10)  NOT NULL,
  difficulty  VARCHAR(10)  NOT NULL,
  score       INT          NOT NULL,
  correct     TINYINT      NOT NULL,
  max_combo   TINYINT      NOT NULL,
  hints_used  TINYINT      NOT NULL,
  tracks      JSON         NOT NULL,               -- [{id,title,artist,correct}]
  played_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_history_user (name, played_at),
  FOREIGN KEY (name) REFERENCES musictable(name) ON DELETE CASCADE
);
