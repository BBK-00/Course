-- «Мектеп» базасы: тапсырмаларға арналған. phpMyAdmin → SQL бөліміне қойып, орында.
CREATE DATABASE IF NOT EXISTS mektep CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE mektep;

DROP TABLE IF EXISTS members;
DROP TABLE IF EXISTS clubs;
DROP TABLE IF EXISTS marks;
DROP TABLE IF EXISTS students;

CREATE TABLE students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  class VARCHAR(5) NOT NULL,
  city VARCHAR(50),
  birth DATE,
  score INT,
  phone VARCHAR(20)
);

CREATE TABLE marks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  subject VARCHAR(50) NOT NULL,
  mark INT NOT NULL,
  day DATE NOT NULL,
  FOREIGN KEY (student_id) REFERENCES students(id)
);

CREATE TABLE clubs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(50) NOT NULL,
  teacher VARCHAR(100),
  room INT
);

CREATE TABLE members (
  student_id INT NOT NULL,
  club_id INT NOT NULL,
  joined DATE,
  PRIMARY KEY (student_id, club_id),
  FOREIGN KEY (student_id) REFERENCES students(id),
  FOREIGN KEY (club_id) REFERENCES clubs(id)
);

INSERT INTO students (id, name, class, city, birth, score, phone) VALUES
(1, 'Айдар Сейітов', '9А', 'Алматы', '2011-02-14', 85, '87771110001'),
(2, 'Дана Ермекова', '9А', 'Астана', '2011-06-30', 92, NULL),
(3, 'Ерлан Жүнісов', '9Ә', 'Алматы', '2011-09-05', 67, '87771110003'),
(4, 'Жанна Оспанова', '9Ә', 'Шымкент', '2010-12-19', 74, '87051110004'),
(5, 'Қанат Бекенов', '10А', 'Алматы', '2010-04-08', 58, NULL),
(6, 'Лаура Мұратова', '10А', 'Тараз', '2010-08-23', 96, '87051110006'),
(7, 'Мадина Сағынтай', '10А', 'Астана', '2010-01-17', 81, '87771110007'),
(8, 'Нұржан Төлеген', '10Ә', 'Алматы', '2010-11-02', 45, NULL),
(9, 'Олжас Кәрімов', '10Ә', 'Қарағанды', '2009-10-27', 73, '87471110009'),
(10, 'Райхан Әбдірова', '11А', 'Шымкент', '2009-05-11', 88, '87471110010'),
(11, 'Самат Ибраев', '11А', 'Алматы', '2009-03-03', NULL, '87771110011'),
(12, 'Томирис Асқар', '11А', 'Астана', '2009-07-29', 79, NULL);

INSERT INTO marks (id, student_id, subject, mark, day) VALUES
(1, 1, 'Математика', 9, '2026-11-03'),
(2, 1, 'Физика', 7, '2026-11-04'),
(3, 1, 'Математика', 10, '2026-11-17'),
(4, 2, 'Математика', 10, '2026-11-03'),
(5, 2, 'Информатика', 9, '2026-11-05'),
(6, 3, 'Физика', 5, '2026-11-04'),
(7, 3, 'Информатика', 6, '2026-11-05'),
(8, 4, 'Математика', 7, '2026-11-03'),
(9, 6, 'Информатика', 10, '2026-11-06'),
(10, 6, 'Физика', 10, '2026-11-11'),
(11, 6, 'Математика', 9, '2026-11-12'),
(12, 7, 'Информатика', 8, '2026-11-06'),
(13, 8, 'Физика', 3, '2026-11-11'),
(14, 8, 'Математика', 4, '2026-11-12'),
(15, 10, 'Информатика', 9, '2026-11-19'),
(16, 10, 'Физика', 8, '2026-11-20');

INSERT INTO clubs (id, title, teacher, room) VALUES
(1, 'Робототехника', 'Асқар Маратұлы', 301),
(2, 'Шахмат', 'Гүлнар Әлиқызы', 205),
(3, 'Домбыра', 'Бауыржан Сейітұлы', 112),
(4, 'Волейбол', NULL, NULL);

INSERT INTO members (student_id, club_id, joined) VALUES
(1, 1, '2026-09-10'), (1, 2, '2026-09-12'),
(2, 2, '2026-09-11'),
(3, 1, '2026-09-10'),
(6, 1, '2026-09-15'), (6, 3, '2026-09-20'),
(7, 3, '2026-09-21'),
(9, 2, '2026-10-01'),
(10, 1, '2026-10-02'), (10, 2, '2026-10-02'), (10, 3, '2026-10-05');
