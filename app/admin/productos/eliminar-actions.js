"use server";
import { revalidatePath } from "next/cache";
import { getSql } from "../../../lib/db";
import { exigirAdmin } from "../../../lib/guard";

export async function eliminarProductoAccion(datos) {
  const yo = await exigirAdmin();
  const id = Number(datos?.id);
  if (!Number.isInteger(id) || id < 1) return { error: "Datos no validos" };
  let resultado = "eliminado";
  try {
    const sql = getSql();
    let r = await sql`with d as (delete from products where id = ${id}::int and not exists (select 1 from variants v where v.product_id = ${id}::int and (exists (select 1 from batches x where x.variant_id = v.id) or exists (select 1 from order_items x where x.variant_id = v.id) or exists (select 1 from purchase_items x where x.variant_id = v.id) or exists (select 1 from stock_movements x where x.variant_id = v.id))) returning id, name), a as (insert into audit_log (user_id, action, entity, entity_id, detail) select ${yo.id}::int, 'eliminar_producto', 'products', id::text, jsonb_build_object('nombre', name) from d) select id from d`;
    if (!r[0]) {
      resultado = "archivado";
      r = await sql`with u as (update products set status = 'archived' where id = ${id}::int returning id, name), a as (insert into audit_log (user_id, action, entity, entity_id, detail) select ${yo.id}::int, 'archivar_producto', 'products', id::text, jsonb_build_object('nombre', name) from u) select id from u`;
    }
    if (!r[0]) return { error: "Producto no encontrado" };
  } catch (e) {
    return { error: "PRO-530: no se pudo eliminar. Avisa al administrador." };
  }
  for (const ruta of ["/admin", "/admin/productos", "/", "/tienda"]) revalidatePath(ruta);
  return { ok: true, resultado };
}
