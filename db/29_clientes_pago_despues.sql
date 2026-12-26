alter table public.customers
  add column if not exists puede_pagar_despues boolean not null default false;

alter table public.orders
  add column if not exists pago_despues boolean not null default false;

create index if not exists customers_puede_pagar_despues_idx
  on public.customers (puede_pagar_despues)
  where puede_pagar_despues;
