begin;

create or replace function public.crear_pedido_v3(
  p_key text, p_name text, p_phone text, p_email text,
  p_address text, p_method text, p_notes text,
  p_items jsonb, p_fecha date)
returns jsonb language plpgsql as $f$
declare
  v_id int;
  v_res jsonb;
begin
  if p_key is null then
    return public.crear_pedido_v2(p_name, p_phone, p_email,
      p_address, p_method, p_notes, p_items, p_fecha);
  end if;

  if p_key !~ '^[A-Za-z0-9-]{16,64}$' then
    raise exception 'LLAVE_INVALIDA';
  end if;

  -- si llegan dos iguales a la vez, la segunda espera a la primera
  perform pg_advisory_xact_lock(hashtext('pedido:' || p_key));

  select id into v_id from public.orders
  where idempotency_key = p_key;

  if v_id is not null then
    return (
      select jsonb_build_object(
        'id', o.id, 'code', o.code, 'total', o.total,
        'fecha', o.delivery_date, 'repetido', true,
        'por_encargo', exists (select 1 from public.order_items i
          where i.order_id = o.id and i.batch_id is null))
      from public.orders o where o.id = v_id);
  end if;

  v_res := public.crear_pedido_v2(p_name, p_phone, p_email,
    p_address, p_method, p_notes, p_items, p_fecha);

  update public.orders set idempotency_key = p_key
  where id = (v_res->>'id')::int;

  return v_res;
end;
$f$;

commit;
