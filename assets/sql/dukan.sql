-- «Дүкен» базасы. phpMyAdmin → SQL бөліміне қойып, орында.
CREATE DATABASE IF NOT EXISTS dukan CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE dukan;

DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS customers;
DROP TABLE IF EXISTS products;

CREATE TABLE products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  category VARCHAR(50),
  price INT NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  added DATE
);

CREATE TABLE customers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  city VARCHAR(50),
  phone VARCHAR(20),
  birth DATE
);

CREATE TABLE orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  order_date DATE NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'жаңа',
  FOREIGN KEY (customer_id) REFERENCES customers(id)
);

CREATE TABLE order_items (
  order_id INT NOT NULL,
  product_id INT NOT NULL,
  qty INT NOT NULL,
  PRIMARY KEY (order_id, product_id),
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

INSERT INTO products (id, name, category, price, stock, added) VALUES
(1, 'Нан', 'Тағам', 180, 40, '2026-09-01'),
(2, 'Сүт', 'Тағам', 450, 25, '2026-09-01'),
(3, 'Шай', 'Сусын', 1200, 18, '2026-09-03'),
(4, 'Алма шырыны', 'Сусын', 750, 0, '2026-09-10'),
(5, 'Дәптер', 'Кеңсе', 120, 200, '2026-08-20'),
(6, 'Қалам', 'Кеңсе', 90, 350, '2026-08-20'),
(7, 'Калькулятор', 'Кеңсе', 4500, 12, '2026-10-05'),
(8, 'Шоколад', 'Тағам', 650, 60, '2026-10-12'),
(9, 'Су', 'Сусын', 200, 90, '2026-10-12'),
(10, 'Рюкзак', NULL, 12500, 5, '2026-11-01');

INSERT INTO customers (id, name, city, phone, birth) VALUES
(1, 'Айгерім Серікова', 'Алматы', '87011112233', '2004-03-12'),
(2, 'Нұрлан Ахметов', 'Астана', '87022223344', '1999-11-05'),
(3, 'Дана Омарова', 'Алматы', NULL, '2006-07-21'),
(4, 'Ержан Қалиев', 'Шымкент', '87044445566', '2001-01-30'),
(5, 'Сәуле Тілеуова', 'Қарағанды', NULL, '1995-09-14');

INSERT INTO orders (id, customer_id, order_date, status) VALUES
(1, 1, '2026-11-02', 'жеткізілді'),
(2, 2, '2026-11-05', 'жеткізілді'),
(3, 1, '2026-11-20', 'жеткізілді'),
(4, 3, '2026-12-01', 'жолда'),
(5, 4, '2026-12-03', 'жаңа'),
(6, 1, '2026-12-10', 'жаңа');

INSERT INTO order_items (order_id, product_id, qty) VALUES
(1, 1, 2), (1, 2, 1), (1, 8, 3),
(2, 7, 1), (2, 5, 10), (2, 6, 5),
(3, 3, 2), (3, 8, 1),
(4, 10, 1),
(5, 1, 3), (5, 9, 6),
(6, 2, 2), (6, 3, 1), (6, 9, 4);
