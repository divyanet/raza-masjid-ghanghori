-- Multi-ledger migration (2026-12-17, HRK order): har naye chanda project
-- ke liye alag ledger page, naam editable. Purani entries Main Ledger (1) me.
CREATE TABLE IF NOT EXISTS ledgers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
INSERT OR IGNORE INTO ledgers (id, title, description)
VALUES (1, 'Main Ledger', 'Masjid ka main chanda-kharcha hisaab');
-- ALTER TABLE ... ADD COLUMN ledger_id ... (run once; check PRAGMA table_info first)
-- ALTER TABLE donations ADD COLUMN ledger_id INTEGER NOT NULL DEFAULT 1;
-- ALTER TABLE expenses ADD COLUMN ledger_id INTEGER NOT NULL DEFAULT 1;
CREATE INDEX IF NOT EXISTS idx_donations_ledger ON donations(ledger_id);
CREATE INDEX IF NOT EXISTS idx_expenses_ledger ON expenses(ledger_id);
