CREATE DATABASE test_db;
USE test_db;

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    PASSWORD VARCHAR(255),
    profile_image TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE banners (
    id INT AUTO_INCREMENT PRIMARY KEY,
    banner_name VARCHAR(100),
    banner_image TEXT,
    description TEXT
);

CREATE TABLE services (
    id INT AUTO_INCREMENT PRIMARY KEY,
    service_code VARCHAR(50),
    service_name VARCHAR(100),
    service_icon TEXT,
    service_tariff INT
);

CREATE TABLE balances (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    balance BIGINT DEFAULT 0,
    FOREIGN KEY(user_id) REFERENCES users(id)
);

CREATE TABLE transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    invoice_number VARCHAR(100),
    user_id INT,
    transaction_type VARCHAR(20),
    description VARCHAR(255),
    total_amount BIGINT,
    created_on TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
);

DESCRIBE users;
ALTER TABLE users
CHANGE PASSWORD PASSWORD VARCHAR(255);

INSERT INTO services
(service_code, service_name, service_icon, service_tariff)
VALUES
('PLN','Listrik PLN','pln.png',50000),
('PDAM','Air PDAM','pdam.png',30000),
('PULSA','Pulsa Telkomsel','pulsa.png',25000);

INSERT INTO banners
(banner_name, banner_image, description)
VALUES
('Promo PLN','banner1.jpg','Diskon listrik'),
('Promo Pulsa','banner2.jpg','Cashback pulsa');

INSERT INTO balances (user_id, balance)
VALUES (1, 0);

SELECT * FROM balances;
SELECT * FROM services;