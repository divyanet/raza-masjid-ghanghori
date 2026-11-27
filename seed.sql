-- Raza Masjid Ghanghori — REAL seed data (HRK, 2026-11-28)
-- As entered in the preview Ledger. Admin se edit/delete kar sakte hain.
-- Donations total = EXACTLY 176881, Expenses total = EXACTLY 7000, Balance = 169881
-- Run: wrangler d1 execute raza-masjid-db --file=./seed.sql

INSERT OR REPLACE INTO settings (id, masjid_name, village, about, phone, address, fajr, zohar, asr, maghrib, isha, jumuah)
VALUES (1, 'Raza Masjid Ghanghori', 'Ghanghori',
  'Raza Masjid Ghanghori gaon ki masjid hai. Yahan paanch waqt ki namaz, Jumu''ah aur bachon ki taleem hoti hai. Chanda aur kharcha ka poora hisaab is website par sabke liye khula hai.',
  '', 'Village Ghanghori',
  '05:15', '13:00', '16:30', '17:45', '19:30', '13:00');

-- DONATIONS: 3120 + 12600 + 2970 + 3180 + 3680 + 2750 + 4000 + 144581 = 176881
INSERT INTO donations (donor_name, amount, date, method, note) VALUES
  ('Juma', 3120, '2026-10-30', 'Cash', ''),
  ('Sallu Khan ne Diye — Pichli Dhadi Ke', 12600, '2026-11-06', 'Cash', ''),
  ('Juma', 2970, '2026-11-06', 'Cash', ''),
  ('Juma', 3180, '2026-11-13', 'Cash', ''),
  ('Juma', 3680, '2026-11-20', 'Cash', ''),
  ('Juma', 2750, '2026-11-27', 'Cash', ''),
  ('Nikah — Maiser Dukandar Ladki', 4000, '2026-11-27', 'Cash', ''),
  ('Sally Khan Ne Diye', 144581, '2026-11-27', 'Cash', '');

-- EXPENSES: 6500 + 500 = 7000
INSERT INTO expenses (title, category, amount, date, note) VALUES
  ('Generator Shade', 'Construction', 6500, '2026-11-27', 'जनरेटर की छत और जीने की रेलिंग'),
  ('Notice White Board', 'Construction', 500, '2026-11-27', '');

INSERT INTO announcements (title, body, date) VALUES
  ('Placeholder — Jumu''ah ki namaz 1:00 PM par hogi', 'Jumu''ah ki namaz dopahar 1 baje hogi. Sabhi hazraat waqt par tashreef layein.', '2026-11-21'),
  ('Placeholder — Masjid hisaab ab online hai', 'Chanda aur kharcha ka poora hisaab ab is website ke Hisaab page par dekh sakte hain.', '2026-11-21');
