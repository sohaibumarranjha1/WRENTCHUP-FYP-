const pool = require('../config/database');

const Workshop = {
  ensureTable: async () => {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS workshops (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        address VARCHAR(255),
        lat DOUBLE PRECISION NOT NULL,
        lng DOUBLE PRECISION NOT NULL,
        rating DECIMAL(3,2) DEFAULT 4.5,
        reviews INT DEFAULT 0,
        city VARCHAR(100),
        type VARCHAR(100) DEFAULT 'Workshop',
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);
  },

  ensureAdminColumns: async () => {
    await Workshop.ensureTable();
    await pool.query(`ALTER TABLE workshops ADD COLUMN IF NOT EXISTS approval_status VARCHAR(20) DEFAULT 'approved';`);
    await pool.query(`ALTER TABLE workshops ADD COLUMN IF NOT EXISTS owner_name VARCHAR(255);`);
    await pool.query(`ALTER TABLE workshops ADD COLUMN IF NOT EXISTS owner_email VARCHAR(255);`);
    await pool.query(`ALTER TABLE workshops ADD COLUMN IF NOT EXISTS owner_phone VARCHAR(30);`);
    await pool.query(`ALTER TABLE workshops ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();`);
  },

  create: async (name, address, lat, lng, rating = 4.5, reviews = 0, city = null, type = 'Workshop') => {
    await Workshop.ensureAdminColumns();
    const query = `
      INSERT INTO workshops (name, address, lat, lng, rating, reviews, city, type, approval_status, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'approved', NOW(), NOW())
      RETURNING *;
    `;
    const result = await pool.query(query, [name, address, lat, lng, rating, reviews, city, type]);
    return result.rows[0];
  },

  getAll: async () => {
    await Workshop.ensureAdminColumns();
    const query = `
      SELECT id, name, address, lat, lng, rating, reviews, city, type, approval_status, owner_name, owner_email, owner_phone
      FROM workshops
      WHERE COALESCE(approval_status, 'approved') != 'rejected'
      ORDER BY created_at DESC;
    `;
    const result = await pool.query(query);
    return result.rows;
  },

  getById: async (id) => {
    await Workshop.ensureAdminColumns();
    const query = `
      SELECT id, name, address, lat, lng, rating, reviews, city, type, approval_status, owner_name, owner_email, owner_phone
      FROM workshops
      WHERE id = $1;
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0];
  },

  search: async (search = '') => {
    await Workshop.ensureAdminColumns();
    const hasSearch = String(search || '').trim().length > 0;
    const params = [];
    const query = `
      SELECT id, name, address, lat, lng, rating, reviews, city, type, approval_status, owner_name, owner_email, owner_phone, created_at
      FROM workshops
      ${hasSearch ? `WHERE (
        COALESCE(name, '') ILIKE $1
        OR COALESCE(owner_name, '') ILIKE $1
        OR COALESCE(owner_email, '') ILIKE $1
        OR COALESCE(owner_phone, '') ILIKE $1
      )` : ''}
      ORDER BY created_at DESC;
    `;
    if (hasSearch) params.push(`%${search.trim()}%`);
    const result = await pool.query(query, params);
    return result.rows;
  },

  updateApprovalStatus: async (id, status) => {
    await Workshop.ensureAdminColumns();
    const query = `
      UPDATE workshops
      SET approval_status = $2,
          updated_at = NOW()
      WHERE id = $1
      RETURNING id, name, approval_status, owner_name, owner_email, owner_phone;
    `;
    const result = await pool.query(query, [id, status]);
    return result.rows[0];
  },

  delete: async (id) => {
    await Workshop.ensureAdminColumns();
    const query = 'DELETE FROM workshops WHERE id = $1 RETURNING id;';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  },
};

module.exports = Workshop;
