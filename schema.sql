-- Raza Masjid Ghanghori — D1 schema
-- Run: wrangler d1 execute raza-masjid-db --file=./schema.sql

CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  masjid_name TEXT NOT NULL DEFAULT 'Raza Masjid Ghanghori',
  village TEXT NOT NULL DEFAULT 'Ghanghori',
  about TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  fajr TEXT NOT NULL DEFAULT '05:15',
  zohar TEXT NOT NULL DEFAULT '13:00',
  asr TEXT NOT NULL DEFAULT '16:30',
  maghrib TEXT NOT NULL DEFAULT '17:45',
  isha TEXT NOT NULL DEFAULT '19:30',
  jumuah TEXT NOT NULL DEFAULT '13:00',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Har ledger ek alag page hai (WordPress page jaisa); naam editable hai.
CREATE TABLE IF NOT EXISTS ledgers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  slug TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_ledgers_slug ON ledgers(slug);

CREATE TABLE IF NOT EXISTS donations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ledger_id INTEGER NOT NULL DEFAULT 1 REFERENCES ledgers(id),
  donor_name TEXT NOT NULL DEFAULT 'Anonymous',
  amount INTEGER NOT NULL CHECK (amount > 0),
  date TEXT NOT NULL,
  method TEXT NOT NULL DEFAULT 'Cash',
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS expenses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ledger_id INTEGER NOT NULL DEFAULT 1 REFERENCES ledgers(id),
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Misc',
  amount INTEGER NOT NULL CHECK (amount > 0),
  date TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS announcements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  date TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_donations_date ON donations(date);
CREATE INDEX IF NOT EXISTS idx_donations_ledger ON donations(ledger_id);
CREATE INDEX IF NOT EXISTS idx_expenses_ledger ON expenses(ledger_id);
CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(date);
CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category);
