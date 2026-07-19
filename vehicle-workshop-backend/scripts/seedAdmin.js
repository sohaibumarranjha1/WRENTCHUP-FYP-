require('dotenv').config();
const pool = require('../config/database');
const bcrypt = require('bcryptjs');

const email = 'admin@wrentchup.com';
const password = 'Sohaib@admin@1';
const name = 'Administrator';
const phone = null;
const city = null;
const role = 'admin';

async function seed() {
  try {
    const hashed = await bcrypt.hash(password, 10);

    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rowCount > 0) {
      await pool.query(
        'UPDATE users SET password = $1, role = $2, name = COALESCE(name, $3) WHERE email = $4',
        [hashed, role, name, email]
      );
      console.log('Updated existing admin user:', email);
    } else {
      await pool.query(
        'INSERT INTO users (email, password, name, role, phone, city, created_at) VALUES ($1, $2, $3, $4, $5, $6, NOW())',
        [email, hashed, name, role, phone, city]
      );
      console.log('Inserted new admin user:', email);
    }
  } catch (err) {
    console.error('Error seeding admin user:', err);
    process.exit(1);
  } finally {
    // give pool a moment then end
    setTimeout(() => process.exit(0), 300);
  }
}

seed();
