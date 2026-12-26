-- Permite distinguir pedidos creados por el personal de ventas inmediatas en mostrador.
alter table public.orders
  drop constraint if exists orders_channel_check;

alter table public.orders
  add constraint orders_channel_check
  check (channel in ('web', 'mostrador', 'admin'));
