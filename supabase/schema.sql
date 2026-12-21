create table public.codes (
  id text primary key default substr(replace(gen_random_uuid()::text,'-',''),1,12),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null default '',
  data text not null check (length(data) < 2000),
  style jsonb not null default '{}',
  dynamic boolean not null default false,
  scans int not null default 0,
  created_at timestamptz not null default now(),
  check (not dynamic or data ~* '^https?://')
);
alter table public.codes enable row level security;
create policy "own codes" on public.codes for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.codes to authenticated;

-- public visitors can only open a dynamic code by id; no personal data is stored
create function public.open_code(code text) returns text
language sql security definer set search_path = '' as $$
  update public.codes set scans = scans + 1 where id = code and dynamic returning data
$$;
grant execute on function public.open_code(text) to anon, authenticated;
