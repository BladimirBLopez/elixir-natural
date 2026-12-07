begin;

-- 1. un solo pago verificado por pedido
create unique index if not exists payments_un_verificado_por_pedido
  on public.payments (order_id) where status = 'verificado';

-- 2. monto del pago mayor a 0
do $mig$ begin
  if not exists (select 1 from pg_constraint
    where conname='payments_amount_positive'
    and conrelid='public.payments'::regclass) then
    alter table public.payments
      add constraint payments_amount_positive check (amount > 0);
  end if;
end $mig$;

-- 3. llave de idempotencia en pedidos
alter table public.orders add column if not exists idempotency_key text;
create unique index if not exists orders_idempotency_key_uq
  on public.orders (idempotency_key) where idempotency_key is not null;

-- 4. movimientos de stock: cantidad distinta de cero
do $mig$ begin
  if not exists (select 1 from pg_constraint
    where conname='stock_movements_qty_no_cero'
    and conrelid='public.stock_movements'::regclass) then
    alter table public.stock_movements
      add constraint stock_movements_qty_no_cero check (qty <> 0);
  end if;
end $mig$;

-- 5. indices que faltan
create index if not exists stock_movements_variant_idx
  on public.stock_movements (variant_id, created_at desc);
create index if not exists stock_movements_batch_idx
  on public.stock_movements (batch_id) where batch_id is not null;
create index if not exists stock_movements_ref_idx
  on public.stock_movements (ref_type, ref_id);
create index if not exists audit_log_entity_idx
  on public.audit_log (entity, entity_id);
create index if not exists order_items_variant_idx
  on public.order_items (variant_id);
create index if not exists order_items_batch_idx
  on public.order_items (batch_id) where batch_id is not null;

commit;
