-- Drop tables if they exist (for fresh start)
DROP TABLE IF EXISTS chats CASCADE;
DROP TABLE IF EXISTS complaints CASCADE;
DROP TABLE IF EXISTS appointments CASCADE;
DROP TABLE IF EXISTS bids CASCADE;
DROP TABLE IF EXISTS requests CASCADE;
DROP TABLE IF EXISTS vehicles CASCADE;
DROP TABLE IF EXISTS workshops CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Users table (customers, mechanics, admins)
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'customer', -- 'customer', 'mechanic', 'admin'
  phone VARCHAR(15),
  city VARCHAR(100),
  cnic VARCHAR(25),
  avatar_url VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Vehicles table
CREATE TABLE vehicles (
  id SERIAL PRIMARY KEY,
  customer_id INT NOT NULL,
  name VARCHAR(255),
  make VARCHAR(100),
  model VARCHAR(100),
  year INT,
  license_plate VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY(customer_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Workshops table
CREATE TABLE workshops (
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

-- Requests table (customer issues/complaints)
CREATE TABLE requests (
  id SERIAL PRIMARY KEY,
  customer_id INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  vehicle_id INT,
  status VARCHAR(50) DEFAULT 'open', -- 'open', 'accepted', 'closed'
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY(customer_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY(vehicle_id) REFERENCES vehicles(id) ON DELETE SET NULL
);

-- Bids table (mechanic bids on requests)
CREATE TABLE bids (
  id SERIAL PRIMARY KEY,
  request_id INT NOT NULL,
  mechanic_id INT NOT NULL,
  amount DECIMAL(10, 2),
  description TEXT,
  status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'accepted', 'rejected'
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY(request_id) REFERENCES requests(id) ON DELETE CASCADE,
  FOREIGN KEY(mechanic_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Appointments table
CREATE TABLE appointments (
  id SERIAL PRIMARY KEY,
  customer_id INT NOT NULL,
  mechanic_id INT NOT NULL,
  request_id INT,
  appointment_date TIMESTAMP,
  status VARCHAR(50) DEFAULT 'scheduled', -- 'scheduled', 'completed', 'cancelled'
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY(customer_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY(mechanic_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY(request_id) REFERENCES requests(id) ON DELETE SET NULL
);

-- Chats table (user conversations with AI)
CREATE TABLE chats (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL,
  message TEXT NOT NULL,
  sender VARCHAR(50), -- 'user', 'ai'
  response TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Complaints table (admin complaints)
CREATE TABLE complaints (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL,
  title VARCHAR(255),
  description TEXT,
  type VARCHAR(100),
  status VARCHAR(50) DEFAULT 'open', -- 'open', 'resolved', 'closed'
  created_at TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Create indexes for better performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_requests_customer ON requests(customer_id);
CREATE INDEX idx_requests_status ON requests(status);
CREATE INDEX idx_bids_request ON bids(request_id);
CREATE INDEX idx_bids_mechanic ON bids(mechanic_id);
CREATE INDEX idx_bids_status ON bids(status);
CREATE INDEX idx_appointments_customer ON appointments(customer_id);
CREATE INDEX idx_appointments_mechanic ON appointments(mechanic_id);
CREATE INDEX idx_vehicles_customer ON vehicles(customer_id);
CREATE INDEX idx_chats_user ON chats(user_id);
CREATE INDEX idx_complaints_user ON complaints(user_id);

-- Insert sample data (optional - for testing)
INSERT INTO users (email, password, name, role, phone, city) VALUES
('customer1@test.com', '$2a$10$..', 'Ali Customer', 'customer', '1234567890', 'Lahore'),
('mechanic1@test.com', '$2a$10$..', 'Hassan Mechanic', 'mechanic', '0987654321', 'Karachi'),
('admin@test.com', '$2a$10$..', 'Admin User', 'admin', '1122334455', 'Islamabad');

INSERT INTO workshops (name, address, lat, lng, rating, reviews, city, type) VALUES
('Metro Mechanics', 'G-10/4 Islamabad', 33.682, 73.048, 4.8, 82, 'Islamabad', 'Workshop'),
('Prime Auto Care', 'Satellite Town Rawalpindi', 33.610, 73.043, 4.6, 54, 'Rawalpindi', 'Service Center'),
('Rapid Repair Hub', 'F-8/4 Islamabad', 33.724, 73.070, 4.9, 106, 'Islamabad', 'Mechanic');
