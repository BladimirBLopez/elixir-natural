"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSql } from "../../../lib/db";
import { exigirAdmin } from "../../../lib/guard";
import { fijarFecha } from "../../../lib/services/fechas";

const code = z.string().trim().regex(/^PED-[0-9]{4,}$/);
const esqPago = z.object({
  code,
  metodo: z.enum(["transferencia", "efectivo"]),
  ref: z.string().trim().max(100),
});
const esqReembolso = z.object({ code, motivo: z.string().trim().min(3).max(200) });

function traducir(e, base) {
  const msg = String(e && e.message ? e.message : e);
  if (msg.includes("METODO_INVALIDO")) return "Metodo de pago no valido";
  if (msg.includes("PEDIDO_NO_EXISTE")) return "Pedido no encontrado";
  if (msg.includes("PEDIDO_CANCELADO")) return "El pedido esta cancelado";
  if (msg.includes("YA_PAGADO")) return "Este pedido ya tiene un pago verificado";
  if (msg.includes("MOTIVO_OBLIGATORIO")) return "Falta el motivo";
  if (msg.includes("PAGO_NO_EXISTE")) return "No se encontro el pago";
  if (msg.includes("PAGO_NO_VERIFICADO")) return "Ese pago no esta verificado";
  return base;
}

export async function registrarPagoAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esqPago.safeParse(datos);
  if (!ok.success) return { error: "Datos de pago no validos" };
  const d = ok.data;
  try {
    const sql = getSql();
    await sql`select registrar_pago(${d.code}::text, ${d.metodo}::text, ${d.ref || null}::text, ${yo.id}::int) as r`;
  } catch (e) {
    return { error: traducir(e, "PAG-500: no se pudo registrar el pago. Avisa al administrador.") };
  }
  // El pago puede llegar despues del cierre: las fechas se calculan desde ahora
  try {
    const sql = getSql();
    await sql`update comprobantes set estado = 'aceptado' where estado = 'pendiente' and order_id = (select id from orders where code = ${d.code})`;
    await fijarFecha(sql, d.code);
  } catch (e) { console.error("registrarPago, fechas:", e?.message || e); }
  revalidatePath("/admin/pedidos");
  revalidatePath("/admin/pedidos/" + d.code);
  return { ok: true };
}

export async function confirmarPedidoPagoAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esqPago.safeParse(datos);
  if (!ok.success) return { error: "Datos de pago no validos" };
  const d = ok.data;

  try {
    const sql = getSql();
    await sql.transaction([
      sql`select registrar_pago(${d.code}::text, ${d.metodo}::text, ${d.ref || null}::text, ${yo.id}::int) as r`,
      sql`update orders
          set status = 'confirmado', confirmed_at = coalesce(confirmed_at, now()), updated_at = now()
          where code = ${d.code} and status = 'pendiente'`,
    ]);
    await fijarFecha(sql, d.code);
  } catch (e) {
    return { error: traducir(e, "PAG-502: no se pudo confirmar el pedido y registrar el pago.") };
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/admin/pedidos");
  revalidatePath("/admin/pedidos/" + d.code);
  return { ok: true };
}

export async function reembolsarPagoAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esqReembolso.safeParse(datos);
  if (!ok.success) return { error: "Escribe el motivo (minimo 3 letras)" };
  const d = ok.data;
  try {
    const sql = getSql();
    const f = await sql`select p.id from payments p join orders o on o.id = p.order_id where o.code = ${d.code} and p.status = 'verificado' order by p.id desc limit 1`;
    if (!f[0]) return { error: "Este pedido no tiene un pago verificado" };
    await sql`select reembolsar_pago(${f[0].id}::int, ${d.motivo}::text, ${yo.id}::int) as r`;
  } catch (e) {
    return { error: traducir(e, "PAG-501: no se pudo reembolsar. Avisa al administrador.") };
  }
  revalidatePath("/admin/pedidos");
  revalidatePath("/admin/pedidos/" + d.code);
  return { ok: true };
}

// El dinero no esta en el banco: el cliente lo ve en su pedido y tiene 12 horas para subir el correcto
export async function rechazarComprobanteAccion(datos) {
  const yo = await exigirAdmin();
  const ok = z.object({ code }).safeParse(datos);
  if (!ok.success) return { error: "Datos no validos" };
  const d = ok.data;
  try {
    const sql = getSql();
    const [k] = await sql`
      with k as (
        update comprobantes set estado = 'rechazado' where estado = 'pendiente'
          and order_id = (select id from orders where code = ${d.code} and status = 'pendiente') returning id, order_id
      ), o as (update orders set paga_hasta = now() + interval '12 hours' where id in (select order_id from k) returning id)
      select id from k`;
    if (!k) return { error: "Ese comprobante ya fue revisado. Recarga la página." };
    await sql`insert into audit_log (user_id, action, entity, entity_id) values (${yo.id}, 'rechazar_comprobante', 'orders', ${d.code})`;
  } catch (e) {
    return { error: "No se pudo guardar. Intenta otra vez." };
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
}
