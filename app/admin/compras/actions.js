"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSql } from "../../../lib/db";
import { exigirAdmin } from "../../../lib/guard";

function codigoAuto() {
  const hoy = new Date(Date.now() - 4 * 3600 * 1000).toISOString().slice(0, 10).replace(/-/g, "");
  const azar = Math.random().toString(36).slice(2, 5).toUpperCase();
  return "T" + hoy + azar;
}

const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const item = z.object({
  variantId: z.number().int().positive(),
  codigo: z.string().trim().max(40).refine((c) => c.length === 0 || c.length >= 2),
  cantidad: z.number().int().min(1).max(100000),
  costo: z.number().min(0).max(1000000),
  vence: fecha.optional().or(z.literal("")),
  elabora: fecha.optional().or(z.literal("")),
});
const esquema = z.object({
  proveedorId: z.number().int().positive().nullable().optional(),
  proveedorNuevo: z.string().trim().max(80).optional().or(z.literal("")),
  telefonoNuevo: z.string().trim().max(30).optional().or(z.literal("")),
  notas: z.string().trim().max(200).optional().or(z.literal("")),
  items: z.array(item).min(1).max(30),
});
const esquemaAnular = z.object({
  id: z.number().int().positive(),
  motivo: z.string().trim().min(3).max(200),
});

function traducir(e, base) {
  const m = String((e && e.message) || "");
  if (m.includes("COMPRA_CON_VENTAS")) return "No se puede anular: ya se vendio parte de esa mercaderia";
  if (m.includes("YA_ANULADA")) return "Esa compra ya estaba anulada";
  if (m.includes("MOTIVO_OBLIGATORIO")) return "Falta el motivo";
  if (m.includes("VARIANTE_INVALIDA")) return "Una presentacion no existe o esta inactiva";
  if (m.includes("ITEM_INVALIDO")) return "Revisa cantidad, costo y codigo de cada item";
  if (m.includes("FECHAS_INVALIDAS")) return "El vencimiento no puede ser anterior a la fecha en que se preparo";
  if (m.includes("duplicate key")) return "Ese código de lote ya existe para esa presentación";
  return base;
}

export async function registrarCompraAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esquema.safeParse(datos);
  if (!ok.success) return { error: "Revisa los items: presentacion, codigo, cantidad y costo" };
  const d = ok.data;
  try {
    const sql = getSql();
    let proveedor = d.proveedorId || null;
    if (d.proveedorNuevo) {
      const s = await sql`insert into suppliers (name, phone) values (${d.proveedorNuevo}, ${d.telefonoNuevo || null}) returning id`;
      proveedor = s[0].id;
      await sql`insert into audit_log (user_id, action, entity, entity_id, detail) values (${yo.id}, 'crear_proveedor', 'suppliers', ${String(proveedor)}, ${JSON.stringify({ nombre: d.proveedorNuevo })}::jsonb)`;
    }
    const items = d.items.map((i) => ({ variant_id: i.variantId, codigo: i.codigo || codigoAuto(), qty: i.cantidad, costo: i.costo, vence: i.vence || "", elabora: i.elabora || "" }));
    await sql`select registrar_compra_v2(${proveedor}::int, ${d.notas || null}::text, ${yo.id}::int, ${JSON.stringify(items)}::jsonb) as r`;
  } catch (e) {
    return { error: traducir(e, "COM-500: no se pudo registrar la compra. Avisa al administrador.") };
  }
  revalidatePath("/admin/compras");
  revalidatePath("/admin/inventario");
  revalidatePath("/admin");
  return { ok: true };
}

export async function anularCompraAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esquemaAnular.safeParse(datos);
  if (!ok.success) return { error: "Escribe el motivo (minimo 3 letras)" };
  const d = ok.data;
  try {
    const sql = getSql();
    await sql`select anular_compra(${d.id}::int, ${d.motivo}::text, ${yo.id}::int) as r`;
  } catch (e) {
    return { error: traducir(e, "COM-501: no se pudo anular la compra. Avisa al administrador.") };
  }
  revalidatePath("/admin/compras");
  revalidatePath("/admin/inventario");
  revalidatePath("/admin");
  return { ok: true };
}
