do $migration$
begin
-- Private text drafts. Do not silently upload old browser drafts.
create table public.story_drafts (
  owner_id uuid not null constraint story_drafts_owner_fk references auth.users(id) on delete cascade deferrable initially immediate,
  kind text not null check (kind in ('series', 'character')),
  id uuid not null,
  revision integer not null check (revision > 0),
  payload jsonb not null check (
    jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 32768
  ),
  updated_at timestamptz not null default now(),
  slot smallint not null check (slot between 1 and 50),
  unique (owner_id, kind, slot),
  primary key (owner_id, kind, id)
);

alter table public.story_drafts enable row level security;
alter table public.story_drafts force row level security;
revoke all on table public.story_drafts from public, anon, authenticated;
grant select, delete on table public.story_drafts to authenticated;
grant insert (owner_id, kind, id, revision, payload),
      update (revision, payload) on table public.story_drafts to authenticated;

create policy drafts_read_own on public.story_drafts for select to authenticated
  using ((select auth.uid()) = owner_id);
create policy drafts_add_own on public.story_drafts for insert to authenticated
  with check ((select auth.uid()) = owner_id and revision = 1);
create policy drafts_edit_own on public.story_drafts for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy drafts_remove_own on public.story_drafts for delete to authenticated
  using ((select auth.uid()) = owner_id);

-- No user-writable clock or slot. A simultaneous claim on the last slot
-- fails on the unique constraint rather than exceeding the limit.
create function public.story_drafts_guard() returns trigger
language plpgsql security invoker set search_path = '' as $guard$
begin
  if new.owner_id is distinct from (select auth.uid()) then
    raise insufficient_privilege;
  end if;
  if tg_op = 'INSERT' then
    select n into new.slot from generate_series(1,50) as slots(n)
      where not exists (
        select 1 from public.story_drafts d
        where d.owner_id = new.owner_id and d.kind = new.kind and d.slot = n
      ) order by n limit 1;
    if new.slot is null then
      raise exception 'draft limit' using errcode = 'K5001';
    end if;
  elsif new.revision::bigint <> old.revision::bigint + 1 then
    raise exception 'draft revision' using errcode = 'K5002';
  end if;
  new.updated_at := clock_timestamp();
  return new;
end;
$guard$;
revoke all on function public.story_drafts_guard() from public, anon, authenticated;
create trigger story_drafts_validate before insert or update on public.story_drafts
  for each row execute function public.story_drafts_guard();

create index story_drafts_owner_recent on public.story_drafts (owner_id, kind, updated_at desc);
end;
$migration$;
