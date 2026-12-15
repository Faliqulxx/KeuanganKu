-- ============================================================================
-- KeuanganKu (FinMate) - Supabase PostgreSQL Schema
-- Jalankan file ini pertama kali di Supabase SQL Editor.
-- Script ini aman dijalankan ulang (idempotent).
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Tabel Transaksi (Pemasukan & Pengeluaran)
-- ----------------------------------------------------------------------------
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  type text not null check (type in ('income', 'expense')),
  amount bigint not null check (amount >= 0),
  category text not null,
  note text not null default '',
  source text not null default 'manual' check (source in ('manual', 'ai_text', 'ai_receipt', 'recurring')),
  needs_review boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_transactions_date
  on public.transactions (date desc, created_at desc);

create index if not exists idx_transactions_type_date
  on public.transactions (type, date desc);

create index if not exists idx_transactions_category
  on public.transactions (category);

-- ----------------------------------------------------------------------------
-- 2. Tabel Batas Anggaran per Kategori (Budget Tracker)
-- ----------------------------------------------------------------------------
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  category text not null unique,
  limit_amount bigint not null check (limit_amount >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 3. Tabel Riwayat Chat AI
-- ----------------------------------------------------------------------------
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  function_result jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_chat_messages_created_at
  on public.chat_messages (created_at asc);

-- ----------------------------------------------------------------------------
-- 4. Trigger Otomatis untuk Kolom updated_at
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_transactions_updated_at on public.transactions;
create trigger trg_transactions_updated_at
  before update on public.transactions
  for each row
  execute function public.set_updated_at();

drop trigger if exists trg_budgets_updated_at on public.budgets;
create trigger trg_budgets_updated_at
  before update on public.budgets
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. View Ringkasan Bulanan (Untuk Beranda & Laporan)
-- ----------------------------------------------------------------------------
create or replace view public.monthly_summary
with (security_invoker = true)
as
select
  to_char(date, 'YYYY-MM') as month,
  coalesce(sum(amount) filter (where type = 'income'), 0)::bigint as total_income,
  coalesce(sum(amount) filter (where type = 'expense'), 0)::bigint as total_expense,
  (
    coalesce(sum(amount) filter (where type = 'income'), 0) -
    coalesce(sum(amount) filter (where type = 'expense'), 0)
  )::bigint as net_balance,
  count(*)::bigint as transaction_count
from public.transactions
group by to_char(date, 'YYYY-MM')
order by month desc;

