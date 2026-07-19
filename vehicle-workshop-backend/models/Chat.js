const pool = require('../config/database');

const Chat = {
  // Create chat message
  create: async (userId, message, sender, response = null) => {
    const query = `
      INSERT INTO chats (user_id, message, sender, response, created_at)
      VALUES ($1, $2, $3, $4, NOW())
      RETURNING *;
    `;
    const result = await pool.query(query, [userId, message, sender, response]);
    return result.rows[0];
  },

  // Get chat history for user
  getByUserId: async (userId) => {
    const query = 'SELECT * FROM chats WHERE user_id = $1 ORDER BY created_at ASC;';
    const result = await pool.query(query, [userId]);
    return result.rows;
  },

  // Update chat with AI response
  updateResponse: async (id, response) => {
    const query = 'UPDATE chats SET response = $2 WHERE id = $1 RETURNING *;';
    const result = await pool.query(query, [id, response]);
    return result.rows[0];
  },

  // Get all chats (admin)
  getAll: async () => {
    const query = `
      SELECT c.*, u.name as user_name, u.email as user_email
      FROM chats c
      JOIN users u ON c.user_id = u.id
      ORDER BY c.created_at DESC;
    `;
    const result = await pool.query(query);
    return result.rows;
  },
};

module.exports = Chat;
