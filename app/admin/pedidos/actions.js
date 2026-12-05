"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSql } from "../../../lib/db";
import { usuarioActual, exigirAdmin } from "../../../lib/guard";

const SIGUIENTE = { pendiente: "preparando", confirmado: "preparando", preparando: "entregado", enviado: "entregado" };
const esqCode = z.object({ code: z.string().trim().regex(/^PED-[0-9]{4,}$/) });
const esqCancelar = z.object({ code: z.string().trim().regex(/^PED-[0-9]{4,}$/), motivo: z.string().trim().min(3).max(200) });

export async function cambiarEstadoAccion(datos) {
  const yo = await usuarioActual();
  const ok = esqCode.safeParse(datos);
  if (!ok.success) return { error: "Datos no validos" };
  const code = ok.data.code;
  try {
    const sql = getSql();
    const f = await sql`select id, status from orders where code = ${code} limit 1`;
    if (!f[0]) return { error: "Pedido no encontrado" };
    const nuevo = SIGUIENTE[f[0].status];
    if (!nuevo) return { error: "Este pedido ya no puede avanzar" };
    if (nuevo === "entregado") {
      const pg = await sql`select 1 from payments where order_id = ${f[0].id} and status = 'verificado' limit 1`;
      if (!pg[0]) return { error: "Para marcar entregado, primero registra el pago verificado" };
    }
    const r = await sql`update orders set status = ${nuevo}, updated_at = now() where code = ${code} and status = ${f[0].status} returning id`;
    if (!r[0]) return { error: "El pedido cambio mientras lo mirabas. Recarga." };
    await sql`insert into audit_log (user_id, action, entity, entity_id, detail) values (${yo.id}, 'estado_pedido', 'orders', ${code}, ${JSON.stringify({ de: f[0].status, a: nuevo })}::jsonb)`;
  } catch (e) {
    return { error: "PED-510: no se pudo cambiar el estado. Avisa al administrador." };
  }
  revalidatePath("/admin/pedidos");
  revalidatePath("/admin/pedidos/" + code);
  return { ok: true };
}

export async function cancelarPedidoAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esqCancelar.safeParse(datos);
  if (!ok.success) return { error: "Escribe el motivo (minimo 3 letras)" };
  const { code, motivo } = ok.data;
  try {
    const sql = getSql();
    const pg = await sql`select 1 from payments p join orders o on o.id = p.order_id where o.code = ${code} and p.status = 'verificado' limit 1`;
    if (pg[0]) return { error: "Este pedido ya esta cobrado. Primero reembolsa el pago y despues anulalo." };
    await sql`select cancelar_pedido(${code}::text, ${motivo}::text, ${yo.id}::int) as r`;
  } catch (e) {
    const msg = String(e && e.message ? e.message : e);
    if (msg.includes("ESTADO_NO_CANCELABLE")) return { error: "Este pedido ya no se puede anular por su estado" };
    if (msg.includes("FALTA_MOTIVO")) return { error: "Falta el motivo" };
    if (msg.includes("PEDIDO_NO_EXISTE")) return { error: "Pedido no encontrado" };
    return { error: "PED-511: no se pudo anular. Avisa al administrador." };
  }
  revalidatePath("/admin/pedidos");
  revalidatePath("/admin/pedidos/" + code);
  return { ok: true };
}
