"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSql } from "../../../lib/db";
import { exigirAdmin } from "../../../lib/guard";

const variante = z.object({
  id: z.number().int().positive().optional(),
  label: z.string().trim().min(1).max(40),
  price: z.number().gt(0).max(1000000),
  cost: z.number().min(0).max(1000000),
  minStock: z.number().int().min(0).max(100000),
  barcode: z.string().trim().max(60).optional().or(z.literal("")),
  active: z.boolean(),
  unitsPerPack: z.number().int().min(1).max(10000).optional(),
});
const esquema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(2).max(80),
  category: z.number().int().positive(),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
  coldChain: z.boolean(),
  brandId: z.number().int().positive().nullable().optional(),
  featured: z.boolean(),
  porPedido: z.boolean().optional(),
  modalidad: z.enum(["stock", "make_to_order", "scheduled"]).optional(),
  leadHours: z.number().int().min(1).max(720).optional(),
  variants: z.array(variante).min(1).max(20),
});

function traducir(e) {
  const msg = String(e && e.message ? e.message : e);
  if (msg.includes("CODIGO_REPETIDO")) return "Ese codigo de barras ya lo usa otro producto";
  if (msg.includes("CATEGORIA_NO_EXISTE")) return "La seccion no existe";
  if (msg.includes("PRODUCTO_NO_EXISTE")) return "Producto no encontrado";
  if (msg.includes("FORMATO_AJENO")) return "Una presentacion no pertenece a este producto";
  if (msg.includes("DATOS_PRODUCTO")) return "Revisa el nombre y las presentaciones";
  return "PRO-530: no se pudo guardar el producto. Avisa al administrador.";
}

export async function guardarProductoCompletoAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esquema.safeParse(datos);
  if (!ok.success) return { error: "Revisa el nombre, la seccion y que cada precio sea mayor a 0" };
  const d = ok.data;
  if (d.modalidad === "scheduled" && d.variants.some((v) => !v.unitsPerPack)) return { error: "Indica cuantas unidades trae cada paquete" };
  const codigos = d.variants.map((v) => (v.barcode || "").trim()).filter((c) => c);
  if (new Set(codigos).size !== codigos.length) return { error: "Hay un codigo de barras repetido en este producto" };
  let id = d.id || null;
  let slug = "";
  try {
    const sql = getSql();
    if (d.modalidad === "scheduled") {
      const calendario = await sql`
        select id from production_schedules
        where code = 'panaderia-semanal'
        limit 1
      `;
      if (!calendario[0]) {
        return { error: "No existe el calendario de produccion." };
      }
    }
    if (!id) {
      if (codigos.length > 0) {
        const rep = await sql`select sku from variants where sku in (select jsonb_array_elements_text(${JSON.stringify(codigos)}::jsonb)) limit 1`;
        if (rep[0]) return { error: "El codigo de barras " + rep[0].sku + " ya existe en otro producto" };
      }
      const nuevos = d.variants.map((v) => ({ label: v.label, price: v.price, cost: v.cost, min_stock: v.minStock }));
      const r = await sql`select crear_producto(${d.name}::text, ${d.category}::int, ${d.description || null}::text, ${d.coldChain}::boolean, ${JSON.stringify(nuevos)}::jsonb, ${yo.id}::int) as r`;
      id = r[0].r.id;
      const vids = await sql`select id from variants where product_id = ${id} order by id`;
      const lista = d.variants.map((v, i) => ({ id: vids[i].id, label: v.label, price: v.price, cost: v.cost, min_stock: v.minStock, active: v.active, barcode: v.barcode || "" }));
      await sql`select guardar_producto(${id}::int, ${d.name}::text, ${d.category}::int, ${d.description || null}::text, ${d.coldChain}::boolean, ${d.featured}::boolean, ${JSON.stringify(lista)}::jsonb, ${yo.id}::int) as r`;
    } else {
      const lista = d.variants.map((v) => ({ id: v.id || null, label: v.label, price: v.price, cost: v.cost, min_stock: v.minStock, active: v.active, barcode: v.barcode || "" }));
      await sql`select guardar_producto(${id}::int, ${d.name}::text, ${d.category}::int, ${d.description || null}::text, ${d.coldChain}::boolean, ${d.featured}::boolean, ${JSON.stringify(lista)}::jsonb, ${yo.id}::int) as r`;
    }
    if (d.brandId !== undefined) {
      const cambio = await sql`update products set brand_id = ${d.brandId}::int where id = ${id} and brand_id is distinct from ${d.brandId}::int returning id`;
      if (cambio[0]) await sql`insert into audit_log (user_id, action, entity, entity_id, detail) values (${yo.id}, 'asignar_marca', 'products', ${String(id)}, ${JSON.stringify({ marcaId: d.brandId })}::jsonb)`;
    }
    if (d.modalidad) {
      await sql`
        update products set
          sale_mode = ${d.modalidad}::text,
          por_pedido = (${d.modalidad}::text <> 'stock'),
          lead_hours = coalesce(${d.leadHours ?? null}::int, lead_hours),
          production_schedule_id = case
            when ${d.modalidad}::text = 'scheduled'
            then coalesce(
              production_schedule_id,
              (select id from production_schedules
               where code = 'panaderia-semanal'
               limit 1)
            )
            else null
          end
        where id = ${id}
      `;
    } else if (d.porPedido !== undefined) {
      await sql`
        update products set
          por_pedido = ${d.porPedido},
          lead_hours = coalesce(${d.leadHours ?? null}::int, lead_hours)
        where id = ${id}
      `;
    }
    for (const v of d.variants) {
      if (v.unitsPerPack !== undefined) {
        const pack = v.unitsPerPack || null;
        if (v.id) {
          await sql`update variants set units_per_pack = ${pack}::int where id = ${v.id}::int and product_id = ${id}::int`;
        } else {
          await sql`update variants set units_per_pack = ${pack}::int where product_id = ${id}::int and label = ${v.label}::text and units_per_pack is distinct from ${pack}::int`;
        }
      }
    }
    const f = await sql`select slug from products where id = ${id} limit 1`;
    slug = f[0] ? f[0].slug : "";
  } catch (e) {
    return { error: traducir(e), id };
  }
  revalidatePath("/admin/productos");
  revalidatePath("/admin/productos/" + id);
  revalidatePath("/");
  revalidatePath("/tienda");
  if (slug) revalidatePath("/producto/" + slug);
  return { ok: true, id };
}
