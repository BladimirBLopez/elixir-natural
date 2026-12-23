// Borra pedidos anulados que nunca tuvieron dinero y deja una nota en el registro.
// "filtro" es un trozo de SQL que dice cuales. Lo cobrado o devuelto no se borra nunca.
export function borrarAnulados(sql, filtro, usuario = null) {
  return sql`with o as (
      select id, code, total, created_at from orders where status = 'cancelado' and ${filtro}
        and not exists (select 1 from payments p where p.order_id = orders.id and p.status in ('verificado', 'reembolsado'))
      for update
    ), a as (
      insert into audit_log (user_id, action, entity, entity_id, detail)
      select ${usuario}::int, 'eliminar_pedido', 'orders', o.code, jsonb_build_object('total', o.total, 'fecha', o.created_at,
        'productos', (select jsonb_agg(i.qty || ' x ' || i.product_name) from order_items i where i.order_id = o.id)) from o
    ), k as (delete from comprobantes where order_id in (select id from o)),
    p as (delete from payments where order_id in (select id from o)),
    i as (delete from order_items where order_id in (select id from o))
    delete from orders where id in (select id from o) returning code`;
}
