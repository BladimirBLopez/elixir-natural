"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSql } from "../../../lib/db";
import { exigirAdmin } from "../../../lib/guard";

const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const esquema = z.object({
  variantId: z.number().int().positive(),
  codigo: z.string().trim().min(2).max(40),
  cantidad: z.number().int().min(1).max(100000),
  elaboracion: fecha.optional().or(z.literal("")),
  vence: fecha.optional().or(z.literal("")),
  notas: z.string().trim().max(200).optional().or(z.literal("")),
});

export async function crearLoteAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esquema.safeParse(datos);
  if (!ok.success) return { error: "Revisa presentacion, codigo y cantidad" };
  const d = ok.data;
  try {
    const sql = getSql();
    const v = await sql`select id from variants where id = ${d.variantId} and active limit 1`;
    if (!v[0]) return { error: "Presentacion no encontrada" };
    const dup = await sql`select id from batches where variant_id = ${d.variantId} and batch_code = ${d.codigo} limit 1`;
    if (dup[0]) return { error: "Ese codigo de lote ya existe para esta presentacion" };
    const f = await sql`insert into batches (variant_id, batch_code, produced_on, expires_on, qty_initial, qty_available, storage_notes) values (${d.variantId}, ${d.codigo}, ${d.elaboracion || null}, ${d.vence || null}, ${d.cantidad}, ${d.cantidad}, ${d.notas || null}) returning id`;
    const id = f[0].id;
    await sql`insert into stock_movements (variant_id, batch_id, type, qty, reason, ref_type, ref_id, user_id) values (${d.variantId}, ${id}, 'entrada', ${d.cantidad}, ${"Lote nuevo " + d.codigo}, 'batch', ${id}, ${yo.id})`;
    await sql`insert into audit_log (user_id, action, entity, entity_id, detail) values (${yo.id}, 'crear_lote', 'batches', ${String(id)}, ${JSON.stringify({ codigo: d.codigo, cantidad: d.cantidad })}::jsonb)`;
  } catch (e) {
    return { error: "INV-500: no se pudo crear el lote. Avisa al administrador." };
  }
  revalidatePath("/admin/inventario");
  revalidatePath("/admin");
  return { ok: true };
}
