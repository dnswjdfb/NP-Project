// server/.env 를 가장 먼저 읽어 둡니다 (다른 모듈보다 먼저 import 되어야 함)
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

dotenv.config({ path: path.join(path.dirname(fileURLToPath(import.meta.url)), '.env') });
