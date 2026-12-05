"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSql } from "../../../lib/db";
import { exigirAdmin } from "../../../lib/guard";

const esquema = z.object({
  categoria: z.string().trim().min(2).max(60),
  descripcion: z.string().trim().max(200).optional().or(z.literal("")),
  monto: z.number().gt(0).max(10000000),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
});
const esquemaAnular = z.object({
  id: z.number().int().positive(),
  motivo: z.string().trim().min(3).max(200),
});

export async function registrarGastoAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esquema.safeParse(datos);
  if (!ok.success) return { error: "Revisa categoria y monto (mayor a 0)" };
  const d = ok.data;
  try {
    const sql = getSql();
    const f = await sql`insert into expenses (category, description, amount, spent_on, user_id) values (${d.categoria}, ${d.descripcion || null}, ${d.monto}, coalesce(${d.fecha || null}::date, current_date), ${yo.id}) returning id`;
    await sql`insert into audit_log (user_id, action, entity, entity_id, detail) values (${yo.id}, 'registrar_gasto', 'expenses', ${String(f[0].id)}, ${JSON.stringify({ categoria: d.categoria, monto: d.monto })}::jsonb)`;
  } catch (e) {
    return { error: "FIN-500: no se pudo registrar el gasto. Avisa al administrador." };
  }
  revalidatePath("/admin/finanzas");
  return { ok: true };
}

export async function anularGastoAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esquemaAnular.safeParse(datos);
  if (!ok.success) return { error: "Escribe el motivo (minimo 3 letras)" };
  const d = ok.data;
  try {
    const sql = getSql();
    const f = await sql`update expenses set voided_at = now(), void_reason = ${d.motivo} where id = ${d.id} and voided_at is null returning id`;
    if (!f[0]) return { error: "Ese gasto no existe o ya estaba anulado" };
    await sql`insert into audit_log (user_id, action, entity, entity_id, detail) values (${yo.id}, 'anular_gasto', 'expenses', ${String(d.id)}, ${JSON.stringify({ motivo: d.motivo })}::jsonb)`;
  } catch (e) {
    return { error: "FIN-501: no se pudo anular el gasto. Avisa al administrador." };
  }
  revalidatePath("/admin/finanzas");
  return { ok: true };
}
