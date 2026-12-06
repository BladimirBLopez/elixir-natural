"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSql } from "../../../lib/db";
import { exigirAdmin } from "../../../lib/guard";

const esquema = z.object({
  id: z.number().int().positive(),
  porPedido: z.boolean(),
  leadHours: z.number().int().min(1).max(720),
});

export async function guardarPorPedidoAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esquema.safeParse(datos);
  if (!ok.success) return { error: "Revisa las horas de preparacion" };
  const d = ok.data;
  let slug = "";
  try {
    const sql = getSql();
    const r = await sql`update products set por_pedido = ${d.porPedido}, lead_hours = ${d.leadHours} where id = ${d.id} returning slug`;
    if (!r[0]) return { error: "Producto no encontrado" };
    slug = r[0].slug;
    await sql`insert into audit_log (user_id, action, entity, entity_id, detail) values (${yo.id}, 'editar_por_pedido', 'products', ${String(d.id)}, ${JSON.stringify({ porPedido: d.porPedido, horas: d.leadHours })}::jsonb)`;
  } catch (e) {
    return { error: "PRO-501: no se pudo guardar. Avisa al administrador." };
  }
  revalidatePath("/admin/productos");
  revalidatePath("/admin/productos/" + d.id);
  revalidatePath("/");
  revalidatePath("/tienda");
  if (slug) revalidatePath("/producto/" + slug);
  return { ok: true };
}
