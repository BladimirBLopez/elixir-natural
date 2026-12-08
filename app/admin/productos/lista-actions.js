"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSql } from "../../../lib/db";
import { exigirAdmin } from "../../../lib/guard";

const esqVisible = z.object({ id: z.number().int().positive(), visible: z.boolean() });
const esqMover = z.object({ id: z.number().int().positive(), dir: z.enum(["arriba", "abajo"]) });

function refrescar() {
  revalidatePath("/admin/productos");
  revalidatePath("/");
  revalidatePath("/tienda");
}

export async function visibleProductoAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esqVisible.safeParse(datos);
  if (!ok.success) return { error: "Datos no validos" };
  const d = ok.data;
  try {
    const sql = getSql();
    const estado = d.visible ? "published" : "draft";
    const r = await sql`update products set status = ${estado} where id = ${d.id} returning id`;
    if (!r[0]) return { error: "Producto no encontrado" };
    await sql`insert into audit_log (user_id, action, entity, entity_id, detail) values (${yo.id}, 'visibilidad_producto', 'products', ${String(d.id)}, ${JSON.stringify({ estado })}::jsonb)`;
  } catch (e) {
    return { error: "PRO-520: no se pudo cambiar. Avisa al administrador." };
  }
  refrescar();
  return { ok: true };
}

export async function moverProductoAccion(datos) {
  await exigirAdmin();
  const ok = esqMover.safeParse(datos);
  if (!ok.success) return { error: "Datos no validos" };
  const d = ok.data;
  const delta = d.dir === "arriba" ? -1 : 1;
  try {
    const sql = getSql();
    await sql`with t as (select a.id as id_a, a.rn as rn_a, b.id as id_b, b.rn as rn_b from (select id, row_number() over (order by sort_order, id) as rn from products where status <> 'archived') a join (select id, row_number() over (order by sort_order, id) as rn from products where status <> 'archived') b on b.rn = a.rn + ${delta}::int where a.id = ${d.id}) update products p set sort_order = (case when p.id = (select id_a from t) then (select rn_b from t) when p.id = (select id_b from t) then (select rn_a from t) else o2.rn end) * 10 from (select id, row_number() over (order by sort_order, id) as rn from products where status <> 'archived') o2 where o2.id = p.id and exists (select 1 from t)`;
  } catch (e) {
    return { error: "PRO-521: no se pudo mover. Avisa al administrador." };
  }
  refrescar();
  return { ok: true };
}

const esqDestacar = z.object({ id: z.number().int().positive(), destacado: z.boolean() });

export async function destacarProductoAccion(datos) {
  await exigirAdmin();
  const ok = esqDestacar.safeParse(datos);
  if (!ok.success) return { error: "Datos no validos" };
  const d = ok.data;
  try {
    const sql = getSql();
    const r = await sql`update products set featured = ${d.destacado} where id = ${d.id} returning id`;
    if (!r[0]) return { error: "Producto no encontrado" };
  } catch (e) {
    return { error: "PRO-522: no se pudo cambiar. Avisa al administrador." };
  }
  refrescar();
  return { ok: true };
}
