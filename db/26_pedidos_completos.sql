-- Pedidos completos: proveedores, comprobantes, plazos, entregas por partes y semanas sin pan.
-- Solo agrega. Se puede ejecutar mas de una vez.
alter table brands add column if not exists whatsapp text;
alter table brands add column if not exists semanal boolean not null default false;
alter table brands add column if not exists entrega_directa boolean not null default false;

alter table orders add column if not exists pago_al_recoger boolean not null default false;
alter table orders add column if not exists en_partes boolean not null default false;
alter table orders add column if not exists paga_hasta timestamptz;

alter table order_items add column if not exists pedido_at timestamptz;
alter table order_items add column if not exists llego_at timestamptz;
alter table order_items add column if not exists entregado_at timestamptz;

create table if not exists comprobantes (
  id serial primary key,
  order_id int not null references orders(id),
  imagen bytea,
  huella text not null,
  estado text not null default 'pendiente' check (estado in ('pendiente','aceptado','rechazado')),
  created_at timestamptz not null default now()
);
create index if not exists comprobantes_order_idx on comprobantes (order_id);
create index if not exists comprobantes_huella_idx on comprobantes (huella);
create index if not exists orders_paga_hasta_idx on orders (paga_hasta) where status = 'pendiente' and paga_hasta is not null;

create table if not exists semanas_sin_pan (
  fecha date primary key,
  created_at timestamptz not null default now()
);

-- Igual que antes, pero salta las semanas cerradas
create or replace function public.proximo_ciclo_produccion(p_weekday integer, p_cutoff_days integer, p_cutoff_time time without time zone, p_reference timestamp with time zone)
returns table(production_date date, closes_at timestamp with time zone)
language sql stable strict
as $function$
  with base as (
    select (p_reference at time zone 'America/La_Paz')::date as hoy
    where p_weekday between 1 and 7 and p_cutoff_days between 0 and 6
  ),
  dias as (
    select hoy + ((p_weekday - extract(isodow from hoy)::integer + 7) % 7) + 7 * n as dia
    from base, generate_series(0, 52) n
  )
  select dia, (dia - p_cutoff_days + p_cutoff_time) at time zone 'America/La_Paz'
  from dias
  where p_reference < (dia - p_cutoff_days + p_cutoff_time) at time zone 'America/La_Paz'
    and not exists (select 1 from public.semanas_sin_pan s where s.fecha = dia)
  order by dia
  limit 1;
$function$;

-- Una sola lectura para saber que falta, quien lo trae y cuando llega
create or replace view items_pedido as
select i.id, i.order_id, o.code, i.product_name, i.variant_label, i.unit_price, i.qty, i.line_total, i.batch_id,
       i.sale_mode, i.qty_produced, i.units_per_pack_snapshot as piezas, i.ready_from, i.ready_until,
       i.pedido_at, i.entregado_at, b.id as proveedor_id, coalesce(b.name, 'Elixir Natural') as proveedor,
       coalesce(b.semanal, false) as semanal,
       (coalesce(b.entrega_directa, false) and o.delivery_method = 'entrega') as directo,
       coalesce(b.entrega_directa, false) as por_pedido,
       (i.batch_id is null and i.sale_mode in ('make_to_order', 'scheduled', 'hybrid')) as se_elabora,
       (i.entregado_at is null and o.channel = 'web' and o.status not in ('entregado', 'cancelado') and case
          when i.batch_id is null and i.sale_mode in ('make_to_order', 'scheduled', 'hybrid') then i.qty_produced < i.qty
          else coalesce(b.semanal, false) and i.llego_at is null end) as falta,
       case when i.sale_mode = 'scheduled' or coalesce(b.semanal, false) then coalesce(i.production_date, (
          select c.production_date from production_schedules s,
            lateral public.proximo_ciclo_produccion(s.production_weekday, s.cutoff_days_before, s.cutoff_time, coalesce(o.confirmed_at, now())) c
          where s.active order by s.id limit 1)) end as llega
