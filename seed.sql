-- Noori Masjid Ghanghori — REAL seed data (HRK, 2026-11-28)
-- As entered in the preview Ledger. Admin se edit/delete kar sakte hain.
-- Donations total = EXACTLY 176881, Expenses total = EXACTLY 7000, Balance = 169881
-- Run: wrangler d1 execute raza-masjid-db --file=./seed.sql

INSERT OR REPLACE INTO settings (id, masjid_name, village, about, phone, address, fajr, zohar, asr, maghrib, isha, jumuah)
VALUES (1, 'Noori Masjid Ghanghori', 'Ghanghori',
  'Noori Masjid Ghanghori gaon ki masjid hai. Yahan paanch waqt ki namaz, Jumu''ah aur bachon ki taleem hoti hai. Chanda aur kharcha ka poora hisaab is website par sabke liye khula hai.',
  '', 'Village Ghanghori',
  '05:30', '13:30', '16:45', '18:10', '19:45', '13:45');

-- Main Ledger (id 1): purani saari entries isi me hain.
INSERT OR IGNORE INTO ledgers (id, title, slug, description)
VALUES (1, 'Main Ledger', 'main-ledger', 'Masjid ka main chanda-kharcha hisaab');

-- DONATIONS: 3120 + 12600 + 2970 + 3180 + 3680 + 2750 + 4000 + 144581 = 176881
-- Labels exactly as on the public copy's Bahi Khata register (2026-11-28).
INSERT INTO donations (donor_name, amount, date, method, note) VALUES
  ('Juma', 3120, '2026-10-30', 'Cash', ''),
  ('Sallu Khan ne Diye', 12600, '2026-11-06', 'Cash', 'Pichli Dhadi Ke'),
  ('Juma', 2970, '2026-11-06', 'Cash', ''),
  ('Juma', 3180, '2026-11-13', 'Cash', ''),
  ('Juma', 3680, '2026-11-20', 'Cash', ''),
  ('Juma', 2750, '2026-11-27', 'Cash', ''),
  ('Nikah', 4000, '2026-11-27', 'Cash', 'Maiser Dukandar Ladki'),
  ('Sally Khan Ne Diye', 144581, '2026-11-27', 'Cash', '');

-- EXPENSES: 6500 + 500 = 7000
INSERT INTO expenses (title, category, amount, date, note) VALUES
  ('Generator Shade', 'Construction', 6500, '2026-11-27', 'जनरेटर की छत और जीने की रेलिंग'),
  ('Notice White Board', 'Construction', 500, '2026-11-27', '');

-- ANNOUNCEMENTS: Friday-only items, as on the public copy (2026-11-28)
INSERT INTO announcements (title, body, date) VALUES
  ('Jumuah Namaz', 'Aaj Jumuah hai — namaz 1:45 PM par hai. Waqt par aayein.', '2026-11-27'),
  ('Generator Shade', 'Generator ke shade aur zeene ki railing ka kaam chal raha hai — ₹6,500 kharcha hua hai.', '2026-11-27');
