const pool = require('../config/database');

const Bid = {
  // Create bid (mechanic submits bid)
  create: async (requestId, mechanicId, amount, description) => {
    const query = `
      INSERT INTO bids (request_id, mechanic_id, amount, description, status, created_at)
      VALUES ($1, $2, $3, $4, 'pending', NOW())
      RETURNING *;
    `;
    const result = await pool.query(query, [requestId, mechanicId, amount, description]);
    return result.rows[0];
  },

  // Get bids for a request
  getByRequestId: async (requestId) => {
    const query = `
      SELECT b.*, u.name as mechanic_name, u.phone as mechanic_phone, u.city as mechanic_city,
             COALESCE(rr.review_count, 0) as reviews,
             COALESCE(ROUND(rr.avg_rating::numeric, 1), NULL) as rating
      FROM bids b
      JOIN users u ON b.mechanic_id = u.id
      LEFT JOIN (
        SELECT reviewed_id, COUNT(*)::int as review_count, AVG(rating) as avg_rating
        FROM reviews
        GROUP BY reviewed_id
      ) rr ON rr.reviewed_id = b.mechanic_id
      WHERE b.request_id = $1
      ORDER BY b.created_at DESC;
    `;
    const result = await pool.query(query, [requestId]);
    return result.rows;
  },

  // Get mechanic's bids
  getByMechanicId: async (mechanicId) => {
    const query = `
      SELECT b.*, r.title as request_title, r.description as request_description, u.name as customer_name
      FROM bids b
      JOIN requests r ON b.request_id = r.id
      JOIN users u ON r.customer_id = u.id
      WHERE b.mechanic_id = $1
      ORDER BY b.created_at DESC;
    `;
    const result = await pool.query(query, [mechanicId]);
    return result.rows;
  },

  // Get bid by ID
  getById: async (id) => {
    const query = `
      SELECT b.*, u.name as mechanic_name, u.phone as mechanic_phone, r.title as request_title,
             r.customer_id, r.id as request_id,
             c.name as customer_name, c.phone as customer_phone,
             COALESCE(rr.review_count, 0) as reviews,
             COALESCE(ROUND(rr.avg_rating::numeric, 1), NULL) as rating
      FROM bids b
      JOIN users u ON b.mechanic_id = u.id
      JOIN requests r ON b.request_id = r.id
      LEFT JOIN users c ON r.customer_id = c.id
      LEFT JOIN (
        SELECT reviewed_id, COUNT(*)::int as review_count, AVG(rating) as avg_rating
        FROM reviews
        GROUP BY reviewed_id
      ) rr ON rr.reviewed_id = b.mechanic_id
      WHERE b.id = $1;
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0];
  },

  // Update bid
  update: async (id, amount, description) => {
    const query = `
      UPDATE bids 
      SET amount = COALESCE($2, amount), description = COALESCE($3, description)
      WHERE id = $1
      RETURNING *;
    `;
    const result = await pool.query(query, [id, amount, description]);
    return result.rows[0];
  },

  // Update bid status
  updateStatus: async (id, status) => {
    const query = 'UPDATE bids SET status = $2 WHERE id = $1 RETURNING *;';
    const result = await pool.query(query, [id, status]);
    return result.rows[0];
  },

  rejectOtherBids: async (requestId, acceptedBidId) => {
    const query = `
      UPDATE bids
      SET status = 'rejected'
      WHERE request_id = $1 AND id != $2 AND status = 'pending';
    `;
    await pool.query(query, [requestId, acceptedBidId]);
  },

  // Delete bid
  delete: async (id) => {
    const query = 'DELETE FROM bids WHERE id = $1 RETURNING id;';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  },
};

module.exports = Bid;
