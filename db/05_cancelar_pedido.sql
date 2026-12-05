-- db/05: cancelar_pedido. Devuelve stock al mismo lote, sin borrar nada.
-- Pegar en el editor SQL de Neon (no partir por ";").

create or replace function cancelar_pedido(p_code text, p_motivo text, p_user int)
returns jsonb
language plpgsql
as $$
declare
  o record;
  it record;
begin
  if coalesce(trim(p_motivo), '') = '' then
    raise exception 'FALTA_MOTIVO';
  end if;

  select id, code, status into o from orders where code = p_code for update;
  if not found then
    raise exception 'PEDIDO_NO_EXISTE';
  end if;
  if o.status not in ('pendiente', 'confirmado', 'preparando') then
    raise exception 'ESTADO_NO_CANCELABLE:%', o.status;
  end if;

  for it in
    select variant_id, batch_id, qty from order_items where order_id = o.id and batch_id is not null
  loop
    update batches
    set qty_available = qty_available + it.qty,
        status = case when status = 'depleted' then 'active' else status end
    where id = it.batch_id;

    insert into stock_movements (variant_id, batch_id, type, qty, reason, ref_type, ref_id, user_id)
    values (it.variant_id, it.batch_id, 'liberacion', it.qty, 'Cancelado ' || o.code, 'order', o.id, p_user);
  end loop;

  update payments set status = 'rechazado', notes = coalesce(notes || ' | ', '') || 'Pedido cancelado'
  where order_id = o.id and status = 'pendiente';

  update orders
  set status = 'cancelado', cancel_reason = trim(p_motivo), updated_at = now()
  where id = o.id;

  insert into audit_log (user_id, action, entity, entity_id, detail)
  values (p_user, 'cancelar_pedido', 'orders', o.code, jsonb_build_object('motivo', trim(p_motivo)));

  return jsonb_build_object('code', o.code, 'status', 'cancelado');
end;
$$;
