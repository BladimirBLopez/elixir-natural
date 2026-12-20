"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSql } from "../../../../lib/db";
import { exigirAdmin } from "../../../../lib/guard";

const datosMarca = z.object({ id: z.number().int().positive().nullable(), name: z.string().trim().min(2).max(60), origin: z.string().trim().max(160),
  pct: z.number().min(0).max(100), whatsapp: z.string().trim().regex(/^([67][0-9]{7})?$/), semanal: z.boolean(), directa: z.boolean() });
const datosMover = z.object({ ids: z.array(z.number().int().positive()).min(1).max(500), marcaId: z.number().int().positive().nullable() });

function refrescar() {
  ["/admin", "/admin/finanzas", "/admin/productos", "/admin/productos/marcas"].forEach((r) => revalidatePath(r));
}

export async function guardarDatosMarcaAccion(datos) {
  const yo = await exigirAdmin();
  const ok = datosMarca.safeParse(datos);
  if (!ok.success) {
    const c = ok.error.issues[0]?.path[0];
    return { error: c === "whatsapp" ? "El WhatsApp debe tener 8 números y empezar con 6 o 7" : c === "pct" ? "El porcentaje va de 0 a 100" : "Revisa el nombre" };
  }
  const d = ok.data;
  try {
    const sql = getSql();
    const f = d.id
      ? await sql`update brands set name = ${d.name}, origin = ${d.origin || null}, commission_pct = ${d.pct}, whatsapp = ${d.whatsapp || null}, semanal = ${d.semanal}, entrega_directa = ${d.directa} where id = ${d.id} returning id`
      : await sql`insert into brands (name, commission_pct, origin, whatsapp, semanal, entrega_directa) values (${d.name}, ${d.pct}, ${d.origin || null}, ${d.whatsapp || null}, ${d.semanal}, ${d.directa}) returning id`;
    if (!f[0]) return { error: "Ese proveedor no existe" };
    // Lo vendido mientras no habia porcentaje toma el primero que se ponga
    if (d.id && d.pct > 0) {
      await sql`update order_items set commission_pct = ${d.pct} where commission_pct = 0 and variant_id in (select v.id from variants v join products p on p.id = v.product_id where p.brand_id = ${d.id})`;
    }
    await sql`insert into audit_log (user_id, action, entity, entity_id, detail) values (${yo.id}, 'guardar_marca', 'brands', ${String(f[0].id)}, ${JSON.stringify({ nombre: d.name, origen: d.origin, pct: d.pct, semanal: d.semanal, directa: d.directa })}::jsonb)`;
  } catch (e) {
    return { error: e && e.code === "23505" ? "Ya existe una marca con ese nombre" : "MAR-502: no se pudo guardar" };
  }
  refrescar();
  return { ok: true };
}

export async function moverProductosAccion(datos) {
  const yo = await exigirAdmin();
  const ok = datosMover.safeParse(datos);
  if (!ok.success) return { error: "Elige al menos un producto" };
  const d = ok.data;
  try {
    const sql = getSql();
    const f = await sql`update products set brand_id = ${d.marcaId}::int where id in (select jsonb_array_elements_text(${JSON.stringify(d.ids)}::jsonb)::int) returning id`;
    for (const p of f) {
      await sql`insert into audit_log (user_id, action, entity, entity_id, detail) values (${yo.id}, 'asignar_marca', 'products', ${String(p.id)}, ${JSON.stringify({ marcaId: d.marcaId })}::jsonb)`;
    }
  } catch (e) {
    return { error: "MAR-503: no se pudo mover. Revisa la lista." };
  }
  refrescar();
  return { ok: true };
}
