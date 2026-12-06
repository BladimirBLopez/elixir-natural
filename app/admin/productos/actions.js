"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSql } from "../../../lib/db";
import { exigirAdmin } from "../../../lib/guard";

const variante = z.object({
  id: z.number().int().positive(),
  label: z.string().trim().min(1).max(40),
  price: z.number().gt(0).max(1000000),
  cost: z.number().min(0).max(1000000),
  minStock: z.number().int().min(0).max(100000),
  active: z.boolean(),
});
const esquema = z.object({
  id: z.number().int().positive(),
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
  status: z.enum(["draft", "published", "archived"]),
  sortOrder: z.number().int().min(0).max(100000),
  featured: z.boolean(),
  coldChain: z.boolean(),
  porPedido: z.boolean().optional(),
  leadHours: z.number().int().min(1).max(720).optional(),
  variants: z.array(variante).min(1).max(20),
});

export async function guardarProductoAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esquema.safeParse(datos);
  if (!ok.success) return { error: "Revisa nombre, orden, precio (mayor a 0), costo y minimo" };
  const d = ok.data;
  let slug = "";
  try {
    const sql = getSql();
    const p = await sql`select slug from products where id = ${d.id} limit 1`;
    if (!p[0]) return { error: "Producto no encontrado" };
    slug = p[0].slug;
    const propias = await sql`select id from variants where product_id = ${d.id}`;
    const ids = new Set(propias.map((x) => x.id));
    if (d.variants.some((v) => !ids.has(v.id))) return { error: "Una presentacion no pertenece a este producto" };
    const lista = JSON.stringify(d.variants.map((v) => ({ id: v.id, label: v.label, price: v.price, cost: v.cost, min_stock: v.minStock, active: v.active })));
    await sql`with p as (update products set name = ${d.name}, description = ${d.description || null}, status = ${d.status}, sort_order = ${d.sortOrder}, featured = ${d.featured}, requires_cold_chain = ${d.coldChain}, por_pedido = coalesce(${d.porPedido ?? null}::boolean, por_pedido), lead_hours = coalesce(${d.leadHours ?? null}::int, lead_hours) where id = ${d.id} returning id) update variants v set label = x.label, price = x.price, cost = x.cost, min_stock = x.min_stock, active = x.active from jsonb_to_recordset(${lista}::jsonb) as x(id int, label text, price numeric, cost numeric, min_stock int, active boolean) where v.id = x.id and v.product_id = (select id from p)`;
    await sql`insert into audit_log (user_id, action, entity, entity_id, detail) values (${yo.id}, 'editar_producto', 'products', ${String(d.id)}, ${JSON.stringify({ nombre: d.name, estado: d.status, presentaciones: d.variants.length })}::jsonb)`;
  } catch (e) {
    return { error: "PRO-500: no se pudo guardar el producto. Avisa al administrador." };
  }
  revalidatePath("/admin/productos");
  revalidatePath("/admin/productos/" + d.id);
  revalidatePath("/");
  revalidatePath("/tienda");
  revalidatePath("/producto/" + slug);
  return { ok: true };
}
