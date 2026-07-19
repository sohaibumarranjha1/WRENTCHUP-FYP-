const pool = require('../config/database');

const Appointment = {
  // Create appointment
  create: async (customerId, mechanicId, requestId, appointmentDate) => {
    const query = `
      INSERT INTO appointments (customer_id, mechanic_id, request_id, appointment_date, status, created_at)
      VALUES ($1, $2, $3, $4, 'scheduled', NOW())
      RETURNING *;
    `;
    const result = await pool.query(query, [customerId, mechanicId, requestId, appointmentDate]);
    return result.rows[0];
  },

  // Get all appointments
  getAll: async () => {
    const query = `
      SELECT a.*, 
             cu.name AS "customerName", cu.phone AS "customerContact", cu.email AS "customerEmail",
             m.name AS "mechanicName", m.phone AS "mechanicContact", m.email AS "mechanicEmail"
      FROM appointments a
      JOIN users cu ON a.customer_id = cu.id
      JOIN users m ON a.mechanic_id = m.id
      ORDER BY a.appointment_date ASC;
    `;
    const result = await pool.query(query);
    return result.rows;
  },

  // Get appointments by customer
  getByCustomerId: async (customerId) => {
    const query = `
      SELECT a.*, 
             c.name AS "customerName", c.phone AS "customerContact", c.city AS "customerCity",
             m.name AS "mechanicName", m.phone AS "mechanicContact", m.city AS "mechanicCity"
      FROM appointments a
      JOIN users c ON a.customer_id = c.id
      JOIN users m ON a.mechanic_id = m.id
      WHERE a.customer_id = $1
      ORDER BY a.appointment_date DESC;
    `;
    const result = await pool.query(query, [customerId]);
    return result.rows;
  },

  // Get appointments by mechanic
  getByMechanicId: async (mechanicId) => {
    const query = `
      SELECT a.*, 
             c.name AS "customerName", c.phone AS "customerContact", c.city AS "customerCity",
             m.name AS "mechanicName", m.phone AS "mechanicContact", m.city AS "mechanicCity"
      FROM appointments a
      JOIN users c ON a.customer_id = c.id
      JOIN users m ON a.mechanic_id = m.id
      WHERE a.mechanic_id = $1
      ORDER BY a.appointment_date DESC;
    `;
    const result = await pool.query(query, [mechanicId]);
    return result.rows;
  },

  // Update appointment
  update: async (id, appointmentDate, status) => {
    const query = `
      UPDATE appointments 
      SET appointment_date = COALESCE($2, appointment_date), status = COALESCE($3, status)
      WHERE id = $1
      RETURNING *;
    `;
    const result = await pool.query(query, [id, appointmentDate, status]);
    return result.rows[0];
  },

  // Delete appointment
  delete: async (id) => {
    const query = 'DELETE FROM appointments WHERE id = $1 RETURNING id;';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  },
};

module.exports = Appointment;
