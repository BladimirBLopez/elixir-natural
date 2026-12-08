"use server";
import { revalidatePath } from "next/cache";
import { getSql } from "../../../lib/db";
import { exigirAdmin } from "../../../lib/guard";

export async function quitarPresentacionAccion(datos) {
  const yo = await exigirAdmin();
  const id = Number(datos?.id);
  const pid = Number(datos?.productoId);
  if (![id, pid].every((n) => Number.isInteger(n) && n > 0)) return { error: "Datos no validos" };
  let resultado = "eliminada";
  try {
    const sql = getSql();
    let r = await sql`with d as (delete from variants v where v.id = ${id}::int and v.product_id = ${pid}::int and exists (select 1 from variants o where o.product_id = v.product_id and o.id <> v.id and o.active) and not exists (select 1 from batches x where x.variant_id = v.id) and not exists (select 1 from order_items x where x.variant_id = v.id) and not exists (select 1 from purchase_items x where x.variant_id = v.id) and not exists (select 1 from stock_movements x where x.variant_id = v.id) returning v.id, v.label), a as (insert into audit_log (user_id, action, entity, entity_id, detail) select ${yo.id}::int, 'eliminar_presentacion', 'variants', id::text, jsonb_build_object('label', label, 'producto', ${pid}::int) from d) select id from d`;
    if (!r[0]) {
      resultado = "oculta";
      r = await sql`with u as (update variants v set active = false where v.id = ${id}::int and v.product_id = ${pid}::int and exists (select 1 from variants o where o.product_id = v.product_id and o.id <> v.id and o.active) returning v.id, v.label), a as (insert into audit_log (user_id, action, entity, entity_id, detail) select ${yo.id}::int, 'ocultar_presentacion', 'variants', id::text, jsonb_build_object('label', label, 'producto', ${pid}::int) from u) select id from u`;
    }
    if (!r[0]) return { error: "No se puede: debe quedar otra presentación visible" };
  } catch (e) {
    return { error: "PRO-531: no se pudo quitar. Avisa al administrador." };
  }
  for (const ruta of ["/admin", "/admin/productos", "/admin/productos/" + pid, "/", "/tienda"]) revalidatePath(ruta);
  revalidatePath("/producto/[slug]", "page");
  return { ok: true, resultado };
}
