# Persiapan Backend Supabase — KeuanganKu (FinMate)

Folder ini berisi skrip SQL untuk menyiapkan database PostgreSQL di Supabase agar sesuai dengan struktur data aplikasi di `lib/types.ts` dan `lib/finance-context.tsx`.

## Urutan Eksekusi di Supabase SQL Editor

Buka dashboard Supabase → **SQL Editor** → jalankan file berikut secara berurutan:

1. `01_schema.sql`
   - Membuat tabel `transactions`, `budgets`, dan `chat_messages`.
   - Membuat index untuk query tanggal, tipe, kategori, dan riwayat chat.
   - Membuat fungsi + trigger `set_updated_at()` untuk memperbarui `updated_at` otomatis.
   - Membuat view `monthly_summary` untuk ringkasan pemasukan/pengeluaran per bulan.

2. `02_rls.sql`
   - Mengaktifkan Row Level Security (RLS) pada semua tabel.
   - Secara default, akses diarahkan lewat **Next.js API Routes / Server Actions** menggunakan `SUPABASE_SERVICE_ROLE_KEY` agar lebih aman karena aplikasi tidak memiliki halaman login.
   - Jika ingin akses langsung dari browser dengan `NEXT_PUBLIC_SUPABASE_ANON_KEY` (khusus prototype/lokal), buka komentar policy `anon` di dalam `02_rls.sql`.

3. `03_seed.sql`
   - Mengisi batas anggaran awal (`budgets`) untuk kategori `Makanan`, `Transport`, `Belanja`, `Tagihan`, `Hiburan`, dan `Kesehatan`.

## Environment Variables (`.env.local`)

Siapkan file `.env.local` di root project (jangan di-commit ke Git):

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

