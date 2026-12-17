-- Retired short links, moderation, view counts and account deletion.
--
-- Everything new lives in the private schema (not exposed by the Data API)
-- and is reached through the SECURITY DEFINER functions at the end.

------------------------------------------------------------------------
-- Retired short links
--
-- QR codes get printed, so a short link must never start pointing at
-- someone else's account. When a page changes its slug or is deleted, the
-- old slug is kept here: it keeps leading to the owner's current page, and
-- nobody else can take it. Once the owner's account is gone (owner_id
-- null), it stays reserved for good.
------------------------------------------------------------------------

create table private.retired_slugs (
  slug text primary key,
  owner_id uuid references auth.users (id) on delete set null,
  retired_at timestamptz not null default now()
);

create index retired_slugs_owner_id_idx on private.retired_slugs (owner_id);

-- Before a page takes a slug: refuse one retired by someone else, and take
-- back one the same owner retired. SECURITY DEFINER here and in the next
-- trigger: owners editing their page can't touch the private schema.
create function private.check_retired_slug()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  retired_owner uuid;
  is_retired boolean;
begin
  if tg_op = 'UPDATE' and new.slug = old.slug then
    return new;
  end if;

  select true, r.owner_id into is_retired, retired_owner
  from private.retired_slugs r
  where r.slug = new.slug;

  if is_retired then
    if retired_owner is distinct from new.owner_id then
      raise exception 'slug_retired: % was used by another page', new.slug
        using errcode = '23505';
    end if;
    delete from private.retired_slugs where slug = new.slug;
  end if;
  return new;
end;
$$;

create trigger pages_check_retired_slug
  before insert or update of slug on public.pages
  for each row execute function private.check_retired_slug();

-- After a page lets go of a slug (renamed or deleted): retire it.
create function private.retire_slug()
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
  insert into private.retired_slugs (slug, owner_id)
  values (old.slug, owner)
  on conflict (slug) do update
    set owner_id = excluded.owner_id, retired_at = now();
  return null;
end;
$$;

create trigger pages_retire_slug
  after update of slug or delete on public.pages
  for each row execute function private.retire_slug();

------------------------------------------------------------------------
-- Moderation
------------------------------------------------------------------------

-- Reports from the "Reportar" link on payment pages.
create table private.reports (
  id bigint generated always as identity primary key,
  -- What was reported: a saved page (slug, plus its account at the time)
  -- or a free link (account only).
  slug text,
  cuenta text not null check (cuenta ~ '^([0-9]{16}|[0-9]{18})$'),
  motivo text not null check (motivo in ('suplantacion', 'fraude', 'otro')),
  detalle text check (char_length(detalle) <= 1000),
  -- Optional, so we can follow up.
  contacto text check (char_length(contacto) <= 200),
  created_at timestamptz not null default now(),
  -- Set by hand once handled.
  resolved_at timestamptz,
  nota text
);

create index reports_created_at_idx on private.reports (created_at);

-- An account number blocked everywhere: saved pages with it and free links
-- to it show a warning instead of the details.
create table private.blocked_cuentas (
  cuenta text primary key check (cuenta ~ '^([0-9]{16}|[0-9]{18})$'),
  reason text not null,
  created_at timestamptz not null default now()
);

-- One saved page taken down (e.g. it impersonates a business), without
-- blocking its account number everywhere.
create table private.hidden_pages (
  page_id bigint primary key references public.pages (id) on delete cascade,
  reason text not null,
  created_at timestamptz not null default now()
);

------------------------------------------------------------------------
-- View counts: one row per page per day (Mexico City time).
------------------------------------------------------------------------

create table private.page_views (
  page_id bigint not null references public.pages (id) on delete cascade,
  day date not null,
  views integer not null default 0,
  primary key (page_id, day)
);

-- Nothing here is for the Data API roles; only the functions below.
revoke all on private.retired_slugs, private.reports, private.blocked_cuentas,
  private.hidden_pages, private.page_views from anon, authenticated;

------------------------------------------------------------------------
-- Functions
------------------------------------------------------------------------

