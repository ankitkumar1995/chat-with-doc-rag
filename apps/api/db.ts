import { Pool } from 'pg';
import dotenv from 'dotenv';
dotenv.config();

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }, // required for Supabase
});

export async function testDB() {
  const { rows } = await pool.query('SELECT NOW() as time');
  console.log('DB connected at:', rows[0].time);
}
