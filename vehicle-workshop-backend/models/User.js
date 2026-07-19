const pool = require('../config/database');
const bcrypt = require('bcryptjs');

const User = {
  ensureAdminColumns: async () => {
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS account_status VARCHAR(20) DEFAULT 'active';`);
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS workshop_status VARCHAR(20) DEFAULT 'approved';`);
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS workshop_name VARCHAR(255);`);
  },

  // Create user
  create: async (email, hashedPassword, name, role, phone, city, workshopName = null) => {
    await User.ensureAdminColumns();
    const normalizedRole = role ? role.toLowerCase() : role;
    const workshopStatus = normalizedRole === 'mechanic' ? 'pending' : 'approved';
    const query = `
      INSERT INTO users (email, password, name, role, phone, city, workshop_name, account_status, workshop_status, created_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, 'active', $8, NOW())
      RETURNING id, email, name, role, phone, city, workshop_name, account_status, workshop_status, created_at;
    `;
    const result = await pool.query(query, [email, hashedPassword, name, normalizedRole, phone, city, workshopName, workshopStatus]);
    return result.rows[0];
  },

  // Find user by email
  findByEmail: async (email) => {
    await User.ensureAdminColumns();
    const query = 'SELECT * FROM users WHERE email = $1;';
    const result = await pool.query(query, [email]);
    return result.rows[0];
  },

  // Find user by ID
  findById: async (id) => {
    await User.ensureAdminColumns();
    const query = 'SELECT id, email, name, role, phone, city, cnic, avatar_url, workshop_name, account_status, workshop_status, created_at FROM users WHERE id = $1;';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  },

  // Get all users
  getAll: async () => {
    await User.ensureAdminColumns();
    const query = 'SELECT id, email, name, role, phone, city, cnic, workshop_name, account_status, workshop_status, created_at FROM users ORDER BY created_at DESC;';
    const result = await pool.query(query);
    return result.rows;
  },

  // Get all users by role
  getByRole: async (role) => {
    await User.ensureAdminColumns();
    const query = 'SELECT id, email, name, role, phone, city, cnic, avatar_url, workshop_name, account_status, workshop_status FROM users WHERE role = $1 ORDER BY created_at DESC;';
    const result = await pool.query(query, [role ? role.toLowerCase() : role]);
    return result.rows;
  },

  searchByRole: async (role, search = '') => {
    await User.ensureAdminColumns();
    const normalizedRole = role ? role.toLowerCase() : role;
    const hasSearch = String(search || '').trim().length > 0;
    const params = [normalizedRole];
    let query = `
      SELECT id, email, name, role, phone, city, cnic, avatar_url, workshop_name, account_status, workshop_status, created_at
      FROM users
      WHERE role = $1
    `;

    if (hasSearch) {
      params.push(`%${search.trim()}%`);
      query += `
        AND (
          COALESCE(name, '') ILIKE $2
          OR COALESCE(email, '') ILIKE $2
          OR COALESCE(phone, '') ILIKE $2
          OR COALESCE(workshop_name, '') ILIKE $2
        )
      `;
    }

    query += ' ORDER BY created_at DESC;';
    const result = await pool.query(query, params);
    return result.rows;
  },

  setAccountStatus: async (id, status) => {
    await User.ensureAdminColumns();
    const query = `
      UPDATE users
      SET account_status = $2,
          updated_at = NOW()
      WHERE id = $1
      RETURNING id, email, name, role, phone, city, workshop_name, account_status, workshop_status;
    `;
    const result = await pool.query(query, [id, status]);
    return result.rows[0];
  },

  setWorkshopStatus: async (id, status) => {
    await User.ensureAdminColumns();
    const query = `
      UPDATE users
      SET workshop_status = $2,
          updated_at = NOW()
      WHERE id = $1 AND role = 'mechanic'
      RETURNING id, email, name, role, phone, city, workshop_name, account_status, workshop_status;
    `;
    const result = await pool.query(query, [id, status]);
    return result.rows[0];
  },

  // Update user
  update: async (id, name, phone, city, avatarUrl, cnic) => {
    const query = `
      UPDATE users 
      SET name = COALESCE($2, name), 
          phone = COALESCE($3, phone), 
          city = COALESCE($4, city),
          avatar_url = COALESCE($5, avatar_url),
          cnic = COALESCE($6, cnic)
      WHERE id = $1
      RETURNING id, email, name, role, phone, city, cnic, avatar_url;
    `;
    const result = await pool.query(query, [id, name, phone, city, avatarUrl, cnic]);
    return result.rows[0];
  },

  // Delete user
  delete: async (id) => {
    const query = 'DELETE FROM users WHERE id = $1 RETURNING id;';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  },

  // Verify password
  verifyPassword: async (plainPassword, hashedPassword) => {
    return await bcrypt.compare(plainPassword, hashedPassword);
  },

  // Hash password
  hashPassword: async (password) => {
    const salt = await bcrypt.genSalt(10);
    return await bcrypt.hash(password, salt);
  },
};

module.exports = User;
