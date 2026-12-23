"use server";
import { revalidatePath } from "next/cache";
import { getSql } from "../../../lib/db";
import { exigirAdmin } from "../../../lib/guard";

// Borra un pedido sin cobrar. Si estaba pendiente, primero lo anula para que el stock vuelva.
// Un pedido con dinero (cobrado o devuelto) nunca se borra: es parte de las cuentas.
export async function eliminarPedidoAccion(datos) {
  const yo = await exigirAdmin();
  const code = String(datos?.code || "");
  if (!/^PED-[0-9]{4,}$/.test(code)) return { error: "Datos no válidos" };
  let borrado;
  try {
    const sql = getSql();
    const r = await sql.transaction([
      sql`select cancelar_pedido(o.code, 'Eliminado de la lista', ${yo.id}::int) from orders o
        where o.code = ${code} and o.status = 'pendiente'
          and not exists (select 1 from payments p where p.order_id = o.id and p.status in ('verificado', 'reembolsado'))
          and not exists (select 1 from comprobantes k where k.order_id = o.id and k.estado = 'pendiente')`,
      sql`with o as (
          select id, code, total, created_at from orders where code = ${code} and status = 'cancelado'
            and not exists (select 1 from payments p where p.order_id = orders.id and p.status in ('verificado', 'reembolsado'))
          for update
        ), a as (
          insert into audit_log (user_id, action, entity, entity_id, detail)
          select ${yo.id}::int, 'eliminar_pedido', 'orders', o.code, jsonb_build_object('total', o.total, 'fecha', o.created_at,
            'productos', (select jsonb_agg(i.qty || ' x ' || i.product_name) from order_items i where i.order_id = o.id)) from o
        ), k as (delete from comprobantes where order_id in (select id from o)),
        p as (delete from payments where order_id in (select id from o)),
        i as (delete from order_items where order_id in (select id from o))
        delete from orders where id in (select id from o) returning code`,
    ]);
    borrado = r[1][0];
  } catch (e) {
    console.error("eliminarPedido PED-540:", e?.message || e);
    return { error: "PED-540: no se pudo eliminar. Avisa al administrador." };
  }
  revalidatePath("/admin", "layout");
  if (!borrado) return { error: "Este pedido no se puede eliminar. Ábrelo y revisa su pago o su estado." };
  return { ok: true };
}
