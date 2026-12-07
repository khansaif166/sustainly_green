alter table public.products add column price_unit text;

create function public.validate_product_pricing()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.price_type is not distinct from old.price_type
       and new.price is not distinct from old.price then
      return new;
    end if;
  end if;

  if new.price_type is null or new.price_type not in ('Fixed Price', 'Starts From') then
    raise exception 'Choose Fixed Price or Starts From.' using errcode = '22023';
  end if;

  if new.price is null or new.price not between 0.01 and 999999999999.99 then
    raise exception 'Enter a price greater than zero with up to two decimal places.' using errcode = '22023';
  end if;

  return new;
end;
$$;

create trigger validate_product_pricing
before insert or update of price_type, price on public.products
for each row execute function public.validate_product_pricing();
