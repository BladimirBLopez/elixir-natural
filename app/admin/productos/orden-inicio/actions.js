"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSql } from "../../../../lib/db";
import { exigirAdmin } from "../../../../lib/guard";

const esqMover = z.object({ id: z.number().int().positive(), dir: z.enum(["arriba", "abajo"]) });

function refrescar() {
  revalidatePath("/");
  revalidatePath("/tienda");
  revalidatePath("/admin/productos");
  revalidatePath("/admin/productos/secciones");
  revalidatePath("/admin/productos/orden-inicio");
}

function crecientes(vals) {
  const out = [];
  vals.forEach((v, i) => {
    const n = Number(v) || 0;
    out.push(i === 0 ? n : Math.max(n, out[i - 1] + 1));
  });
  return out;
}

export async function moverProductoSeccionAccion(datos) {
  await exigirAdmin();
  const ok = esqMover.safeParse(datos);
  if (!ok.success) return { error: "Datos no validos" };
  const d = ok.data;
  try {
    const sql = getSql();
    const fila = await sql`select category_id from products where id = ${d.id}`;
    if (!fila[0] || !fila[0].category_id) return { error: "Producto sin seccion" };
    const lista = await sql`select id, sort_order from products where category_id = ${fila[0].category_id} and status <> 'archived' order by sort_order, id`;
    const i = lista.findIndex((x) => x.id === d.id);
    const j = d.dir === "arriba" ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= lista.length) return { ok: true };
    const ids = lista.map((x) => x.id);
    [ids[i], ids[j]] = [ids[j], ids[i]];
    const vals = crecientes(lista.map((x) => x.sort_order));
    await sql`update products p set sort_order = v.so from (select unnest(${ids}::int[]) as id, unnest(${vals}::int[]) as so) v where p.id = v.id`;
  } catch (e) {
    return { error: "ORD-530: no se pudo mover. Avisa al administrador." };
  }
  refrescar();
  return { ok: true };
}

export async function moverSeccionAccion(datos) {
  await exigirAdmin();
  const ok = esqMover.safeParse(datos);
  if (!ok.success) return { error: "Datos no validos" };
  const d = ok.data;
  try {
    const sql = getSql();
    const lista = await sql`select id from categories order by sort_order, id`;
    const i = lista.findIndex((x) => x.id === d.id);
    const j = d.dir === "arriba" ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= lista.length) return { ok: true };
    const ids = lista.map((x) => x.id);
    [ids[i], ids[j]] = [ids[j], ids[i]];
    const vals = ids.map((_, k) => k + 1);
    await sql`update categories c set sort_order = v.so from (select unnest(${ids}::int[]) as id, unnest(${vals}::int[]) as so) v where c.id = v.id`;
  } catch (e) {
    return { error: "ORD-531: no se pudo mover. Avisa al administrador." };
  }
  refrescar();
  return { ok: true };
}

const esqAsignar = z.object({ id: z.number().int().positive(), categoria: z.number().int().positive() });

export async function asignarProductoSeccionAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esqAsignar.safeParse(datos);
  if (!ok.success) return { error: "Datos no validos" };
  const d = ok.data;
  try {
    const sql = getSql();
    const c = await sql`select 1 from categories where id = ${d.categoria}::int`;
    if (!c[0]) return { error: "Seccion no encontrada" };
    const r = await sql`update products set category_id = ${d.categoria}::int, sort_order = (select coalesce(max(sort_order), 0) + 1 from products where category_id = ${d.categoria}::int and status <> 'archived') where id = ${d.id}::int returning id`;
    if (!r[0]) return { error: "Producto no encontrado" };
    await sql`insert into audit_log (user_id, action, entity, entity_id, detail) values (${yo.id}, 'mover_producto_seccion', 'products', ${String(d.id)}, ${JSON.stringify({ seccion: d.categoria })}::jsonb)`;
  } catch (e) {
    return { error: "ORD-532: no se pudo mover. Avisa al administrador." };
  }
  refrescar();
  return { ok: true };
}

const esqVisible = z.object({ id: z.number().int().positive(), visible: z.boolean() });

export async function mostrarSeccionAccion(datos) {
  await exigirAdmin();
  const ok = esqVisible.safeParse(datos);
  if (!ok.success) return { error: "Datos no validos" };
  try {
    const sql = getSql();
    await sql`update categories set visible = ${ok.data.visible} where id = ${ok.data.id}::int`;
  } catch (e) {
    return { error: "No se pudo cambiar. Intenta otra vez." };
  }
  refrescar();
  return { ok: true };
}

const ids = z.array(z.number().int().positive()).min(1).max(500);
const mismos = (lista, nuevos) => lista.length === nuevos.length && new Set(nuevos).size === nuevos.length && lista.every((x) => nuevos.includes(x.id));

export async function ordenarSeccionesAccion(datos) {
  await exigirAdmin();
  const ok = z.object({ ids }).safeParse(datos);
  if (!ok.success) return { error: "Datos no validos" };
  try {
    const sql = getSql();
    const lista = await sql`select id from categories`;
    if (!mismos(lista, ok.data.ids)) return { error: "La lista cambió. Recarga la página." };
    const vals = ok.data.ids.map((_, k) => k + 1);
    await sql`update categories c set sort_order = v.so from (select unnest(${ok.data.ids}::int[]) as id, unnest(${vals}::int[]) as so) v where c.id = v.id`;
  } catch (e) {
    return { error: "No se pudo guardar el orden." };
  }
  refrescar();
  return { ok: true };
}

export async function ordenarProductosSeccionAccion(datos) {
  await exigirAdmin();
  const ok = z.object({ categoria: z.number().int().positive(), ids }).safeParse(datos);
  if (!ok.success) return { error: "Datos no validos" };
  try {
    const sql = getSql();
    const lista = await sql`select id, sort_order from products where category_id = ${ok.data.categoria}::int and status <> 'archived' order by sort_order, id`;
    if (!mismos(lista, ok.data.ids)) return { error: "La lista cambió. Recarga la página." };
    const vals = crecientes(lista.map((x) => x.sort_order));
    await sql`update products p set sort_order = v.so from (select unnest(${ok.data.ids}::int[]) as id, unnest(${vals}::int[]) as so) v where p.id = v.id`;
  } catch (e) {
    return { error: "No se pudo guardar el orden." };
  }
  refrescar();
  return { ok: true };
}

const esqQuitar = z.object({ id: z.number().int().positive() });

export async function quitarProductoSeccionAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esqQuitar.safeParse(datos);
  if (!ok.success) return { error: "Datos no validos" };
  const d = ok.data;
  try {
    const sql = getSql();
    const r = await sql`update products set category_id = null, status = 'draft' where id = ${d.id}::int and status <> 'archived' returning id, name`;
    if (!r[0]) return { error: "Producto no encontrado" };
    await sql`insert into audit_log (user_id, action, entity, entity_id, detail) values (${yo.id}, 'quitar_producto_seccion', 'products', ${String(d.id)}, ${JSON.stringify({ nombre: r[0].name, estado: "draft" })}::jsonb)`;
  } catch (e) {
    return { error: "ORD-533: no se pudo quitar. Avisa al administrador." };
  }
  refrescar();
  revalidatePath("/producto/[slug]", "page");
  return { ok: true };
}
