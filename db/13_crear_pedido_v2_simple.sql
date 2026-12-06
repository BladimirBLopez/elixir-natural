-- db/13: crear_pedido_v2 simple. Si no hay stock y el producto es "por pedido", se encarga.
-- La fecha de entrega se pone sola (la mas pronta) si no la mandan. crear_pedido NO se toca.
-- Pegar en el editor SQL de Neon (no partir por ";").
create or replace function crear_pedido_v2(
  p_name text, p_phone text, p_email text, p_address text,
  p_method text, p_notes text, p_items jsonb, p_fecha date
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
  v_hay_pp boolean := false;
  v_max_lead int := 0;
  v_min date;
  v_fecha date := p_fecha;
  it record;
  vr record;
  b record;
begin
  if coalesce(trim(p_name), '') = '' or coalesce(trim(p_phone), '') = '' then
    raise exception 'DATOS_CLIENTE';
  end if;
  if p_method not in ('entrega', 'recojo') then
    raise exception 'METODO_ENTREGA';
  end if;
  if p_method = 'entrega' and coalesce(trim(p_address), '') = '' then
    raise exception 'FALTA_DIRECCION';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'CARRITO_VACIO';
  end if;
  if p_fecha is not null and (p_fecha < v_today or p_fecha > v_today + 60) then
    raise exception 'FECHA_INVALIDA';
  end if;

  select id into v_customer from customers where phone = trim(p_phone) order by id limit 1;
  if v_customer is null then
    insert into customers (name, phone, email, address)
    values (trim(p_name), trim(p_phone), nullif(trim(p_email), ''), nullif(trim(p_address), ''))
    returning id into v_customer;
  else
    update customers
    set name = trim(p_name),
        email = coalesce(nullif(trim(p_email), ''), email),
        address = coalesce(nullif(trim(p_address), ''), address)
    where id = v_customer;
  end if;

  insert into orders (customer_id, delivery_method, delivery_address, notes)
  values (v_customer, p_method, nullif(trim(p_address), ''), nullif(trim(p_notes), ''))
  returning id, code into v_order, v_code;

  for it in
    select (e->>'id')::int as variant_id, coalesce(sum((e->>'qty')::int), 0)::int as qty
    from jsonb_array_elements(p_items) e
    group by 1
    order by 1
  loop
    if it.qty < 1 or it.qty > 50 then
      raise exception 'CANTIDAD';
    end if;

    select v.id, v.label, v.price, p.name as pname, p.por_pedido, p.lead_hours into vr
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

      insert into stock_movements (variant_id, batch_id, type, qty, reason, ref_type, ref_id)
      values (vr.id, b.id, 'salida', v_take, 'Pedido ' || v_code, 'order', v_order);

      v_total := v_total + vr.price * v_take;
      v_need := v_need - v_take;
    end loop;

    if v_need > 0 then
      if not vr.por_pedido then
        raise exception 'SIN_STOCK:%', it.variant_id;
      end if;
      v_hay_pp := true;
      v_max_lead := greatest(v_max_lead, vr.lead_hours);
      insert into order_items (order_id, variant_id, batch_id, product_name, variant_label, unit_price, qty, line_total)
      values (v_order, vr.id, null, vr.pname, vr.label, vr.price, v_need, vr.price * v_need);
      v_total := v_total + vr.price * v_need;
    end if;
  end loop;

  if v_hay_pp then
    v_min := ((now() at time zone 'America/La_Paz') + make_interval(hours => v_max_lead))::date;
    if v_fecha is null then
      v_fecha := v_min;
    elsif v_fecha < v_min then
      raise exception 'FECHA_MUY_PRONTA:%', v_min;
    end if;
  end if;

  update orders set subtotal = v_total, total = v_total, delivery_date = v_fecha, updated_at = now() where id = v_order;

  return jsonb_build_object('id', v_order, 'code', v_code, 'total', v_total, 'fecha', v_fecha, 'por_encargo', v_hay_pp);
end;
$$;
