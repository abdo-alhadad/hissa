-- Hissa schema for Cloudflare D1 (SQLite).
-- Run with: npx wrangler d1 execute hissa --remote --file=schema.sql

DROP TABLE IF EXISTS attendance;
DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS students;

CREATE TABLE students (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT,
  group_name TEXT NOT NULL,
  fee INTEGER NOT NULL DEFAULT 400,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  group_name TEXT NOT NULL,
  date TEXT NOT NULL,
  present_count INTEGER NOT NULL DEFAULT 0,
  total_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE attendance (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id INTEGER NOT NULL REFERENCES sessions(id),
  student_id INTEGER NOT NULL REFERENCES students(id),
  present INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES students(id),
  month TEXT NOT NULL,
  amount INTEGER NOT NULL,
  paid_at TEXT,
  UNIQUE (student_id, month)
);

CREATE INDEX idx_attendance_student ON attendance(student_id);
CREATE INDEX idx_attendance_session ON attendance(session_id);
CREATE INDEX idx_payments_month ON payments(month);

INSERT INTO students (id, name, phone, group_name, fee) VALUES (1, 'أحمد سامي', '01012345678', 'مجموعة السبت', 400);
INSERT INTO students (id, name, phone, group_name, fee) VALUES (2, 'مريم خالد', '01198765432', 'مجموعة السبت', 400);
INSERT INTO students (id, name, phone, group_name, fee) VALUES (3, 'يوسف عادل', '01234567891', 'مجموعة السبت', 400);
INSERT INTO students (id, name, phone, group_name, fee) VALUES (4, 'نور الدين', '01099887766', 'مجموعة الاثنين', 450);
INSERT INTO students (id, name, phone, group_name, fee) VALUES (5, 'سلمى محمود', '01144556677', 'مجموعة الاثنين', 450);
INSERT INTO students (id, name, phone, group_name, fee) VALUES (6, 'كريم فتحي', '01277889900', 'مجموعة الأربع', 350);

INSERT INTO sessions (id, group_name, date, present_count, total_count) VALUES (1, 'مجموعة السبت', date('now', '-21 day'), 3, 3);
INSERT INTO attendance (session_id, student_id, present) VALUES (1, 1, 1);
INSERT INTO attendance (session_id, student_id, present) VALUES (1, 2, 1);
INSERT INTO attendance (session_id, student_id, present) VALUES (1, 3, 1);
INSERT INTO sessions (id, group_name, date, present_count, total_count) VALUES (2, 'مجموعة الاثنين', date('now', '-17 day'), 2, 2);
INSERT INTO attendance (session_id, student_id, present) VALUES (2, 4, 1);
INSERT INTO attendance (session_id, student_id, present) VALUES (2, 5, 1);
INSERT INTO sessions (id, group_name, date, present_count, total_count) VALUES (3, 'مجموعة الأربع', date('now', '-14 day'), 1, 1);
INSERT INTO attendance (session_id, student_id, present) VALUES (3, 6, 1);
INSERT INTO sessions (id, group_name, date, present_count, total_count) VALUES (4, 'مجموعة السبت', date('now', '-10 day'), 2, 3);
INSERT INTO attendance (session_id, student_id, present) VALUES (4, 1, 1);
INSERT INTO attendance (session_id, student_id, present) VALUES (4, 2, 0);
INSERT INTO attendance (session_id, student_id, present) VALUES (4, 3, 1);
INSERT INTO sessions (id, group_name, date, present_count, total_count) VALUES (5, 'مجموعة الاثنين', date('now', '-5 day'), 1, 2);
INSERT INTO attendance (session_id, student_id, present) VALUES (5, 4, 0);
INSERT INTO attendance (session_id, student_id, present) VALUES (5, 5, 1);
INSERT INTO sessions (id, group_name, date, present_count, total_count) VALUES (6, 'مجموعة الأربع', date('now', '-2 day'), 1, 1);
INSERT INTO attendance (session_id, student_id, present) VALUES (6, 6, 1);

-- three students already paid this month
INSERT INTO payments (student_id, month, amount, paid_at) VALUES (1, strftime('%Y-%m','now'), 400, datetime('now'));
INSERT INTO payments (student_id, month, amount, paid_at) VALUES (2, strftime('%Y-%m','now'), 400, datetime('now'));
INSERT INTO payments (student_id, month, amount, paid_at) VALUES (4, strftime('%Y-%m','now'), 450, datetime('now'));
