-- 09: anular compra (nada se borra). Solo si ningun lote de la compra se ha vendido.
create or replace function anular_compra(
  p_purchase int, p_motivo text, p_user int
) returns jsonb
language plpgsql
as $$
declare
  p record;
  it record;
  b record;
begin
  if coalesce(trim(p_motivo), '') = '' then
    raise exception 'MOTIVO_OBLIGATORIO';
  end if;

  select * into p from purchases where id = p_purchase for update;
  if not found then
    raise exception 'COMPRA_NO_EXISTE';
  end if;
  if p.voided_at is not null then
    raise exception 'YA_ANULADA';
  end if;

  -- primero revisar todos los lotes; si uno se vendio, no se toca nada
  for it in select * from purchase_items where purchase_id = p_purchase loop
    select * into b from batches where id = it.batch_id for update;
    if not found or b.qty_available <> b.qty_initial then
      raise exception 'COMPRA_CON_VENTAS';
    end if;
  end loop;

  for it in select * from purchase_items where purchase_id = p_purchase loop
    update batches set qty_available = 0, status = 'blocked' where id = it.batch_id;
    insert into stock_movements (variant_id, batch_id, type, qty, reason, ref_type, ref_id, user_id)
    values (it.variant_id, it.batch_id, 'salida', it.qty, 'Anulacion compra ' || p_purchase, 'purchase', p_purchase, p_user);
  end loop;

  update purchases set voided_at = now(), void_reason = trim(p_motivo) where id = p_purchase;

  insert into audit_log (user_id, action, entity, entity_id, detail)
  values (p_user, 'anular_compra', 'purchases', p_purchase::text, jsonb_build_object('motivo', trim(p_motivo), 'total', p.total));

  return jsonb_build_object('id', p_purchase, 'anulada', true);
end;
$$;
