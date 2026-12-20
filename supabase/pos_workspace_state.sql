-- MRK Biryani POS shared workspace sync (safe additive migration)
-- This table preserves the existing menu/orders/tables payload without altering the
-- relational tables already created in this Supabase project.
create table if not exists public.pos_workspace_state (
  id integer primary key check (id = 1),
  state jsonb not null default '{}'::jsonb,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.pos_workspace_state enable row level security;

drop policy if exists "Authenticated staff can read POS workspace" on public.pos_workspace_state;
create policy "Authenticated staff can read POS workspace"
  on public.pos_workspace_state for select to authenticated using (true);

drop policy if exists "Authenticated staff can update POS workspace" on public.pos_workspace_state;
create policy "Authenticated staff can update POS workspace"
  on public.pos_workspace_state for all to authenticated
  using (true) with check (true);

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'pos_workspace_state'
  ) then
    alter publication supabase_realtime add table public.pos_workspace_state;
  end if;
end $$;
