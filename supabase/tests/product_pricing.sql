-- Run against a disposable local database after applying the pricing migration.
begin;

do $$
declare
  test_vendor uuid := gen_random_uuid();
  legacy_listing uuid := gen_random_uuid();
  priced_listing uuid := gen_random_uuid();
  invalid_case record;
begin
  insert into public.vendors(id, company_name) values (test_vendor, 'Pricing test vendor');

  -- Reproduce a row that was saved before the migration installed the trigger.
  alter table public.products disable trigger validate_product_pricing;
  insert into public.products(id, vendor_id, vendor_name, title, price_type, price, moq)
  values (legacy_listing, test_vendor, 'Pricing test vendor', 'Legacy listing', 'Price on Request', 125, 12);
  alter table public.products enable trigger validate_product_pricing;

  for invalid_case in
    select * from (values
      (null::text, 1::numeric),
      ('Price on Request', 1),
      ('Fixed Price', null),
      ('Fixed Price', 0),
      ('Starts From', -1),
      ('Starts From', 'NaN'::numeric)
    ) as entries(price_type, price)
  loop
    begin
      insert into public.products(vendor_id, vendor_name, title, price_type, price)
      values (test_vendor, 'Pricing test vendor', 'Invalid pricing', invalid_case.price_type, invalid_case.price);
      raise exception 'Insert accepted invalid price type % and price %', invalid_case.price_type, invalid_case.price;
    exception when invalid_parameter_value then null;
    end;
  end loop;

  insert into public.products(id, vendor_id, vendor_name, title, price_type, price)
  values (priced_listing, test_vendor, 'Pricing test vendor', 'Priced listing', 'Fixed Price', 0.01);
  if not exists (
    select 1 from public.products where id = priced_listing
      and price = 0.01 and moq is null and price_unit is null
  ) then
    raise exception 'Valid pricing must support an omitted unit and MOQ';
  end if;

  update public.products set title = 'Edited legacy listing', price_unit = 'litre' where id = legacy_listing;
  update public.products set price_type = 'Price on Request', price = 125 where id = legacy_listing;
  if not exists (
    select 1 from public.products where id = legacy_listing and title = 'Edited legacy listing'
      and price_type = 'Price on Request' and price = 125 and moq = 12 and price_unit = 'litre'
  ) then
    raise exception 'Unrelated changes must preserve legacy pricing and MOQ';
  end if;

  begin
    update public.products set price = 0 where id = priced_listing;
    raise exception 'Update accepted a zero price';
  exception when invalid_parameter_value then null;
  end;

  update public.products set price_type = 'Starts From', price = 25.5 where id = legacy_listing;
  update public.products set price_unit = null where id = legacy_listing;
  if not exists (
    select 1 from public.products where id = legacy_listing
      and price_type = 'Starts From' and price = 25.5 and moq = 12 and price_unit is null
  ) then
    raise exception 'Legacy pricing conversion and independent unit clearing must succeed';
  end if;
end
$$;

rollback;
