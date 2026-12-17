// MySQL 연결 풀 + 테이블 준비
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';

const here = path.dirname(fileURLToPath(import.meta.url));

const conn = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  charset: 'utf8mb4',
};
const DB_NAME = process.env.DB_NAME || 'music_quiz';
if (!/^\w+$/.test(DB_NAME)) throw new Error('DB_NAME 은 영문·숫자·_ 만 쓸 수 있어요.');

export const pool = mysql.createPool({ ...conn, database: DB_NAME, connectionLimit: 10 });

// schema.sql 의 CREATE TABLE IF NOT EXISTS 를 실행해 없는 테이블만 만듭니다
export async function init() {
  // DB 가 없으면 먼저 만듭니다
  const admin = await mysql.createConnection(conn);
  await admin.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` DEFAULT CHARACTER SET utf8mb4`);
  await admin.end();

  const sql = await fs.readFile(path.join(here, 'schema.sql'), 'utf8');
  const statements = sql
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n')
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);
  for (const s of statements) await pool.query(s);
}
