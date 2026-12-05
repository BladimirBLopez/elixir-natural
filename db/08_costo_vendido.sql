-- db/08: guardar el costo de cada venta. Pegar en Neon.
alter table order_items add column if not exists unit_cost numeric(10,2) not null default 0;

create or replace function trg_order_items_costo() returns trigger
language plpgsql as $$
begin
  if new.unit_cost = 0 then
    select cost into new.unit_cost from variants where id = new.variant_id;
  end if;
  return new;
end;
$$;

drop trigger if exists order_items_costo on order_items;
create trigger order_items_costo before insert on order_items
for each row execute function trg_order_items_costo();
