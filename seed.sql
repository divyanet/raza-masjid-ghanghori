-- Raza Masjid Ghanghori — PLACEHOLDER seed data
-- Sab entries par "Placeholder" label hai. Admin se edit/delete kar sakte hain.
-- Donations total = EXACTLY 150000, Expenses total = EXACTLY 45000
-- Run: wrangler d1 execute raza-masjid-db --file=./seed.sql

INSERT OR REPLACE INTO settings (id, masjid_name, village, about, phone, address, fajr, zohar, asr, maghrib, isha, jumuah)
VALUES (1, 'Raza Masjid Ghanghori', 'Ghanghori',
  'Raza Masjid Ghanghori gaon ki masjid hai. Yahan paanch waqt ki namaz, Jumu''ah aur bachon ki taleem hoti hai. Chanda aur kharcha ka poora hisaab is website par sabke liye khula hai.',
  '', 'Village Ghanghori',
  '05:15', '13:00', '16:30', '17:45', '19:30', '13:00');

-- DONATIONS: 50000 + 35000 + 25000 + 15000 + 15000 + 10000 = 150000
INSERT INTO donations (donor_name, amount, date, method, note) VALUES
  ('Placeholder — Jumu''ah Chanda', 50000, '2026-11-07', 'Cash', 'Placeholder'),
  ('Placeholder — Gaon Chanda', 35000, '2026-11-08', 'Cash', 'Placeholder'),
  ('Placeholder — Donor', 25000, '2026-11-10', 'UPI', 'Placeholder'),
  ('Placeholder — Donor', 15000, '2026-11-14', 'Cash', 'Placeholder'),
  ('Placeholder — Donor', 15000, '2026-11-15', 'Bank', 'Placeholder'),
  ('Placeholder — Donor', 10000, '2026-11-20', 'Cash', 'Placeholder');

-- EXPENSES: 20000 + 8500 + 7000 + 6500 + 3000 = 45000
INSERT INTO expenses (title, category, amount, date, note) VALUES
  ('Placeholder — Imam Sahab Tankhwah', 'Imam Salary', 20000, '2026-11-01', 'Placeholder'),
  ('Placeholder — Bijli Bill', 'Bijli', 8500, '2026-11-05', 'Placeholder'),
  ('Placeholder — Marammat / Repair', 'Construction', 7000, '2026-11-12', 'Placeholder'),
  ('Placeholder — Safai aur Maintenance', 'Safai', 6500, '2026-11-15', 'Placeholder'),
  ('Placeholder — Paani aur Misc', 'Misc', 3000, '2026-11-18', 'Placeholder');

INSERT INTO announcements (title, body, date) VALUES
  ('Placeholder — Jumu''ah ki namaz 1:00 PM par hogi', 'Jumu''ah ki namaz dopahar 1 baje hogi. Sabhi hazraat waqt par tashreef layein.', '2026-11-21'),
  ('Placeholder — Masjid hisaab ab online hai', 'Chanda aur kharcha ka poora hisaab ab is website ke Hisaab page par dekh sakte hain.', '2026-11-21');
