const pool = require('../config/database');

const Request = {
  // Create request (customer posts issue)
  create: async (customerId, title, description, vehicleId) => {
    const query = `
      INSERT INTO requests (customer_id, title, description, vehicle_id, status, created_at)
      VALUES ($1, $2, $3, $4, 'open', NOW())
      RETURNING *;
    `;
    const result = await pool.query(query, [customerId, title, description, vehicleId]);
    return result.rows[0];
  },

  // Get all open requests
  getAll: async () => {
    const query = `
      SELECT r.*, r.description AS desc, u.name as customer_name, u.phone as customer_phone, v.name as vehicle
      FROM requests r
      JOIN users u ON r.customer_id = u.id
      LEFT JOIN vehicles v ON r.vehicle_id = v.id
      WHERE r.status = 'open'
      ORDER BY r.created_at DESC;
    `;
    const result = await pool.query(query);
    return result.rows;
  },

  // Get request by ID
  getById: async (id) => {
    const query = `
      SELECT r.*, r.description AS desc, u.name as customer_name, u.phone as customer_phone, v.name as vehicle
      FROM requests r
      JOIN users u ON r.customer_id = u.id
      LEFT JOIN vehicles v ON r.vehicle_id = v.id
      WHERE r.id = $1;
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0];
  },

  // Get requests by customer
  getByCustomerId: async (customerId) => {
    const query = `
      SELECT r.*, r.description AS desc, u.name as customer_name, v.name as vehicle
      FROM requests r
      JOIN users u ON r.customer_id = u.id
      LEFT JOIN vehicles v ON r.vehicle_id = v.id
      WHERE r.customer_id = $1
      ORDER BY r.created_at DESC;
    `;
    const result = await pool.query(query, [customerId]);
    return result.rows;
  },

  // Update request status
  updateStatus: async (id, status) => {
    const query = 'UPDATE requests SET status = $2 WHERE id = $1 RETURNING *;';
    const result = await pool.query(query, [id, status]);
    return result.rows[0];
  },

  // Delete request
  delete: async (id) => {
    const query = 'DELETE FROM requests WHERE id = $1 RETURNING id;';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  },
};

module.exports = Request;
