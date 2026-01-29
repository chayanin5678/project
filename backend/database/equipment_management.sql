-- สร้างฐานข้อมูล
CREATE DATABASE IF NOT EXISTS equipment_management;
USE equipment_management;

-- ตารางหน่วยงาน/แผนก
CREATE TABLE departments (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  code VARCHAR(50) UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ตารางผู้ใช้งาน
CREATE TABLE users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  department_id INT,
  position VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (department_id) REFERENCES departments(id)
);

-- ตารางสถานที่
CREATE TABLE locations (
  id INT PRIMARY KEY AUTO_INCREMENT,
  room_name VARCHAR(255) NOT NULL,
  building VARCHAR(100),
  floor VARCHAR(50),
  department_id INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (department_id) REFERENCES departments(id)
);

-- ตารางครุภัณฑ์
CREATE TABLE equipment (
  id INT PRIMARY KEY AUTO_INCREMENT,
  equipment_code VARCHAR(100) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  purchase_date DATE NOT NULL,
  purchase_price DECIMAL(15, 2) NOT NULL,
  useful_life_years INT NOT NULL DEFAULT 5,
  current_value DECIMAL(15, 2),
  responsible_user_id INT,
  location_id INT,
  department_id INT,
  status ENUM('active', 'inactive', 'damaged', 'disposed') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (responsible_user_id) REFERENCES users(id),
  FOREIGN KEY (location_id) REFERENCES locations(id),
  FOREIGN KEY (department_id) REFERENCES departments(id)
);

-- ตารางประวัติการโอนย้าย
CREATE TABLE equipment_history (
  id INT PRIMARY KEY AUTO_INCREMENT,
  equipment_id INT NOT NULL,
  action_type ENUM('transfer_user', 'transfer_location', 'status_change', 'created') NOT NULL,
  from_user_id INT,
  to_user_id INT,
  from_location_id INT,
  to_location_id INT,
  old_status VARCHAR(50),
  new_status VARCHAR(50),
  notes TEXT,
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (equipment_id) REFERENCES equipment(id) ON DELETE CASCADE,
  FOREIGN KEY (from_user_id) REFERENCES users(id),
  FOREIGN KEY (to_user_id) REFERENCES users(id),
  FOREIGN KEY (from_location_id) REFERENCES locations(id),
  FOREIGN KEY (to_location_id) REFERENCES locations(id),
  FOREIGN KEY (created_by) REFERENCES users(id)
);

-- ตารางการตรวจนับครุภัณฑ์ประจำปี
CREATE TABLE annual_inspections (
  id INT PRIMARY KEY AUTO_INCREMENT,
  inspection_year INT NOT NULL,
  department_id INT NOT NULL,
  start_date DATE,
  end_date DATE,
  status ENUM('planning', 'in_progress', 'completed') DEFAULT 'planning',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (department_id) REFERENCES departments(id),
  UNIQUE KEY unique_inspection (inspection_year, department_id)
);

-- ตารางรายละเอียดการตรวจนับ
CREATE TABLE inspection_items (
  id INT PRIMARY KEY AUTO_INCREMENT,
  inspection_id INT NOT NULL,
  equipment_id INT NOT NULL,
  check_status ENUM('found', 'not_found', 'damaged') DEFAULT NULL,
  notes TEXT,
  checked_by INT,
  checked_at TIMESTAMP NULL,
  FOREIGN KEY (inspection_id) REFERENCES annual_inspections(id) ON DELETE CASCADE,
  FOREIGN KEY (equipment_id) REFERENCES equipment(id),
  FOREIGN KEY (checked_by) REFERENCES users(id),
  UNIQUE KEY unique_check (inspection_id, equipment_id)
);

-- ตารางคำแนะนำงบประมาณจาก AI
CREATE TABLE budget_recommendations (
  id INT PRIMARY KEY AUTO_INCREMENT,
  year INT NOT NULL,
  equipment_id INT NOT NULL,
  recommendation_text TEXT,
  priority ENUM('high', 'medium', 'low') DEFAULT 'medium',
  estimated_cost DECIMAL(15, 2),
  ai_analysis JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY unique_year_equipment (year, equipment_id),
  FOREIGN KEY (equipment_id) REFERENCES equipment(id) ON DELETE CASCADE
);

-- ข้อมูลตัวอย่าง
INSERT INTO departments (name, code) VALUES 
('แผนกบริหาร', 'ADMIN'),
('แผนกไอที', 'IT'),
('แผนกการเงิน', 'FIN'),
('แผนกทรัพยากรบุคคล', 'HR');

INSERT INTO users (name, email, department_id, position) VALUES 
('สมชาย ใจดี', 'somchai@example.com', 1, 'ผู้จัดการ'),
('สมหญิง รักงาน', 'somying@example.com', 2, 'หัวหน้าแผนก'),
('วิชัย เก่งงาน', 'wichai@example.com', 2, 'เจ้าหน้าที่ไอที'),
('นิดา สวยงาม', 'nida@example.com', 3, 'นักบัญชี');

INSERT INTO locations (room_name, building, floor, department_id) VALUES 
('ห้อง 101', 'อาคาร A', '1', 1),
('ห้อง 201', 'อาคาร A', '2', 2),
('ห้อง 202', 'อาคาร A', '2', 2),
('ห้อง 301', 'อาคาร B', '3', 3);

INSERT INTO equipment (equipment_code, name, description, purchase_date, purchase_price, useful_life_years, responsible_user_id, location_id, department_id, status) VALUES 
('EQ-2020-001', 'เครื่องคอมพิวเตอร์ Dell', 'Dell OptiPlex 7080', '2020-01-15', 25000.00, 5, 3, 2, 2, 'active'),
('EQ-2021-002', 'เครื่องพิมพ์ HP LaserJet', 'HP LaserJet Pro MFP M428fdw', '2021-03-20', 15000.00, 5, 3, 2, 2, 'active'),
('EQ-2019-003', 'โต๊ะทำงาน', 'โต๊ะไม้ 120x60 cm', '2019-06-10', 5000.00, 10, 2, 2, 2, 'active'),
('EQ-2022-004', 'เก้าอี้สำนักงาน', 'เก้าอี้เออร์โกโนมิก', '2022-08-15', 3500.00, 7, 1, 1, 1, 'active');