-- Whether a page is visible: not taken down and its account not blocked.
create function private.page_visible(p_page_id bigint, p_cuenta text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select not exists (select 1 from private.hidden_pages h where h.page_id = p_page_id)
     and not exists (select 1 from private.blocked_cuentas b where b.cuenta = p_cuenta);
$$;

-- The page a slug leads to, current or retired, visible or not.
create function private.page_id_for_slug(p_slug text)
returns bigint
language sql
stable
set search_path = ''
as $$
  select coalesce(
    (select p.id from public.pages p where p.slug = lower(p_slug)),
    (select p.id
       from private.retired_slugs r
       join public.pages p on p.owner_id = r.owner_id
      where r.slug = lower(p_slug))
  );
$$;

-- Public read of a page by its slug, current or retired. A retired slug
-- returns the owner's page under its current slug, so the app can redirect.
-- Taken-down pages aren't returned. Same columns as before.
create or replace function public.page_by_slug(p_slug text)
returns table (
  slug text,
  titulo text,
  cuenta text,
  banco text,
  nombre text,
  whatsapp text,
  estilo text,
  instagram text,
  tiktok text,
  facebook text,
  logo_path text,
  fondo_path text
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.slug, p.titulo, p.cuenta, p.banco, p.nombre, p.whatsapp, p.estilo,
         p.instagram, p.tiktok, p.facebook, p.logo_path, p.fondo_path
  from public.pages p
  where p.id = private.page_id_for_slug(p_slug)
    and private.page_visible(p.id, p.cuenta);
$$;

-- Whether a link was taken down: a saved page (by slug) that's hidden or
-- has a blocked account, or a free link (by account) to a blocked account.
-- The app then warns payers instead of showing "not found".
create function public.link_disabled(p_slug text default null, p_cuenta text default null)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from private.blocked_cuentas b where b.cuenta = p_cuenta)
      or exists (
        select 1 from public.pages p
        where p.id = private.page_id_for_slug(p_slug)
          and not private.page_visible(p.id, p.cuenta)
      );
$$;

revoke execute on function public.link_disabled(text, text) from public;
grant execute on function public.link_disabled(text, text) to anon, authenticated;

-- Files a report. Anyone can call it, so it validates everything and stops
-- accepting reports past a global hourly cap (a flood is then obvious in
-- the table instead of filling it).
create function public.report_link(
  p_motivo text,
  p_slug text default null,
  p_cuenta text default null,
  p_detalle text default null,
  p_contacto text default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cuenta text := p_cuenta;
begin
  if p_slug is not null then
    select p.cuenta into v_cuenta
    from public.pages p
    where p.id = private.page_id_for_slug(p_slug);
    if v_cuenta is null then
      return false;
    end if;
  end if;
  if v_cuenta is null then
    return false;
  end if;

  if (select count(*) from private.reports
      where created_at > now() - interval '1 hour') >= 200 then
    return false;
  end if;

  insert into private.reports (slug, cuenta, motivo, detalle, contacto)
  values (
    lower(p_slug),
    v_cuenta,
    p_motivo,
    nullif(btrim(p_detalle), ''),
    nullif(btrim(p_contacto), '')
  );
  return true;
end;
$$;

revoke execute on function public.report_link(text, text, text, text, text) from public;
grant execute on function public.report_link(text, text, text, text, text) to anon, authenticated;

-- Counts a view of a saved page by its current slug. The owner's own views
-- don't count. Anyone can call it, so counts are a guide, not an audit.
create function public.record_page_view(p_slug text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into private.page_views as v (page_id, day, views)
  select p.id, (now() at time zone 'America/Mexico_City')::date, 1
  from public.pages p
  where p.slug = lower(p_slug)
    and p.owner_id is distinct from (select auth.uid())
  on conflict (page_id, day) do update set views = v.views + 1;
$$;

revoke execute on function public.record_page_view(text) from public;
grant execute on function public.record_page_view(text) to anon, authenticated;

-- The signed-in owner's page: views in the last 7 and 30 days (today
-- included) and whether it was taken down. No row without a page.
create function public.my_page_stats()
returns table (views_7d integer, views_30d integer, disabled boolean)
language sql
stable
security definer
set search_path = ''
as $$
  with today as (
    select (now() at time zone 'America/Mexico_City')::date as d
  )
  select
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

-- Deletes the signed-in user's account. Their page goes with it (cascade)
-- and its slug stays reserved. The app deletes their uploaded images first.
create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  delete from auth.users where id = (select auth.uid());
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
