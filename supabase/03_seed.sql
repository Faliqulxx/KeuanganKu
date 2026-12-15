-- ============================================================================
-- KeuanganKu (FinMate) - Data Awal (Seed)
-- Jalankan file ini setelah 01_schema.sql dan 02_rls.sql.
-- Aman dijalankan ulang karena menggunakan ON CONFLICT DO NOTHING.
-- ============================================================================

insert into public.budgets (category, limit_amount)
values
  ('Makanan', 1500000),
  ('Transport', 600000),
  ('Belanja', 1000000),
  ('Tagihan', 1500000),
  ('Hiburan', 400000),
  ('Kesehatan', 300000)
on conflict (category) do nothing;

