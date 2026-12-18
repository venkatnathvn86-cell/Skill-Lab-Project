-- Vehicle Service Centre Job Card Management System — MySQL schema (InnoDB)
-- Run: mysql -u root -p < schema.sql   (creates DB + user matching backend defaults)
CREATE DATABASE IF NOT EXISTS vehicle_service_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'vsc_user'@'localhost' IDENTIFIED BY 'vsc_pass';
CREATE USER IF NOT EXISTS 'vsc_user'@'%' IDENTIFIED BY 'vsc_pass';
GRANT ALL PRIVILEGES ON vehicle_service_db.* TO 'vsc_user'@'localhost';
GRANT ALL PRIVILEGES ON vehicle_service_db.* TO 'vsc_user'@'%';
FLUSH PRIVILEGES;
USE vehicle_service_db;

CREATE TABLE IF NOT EXISTS customers (
  customer_id   BIGINT NOT NULL AUTO_INCREMENT,
  customer_code VARCHAR(30)  NOT NULL,
  full_name     VARCHAR(100) NOT NULL,
  phone         VARCHAR(20)  NOT NULL,
  email         VARCHAR(120) NOT NULL,
  address       VARCHAR(255) NULL,
  PRIMARY KEY (customer_id),
  UNIQUE KEY uk_customers_code (customer_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS vehicles (
  vehicle_id          BIGINT NOT NULL AUTO_INCREMENT,
  registration_number VARCHAR(20) NOT NULL,
  make                VARCHAR(50) NOT NULL,
  model               VARCHAR(50) NOT NULL,
  year                INT NOT NULL,
  fuel_type           VARCHAR(20) NOT NULL,
  customer_id         BIGINT NOT NULL,
  odometer_reading    INT NOT NULL,
  PRIMARY KEY (vehicle_id),
  UNIQUE KEY uk_vehicles_registration (registration_number),
  CONSTRAINT fk_vehicles_customer FOREIGN KEY (customer_id) REFERENCES customers (customer_id),
  CONSTRAINT chk_vehicles_year CHECK (year BETWEEN 1980 AND 2100),
  CONSTRAINT chk_vehicles_odometer CHECK (odometer_reading >= 0),
  CONSTRAINT chk_vehicles_fuel CHECK (fuel_type IN ('PETROL','DIESEL','CNG','ELECTRIC','HYBRID'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS technicians (
  technician_id       BIGINT NOT NULL AUTO_INCREMENT,
  technician_code     VARCHAR(30) NOT NULL,
  full_name           VARCHAR(100) NOT NULL,
  skill_area          VARCHAR(80) NOT NULL,
  phone               VARCHAR(20) NOT NULL,
  availability_status VARCHAR(20) NOT NULL,
  PRIMARY KEY (technician_id),
  UNIQUE KEY uk_technicians_code (technician_code),
  CONSTRAINT chk_technicians_availability CHECK (availability_status IN ('AVAILABLE','BUSY','ON_LEAVE'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS service_bookings (
  booking_id     BIGINT NOT NULL AUTO_INCREMENT,
  booking_number VARCHAR(30) NOT NULL,
  vehicle_id     BIGINT NOT NULL,
  booking_date   DATE NOT NULL,
  preferred_date DATE NOT NULL,
  complaint      VARCHAR(500) NOT NULL,
  booking_status VARCHAR(20) NOT NULL,
  PRIMARY KEY (booking_id),
  UNIQUE KEY uk_bookings_number (booking_number),
  CONSTRAINT fk_bookings_vehicle FOREIGN KEY (vehicle_id) REFERENCES vehicles (vehicle_id),
  CONSTRAINT chk_bookings_dates CHECK (preferred_date >= booking_date),
  CONSTRAINT chk_bookings_status CHECK (booking_status IN ('SCHEDULED','CHECKED_IN','CONVERTED','CANCELLED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS job_cards (
  job_card_id      BIGINT NOT NULL AUTO_INCREMENT,
  job_card_number  VARCHAR(30) NOT NULL,
  booking_id       BIGINT NOT NULL,
  technician_id    BIGINT NULL,
  opened_date      DATE NOT NULL,
  promised_date    DATE NOT NULL,
  labour_estimate  DECIMAL(12,2) NOT NULL,
  job_status       VARCHAR(20) NOT NULL,
  completion_notes VARCHAR(1000) NULL,
  PRIMARY KEY (job_card_id),
  UNIQUE KEY uk_jobcards_number (job_card_number),
  UNIQUE KEY uk_jobcards_booking (booking_id),   -- one job card per booking
  CONSTRAINT fk_jobcards_booking FOREIGN KEY (booking_id) REFERENCES service_bookings (booking_id),
  CONSTRAINT fk_jobcards_technician FOREIGN KEY (technician_id) REFERENCES technicians (technician_id),
  CONSTRAINT chk_jobcards_estimate CHECK (labour_estimate >= 0),
  CONSTRAINT chk_jobcards_dates CHECK (promised_date >= opened_date),
  CONSTRAINT chk_jobcards_status CHECK (job_status IN ('OPEN','IN_PROGRESS','ON_HOLD','COMPLETED','DELIVERED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
