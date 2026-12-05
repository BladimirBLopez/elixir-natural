"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSql } from "../../../lib/db";
import { exigirAdmin } from "../../../lib/guard";

const variante = z.object({
  label: z.string().trim().min(1).max(40),
  price: z.number().gt(0).max(1000000),
  cost: z.number().min(0).max(1000000),
  min_stock: z.number().int().min(0).max(100000),
});
const esquema = z.object({
  name: z.string().trim().min(2).max(80),
  category: z.number().int().positive(),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
  coldChain: z.boolean(),
  variants: z.array(variante).min(1).max(20),
});

export async function crearProductoAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esquema.safeParse(datos);
  if (!ok.success) return { error: "Revisa nombre, categoria y precio (mayor a 0) de cada presentacion" };
  const d = ok.data;
  let id = null;
  try {
    const sql = getSql();
    const r = await sql`select crear_producto(${d.name}::text, ${d.category}::int, ${d.description || null}::text, ${d.coldChain}::boolean, ${JSON.stringify(d.variants)}::jsonb, ${yo.id}::int) as r`;
    id = r[0].r.id;
  } catch (e) {
    const msg = String(e && e.message ? e.message : e);
    if (msg.includes("CATEGORIA_NO_EXISTE")) return { error: "La categoria no existe" };
    if (msg.includes("DATOS_PRODUCTO")) return { error: "Revisa el nombre y las presentaciones" };
    return { error: "PRO-510: no se pudo crear el producto. Avisa al administrador." };
  }
  revalidatePath("/admin/productos");
  return { ok: true, id };
}
