-- 10: pagos manuales de pedidos (nada se borra). Pago total del pedido, sin parciales.
create or replace function registrar_pago(
  p_code text, p_metodo text, p_ref text, p_user int
) returns jsonb
language plpgsql
as $$
declare
  o record;
  v_pay int;
begin
  if coalesce(p_metodo, '') not in ('transferencia', 'efectivo') then
    raise exception 'METODO_INVALIDO';
  end if;

  select * into o from orders where code = p_code for update;
  if not found then
    raise exception 'PEDIDO_NO_EXISTE';
  end if;
  if o.status = 'cancelado' then
    raise exception 'PEDIDO_CANCELADO';
  end if;
  if exists (select 1 from payments where order_id = o.id and status = 'verificado') then
    raise exception 'YA_PAGADO';
  end if;

  insert into payments (order_id, method, amount, status, reference, verified_by, verified_at)
  values (o.id, p_metodo, o.total, 'verificado', nullif(trim(p_ref), ''), p_user, now())
  returning id into v_pay;

  insert into audit_log (user_id, action, entity, entity_id, detail)
  values (p_user, 'registrar_pago', 'orders', o.code,
          jsonb_build_object('monto', o.total, 'metodo', p_metodo, 'referencia', nullif(trim(p_ref), '')));

  return jsonb_build_object('id', v_pay, 'monto', o.total);
end;
$$;

create or replace function reembolsar_pago(
  p_payment int, p_motivo text, p_user int
) returns jsonb
language plpgsql
as $$
declare
  p record;
begin
  if coalesce(trim(p_motivo), '') = '' then
    raise exception 'MOTIVO_OBLIGATORIO';
  end if;

  select * into p from payments where id = p_payment for update;
  if not found then
    raise exception 'PAGO_NO_EXISTE';
  end if;
  if p.status <> 'verificado' then
    raise exception 'PAGO_NO_VERIFICADO';
  end if;

  update payments
  set status = 'reembolsado',
      notes = coalesce(notes || ' | ', '') || 'Reembolso: ' || trim(p_motivo)
  where id = p_payment;

  insert into audit_log (user_id, action, entity, entity_id, detail)
  values (p_user, 'reembolsar_pago', 'payments', p_payment::text,
          jsonb_build_object('motivo', trim(p_motivo), 'monto', p.amount));

  return jsonb_build_object('id', p_payment, 'reembolsado', true);
end;
$$;
