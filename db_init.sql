-- Create database and tables
CREATE DATABASE IF NOT EXISTS airline_reservation;
USE airline_reservation;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  is_admin BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS flights (
  id INT AUTO_INCREMENT PRIMARY KEY,
  airline VARCHAR(100) NOT NULL,
  source VARCHAR(100) NOT NULL,
  destination VARCHAR(100) NOT NULL,
  flight_date DATE NOT NULL,
  departure_time TIME NOT NULL,
  arrival_time TIME NOT NULL,
  total_seats INT NOT NULL,
  available_seats INT NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bookings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  flight_id INT NOT NULL,
  seat_number VARCHAR(10) NOT NULL,
  status ENUM('CONFIRMED','CANCELLED') NOT NULL DEFAULT 'CONFIRMED',
  amount DECIMAL(10,2) NOT NULL,
  booking_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (flight_id) REFERENCES flights(id) ON DELETE CASCADE
);

-- Sample data
INSERT IGNORE INTO users (name,email,password,is_admin) VALUES
('Admin','admin@example.com','$2b$10$h/EH6gqHcWggYdRzXVg0VunAELb5K4GgC11JtYfYqhcf2ySy86iUa', TRUE),
('John Doe','john@example.com','$2b$10$0B5gi.him3D4oJqVfP7QFu0xVvIMfr6Y8w1CCIZc9/PiGou.5goTy', FALSE);
-- Passwords: adminpass, userpass

INSERT IGNORE INTO flights (airline, source, destination, flight_date, departure_time, arrival_time, total_seats, available_seats, price) VALUES
('AirFly','New York','Los Angeles','2026-04-05','08:00:00','11:30:00',180,180,250.00),
('SkyJet','Chicago','Miami','2026-04-06','09:30:00','13:00:00',150,150,180.00),
('CloudAir','San Francisco','Seattle','2026-04-07','14:00:00','15:35:00',120,120,120.00);
