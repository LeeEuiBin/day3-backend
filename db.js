import pg from 'pg';
const { Pool } = pg;

// Supabase Connection String 사용
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false // Supabase 연결 시 필수
  }
});

export default pool;