-- Several pages per account, up to 3 for now.

alter table public.pages drop constraint pages_owner_id_key;
-- The unique index was also the foreign key's index.
create index pages_owner_id_idx on public.pages (owner_id);

-- At most 3 pages per account. The lock serializes an owner's inserts so
-- two at once can't both pass the count.
create function private.check_page_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text, 0));
  if (select count(*) from public.pages p where p.owner_id = new.owner_id) >= 3 then
    raise exception 'page_limit: at most 3 pages per account'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger pages_check_limit
  before insert on public.pages
  for each row execute function private.check_page_limit();

------------------------------------------------------------------------
-- Retired short links now lead to the page that had them, not to "the
-- owner's page". page_id is null once that page is deleted: the slug stays
-- reserved but leads nowhere.
------------------------------------------------------------------------

alter table private.retired_slugs
  add column page_id bigint references public.pages (id) on delete set null;

create index retired_slugs_page_id_idx on private.retired_slugs (page_id);

-- Any rows from before: point them at the owner's (only) page.
update private.retired_slugs r
set page_id = (select p.id from public.pages p where p.owner_id = r.owner_id)
where r.owner_id is not null;

create or replace function private.retire_slug()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner uuid := old.owner_id;
begin
  if tg_op = 'UPDATE' and new.slug = old.slug then
    return null;
  end if;
  -- When the page goes because its account was deleted, the user row is
  -- already gone; keep the slug reserved with no owner.
  if not exists (select 1 from auth.users u where u.id = owner) then
    owner := null;
  end if;
  insert into private.retired_slugs (slug, owner_id, page_id)
  values (old.slug, owner, case when tg_op = 'UPDATE' then old.id end)
  on conflict (slug) do update
    set owner_id = excluded.owner_id,
        page_id = excluded.page_id,
        retired_at = now();
  return null;
end;
$$;

create or replace function private.page_id_for_slug(p_slug text)
returns bigint
language sql
stable
set search_path = ''
as $$
  select coalesce(
    (select p.id from public.pages p where p.slug = lower(p_slug)),
    (select r.page_id from private.retired_slugs r where r.slug = lower(p_slug))
  );
$$;

------------------------------------------------------------------------
-- Stats for each of the owner's pages.
------------------------------------------------------------------------

drop function public.my_page_stats();

create function public.my_page_stats()
returns table (page_id bigint, views_7d integer, views_30d integer, disabled boolean)
language sql
stable
security definer
set search_path = ''
as $$
  with today as (
    select (now() at time zone 'America/Mexico_City')::date as d
  )
  select
    p.id,
    coalesce(sum(v.views) filter (where v.day > t.d - 7), 0)::integer,
    coalesce(sum(v.views) filter (where v.day > t.d - 30), 0)::integer,
    not private.page_visible(p.id, p.cuenta)
  from public.pages p
  cross join today t
  left join private.page_views v on v.page_id = p.id and v.day > t.d - 30
  where p.owner_id = (select auth.uid())
  group by p.id, p.cuenta;
$$;

revoke execute on function public.my_page_stats() from public, anon;
grant execute on function public.my_page_stats() to authenticated;
