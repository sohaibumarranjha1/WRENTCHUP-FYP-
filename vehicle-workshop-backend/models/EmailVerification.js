const pool = require('../config/database');

const EmailVerification = {
  ensureTable: async () => {
    const query = `
      CREATE TABLE IF NOT EXISTS email_verifications (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) NOT NULL,
        code VARCHAR(10) NOT NULL,
        expires_at TIMESTAMP NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `;
    await pool.query(query);
  },

  create: async (email, code, expiresAt) => {
    await EmailVerification.ensureTable();
    const q = 'INSERT INTO email_verifications (email, code, expires_at) VALUES ($1, $2, $3) RETURNING *;';
    const result = await pool.query(q, [email, code, expiresAt]);
    return result.rows[0];
  },

  find: async (email, code) => {
    await EmailVerification.ensureTable();
    const q = 'SELECT * FROM email_verifications WHERE email = $1 AND code = $2 LIMIT 1;';
    const result = await pool.query(q, [email, code]);
    return result.rows[0];
  },

  findByEmail: async (email) => {
    await EmailVerification.ensureTable();
    const q = 'SELECT * FROM email_verifications WHERE email = $1 LIMIT 1;';
    const result = await pool.query(q, [email]);
    return result.rows[0];
  },

  delete: async (id) => {
    const q = 'DELETE FROM email_verifications WHERE id = $1;';
    await pool.query(q, [id]);
  },

  deleteByEmail: async (email) => {
    const q = 'DELETE FROM email_verifications WHERE email = $1;';
    await pool.query(q, [email]);
  },
};

module.exports = EmailVerification;
