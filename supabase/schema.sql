-- Djekkoi Mini App - Skema Supabase (Modul 4 + Modul 5)
-- Jalankan di Dashboard Supabase -> SQL Editor -> New query -> Run.
-- File ini AMAN dijalankan berulang kali (idempotent): tabel dibuat jika belum
-- ada, kolom baru ditambahkan jika belum ada, dan policy dibuat ulang.
-- Setiap baris dimiliki satu user (user_id) dan dilindungi Row Level Security.

-- 1. KOLAM ------------------------------------------------------------------
create table if not exists public.kolam (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nama       text not null,
  jenis      text not null,
  kapasitas  integer not null check (kapasitas >= 0),
  status     text not null default 'Aktif' check (status in ('Aktif', 'Perawatan', 'Kosong')),
  created_at timestamptz not null default now()
);

-- Modul 5 (expo-location): koordinat GPS kolam. Nullable karena tidak semua
-- kolam sudah ditandai lokasinya.
alter table public.kolam add column if not exists latitude   double precision check (latitude  between -90  and 90);
alter table public.kolam add column if not exists longitude  double precision check (longitude between -180 and 180);
alter table public.kolam add column if not exists akurasi_m  real             check (akurasi_m >= 0);

-- 2. IKAN -------------------------------------------------------------------
create table if not exists public.ikan (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kolam_id   uuid not null references public.kolam(id) on delete cascade,
  varietas   text not null,
  ukuran_cm  numeric not null check (ukuran_cm >= 0),
  jumlah     integer not null check (jumlah >= 0),
  kondisi    text not null default 'Sehat' check (kondisi in ('Sehat', 'Karantina', 'Sakit')),
  created_at timestamptz not null default now()
);

create index if not exists ikan_kolam_id_idx on public.ikan (kolam_id);

-- Modul 5 (expo-camera): path foto ikan di Supabase Storage (bucket koi-files).
alter table public.ikan add column if not exists foto_path text;

-- Modul 5 (expo-document-picker): sertifikat ikan (PDF / gambar) di bucket
-- koi-files. Tiga kolom ini selalu terisi bersamaan atau kosong bersamaan.
alter table public.ikan add column if not exists sertifikat_path text;
alter table public.ikan add column if not exists sertifikat_nama text;
alter table public.ikan add column if not exists sertifikat_mime text;

-- 3. FEED_LOG (layar latihan-pakan) -----------------------------------------
create table if not exists public.feed_log (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kolam_name  text not null,
  pakan_gram  integer not null check (pakan_gram > 0),
  created_at  timestamptz not null default now()
);

-- 4. FEEDBACKS (layar feedback) ---------------------------------------------
create table if not exists public.feedbacks (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  message     text not null,
  created_at  timestamptz not null default now()
);

-- 5. NOTES (layar notes) ----------------------------------------------------
create table if not exists public.notes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  deskripsi   text not null,
  created_at  timestamptz not null default now()
);

-- 6. ROW LEVEL SECURITY -----------------------------------------------------
alter table public.kolam     enable row level security;
alter table public.ikan      enable row level security;
alter table public.feed_log  enable row level security;
alter table public.feedbacks enable row level security;
alter table public.notes     enable row level security;

-- Setiap tabel: user hanya boleh SELECT/INSERT/UPDATE/DELETE baris miliknya.
drop policy if exists "kolam_own_all" on public.kolam;
create policy "kolam_own_all" on public.kolam
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "ikan_own_all" on public.ikan;
create policy "ikan_own_all" on public.ikan
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "feed_log_own_all" on public.feed_log;
create policy "feed_log_own_all" on public.feed_log
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "feedbacks_own_all" on public.feedbacks;
create policy "feedbacks_own_all" on public.feedbacks
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "notes_own_all" on public.notes;
create policy "notes_own_all" on public.notes
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 7. STORAGE (Modul 5): bucket privat untuk foto ikan & berkas lain ---------
-- Struktur path: <user_id>/<kategori>/<id_ikan>/<nama-file>
-- Folder pertama WAJIB user_id pemilik; policy di bawah memakai itu untuk
-- memastikan user hanya bisa mengakses file miliknya sendiri.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'koi-files',
  'koi-files',
  false,
  10485760, -- 10 MB
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "koi_files_own_select" on storage.objects;
create policy "koi_files_own_select" on storage.objects
  for select to authenticated
  using (bucket_id = 'koi-files' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "koi_files_own_insert" on storage.objects;
create policy "koi_files_own_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'koi-files' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "koi_files_own_update" on storage.objects;
create policy "koi_files_own_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'koi-files' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'koi-files' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "koi_files_own_delete" on storage.objects;
create policy "koi_files_own_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'koi-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
