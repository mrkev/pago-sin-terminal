# Moderation

Payers report pages with the "Reportar esta página" link at the bottom of
every payment page (`/reportar`). Reports land in `private.reports`. Nothing
notifies us yet: check them in the Supabase dashboard (**SQL Editor**).

Everything below runs in the SQL Editor (it runs as `postgres`; the
`private` schema isn't reachable from the app's API keys).

## See open reports

```sql
select r.id, r.created_at, r.motivo, r.slug, r.cuenta, r.detalle, r.contacto,
       (select count(*) from private.reports o where o.cuenta = r.cuenta) as reports_for_cuenta
from private.reports r
where r.resolved_at is null
order by r.created_at desc;
```

To see the page itself, open `/<slug>`, or `/c/<cuenta>` for a free link.

## Take a page down

There are two tools. Both show payers a warning ("Esta página fue
desactivada… No transfieras") instead of the details, and the owner sees a
notice in the editor.

**Block an account number**: the strongest. It covers the saved page and
every free link to that CLABE or card, including ones made later. Use it
when the account itself is the problem (it receives scam payments).

```sql
insert into private.blocked_cuentas (cuenta, reason)
values ('012180000000000002', 'Reporte #12: fraude en Marketplace');
```

**Hide one saved page**: when the account may be legitimate but the page
isn't (e.g. it uses another business's name or logo).

```sql
insert into private.hidden_pages (page_id, reason)
select id, 'Reporte #13: suplanta a Tacos El Güero'
from public.pages where slug = 'tacos-el-guero';
```

Undo with `delete from private.blocked_cuentas where cuenta = '…'` or
`delete from private.hidden_pages where page_id = …`.

## Close a report

```sql
update private.reports
set resolved_at = now(), nota = 'Cuenta bloqueada'
where id = 12;
```

## Good to know

- Free links carry their data in the URL; we can't edit them, only block
  their account number.
- Link previews of free links are cached for up to a day, so a blocked
  account's preview image can linger that long in chats.
- Reports are capped at 200 per hour across the site. A flood shows up as
  many rows from the same minutes; delete them in bulk.
- Old short links stay reserved forever (`private.retired_slugs`), so a
  printed QR can never start pointing at someone else's account. To free
  one by hand (e.g. a typo nobody printed):
  `delete from private.retired_slugs where slug = '…';`
- View counts are in `private.page_views` (one row per page per day,
  Mexico City time). Anyone can inflate them, so they're a guide only.
