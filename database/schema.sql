-- =============================================
-- Duty Free Reservation Platform - MySQL Schema
-- Airport: Tunis-Carthage International Airport (TUN)
-- Charset: utf8mb4_unicode_ci
-- =============================================

CREATE DATABASE IF NOT EXISTS duty_free_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE duty_free_db;

-- ---------------------------------------------
-- Users table (travelers, admins, staff)
-- ---------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('traveler','admin','staff') NOT NULL DEFAULT 'traveler',
  phone_number VARCHAR(20) DEFAULT NULL,
  passport_number VARCHAR(50) DEFAULT NULL,
  nationality VARCHAR(100) DEFAULT NULL,
  date_of_birth DATE DEFAULT NULL,
  preferred_language ENUM('en','fr','ar') NOT NULL DEFAULT 'fr',
  avatar_url VARCHAR(500) DEFAULT NULL,
  is_banned TINYINT(1) NOT NULL DEFAULT 0,
  is_email_verified TINYINT(1) NOT NULL DEFAULT 0,
  email_verification_token VARCHAR(255) DEFAULT NULL,
  email_verification_expires DATETIME DEFAULT NULL,
  password_reset_token VARCHAR(255) DEFAULT NULL,
  password_reset_expires DATETIME DEFAULT NULL,
  refresh_token_hash VARCHAR(255) DEFAULT NULL,
  last_login DATETIME DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_role (role),
  INDEX idx_passport (passport_number),
  INDEX idx_banned (is_banned)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------
-- Categories (e.g. Parfums, Alcool, Tabac)
-- ---------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT DEFAULT NULL,
  image VARCHAR(500) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------
-- Products (duty free items)
-- ---------------------------------------------
CREATE TABLE IF NOT EXISTS products (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(200) NOT NULL,
  description TEXT DEFAULT NULL,
  price DECIMAL(10,2) NOT NULL,
  image VARCHAR(500) DEFAULT NULL,
  category_id INT NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  sku VARCHAR(100) DEFAULT NULL,
  age_restricted TINYINT(1) NOT NULL DEFAULT 0,
  alcohol_volume_ml INT DEFAULT NULL,
  alcohol_percentage DECIMAL(5,2) DEFAULT NULL,
  country_of_origin VARCHAR(100) DEFAULT NULL,
  weight_grams INT DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  reorder_level INT NOT NULL DEFAULT 10,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
  UNIQUE KEY uk_sku (sku),
  INDEX idx_category (category_id),
  INDEX idx_name (name),
  INDEX idx_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------
-- Product reviews
-- ---------------------------------------------
CREATE TABLE IF NOT EXISTS product_reviews (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  product_id INT NOT NULL,
  rating TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  UNIQUE KEY uk_user_product (user_id, product_id),
  INDEX idx_product (product_id),
  INDEX idx_rating (rating)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------
-- Pickup points (duty-free counters)
-- ---------------------------------------------
CREATE TABLE IF NOT EXISTS pickup_points (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  location_description VARCHAR(255) NOT NULL,
  terminal VARCHAR(50) DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  operating_hours VARCHAR(100) DEFAULT '05:00-23:00',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------
-- Duty-free limits (per category regulations)
-- ---------------------------------------------
CREATE TABLE IF NOT EXISTS duty_free_limits (
  id INT PRIMARY KEY AUTO_INCREMENT,
  category_name VARCHAR(100) NOT NULL,
  max_quantity INT DEFAULT NULL,
  max_volume_ml INT DEFAULT NULL,
  max_units INT DEFAULT NULL,
  min_age INT DEFAULT NULL,
  notes TEXT DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_category_name (category_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------
-- Reservations
-- ---------------------------------------------
CREATE TABLE IF NOT EXISTS reservations (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  reservation_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status ENUM('pending','confirmed','packed','ready','collected','cancelled','expired') NOT NULL DEFAULT 'pending',
  total_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  pickup_window_start DATETIME DEFAULT NULL,
  pickup_window_end DATETIME DEFAULT NULL,
  collected_at DATETIME DEFAULT NULL,
  collected_by_staff_id INT DEFAULT NULL,
  counter_id INT DEFAULT NULL,
  payment_status ENUM('pending','paid','refunded') NOT NULL DEFAULT 'pending',
  cancellation_reason TEXT DEFAULT NULL,
  notes TEXT DEFAULT NULL,
  qr_code_token VARCHAR(255) DEFAULT NULL,
  expires_at DATETIME DEFAULT NULL,
  -- Flight information (per reservation, not per user)
  flight_number VARCHAR(20) DEFAULT NULL,
  departure_date DATE DEFAULT NULL,
  departure_time TIME DEFAULT NULL,
  flight_direction ENUM('departure','arrival') NOT NULL DEFAULT 'departure',
  flight_destination VARCHAR(100) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (counter_id) REFERENCES pickup_points(id) ON DELETE SET NULL,
  UNIQUE KEY uk_qr_token (qr_code_token),
  INDEX idx_user (user_id),
  INDEX idx_status (status),
  INDEX idx_reservation_date (reservation_date),
  INDEX idx_expires (expires_at),
  INDEX idx_qr (qr_code_token)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------
-- Reservation items (line items)
-- ---------------------------------------------
CREATE TABLE IF NOT EXISTS reservation_items (
  id INT PRIMARY KEY AUTO_INCREMENT,
  reservation_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  unit_price DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (reservation_id) REFERENCES reservations(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT,
  INDEX idx_reservation (reservation_id),
  INDEX idx_product (product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------
-- Audit log (admin/staff actions)
-- ---------------------------------------------
CREATE TABLE IF NOT EXISTS audit_log (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT DEFAULT NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50) DEFAULT NULL,
  entity_id INT DEFAULT NULL,
  old_value JSON DEFAULT NULL,
  new_value JSON DEFAULT NULL,
  ip_address VARCHAR(45) DEFAULT NULL,
  user_agent TEXT DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user (user_id),
  INDEX idx_entity (entity_type, entity_id),
  INDEX idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------
-- Email notifications log
-- ---------------------------------------------
CREATE TABLE IF NOT EXISTS email_notifications (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  reservation_id INT DEFAULT NULL,
  type VARCHAR(50) NOT NULL,
  status ENUM('pending','sent','failed') NOT NULL DEFAULT 'pending',
  sent_at DATETIME DEFAULT NULL,
  error_message TEXT DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user (user_id),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
