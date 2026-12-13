-- Promote to supabase/migrations after the pricing application has been deployed
-- and no running version uses moq_unit. Before promoting, inspect the live
-- dependencies and export any populated id/moq_unit pairs to a restricted backup.
--
-- Inspect column dependencies, including the retiring check constraint:
-- select pg_describe_object(d.classid, d.objid, d.objsubid) as dependency
-- from pg_depend d
-- join pg_attribute a on a.attrelid = d.refobjid and a.attnum = d.refobjsubid
-- where d.refclassid = 'pg_class'::regclass
--   and a.attrelid = 'public.products'::regclass and a.attname = 'moq_unit';
--
-- Inspect function bodies for references that PostgreSQL may not track:
-- select p.oid::regprocedure
-- from pg_proc p
-- where p.prosrc ~ '\mmoq_unit\M';
--
-- Count non-null units and verify the matching backup before the drop:
-- select count(*) from public.products where moq_unit is not null;

alter table public.products
  drop constraint products_moq_unit_requires_quantity,
  drop column moq_unit restrict;
