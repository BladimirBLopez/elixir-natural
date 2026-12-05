-- db/12: guardar_producto. Datos, categoria, opciones y formatos, todo o nada.
-- Pegar en el editor SQL de Neon (no partir por ";").

create or replace function guardar_producto(
  p_id int, p_name text, p_category int, p_desc text,
  p_cold boolean, p_featured boolean, p_variants jsonb, p_user int
) returns jsonb
language plpgsql
as $$
declare
  it jsonb;
  v_vid int;
  v_code text;
  v_new int;
  n int := 0;
begin
  if not exists (select 1 from products where id = p_id) then
    raise exception 'PRODUCTO_NO_EXISTE';
  end if;
  if coalesce(trim(p_name), '') = '' then
    raise exception 'DATOS_PRODUCTO';
  end if;
  if not exists (select 1 from categories where id = p_category) then
    raise exception 'CATEGORIA_NO_EXISTE';
  end if;
  if jsonb_typeof(p_variants) <> 'array' or jsonb_array_length(p_variants) = 0 then
    raise exception 'DATOS_PRODUCTO';
  end if;

  update products
  set name = trim(p_name), category_id = p_category, description = nullif(trim(p_desc), ''),
      requires_cold_chain = coalesce(p_cold, false), featured = coalesce(p_featured, false)
  where id = p_id;

  for it in select e from jsonb_array_elements(p_variants) e loop
    n := n + 1;
    v_vid := nullif(it->>'id', '')::int;
    v_code := nullif(trim(it->>'barcode'), '');
    if coalesce(trim(it->>'label'), '') = '' or coalesce((it->>'price')::numeric, 0) <= 0 then
      raise exception 'DATOS_PRODUCTO';
    end if;
    if v_code is not null and exists (select 1 from variants where sku = v_code and id is distinct from v_vid) then
      raise exception 'CODIGO_REPETIDO:%', v_code;
    end if;

    if v_vid is null then
      insert into variants (product_id, label, sku, price, cost, min_stock, active)
      values (p_id, trim(it->>'label'), coalesce(v_code, 'tmp-' || clock_timestamp()::text),
              (it->>'price')::numeric, coalesce((it->>'cost')::numeric, 0),
              coalesce((it->>'min_stock')::int, 0), coalesce((it->>'active')::boolean, true))
      returning id into v_new;
      if v_code is null then
        update variants set sku = 'V' || v_new where id = v_new;
      end if;
    else
      if not exists (select 1 from variants where id = v_vid and product_id = p_id) then
        raise exception 'FORMATO_AJENO';
      end if;
      update variants
      set label = trim(it->>'label'), price = (it->>'price')::numeric,
          cost = coalesce((it->>'cost')::numeric, 0),
          min_stock = coalesce((it->>'min_stock')::int, 0),
          active = coalesce((it->>'active')::boolean, true),
          sku = coalesce(v_code, sku)
      where id = v_vid;
    end if;
  end loop;

  insert into audit_log (user_id, action, entity, entity_id, detail)
  values (p_user, 'guardar_producto', 'products', p_id::text,
          jsonb_build_object('nombre', trim(p_name), 'formatos', n));

  return jsonb_build_object('id', p_id);
end;
$$;
