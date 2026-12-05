-- db/11: crear_producto. Producto y presentaciones todo o nada. Nace en borrador.
-- Pegar en el editor SQL de Neon (no partir por ";").

create or replace function crear_producto(
  p_name text, p_category int, p_desc text, p_cold boolean, p_variants jsonb, p_user int
) returns jsonb
language plpgsql
as $$
declare
  v_base text;
  v_slug text;
  v_n int := 1;
  v_id int;
  v_sort int;
  i int := 0;
  it jsonb;
begin
  if coalesce(trim(p_name), '') = '' then
    raise exception 'DATOS_PRODUCTO';
  end if;
  if not exists (select 1 from categories where id = p_category) then
    raise exception 'CATEGORIA_NO_EXISTE';
  end if;
  if jsonb_typeof(p_variants) <> 'array' or jsonb_array_length(p_variants) = 0 then
    raise exception 'DATOS_PRODUCTO';
  end if;

  v_base := trim(both '-' from regexp_replace(translate(lower(trim(p_name)), 'áéíóúüñ', 'aeiouun'), '[^a-z0-9]+', '-', 'g'));
  if v_base = '' then v_base := 'producto'; end if;
  v_slug := v_base;
  while exists (select 1 from products where slug = v_slug) loop
    v_n := v_n + 1;
    v_slug := v_base || '-' || v_n;
  end loop;

  select coalesce(max(sort_order), 0) + 10 into v_sort from products;

  insert into products (category_id, name, slug, description, requires_cold_chain, status, sort_order)
  values (p_category, trim(p_name), v_slug, nullif(trim(p_desc), ''), coalesce(p_cold, false), 'draft', v_sort)
  returning id into v_id;

  for it in select e from jsonb_array_elements(p_variants) e loop
    i := i + 1;
    if coalesce(trim(it->>'label'), '') = '' or coalesce((it->>'price')::numeric, 0) <= 0 then
      raise exception 'DATOS_PRODUCTO';
    end if;
    insert into variants (product_id, label, sku, price, cost, min_stock)
    values (v_id, trim(it->>'label'), 'P' || v_id || '-' || i, (it->>'price')::numeric,
            coalesce((it->>'cost')::numeric, 0), coalesce((it->>'min_stock')::int, 0));
  end loop;

  insert into audit_log (user_id, action, entity, entity_id, detail)
  values (p_user, 'crear_producto', 'products', v_id::text, jsonb_build_object('nombre', trim(p_name), 'slug', v_slug, 'presentaciones', i));

  return jsonb_build_object('id', v_id, 'slug', v_slug);
end;
$$;
