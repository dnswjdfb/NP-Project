const express = require("express");
const mysql = require("mysql2/promise");
const session = require("express-session");
const path = require("path");
const app = express();

app.use(express.json());
app.use(express.static("public"));
app.use(
  session({
    secret: "music-secret",
    resave: false,
    saveUninitialized: true,
  })
);

const PORT = process.env.PORT
const USER = process.env.USER
const PASSWORD = process.env.PASSWORD
const DATABASE = process.env.DATABASE
const db = {
  host: "localhost",
  user: USER,
  password: PASSWORD,
  database: DATABASE, 
};

// ===== 회원가입 =====
app.post("/register", async (req, res) => {
  const { name, pw } = req.body;
  if (!name || !pw) return res.status(400).send("필수 입력값 누락");

  try {
    const conn = await mysql.createConnection(db);
    const [rows] = await conn.execute("SELECT * FROM musictable WHERE name=?", [name]);
    if (rows.length > 0) {
      await conn.end();
      return res.status(409).send("이미 존재하는 사용자입니다.");
    }
    await conn.execute("INSERT INTO musictable (name, pw) VALUES (?, ?)", [name, pw]);
    await conn.end();
    res.send("회원가입 성공");
  } catch (err) {
    console.error("회원가입 오류:", err);
    res.status(500).send("DB 오류");
  }
});

// ===== 로그인 =====
app.post("/login", async (req, res) => {
  const { name, pw } = req.body;
  if (!name || !pw) return res.status(400).send("입력 누락");

  try {
    const conn = await mysql.createConnection(db);
    const [rows] = await conn.execute("SELECT * FROM musictable WHERE name=? AND pw=?", [name, pw]);
    await conn.end();

    if (rows.length > 0) {
      req.session.user = name;
      res.send("로그인 성공");
    } else {
      res.status(401).send("로그인 실패");
    }
  } catch (err) {
    console.error("로그인 오류:", err);
    res.status(500).send("DB 오류");
  }
});

// ===== 점수 저장 =====
app.post("/save-score", async (req, res) => {
  const user = req.session.user;
  const { category, score } = req.body;
  if (!user) return res.status(401).send("로그인 필요");

  try {
    const conn = await mysql.createConnection(db);
    await conn.execute(`UPDATE musictable SET ${category}=? WHERE name=?`, [score, user]);
    await conn.end();
    res.send("점수 저장 완료");
  } catch (err) {
    console.error("점수 저장 오류:", err);
    res.status(500).send("DB 오류");
  }
});

// ===== 랭킹 불러오기 =====
app.get("/ranking", async (req, res) => { 
  try {
    const conn = await mysql.createConnection(db);
    const [rows] = await conn.execute(`
      SELECT name, (COALESCE(k_pop,0)+COALESCE(j_pop,0)+COALESCE(hip_pop,0)+COALESCE(pop,0)) AS total
      FROM musictable
      ORDER BY total DESC
      LIMIT 10
    `);
    await conn.end();
    res.json(rows);
  } catch (err) {
    console.error("랭킹 오류:", err);
    res.status(500).send("DB 오류");
  }
});

app.listen(PORT, () => console.log("서버 실행 중: http://localhost:PORT"));
