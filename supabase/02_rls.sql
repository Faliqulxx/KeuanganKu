-- ============================================================================
-- KeuanganKu (FinMate) - Row Level Security (RLS) & Server Key Verification
-- Jalankan file ini setelah 01_schema.sql.
-- ============================================================================

-- 1. Schema privat (tidak terekspos ke Data API) untuk verifikasi server Next.js
create schema if not exists private;

create table if not exists private.app_server_keys (
  secret_key text primary key,
  created_at timestamptz not null default now()
);

revoke all on schema private from public, anon, authenticated;
revoke all on all tables in schema private from public, anon, authenticated;

create or replace function private.verify_server_key()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from private.app_server_keys
    where secret_key = coalesce(
      (select current_setting('request.headers', true)::json->>'x-finmate-server-key'),
      ''
    )
  );
$$;

revoke all on function private.verify_server_key() from public;
grant usage on schema private to anon, authenticated, service_role;
grant execute on function private.verify_server_key() to anon, authenticated, service_role;

-- 2. Explicit grants untuk Data API
grant select, insert, update, delete on table public.transactions to anon, authenticated, service_role;
grant select, insert, update, delete on table public.budgets to anon, authenticated, service_role;
grant select, insert, update, delete on table public.chat_messages to anon, authenticated, service_role;
grant select on table public.monthly_summary to anon, authenticated, service_role;

-- 3. Aktifkan RLS & batasi akses hanya untuk request server Next.js yang terverifikasi
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;
alter table public.chat_messages enable row level security;

drop policy if exists "Server verified access on transactions" on public.transactions;
create policy "Server verified access on transactions"
  on public.transactions
  for all
  to anon, authenticated
  using ((select private.verify_server_key()))
  with check ((select private.verify_server_key()));

drop policy if exists "Server verified access on budgets" on public.budgets;
create policy "Server verified access on budgets"
  on public.budgets
  for all
  to anon, authenticated
  using ((select private.verify_server_key()))
  with check ((select private.verify_server_key()));

drop policy if exists "Server verified access on chat_messages" on public.chat_messages;
create policy "Server verified access on chat_messages"
  on public.chat_messages
  for all
  to anon, authenticated
  using ((select private.verify_server_key()))
  with check ((select private.verify_server_key()));

-- Setelah menjalankan file ini, daftarkan nilai FINMATE_SERVER_SECRET Anda:
-- insert into private.app_server_keys (secret_key) values ('GANTI_DENGAN_FINMATE_SERVER_SECRET');
