const pool = require('../config/database');

const RequestImage = {
  ensureTable: async () => {
    const query = `
      CREATE TABLE IF NOT EXISTS request_images (
        id SERIAL PRIMARY KEY,
        request_id INT NOT NULL,
        url VARCHAR(1000) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW(),
        FOREIGN KEY(request_id) REFERENCES requests(id) ON DELETE CASCADE
      );
    `;
    await pool.query(query);
  },

  create: async (requestId, url) => {
    await RequestImage.ensureTable();
    const q = 'INSERT INTO request_images (request_id, url) VALUES ($1, $2) RETURNING *;';
    const result = await pool.query(q, [requestId, url]);
    return result.rows[0];
  },

  getByRequestId: async (requestId) => {
    await RequestImage.ensureTable();
    const q = 'SELECT * FROM request_images WHERE request_id = $1 ORDER BY created_at DESC;';
    const result = await pool.query(q, [requestId]);
    return result.rows;
  },
};

module.exports = RequestImage;
