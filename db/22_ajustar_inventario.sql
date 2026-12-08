-- db/22: ajustar_inventario (aditivo). Corrige el conteo fisico de varias tandas en una sola operacion.
-- Ya ejecutado en Neon. Fisico = disponible + apartado por pedidos abiertos.
create or replace function ajustar_inventario(
  p_user int, p_motivo text, p_items jsonb
) returns jsonb
language plpgsql
as $f$
declare
  it record;
  b record;
  v_res int;
  v_fis int;
  v_nuevo int;
  v_cambios int := 0;
  v_vistos bigint[] := '{}';
  v_det jsonb := '[]'::jsonb;
begin
  if coalesce(trim(p_motivo), '') = '' then
    raise exception 'MOTIVO_OBLIGATORIO';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'AJUSTE_VACIO';
  end if;

  for it in
    select (e->>'batch_id')::bigint as batch_id, (e->>'contado')::int as contado
    from jsonb_array_elements(p_items) e
    order by 1
  loop
    if it.contado is null or it.contado < 0 then
      raise exception 'CANTIDAD_INVALIDA';
    end if;
    if it.batch_id = any(v_vistos) then
      raise exception 'LOTE_REPETIDO';
    end if;
    v_vistos := v_vistos || it.batch_id;

    select * into b from batches where id = it.batch_id for update;
    if not found then
      raise exception 'LOTE_NO_EXISTE';
    end if;
    if b.status = 'blocked' then
      raise exception 'LOTE_BLOQUEADO';
    end if;

    select coalesce(sum(oi.qty), 0) into v_res
    from order_items oi join orders o on o.id = oi.order_id
    where oi.batch_id = b.id
      and o.status in ('pendiente', 'confirmado', 'preparando', 'enviado');

    v_fis := b.qty_available + v_res;
    if it.contado = v_fis then
      continue;
    end if;

    v_nuevo := it.contado - v_res;
    if v_nuevo < 0 then
      raise exception 'CONTEO_MENOR_AL_APARTADO:%', b.id;
    end if;

    update batches
    set qty_available = v_nuevo,
        status = case
          when v_nuevo = 0 and status = 'active' then 'depleted'
          when v_nuevo > 0 and status = 'depleted' then 'active'
          else status end
    where id = b.id;

    insert into stock_movements (variant_id, batch_id, type, qty, reason, ref_type, ref_id, user_id)
    values (b.variant_id, b.id, 'ajuste', v_nuevo - b.qty_available,
            'Ajuste de conteo: ' || trim(p_motivo), 'batch', b.id, p_user);

    v_cambios := v_cambios + 1;
    v_det := v_det || jsonb_build_object('lote', b.id, 'antes', v_fis, 'despues', it.contado);
  end loop;

  if v_cambios = 0 then
    raise exception 'SIN_CAMBIOS';
  end if;

  insert into audit_log (user_id, action, entity, entity_id, detail)
  values (p_user, 'ajustar_inventario', 'batches', 'varios',
          jsonb_build_object('motivo', trim(p_motivo), 'lotes', v_det));

  return jsonb_build_object('cambios', v_cambios, 'detalle', v_det);
end;
$f$;
