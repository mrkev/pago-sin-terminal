-- The heading (título) is optional: a page without one shows no heading.
-- Blank is stored as null; the length check still applies when present.
alter table public.pages alter column titulo drop not null;
