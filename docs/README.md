# FREEKS FinMate — Aplikasi Catatan Keuangan Pribadi Berbasis AI

> **Catat keuangan semudah mengirim chat, pindai struk belanja otomatis, dan pantau arus kas harian dari mana saja — langsung dari HP Anda.**

**FREEKS FinMate** adalah aplikasi **Progressive Web App (PWA)** pencatatan keuangan pribadi modern yang menggabungkan antarmuka **Neumorphism (Soft UI)** yang elegan dengan kecerdasan **Google Gemini AI** dan sinkronisasi database cloud **Supabase**. Dirancang khusus untuk pengalaman *mobile-first*, ringan, cepat, dan dapat dipasang langsung ke layar utama HP Android maupun iPhone tanpa perlu melalui Play Store atau App Store.

---

## Mengapa Memilih FREEKS FinMate?

- **Catat Transaksi Tanpa Ribet**: Cukup ketik kalimat santai seperti *"makan siang 25rb, bensin 50rb kemarin"* atau ucapkan lewat mikrofon — AI otomatis memecah, mengategorikan, dan menyiapkan pratinjau sebelum disimpan.
- **Scan Struk Belanja (Vision OCR)**: Foto struk belanja dari kamera HP atau galeri, AI langsung membaca nama toko, tanggal, total bayar, hingga rincian itemnya.
- **Asisten Keuangan Pribadi (Chat AI)**: Tanya langsung kondisi keuangan Anda dengan bahasa bebas — mulai dari pengeluaran hari ini, perbandingan antarbulan, hingga status anggaran.
- **Tampilan Premium Dua Tema**: Hadir dengan **Light Mode (*Warm Finance*)** yang hangat dan bersih serta **Dark Mode (*Midnight Charcoal*)** yang nyaman di mata.
- **Langsung Jadi Aplikasi di HP (PWA)**: Bisa di-install ke layar utama HP (*standalone mode*), memiliki ikon aplikasi sendiri, dan tetap bisa dibuka saat offline.
- **Data Tersimpan Aman di Cloud**: Seluruh transaksi, batas anggaran, dan riwayat percakapan AI tersinkronisasi ke database PostgreSQL **Supabase** dengan proteksi *Row Level Security (RLS)*.

---

## Galeri Tampilan & Penjelasan Fitur

> **Catatan Aset Gambar**: Simpan hasil tangkapan layar ke folder `docs/images/` sesuai nama file di bawah ini agar langsung tampil di dokumentasi.

### 1. Intro / Splash Screen Minimalis
- **File Gambar**: `docs/images/01-splash-screen.png`
- **Penjelasan**:
  Saat pertama kali dibuka, FinMate menyambut pengguna dengan animasi pembuka yang halus dan profesional — menampilkan logo **FREEKS** dan nama brand **FREEKS FinMate** di atas latar sesuai tema aktif, tersinkronisasi dengan pemuatan data awal agar transisi menuju Beranda terasa mulus tanpa kedipan (*flicker*).

---

### 2. Beranda (Dashboard Utama) — Dark Mode & Light Mode
- **File Gambar**:
  - `docs/images/02-beranda-dark.png` *(Midnight Charcoal)*
  - `docs/images/03-beranda-light.png` *(Warm Finance)*
- **Fitur Utama di Halaman Ini**:
  - **Sapaan Personal & Modal Insight AI**: Sapaan otomatis sesuai waktu lokal (*Selamat pagi/siang/sore/malam*) beserta tombol notifikasi lonceng untuk membuka evaluasi kesehatan kas dan saran cerdas dari Gemini AI.
  - **Banner Install PWA**: Memudahkan pengguna memasang aplikasi ke layar utama HP dalam satu ketukan.
  - **Kartu Total Saldo Akumulatif**: Menampilkan total saldo bersih lintas periode, tombol sembunyikan/tampilkan nominal (`Eye`/`EyeOff`), persentase pertumbuhan saldo dibanding bulan sebelumnya, dan grafik **Sparkline** tren saldo 6 bulan terakhir.
  - **Catat Cepat (AI)**: Kolom input bahasa natural, tombol **Suara** (rekam langsung lewat mikrofon *Web Speech API* Bahasa Indonesia), dan tombol **Scan Struk** dari kamera/galeri.
  - **Ringkasan Bulan Ini**: Perbandingan Pemasukan dan Pengeluaran bulan berjalan lengkap dengan persentase perubahan terhadap bulan lalu.
  - **Grafik Kategori & Tren 6 Bulan**: Donut chart interaktif untuk rincian pengeluaran per kategori dan Bar chart perbandingan Pemasukan vs Pengeluaran selama 6 bulan terakhir.
  - **Transaksi Terbaru**: Daftar 5 transaksi terakhir yang dapat langsung diklik untuk mengedit atau menghapus.

---

