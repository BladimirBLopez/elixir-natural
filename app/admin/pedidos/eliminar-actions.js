"use server";
import { revalidatePath } from "next/cache";
import { getSql } from "../../../lib/db";
import { exigirAdmin } from "../../../lib/guard";

// Borra cualquier pedido con su cobro y sus comprobantes, y deja una nota en el registro.
// Lo apartado siempre vuelve al stock. Lo ya entregado vuelve solo si "devolver" es true.
export async function eliminarPedidoAccion(datos) {
  const yo = await exigirAdmin();
  const code = String(datos?.code || "");
  if (!/^PED-[0-9]{4,}$/.test(code)) return { error: "Datos no válidos" };
  const conDinero = datos?.conDinero === true, devolver = datos?.devolver === true;
  try {
    const [borrado] = await getSql()`
      with o as (
        select * from orders where code = ${code}
          and (${conDinero}::boolean or not exists (select 1 from payments p where p.order_id = orders.id and p.status in ('verificado', 'reembolsado')))
        for update
      ), stock as (
        select i.variant_id, i.batch_id, (o.status = 'entregado' or i.entregado_at is not null) as salio, sum(i.qty)::int as qty
        from order_items i join o on o.id = i.order_id
        where i.batch_id is not null and o.status <> 'cancelado'
          and (${devolver}::boolean or not (o.status = 'entregado' or i.entregado_at is not null))
        group by 1, 2, 3
      ), lotes as (
        update batches b set qty_available = b.qty_available + s.qty,
          status = case when b.status = 'blocked' then 'blocked'
            when b.status = 'expired' or b.expires_on < (now() at time zone 'America/La_Paz')::date then 'expired'
            when b.status = 'depleted' then 'active' else b.status end
        from (select batch_id, sum(qty)::int as qty from stock group by 1) s where b.id = s.batch_id
      ), movimientos as (
        insert into stock_movements (variant_id, batch_id, type, qty, reason, ref_type, ref_id, user_id)
        select s.variant_id, s.batch_id, case when s.salio then 'entrada' else 'liberacion' end, s.qty, 'Eliminado ' || o.code, 'order', o.id, ${yo.id}::int
        from stock s cross join o
      ), nota as (
        insert into audit_log (user_id, action, entity, entity_id, detail)
        select ${yo.id}::int, 'eliminar_pedido', 'orders', o.code, jsonb_build_object(
          'total', o.total, 'fecha', o.created_at, 'estado', o.status, 'stock_devuelto', (select coalesce(sum(qty), 0) from stock),
          'pagos', (select jsonb_agg(jsonb_build_object('monto', p.amount, 'estado', p.status, 'metodo', p.method)) from payments p where p.order_id = o.id),
          'productos', (select jsonb_agg(i.qty || ' x ' || i.product_name) from order_items i where i.order_id = o.id))
        from o
      ), k as (delete from comprobantes where order_id in (select id from o)),
      p as (delete from payments where order_id in (select id from o)),
      i as (delete from order_items where order_id in (select id from o))
      delete from orders where id in (select id from o) returning code`;
    if (!borrado) return { error: "El pedido cambió o ya no existe. Recarga la página." };
  } catch (e) {
    console.error("eliminarPedido PED-540:", e?.message || e);
    return { error: "PED-540: no se pudo eliminar. Avisa al administrador." };
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
}
