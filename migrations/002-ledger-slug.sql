-- Ledger URL naam (2026-12-17, HRK order): /ledger/<slug>
-- ALTER TABLE ledgers ADD COLUMN slug TEXT NOT NULL DEFAULT ''; (run once)
UPDATE ledgers SET slug='main-ledger' WHERE id=1 AND (slug='' OR slug IS NULL);
UPDATE ledgers SET slug='ledger-' || id WHERE slug='' OR slug IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_ledgers_slug ON ledgers(slug);