### 3. Riwayat Transaksi (`/transaksi`)
- **File Gambar**: `docs/images/04-transaksi.png`
- **Fitur Utama di Halaman Ini**:
  - **Filter Tanggal Praktis**: Input **Dari Tanggal** dan **Sampai Tanggal** (default otomatis ke tanggal hari ini), dilengkapi preset cepat **Hari Ini**, **7 Hari**, **Bulan Ini**, dan **Semua**, serta tombol **Reset**.
  - **Export CSV Terfilter**: Mengunduh data transaksi tepat sesuai rentang tanggal yang sedang dipilih menjadi file `.csv` siap olah di Excel/Google Sheets.
  - **Pengelompokan Harian & Edit Cepat**: Transaksi dikelompokkan rapi per tanggal dengan label dinamis (*Hari ini*, *Kemarin*, atau tanggal lengkap). Ketuk transaksi mana saja untuk mengedit nominal, tanggal, kategori, catatan, atau menghapusnya (dilengkapi tombol **Batalkan / Undo** pada notifikasi).

---

### 4. Tambah Transaksi & Scan Struk (`/tambah`)
- **File Gambar**:
  - `docs/images/05-tambah-manual.png` *(Tab Input Manual)*
  - `docs/images/06-scan-struk.png` *(Tab Scan Struk AI)*
- **Fitur Utama di Halaman Ini**:
  - **Input Manual Terformat**: Pilihan jenis **Pengeluaran / Pemasukan**, input nominal dengan pemisah titik ribuan otomatis (`1.500.000`), pemilih tanggal, kategori lengkap dengan ikon khusus, dan catatan transaksi.
  - **Scan Struk (Gemini Vision AI)**: Unggah atau foto struk belanja langsung dari kamera HP. AI mengekstrak nama merchant, tanggal, daftar item, dan total bayar ke dalam tampilan struk digital. Pengguna bisa memilih menyimpan sebagai **1 Transaksi Total** atau **Pecah per Item** melalui modal pratinjau sebelum disimpan.

---

### 5. Chat AI Keuangan (`/chat`)
- **File Gambar**: `docs/images/07-chat-ai.png`
- **Fitur Utama di Halaman Ini**:
  - **Tanya Jawab Berbasis Data Real-Time**: Terhubung langsung ke `transactions` dan `budgets` pengguna di Supabase. Pengguna dapat bertanya bebas seperti *"Pengeluaran minggu ini berapa?"*, *"Kategori apa yang paling boros bulan ini?"*, atau *"Sisa anggaran makan berapa?"*.
  - **Riwayat Percakapan Persisten**: Seluruh percakapan tersimpan aman di tabel `chat_messages` sehingga konteks tetap terjaga.

---

### 6. Laporan Keuangan & Pengatur Anggaran (`/laporan`)
- **File Gambar**:
  - `docs/images/08-laporan-atas.png` *(Periode, Insight AI, & Metrik)*
  - `docs/images/09-laporan-bawah.png` *(Rincian Kategori, Anggaran, PWA, & Tema)*
- **Fitur Utama di Halaman Ini**:
  - **Filter Periode Fleksibel**: Analisis berdasarkan mode **Bulanan**, **Rentang Tanggal**, **Tahunan**, atau **Semua Periode**, lengkap dengan **Export CSV Laporan** khusus periode aktif.
  - **Insight AI Periode**: Ringkasan analisis otomatis oleh Gemini AI yang menyesuaikan data periode laporan, dapat diperbarui kapan saja dengan tombol **Buat Ulang**.
  - **4 Kartu Metrik Inti**: **Total Masuk**, **Total Keluar**, **Saldo Periode Ini** (surplus/defisit), dan **Rasio Tabungan (%)**.
  - **Rincian Kategori & Pelacak Anggaran (*Budget Tracker*)**: Visualisasi persentase pengeluaran per kategori serta pemantauan batas anggaran (*Aman*, *Waspada*, *Over*) dengan pengaturan batas nominal per kategori.
  - **Pengaturan Aplikasi & Tema**: Kartu instalasi **Aplikasi di HP (PWA)** dan pengalih tema **Terang (*Warm Finance*) / Gelap (*Midnight Charcoal*)**.

---

## Ringkasan Teknologi

| Lapisan | Teknologi |
| :--- | :--- |
| **Framework & UI** | Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4 |
| **Visualisasi Data** | Recharts (Sparkline, Donut Chart, Monthly Bar Chart) & Lucide Icons |
| **Kecerdasan Buatan** | Google Gemini (`gemini-2.5-flash` untuk Text Parsing, Vision OCR, Chat, & Insight) + Web Speech API (`id-ID`) |
| **Backend & Database** | Next.js Route Handlers + Supabase PostgreSQL + Server-Verified RLS |
| **Mobile & Hosting** | Progressive Web App (Web App Manifest + Service Worker `/sw.js`) di Vercel |

---

## Link Produksi
- **Live Web & PWA**: https://keuanganku-mocha-alpha.vercel.app
