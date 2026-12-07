"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSql } from "../../../../lib/db";
import { exigirAdmin } from "../../../../lib/guard";

const esqNombre = z.string().trim().min(2).max(40);
const esqCrear = z.object({ name: esqNombre });
const esqRenombrar = z.object({ id: z.number().int().positive(), name: esqNombre });
const esqEliminar = z.object({ id: z.number().int().positive() });

function hacerSlug(t) {
  const s = t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return s || "seccion";
}

function refrescar() {
  revalidatePath("/admin/productos");
  revalidatePath("/admin/productos/secciones");
  revalidatePath("/");
  revalidatePath("/tienda");
}

export async function crearSeccionAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esqCrear.safeParse(datos);
  if (!ok.success) return { error: "Escribe un nombre (minimo 2 letras)" };
  const name = ok.data.name;
  try {
    const sql = getSql();
    const dup = await sql`select 1 from categories where lower(name) = lower(${name}) limit 1`;
    if (dup[0]) return { error: "Ya existe una seccion con ese nombre" };
    const base = hacerSlug(name);
    let slug = base;
    for (let n = 2; n < 50; n++) {
      const ex = await sql`select 1 from categories where slug = ${slug} limit 1`;
      if (!ex[0]) break;
      slug = base + "-" + n;
    }
    const r = await sql`insert into categories (name, slug) values (${name}, ${slug}) returning id`;
    await sql`insert into audit_log (user_id, action, entity, entity_id, detail) values (${yo.id}, 'crear_seccion', 'categories', ${String(r[0].id)}, ${JSON.stringify({ nombre: name, slug })}::jsonb)`;
  } catch (e) {
    return { error: "SEC-500: no se pudo crear. Avisa al administrador." };
  }
  refrescar();
  return { ok: true };
}

export async function renombrarSeccionAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esqRenombrar.safeParse(datos);
  if (!ok.success) return { error: "Escribe un nombre (minimo 2 letras)" };
  const d = ok.data;
  try {
    const sql = getSql();
    const dup = await sql`select 1 from categories where lower(name) = lower(${d.name}) and id <> ${d.id} limit 1`;
    if (dup[0]) return { error: "Ya existe una seccion con ese nombre" };
    const r = await sql`update categories set name = ${d.name} where id = ${d.id} returning id`;
    if (!r[0]) return { error: "Seccion no encontrada" };
    await sql`insert into audit_log (user_id, action, entity, entity_id, detail) values (${yo.id}, 'renombrar_seccion', 'categories', ${String(d.id)}, ${JSON.stringify({ nombre: d.name })}::jsonb)`;
  } catch (e) {
    return { error: "SEC-501: no se pudo renombrar. Avisa al administrador." };
  }
  refrescar();
  return { ok: true };
}

export async function eliminarSeccionAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esqEliminar.safeParse(datos);
  if (!ok.success) return { error: "Datos no válidos" };
  const d = ok.data;
  const conProductos = "Esta sección tiene productos. Muévelos a otra sección primero.";
  try {
    const sql = getSql();
    const s = await sql`select c.name, (select count(*)::int from products p where p.category_id = c.id) as productos, (select count(*)::int from categories) as total from categories c where c.id = ${d.id} limit 1`;
    if (!s[0]) return { error: "Sección no encontrada" };
    if (s[0].total <= 1) return { error: "Debe quedar al menos una sección" };
    if (s[0].productos > 0) return { error: conProductos };
    const r = await sql`delete from categories where id = ${d.id} and not exists (select 1 from products p where p.category_id = ${d.id}) returning id`;
    if (!r[0]) return { error: conProductos };
    await sql`insert into audit_log (user_id, action, entity, entity_id, detail) values (${yo.id}, 'eliminar_seccion', 'categories', ${String(d.id)}, ${JSON.stringify({ nombre: s[0].name })}::jsonb)`;
  } catch (e) {
    return { error: "SEC-502: no se pudo eliminar. Avisa al administrador." };
  }
  refrescar();
  return { ok: true };
}
