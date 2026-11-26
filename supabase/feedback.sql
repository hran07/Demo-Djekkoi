-- Djekkoi Mini App - Tabel Feedback (dijalankan saat demo)
-- Jalankan di Dashboard Supabase -> SQL Editor -> New query -> Run.
create table if not exists public.feedback (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
    message text not null check (char_length(trim(message)) > 0),
    created_at timestamptz not null default now()
);
alter table public.feedback enable row level security;
-- User hanya boleh mengirim dan melihat feedback miliknya sendiri.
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