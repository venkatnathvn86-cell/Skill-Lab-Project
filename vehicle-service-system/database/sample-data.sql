-- Sample data — run after schema.sql on a fresh database: mysql -u root -p vehicle_service_db < sample-data.sql
USE vehicle_service_db;
INSERT INTO customers (customer_code, full_name, phone, email, address) VALUES
 ('CUST001','Ramesh Kumar','9876543210','ramesh@example.com','12 MG Road, Bengaluru'),
 ('CUST002','Priya Sharma','9812345670','priya@example.com','44 Anna Salai, Chennai');
INSERT INTO vehicles (registration_number, make, model, year, fuel_type, customer_id, odometer_reading) VALUES
 ('KA05AB1234','Maruti','Swift',2022,'PETROL',1,45200),
 ('TN10CD5678','Hyundai','Creta',2021,'DIESEL',2,61800);
INSERT INTO technicians (technician_code, full_name, skill_area, phone, availability_status) VALUES
 ('TECH001','Arun Prakash','Engine','9900011223','AVAILABLE'),
 ('TECH002','Meena Rani','Electrical','9900044556','BUSY');
INSERT INTO service_bookings (booking_number, vehicle_id, booking_date, preferred_date, complaint, booking_status) VALUES
 ('BK1001',1,CURDATE(),DATE_ADD(CURDATE(),INTERVAL 1 DAY),'Engine noise and oil change','SCHEDULED'),
 ('BK1002',2,CURDATE(),DATE_ADD(CURDATE(),INTERVAL 2 DAY),'AC not cooling','SCHEDULED');
-- Convert BK1001 -> job card JC1001 allocated to TECH001 (booking becomes CONVERTED):
INSERT INTO job_cards (job_card_number, booking_id, technician_id, opened_date, promised_date, labour_estimate, job_status, completion_notes) VALUES
 ('JC1001',1,1,CURDATE(),DATE_ADD(CURDATE(),INTERVAL 2 DAY),4500.00,'OPEN','Oil change, brake inspection, wheel alignment');
UPDATE service_bookings SET booking_status='CONVERTED' WHERE booking_id=1;
