const pool = require('../config/database');

const Complaint = {
  ensureTable: async () => {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS complaints (
        id SERIAL PRIMARY KEY,
        user_id INT NOT NULL,
        title VARCHAR(255),
        description TEXT,
        type VARCHAR(100),
        status VARCHAR(50) DEFAULT 'open',
        created_at TIMESTAMP DEFAULT NOW(),
        FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
      );
    `);
    await pool.query(`ALTER TABLE complaints ADD COLUMN IF NOT EXISTS subject VARCHAR(255);`);
    await pool.query(`ALTER TABLE complaints ADD COLUMN IF NOT EXISTS details TEXT;`);
    await pool.query(`ALTER TABLE complaints ADD COLUMN IF NOT EXISTS contact_number VARCHAR(30);`);
    await pool.query(`ALTER TABLE complaints ADD COLUMN IF NOT EXISTS role VARCHAR(30);`);
    await pool.query(`ALTER TABLE complaints ADD COLUMN IF NOT EXISTS user_name VARCHAR(255);`);
    await pool.query(`ALTER TABLE complaints ADD COLUMN IF NOT EXISTS email VARCHAR(255);`);
    await pool.query(`ALTER TABLE complaints ADD COLUMN IF NOT EXISTS workshop_name VARCHAR(255);`);
    await pool.query(`ALTER TABLE complaints ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();`);
    await pool.query(`ALTER TABLE complaints ADD COLUMN IF NOT EXISTS admin_response TEXT;`);
    await pool.query(`ALTER TABLE complaints ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMP;`);
  },

  // Create complaint
  create: async ({ userId, subject, details, type, role, contactNumber, userName, email, workshopName }) => {
    await Complaint.ensureTable();
    const query = `
      INSERT INTO complaints (
        user_id, title, description, type, subject, details, contact_number,
        role, user_name, email, workshop_name, status, created_at, updated_at
      )
      VALUES ($1, $2, $3, $4, $2, $3, $5, $6, $7, $8, $9, 'open', NOW(), NOW())
      RETURNING *;
    `;
    const result = await pool.query(query, [
      userId,
      subject,
      details,
      type || 'general',
      contactNumber || null,
      role || null,
      userName || null,
      email || null,
      workshopName || null,
    ]);
    return result.rows[0];
  },

  // Get all complaints
  getAll: async (search = '') => {
    await Complaint.ensureTable();
    const hasSearch = String(search || '').trim().length > 0;
    const params = [];
    const query = `
      SELECT c.*, u.name as user_name_joined, u.email as user_email_joined, u.phone as user_phone
      FROM complaints c
      JOIN users u ON c.user_id = u.id
      ${hasSearch ? `
      WHERE (
        COALESCE(c.user_name, u.name, '') ILIKE $1
        OR COALESCE(c.email, u.email, '') ILIKE $1
        OR COALESCE(c.contact_number, u.phone, '') ILIKE $1
        OR COALESCE(c.subject, c.title, '') ILIKE $1
      )` : ''}
      ORDER BY c.created_at DESC;
    `;
    if (hasSearch) params.push(`%${search.trim()}%`);
    const result = await pool.query(query, params);
    return result.rows;
  },

  getById: async (id) => {
    await Complaint.ensureTable();
    const query = `
      SELECT c.*, u.name as user_name_joined, u.email as user_email_joined, u.phone as user_phone
      FROM complaints c
      JOIN users u ON c.user_id = u.id
      WHERE c.id = $1
      LIMIT 1;
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0];
  },

  // Update complaint status
  updateStatus: async (id, status, adminResponse = null) => {
    await Complaint.ensureTable();
    const query = `
      UPDATE complaints
      SET status = $2::text,
          admin_response = COALESCE($3, admin_response),
          resolved_at = CASE WHEN LOWER($2::text) = 'resolved' THEN NOW() ELSE resolved_at END,
          updated_at = NOW()
      WHERE id = $1
      RETURNING *;
    `;
    const result = await pool.query(query, [id, status, adminResponse]);
    return result.rows[0];
  },

  // Delete complaint
  delete: async (id) => {
    await Complaint.ensureTable();
    const query = 'DELETE FROM complaints WHERE id = $1 RETURNING id;';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  },
};

module.exports = Complaint;
