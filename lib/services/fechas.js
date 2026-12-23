// Una sola fecha para el cliente, el panel y la lista de preparar.
// Se fija al confirmar el pedido: el dia en que estara listo el producto que mas tarda.
export function fijarFecha(sql, code) {
  return sql`update orders o set delivery_date = greatest(o.delivery_date, (
      select max(coalesce(x.llega, (coalesce(x.ready_until, x.ready_from) at time zone 'America/La_Paz')::date))
      from items_pedido x where x.order_id = o.id and x.falta))
    where o.code = ${code}`;
}

// Lo mismo, pero para un carrito que todavia no es pedido. Null si todo esta disponible
export async function estimarFecha(sql, ids) {
  const [r] = await sql`
    select max(case
        when p.sale_mode = 'scheduled' or b.semanal then c.production_date
        when p.sale_mode in ('make_to_order', 'hybrid') or (p.sale_mode is null and p.por_pedido)
          then ((now() + make_interval(hours => coalesce(p.lead_hours_max, p.lead_hours))) at time zone 'America/La_Paz')::date
      end)::text as fecha
    from variants v join products p on p.id = v.product_id
    left join brands b on b.id = p.brand_id
    left join production_schedules s on s.active and s.id = coalesce(p.production_schedule_id, (select min(id) from production_schedules where active))
    left join lateral proximo_ciclo_produccion(s.production_weekday, s.cutoff_days_before, s.cutoff_time, now()) c on true
    where v.id = any(${ids})`;
  return r?.fecha || null;
}