from order_items i
join orders o on o.id = i.order_id
join variants v on v.id = i.variant_id
join products p on p.id = v.product_id
left join brands b on b.id = p.brand_id;

-- El cliente pago o la tienda confirmo: la entrega no puede quedar antes de que todo este listo
create or replace function ajustar_fecha_entrega(p_code text) returns void language sql as $f$
  update orders o set delivery_date = greatest(o.delivery_date, (
    select max(coalesce(x.llega, (x.ready_from at time zone 'America/La_Paz')::date))
    from items_pedido x where x.order_id = o.id and (x.falta) and not (o.en_partes and not x.semanal)))
  where o.code = p_code and o.delivery_date is not null;
$f$;

-- Anula los pedidos con QR que no se pagaron a tiempo. Devuelve sus codigos
create or replace function anular_vencidos() returns setof text language plpgsql as $f$
declare c text;
begin
  for c in
    select o.code from orders o
    where o.status = 'pendiente' and o.paga_hasta < now()
      and not exists (select 1 from payments p where p.order_id = o.id and p.status = 'verificado')
      and not exists (select 1 from comprobantes k where k.order_id = o.id and k.estado = 'pendiente')
    for update skip locked
  loop
    perform cancelar_pedido(c, 'No se pagó a tiempo', null);
    return next c;
  end loop;
end $f$;

-- Un producto no va a llegar: se quita del pedido y se descuenta de lo cobrado
create or replace function quitar_faltante(p_code text, p_item bigint, p_user int) returns numeric language plpgsql as $f$
declare o record; it record; v_pago int;
begin
  select * into o from orders where code = p_code for update;
  if not found or o.status not in ('pendiente', 'confirmado', 'preparando') then raise exception 'ESTADO_NO_PERMITIDO'; end if;
  select * into it from order_items where id = p_item and order_id = o.id for update;
  if not found or it.batch_id is not null or it.qty_produced > 0 or it.entregado_at is not null then raise exception 'NO_SE_PUEDE_QUITAR'; end if;
  if (select count(*) from order_items where order_id = o.id) = 1 then raise exception 'ES_EL_UNICO'; end if;
  delete from order_items where id = it.id;
  update orders set subtotal = subtotal - it.line_total, total = total - it.line_total, updated_at = now() where id = o.id;
  select id into v_pago from payments where order_id = o.id and status = 'verificado' order by id desc limit 1;
  if v_pago is not null then
    update payments set amount = amount - it.line_total,
      notes = coalesce(notes || ' | ', '') || 'Devuelto Bs ' || it.line_total || ' por ' || it.product_name where id = v_pago;
  end if;
  insert into audit_log (user_id, action, entity, entity_id, detail)
  values (p_user, 'quitar_faltante', 'orders', o.code, jsonb_build_object('producto', it.product_name, 'cantidad', it.qty, 'monto', it.line_total, 'devuelto', v_pago is not null));
  return case when v_pago is null then 0 else it.line_total end;
end $f$;

-- Como trabaja cada proveedor y como se vende cada producto
update brands set semanal = true where lower(name) in ('calei', 'caley');
update brands set entrega_directa = true where lower(name) = 'la familia';
update products set sale_mode = 'make_to_order', lead_hours = 48, lead_hours_max = null, production_schedule_id = null, requires_cold_chain = true
where name = 'Cheesecake de Frutos Rojos' and sale_mode = 'scheduled';
update products set sale_mode = 'scheduled', lead_hours = 24, lead_hours_max = null, production_schedule_id = (select min(id) from production_schedules where active)
where name in ('Cuñapé crocante', 'Empanada de maíz') and sale_mode = 'make_to_order' and exists (select 1 from production_schedules where active);
update products set description = replace(description, 'se entrega en 48 horas', 'se entrega en 24 a 48 horas') where name = 'Kéfir de leche';
update settings set value = 'A coordinar por WhatsApp', updated_at = now() where key = 'horario' and value = '24/7';
