-- ============================================================================
-- KeuanganKu (FinMate) - Row Level Security (RLS)
-- Jalankan file ini setelah 01_schema.sql.
-- ============================================================================

-- Aktifkan RLS pada semua tabel
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;
alter table public.chat_messages enable row level security;

-- ============================================================================
-- PILIHAN AKSES (Aplikasi ini tidak memakai login):
--
-- [DEFAULT / DISARANKAN] Mode Server-Side (Next.js API Routes / Server Actions)
-- Dengan RLS aktif dan tanpa policy `anon` di bawah, client browser tidak bisa
-- mengakses tabel secara langsung. Backend Next.js menggunakan
-- `SUPABASE_SERVICE_ROLE_KEY` (yang otomatis melewati RLS dengan aman di server).
--
-- [OPSIONAL - DEV/PROTOTYPE] Mode Client-Side Langsung (ANON_KEY di browser)
-- Jika Anda ingin memanggil Supabase langsung dari browser tanpa API route,
-- hapus tanda komentar (--) pada blok policy di bawah ini.
-- PERINGATAN: Siapa pun yang mengetahui URL & ANON_KEY project dapat membaca/mengubah data.
-- ============================================================================

-- drop policy if exists "Allow anon all on transactions" on public.transactions;
-- create policy "Allow anon all on transactions"
--   on public.transactions
--   for all
--   to anon
--   using (true)
--   with check (true);

-- drop policy if exists "Allow anon all on budgets" on public.budgets;
-- create policy "Allow anon all on budgets"
--   on public.budgets
--   for all
--   to anon
--   using (true)
--   with check (true);

-- drop policy if exists "Allow anon all on chat_messages" on public.chat_messages;
-- create policy "Allow anon all on chat_messages"
--   on public.chat_messages
--   for all
--   to anon
--   using (true)
--   with check (true);

