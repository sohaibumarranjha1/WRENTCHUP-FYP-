const pool = require('../config/database');

const Review = {
  ensureTable: async () => {
    const query = `
      CREATE TABLE IF NOT EXISTS reviews (
        id SERIAL PRIMARY KEY,
        reviewer_id INT NOT NULL,
        reviewed_id INT NOT NULL,
        rating INT NOT NULL,
        review_text TEXT,
        reviewed_role VARCHAR(50),
        created_at TIMESTAMP DEFAULT NOW(),
        FOREIGN KEY(reviewer_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY(reviewed_id) REFERENCES users(id) ON DELETE CASCADE
      );
    `;
    await pool.query(query);
  },

  create: async (reviewerId, reviewedId, rating, reviewText, reviewedRole) => {
    await Review.ensureTable();
    const q = `INSERT INTO reviews (reviewer_id, reviewed_id, rating, review_text, reviewed_role) VALUES ($1,$2,$3,$4,$5) RETURNING *;`;
    const result = await pool.query(q, [reviewerId, reviewedId, rating, reviewText || null, reviewedRole || null]);
    return result.rows[0];
  },

  getByReviewedId: async (reviewedId) => {
    await Review.ensureTable();
    const q = `SELECT r.*, u.name as reviewer_name FROM reviews r JOIN users u ON r.reviewer_id = u.id WHERE r.reviewed_id = $1 ORDER BY r.created_at DESC;`;
    const result = await pool.query(q, [reviewedId]);
    return result.rows;
  },

  getSummaryByReviewedId: async (reviewedId) => {
    await Review.ensureTable();
    const q = `
      SELECT COUNT(*)::int as review_count,
             ROUND(AVG(rating)::numeric, 1) as avg_rating
      FROM reviews
      WHERE reviewed_id = $1;
    `;
    const result = await pool.query(q, [reviewedId]);
    return result.rows[0] || { review_count: 0, avg_rating: null };
  },

  getAllForAdmin: async (targetRole = 'all') => {
    await Review.ensureTable();
    const where = targetRole && targetRole !== 'all' ? 'WHERE LOWER(COALESCE(r.reviewed_role, reviewed.role)) = LOWER($1)' : '';
    const params = targetRole && targetRole !== 'all' ? [targetRole] : [];
    const q = `
      SELECT r.id,
             r.rating,
             r.review_text,
             r.reviewed_role,
             r.created_at,
             r.reviewer_id,
             r.reviewed_id,
             reviewer.name AS reviewer_name,
             reviewer.email AS reviewer_email,
             reviewed.name AS reviewed_name,
             reviewed.email AS reviewed_email,
             reviewed.role AS reviewed_user_role
      FROM reviews r
      JOIN users reviewer ON reviewer.id = r.reviewer_id
      JOIN users reviewed ON reviewed.id = r.reviewed_id
      ${where}
      ORDER BY r.created_at DESC;
    `;
    const result = await pool.query(q, params);
    return result.rows;
  },

  getAverageByRole: async () => {
    await Review.ensureTable();
    const q = `
      SELECT LOWER(COALESCE(reviewed_role, 'unknown')) AS role,
             COUNT(*)::int AS review_count,
             ROUND(AVG(rating)::numeric, 2) AS avg_rating
      FROM reviews
      GROUP BY LOWER(COALESCE(reviewed_role, 'unknown'));
    `;
    const result = await pool.query(q);
    return result.rows;
  },

  deleteById: async (id) => {
    await Review.ensureTable();
    const q = 'DELETE FROM reviews WHERE id = $1 RETURNING id;';
    const result = await pool.query(q, [id]);
    return result.rows[0];
  },
};

module.exports = Review;
