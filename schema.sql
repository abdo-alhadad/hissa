-- Hissa schema for Cloudflare D1 (SQLite).
-- Apply with: npx wrangler d1 execute hissa --remote --file=schema.sql

DROP TABLE IF EXISTS reset_requests;
DROP TABLE IF EXISTS auth_sessions;
DROP TABLE IF EXISTS attendance;
DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS students;
DROP TABLE IF EXISTS groups;
DROP TABLE IF EXISTS grades;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('teacher', 'student')),
  must_change INTEGER NOT NULL DEFAULT 0,
  recovery_hash TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- A student asks their teacher for a new password; the teacher hands out a temp one.
CREATE TABLE reset_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  teacher_id INTEGER NOT NULL REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  resolved_at TEXT
);

-- A grade is one school year (ابتدائي أول ... ثانوي تالت).
-- teacher_id NULL means it ships with the app; otherwise the teacher added it.
CREATE TABLE grades (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  teacher_id INTEGER REFERENCES users(id),
  stage TEXT NOT NULL,
  name TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE UNIQUE INDEX idx_grades_unique ON grades(COALESCE(teacher_id, 0), name);

CREATE TABLE groups (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  teacher_id INTEGER NOT NULL REFERENCES users(id),
  grade_id INTEGER REFERENCES grades(id),
  name TEXT NOT NULL,
  join_code TEXT NOT NULL UNIQUE,
  fee INTEGER NOT NULL DEFAULT 400,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE students (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  teacher_id INTEGER NOT NULL REFERENCES users(id),
  group_id INTEGER NOT NULL REFERENCES groups(id),
  grade_id INTEGER REFERENCES grades(id),
  user_id INTEGER REFERENCES users(id),
  name TEXT NOT NULL,
  phone TEXT,
  age INTEGER,
  code TEXT NOT NULL UNIQUE,
  fee INTEGER NOT NULL DEFAULT 400,
  archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  teacher_id INTEGER NOT NULL REFERENCES users(id),
  group_id INTEGER NOT NULL REFERENCES groups(id),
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
  group_id INTEGER NOT NULL REFERENCES groups(id),
  month TEXT NOT NULL,
  amount INTEGER NOT NULL,
  paid_at TEXT,
  UNIQUE (student_id, month)
);

CREATE TABLE auth_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  token_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL
);

CREATE INDEX idx_groups_teacher ON groups(teacher_id);
CREATE INDEX idx_groups_grade ON groups(grade_id);
CREATE INDEX idx_students_teacher ON students(teacher_id);
CREATE INDEX idx_students_group ON students(group_id);
CREATE INDEX idx_students_grade ON students(grade_id);
CREATE INDEX idx_students_user ON students(user_id);
CREATE INDEX idx_sessions_teacher ON sessions(teacher_id);
CREATE INDEX idx_attendance_student ON attendance(student_id);
CREATE INDEX idx_attendance_session ON attendance(session_id);
CREATE INDEX idx_payments_month ON payments(month);
CREATE INDEX idx_reset_teacher ON reset_requests(teacher_id, status);
CREATE INDEX idx_reset_user ON reset_requests(user_id);

INSERT INTO grades (teacher_id, stage, name, position) VALUES
  (NULL, 'ابتدائي', 'ابتدائي أول', 1),
  (NULL, 'ابتدائي', 'ابتدائي تاني', 2),
  (NULL, 'ابتدائي', 'ابتدائي تالت', 3),
  (NULL, 'ابتدائي', 'ابتدائي رابع', 4),
  (NULL, 'ابتدائي', 'ابتدائي خامس', 5),
  (NULL, 'ابتدائي', 'ابتدائي سادس', 6),
  (NULL, 'إعدادي', 'إعدادي أول', 7),
  (NULL, 'إعدادي', 'إعدادي تاني', 8),
  (NULL, 'إعدادي', 'إعدادي تالت', 9),
  (NULL, 'ثانوي', 'أولى ثانوي', 10),
  (NULL, 'ثانوي', 'تانية ثانوي', 11),
  (NULL, 'ثانوي', 'تالتة ثانوي', 12);
