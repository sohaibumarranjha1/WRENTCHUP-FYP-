const pool = require('../config/database');

const defaultSettings = {
  maintenance_mode: 'false',
  email_notifications: 'true',
  auto_approve_workshops: 'false',
  last_backup_at: '',
};

const AdminSetting = {
  ensureTable: async () => {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS system_settings (
        key VARCHAR(100) PRIMARY KEY,
        value TEXT,
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    for (const [key, value] of Object.entries(defaultSettings)) {
      await pool.query(
        `INSERT INTO system_settings (key, value, updated_at)
         VALUES ($1, $2, NOW())
         ON CONFLICT (key) DO NOTHING;`,
        [key, value]
      );
    }
  },

  getAll: async () => {
    await AdminSetting.ensureTable();
    const result = await pool.query('SELECT key, value FROM system_settings;');
    return result.rows.reduce((acc, row) => {
      acc[row.key] = row.value;
      return acc;
    }, {});
  },

  set: async (key, value) => {
    await AdminSetting.ensureTable();
    const result = await pool.query(
      `INSERT INTO system_settings (key, value, updated_at)
       VALUES ($1, $2, NOW())
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()
       RETURNING key, value, updated_at;`,
      [key, String(value)]
    );
    return result.rows[0];
  },
};

module.exports = AdminSetting;
