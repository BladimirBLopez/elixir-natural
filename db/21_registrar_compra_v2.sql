-- db/21: registrar_compra_v2 (aditivo). Igual a registrar_compra, con fecha de elaboracion opcional por producto.
-- Ya ejecutado en Neon. No reemplaza ni borra la funcion original.
create or replace function registrar_compra_v2(
  p_supplier int, p_notes text, p_user int, p_items jsonb
) returns jsonb
language plpgsql
as $f$
declare
  v_purchase int;
  v_total numeric(10,2) := 0;
  v_batch int;
  it record;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'COMPRA_VACIA';
  end if;

  insert into purchases (supplier_id, notes, user_id)
  values (p_supplier, nullif(trim(p_notes), ''), p_user)
  returning id into v_purchase;

  for it in
    select (e->>'variant_id')::int as variant_id,
           trim(e->>'codigo') as codigo,
           (e->>'qty')::int as qty,
           (e->>'costo')::numeric(10,2) as costo,
           nullif(e->>'vence', '')::date as vence,
           coalesce(nullif(e->>'elabora', '')::date, (now() at time zone 'America/La_Paz')::date) as elabora
    from jsonb_array_elements(p_items) e
  loop
    if it.qty < 1 or it.costo < 0 or coalesce(it.codigo, '') = '' then
      raise exception 'ITEM_INVALIDO';
    end if;
    if it.vence is not null and it.vence < it.elabora then
      raise exception 'FECHAS_INVALIDAS';
    end if;
    if not exists (select 1 from variants where id = it.variant_id and active) then
      raise exception 'VARIANTE_INVALIDA:%', it.variant_id;
    end if;

    insert into batches (variant_id, batch_code, produced_on, expires_on, qty_initial, qty_available, storage_notes)
    values (it.variant_id, it.codigo, it.elabora, it.vence, it.qty, it.qty, 'Compra ' || v_purchase)
    returning id into v_batch;

    insert into purchase_items (purchase_id, variant_id, batch_id, qty, unit_cost)
    values (v_purchase, it.variant_id, v_batch, it.qty, it.costo);

    insert into stock_movements (variant_id, batch_id, type, qty, reason, ref_type, ref_id, user_id)
    values (it.variant_id, v_batch, 'entrada', it.qty, 'Compra ' || v_purchase, 'purchase', v_purchase, p_user);

    update variants set cost = it.costo where id = it.variant_id;

    v_total := v_total + it.qty * it.costo;
  end loop;

  update purchases set total = v_total where id = v_purchase;

  insert into audit_log (user_id, action, entity, entity_id, detail)
  values (p_user, 'registrar_compra', 'purchases', v_purchase::text, jsonb_build_object('total', v_total));

  return jsonb_build_object('id', v_purchase, 'total', v_total);
end;
$f$;
