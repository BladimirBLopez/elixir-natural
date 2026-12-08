"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSql } from "../../../lib/db";
import { exigirAdmin } from "../../../lib/guard";

const esquemaMarca = z.object({
  id: z.number().int().positive().optional(),
  nombre: z.string().trim().min(2).max(60),
  pct: z.number().min(0).max(100),
});
const esquemaAsignar = z.object({
  productoId: z.union([z.number(), z.string()]),
  marcaId: z.number().int().positive().nullable(),
});

export async function guardarMarcaAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esquemaMarca.safeParse(datos);
  if (!ok.success) return { error: "Revisa el nombre y el porcentaje (de 0 a 100)" };
  const d = ok.data;
  try {
    const sql = getSql();
    let f;
    if (d.id) {
      f = await sql`update brands set name = ${d.nombre}, commission_pct = ${d.pct} where id = ${d.id} returning id`;
      if (!f[0]) return { error: "Esa marca no existe" };
    } else {
      f = await sql`insert into brands (name, commission_pct) values (${d.nombre}, ${d.pct}) returning id`;
    }
    await sql`insert into audit_log (user_id, action, entity, entity_id, detail) values (${yo.id}, 'guardar_marca', 'brands', ${String(f[0].id)}, ${JSON.stringify({ nombre: d.nombre, pct: d.pct })}::jsonb)`;
  } catch (e) {
    if (e && e.code === "23505") return { error: "Ya existe una marca con ese nombre" };
    return { error: "MAR-500: no se pudo guardar la marca. Avisa al administrador." };
  }
  revalidatePath("/admin/finanzas");
  return { ok: true };
}

export async function asignarProductoAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esquemaAsignar.safeParse(datos);
  if (!ok.success) return { error: "Datos no validos" };
  const d = ok.data;
  try {
    const sql = getSql();
    const f = await sql`update products set brand_id = ${d.marcaId}::int where id = ${d.productoId} returning id`;
    if (!f[0]) return { error: "Ese producto no existe" };
    await sql`insert into audit_log (user_id, action, entity, entity_id, detail) values (${yo.id}, 'asignar_marca', 'products', ${String(d.productoId)}, ${JSON.stringify({ marcaId: d.marcaId })}::jsonb)`;
  } catch (e) {
    return { error: "MAR-501: no se pudo asignar el producto. Avisa al administrador." };
  }
  revalidatePath("/admin/finanzas");
  return { ok: true };
}
