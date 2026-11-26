-- Djekkoi Mini App - Skema Supabase (Modul 4)
-- Jalankan di Dashboard Supabase -> SQL Editor -> New query -> Run.
-- Setiap baris dimiliki satu user (user_id) dan dilindungi Row Level Security.
-- 1. KOLAM ------------------------------------------------------------------
create table if not exists public.kolam (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nama text not null,
  jenis text not null,
  kapasitas integer not null check (kapasitas >= 0),
  status text not null default 'Aktif' check (status in ('Aktif', 'Perawatan', 'Kosong')),
  created_at timestamptz not null default now()
);
-- 2. IKAN -------------------------------------------------------------------
create table if not exists public.ikan (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kolam_id uuid not null references public.kolam(id) on delete cascade,
  varietas text not null,
  ukuran_cm numeric not null check (ukuran_cm >= 0),
  jumlah integer not null check (jumlah >= 0),
  kondisi text not null default 'Sehat' check (kondisi in ('Sehat', 'Karantina', 'Sakit')),
  created_at timestamptz not null default now()
);
-- 3. FEEDBACK ---------------------------------------------------------------
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  message text not null check (char_length(trim(message)) > 0),
  created_at timestamptz not null default now()
);
create index if not exists ikan_kolam_id_idx on public.ikan (kolam_id);
-- 4. ROW LEVEL SECURITY -----------------------------------------------------
alter table public.kolam enable row level security;
alter table public.ikan enable row level security;
alter table public.feedback enable row level security;
-- Kolam & Ikan: user hanya boleh SELECT/INSERT/UPDATE/DELETE baris miliknya.
create policy "kolam_own_all" on public.kolam for all to authenticated using (
  (
    select auth.uid()
  ) = user_id
) with check (
  (
    select auth.uid()
  ) = user_id
);
create policy "ikan_own_all" on public.ikan for all to authenticated using (
  (
    select auth.uid()
  ) = user_id
) with check (
  (
    select auth.uid()
  ) = user_id
);
-- Feedback: user hanya boleh mengirim dan melihat feedback miliknya.
create policy "feedback_own_select" on public.feedback for
select to authenticated using (
    (
      select auth.uid()
    ) = user_id
  );
create policy "feedback_own_insert" on public.feedback for
insert to authenticated with check (
    (
      select auth.uid()
    ) = user_id
  );