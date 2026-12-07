-- Adds password recovery on top of an existing database.
-- Apply with: npx wrangler d1 execute hissa --remote --file=migrations/001-password-recovery.sql

ALTER TABLE users ADD COLUMN must_change INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN recovery_hash TEXT;

CREATE TABLE IF NOT EXISTS reset_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  teacher_id INTEGER NOT NULL REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  resolved_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_reset_teacher ON reset_requests(teacher_id, status);
CREATE INDEX IF NOT EXISTS idx_reset_user ON reset_requests(user_id);
