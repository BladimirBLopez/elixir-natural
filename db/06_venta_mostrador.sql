-- db/06: venta en mostrador (fisica). Pegar en el editor SQL de Neon.

alter table orders add column if not exists channel text not null default 'web' check (channel in ('web','mostrador'));

create or replace function crear_venta_mostrador(
  p_items jsonb, p_pago text, p_user int, p_nota text
) returns jsonb
language plpgsql
as $$
declare
  v_customer int;
  v_order int;
  v_code text;
  v_total numeric(10,2) := 0;
  v_need int;
  v_take int;
  v_today date := (now() at time zone 'America/La_Paz')::date;
  it record;
  vr record;
  b record;
begin
  if p_pago not in ('efectivo', 'qr', 'transferencia') then
    raise exception 'METODO_PAGO';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'CARRITO_VACIO';
  end if;

  select id into v_customer from customers where phone = 'MOSTRADOR' limit 1;
  if v_customer is null then
    insert into customers (name, phone) values ('Venta en mostrador', 'MOSTRADOR') returning id into v_customer;
  end if;

  insert into orders (customer_id, status, delivery_method, channel, notes)
  values (v_customer, 'entregado', 'recojo', 'mostrador', nullif(trim(p_nota), ''))
  returning id, code into v_order, v_code;

  for it in
    select (e->>'id')::int as variant_id, coalesce(sum((e->>'qty')::int), 0)::int as qty
    from jsonb_array_elements(p_items) e
    group by 1
    order by 1
  loop
    if it.qty < 1 or it.qty > 500 then
      raise exception 'CANTIDAD';
    end if;

    select v.id, v.label, v.price, p.name as pname into vr
    from variants v join products p on p.id = v.product_id
    where v.id = it.variant_id and v.active and p.status = 'published';
    if not found then
      raise exception 'VARIANTE_INVALIDA:%', it.variant_id;
    end if;

    v_need := it.qty;
    for b in
      select id, qty_available from batches
      where variant_id = it.variant_id and status = 'active' and qty_available > 0
        and (expires_on is null or expires_on >= v_today)
      order by expires_on nulls last, id
      for update
    loop
      exit when v_need = 0;
      v_take := least(v_need, b.qty_available);

      update batches
      set qty_available = qty_available - v_take,
          status = case when qty_available - v_take = 0 then 'depleted' else status end
      where id = b.id;

      insert into order_items (order_id, variant_id, batch_id, product_name, variant_label, unit_price, qty, line_total)
      values (v_order, vr.id, b.id, vr.pname, vr.label, vr.price, v_take, vr.price * v_take);

      insert into stock_movements (variant_id, batch_id, type, qty, reason, ref_type, ref_id, user_id)
      values (vr.id, b.id, 'salida', v_take, 'Venta mostrador ' || v_code, 'order', v_order, p_user);

      v_total := v_total + vr.price * v_take;
      v_need := v_need - v_take;
    end loop;

    if v_need > 0 then
      raise exception 'SIN_STOCK:%', it.variant_id;
    end if;
  end loop;

  update orders set subtotal = v_total, total = v_total, updated_at = now() where id = v_order;

  insert into payments (order_id, method, amount, status, verified_by, verified_at)
  values (v_order, p_pago, v_total, 'verificado', p_user, now());

  insert into audit_log (user_id, action, entity, entity_id, detail)
  values (p_user, 'venta_mostrador', 'orders', v_code, jsonb_build_object('total', v_total, 'pago', p_pago));

  return jsonb_build_object('id', v_order, 'code', v_code, 'total', v_total);
end;
$$;
