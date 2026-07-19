require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

(async () => {
  try {
    await pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS cnic VARCHAR(25);');
    console.log('CNIC column ensured');
  } catch (err) {
    console.error('Error ensuring CNIC column:', err);
    process.exit(1);
  } finally {
    await pool.end();
  }
})();
