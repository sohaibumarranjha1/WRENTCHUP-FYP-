const pool = require('../config/database');

const Vehicle = {
  // Create vehicle
  create: async (customerId, name, make, model, year, licensePlate) => {
    const query = `
      INSERT INTO vehicles (customer_id, name, make, model, year, license_plate, created_at)
      VALUES ($1, $2, $3, $4, $5, $6, NOW())
      RETURNING *;
    `;
    const result = await pool.query(query, [customerId, name, make, model, year, licensePlate]);
    return result.rows[0];
  },

  // Get vehicles by customer
  getByCustomerId: async (customerId) => {
    const query = 'SELECT * FROM vehicles WHERE customer_id = $1 ORDER BY created_at DESC;';
    const result = await pool.query(query, [customerId]);
    return result.rows;
  },

  // Get vehicle by ID
  getById: async (id) => {
    const query = 'SELECT * FROM vehicles WHERE id = $1;';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  },

  // Update vehicle
  update: async (id, name, make, model, year) => {
    const query = `
      UPDATE vehicles 
      SET name = COALESCE($2, name), make = COALESCE($3, make), model = COALESCE($4, model), year = COALESCE($5, year)
      WHERE id = $1
      RETURNING *;
    `;
    const result = await pool.query(query, [id, name, make, model, year]);
    return result.rows[0];
  },

  // Delete vehicle
  delete: async (id) => {
    const query = 'DELETE FROM vehicles WHERE id = $1 RETURNING id;';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  },
};

module.exports = Vehicle;
