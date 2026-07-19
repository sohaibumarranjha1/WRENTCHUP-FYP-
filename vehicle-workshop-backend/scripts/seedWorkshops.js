require('dotenv').config();
const pool = require('../config/database');

const workshops = [
  {
    name: 'Honda downtown',
    address: 'Sawan Camp, Main GT Rd, Islamabad',
    lat: 33.5401334,
    lng: 73.1180764,
    rating: 4.4,
    reviews: 94,
    city: 'Islamabad',
    type: 'Workshop',
    approval_status: 'approved',
  },
  {
    name: 'Mansoor autos adiyala road',
    address: 'Adyala Road, Rawalpindi',
    lat: 33.5577333,
    lng: 73.0610927,
    rating: 4.6,
    reviews: 58,
    city: 'Rawalpindi',
    type: 'Workshop',
    approval_status: 'approved',
  },
  {
    name: 'Murtaza Auto workshop',
    address: 'Askari 14, Main Morgah Road, Rawalpindi',
    lat: 33.5404592,
    lng: 73.0642221,
    rating: 4.5,
    reviews: 72,
    city: 'Rawalpindi',
    type: 'Workshop',
    approval_status: 'approved',
  },
  {
    name: 'AT autos Gawalmandi',
    address: '448 Daryabad, Gawalmandi, Rawalpindi',
    lat: 33.604764,
    lng: 73.0574533,
    rating: 5.0,
    reviews: 38,
    city: 'Rawalpindi',
    type: 'Workshop',
    approval_status: 'approved',
  },
  {
    name: 'AAA workshop Sadar',
    address: 'Friends Hospital Plaza, Saddar, Rawalpindi',
    lat: 33.5968577,
    lng: 73.048668,
    rating: 4.2,
    reviews: 26,
    city: 'Rawalpindi',
    type: 'Workshop',
    approval_status: 'approved',
  },
  {
    name: 'Waseem auto workshop',
    address: 'Rawalpindi, Pakistan',
    lat: 33.6122407,
    lng: 73.0641392,
    rating: 4.0,
    reviews: 12,
    city: 'Rawalpindi',
    type: 'Workshop',
    approval_status: 'approved',
  },
];

async function ensureColumns() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS workshops (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      address VARCHAR(255),
      lat DOUBLE PRECISION NOT NULL,
      lng DOUBLE PRECISION NOT NULL,
      rating DECIMAL(3,2) DEFAULT 4.5,
      reviews INT DEFAULT 0,
      city VARCHAR(100),
      type VARCHAR(100) DEFAULT 'Workshop',
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await pool.query(`ALTER TABLE workshops ADD COLUMN IF NOT EXISTS approval_status VARCHAR(20) DEFAULT 'approved';`);
  await pool.query(`ALTER TABLE workshops ADD COLUMN IF NOT EXISTS owner_name VARCHAR(255);`);
  await pool.query(`ALTER TABLE workshops ADD COLUMN IF NOT EXISTS owner_email VARCHAR(255);`);
  await pool.query(`ALTER TABLE workshops ADD COLUMN IF NOT EXISTS owner_phone VARCHAR(30);`);
  await pool.query(`ALTER TABLE workshops ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();`);
}

async function seed() {
  try {
    await ensureColumns();

    await pool.query('BEGIN');

    // Keep nearby workshops exactly in sync with the requested fixed list.
    await pool.query('DELETE FROM workshops;');

    for (const w of workshops) {
      await pool.query(
        `
        INSERT INTO workshops
          (name, address, lat, lng, rating, reviews, city, type, approval_status, created_at, updated_at)
        VALUES
          ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW());
        `,
        [w.name, w.address, w.lat, w.lng, w.rating, w.reviews, w.city, w.type, w.approval_status]
      );
      console.log('Inserted workshop:', w.name);
    }

    await pool.query('COMMIT');

    const countRes = await pool.query("SELECT COUNT(*)::int AS count FROM workshops WHERE COALESCE(approval_status, 'approved') != 'rejected';");
    console.log('Total visible workshops:', countRes.rows[0].count);
  } catch (err) {
    try {
      await pool.query('ROLLBACK');
    } catch (rollbackErr) {
      console.error('Rollback error:', rollbackErr);
    }
    console.error('Seed workshops error:', err);
    process.exit(1);
  } finally {
    setTimeout(() => process.exit(0), 200);
  }
}

seed();
