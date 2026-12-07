-- Run once in the Supabase SQL Editor. No existing portal records are imported.
begin;
create table public.fireball_connection_check (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  probe uuid not null
);
alter table public.fireball_connection_check enable row level security;
revoke all on public.fireball_connection_check from public, anon, authenticated;
grant select, insert, update on public.fireball_connection_check to authenticated;
create policy fireball_own_check on public.fireball_connection_check
  for all to authenticated
  using (
    user_id = (select auth.uid())
    and (select auth.jwt() -> 'app_metadata' -> 'fireball_staff' ->> 'role') in ('user', 'manager', 'admin')
    and (select auth.jwt() -> 'app_metadata' -> 'fireball_staff' ->> 'employee_id') is not null
  )
  with check (
    user_id = (select auth.uid())
    and (select auth.jwt() -> 'app_metadata' -> 'fireball_staff' ->> 'role') in ('user', 'manager', 'admin')
    and (select auth.jwt() -> 'app_metadata' -> 'fireball_staff' ->> 'employee_id') is not null
  );
commit;
