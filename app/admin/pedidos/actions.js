"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSql } from "../../../lib/db";
import { usuarioActual, exigirAdmin } from "../../../lib/guard";
import { fijarFecha } from "../../../lib/services/fechas";

const esqCode = z.object({
  code: z.string().trim().regex(/^PED-[0-9]{4,}$/),
  estado: z.enum([
    "pendiente", "confirmado",
    "preparando", "enviado"
  ])
});
const esqCancelar = z.object({ code: z.string().trim().regex(/^PED-[0-9]{4,}$/), motivo: z.string().trim().min(3).max(200) });

export async function cambiarEstadoAccion(datos) {
  const yo = await usuarioActual();
  const ok = esqCode.safeParse(datos);

  if (!ok.success) {
    return { error: "Datos no validos" };
  }

  const d = ok.data;

  try {
    const sql = getSql();

    await sql`
      select public.avanzar_estado_pedido(
        ${d.code}::text,
        ${d.estado}::text,
        ${yo.id}::integer
      )
    `;

  } catch (e) {
    const msg = String(e?.message || e);

    const mensajes = {
      PEDIDO_NO_EXISTE:
        "Pedido no encontrado.",
      PEDIDO_MODIFICADO:
        "El pedido fue modificado. Recarga la pagina.",
      ESTADO_NO_PERMITIDO:
        "Este pedido no puede avanzar.",
      FALTA_PAGO:
        "Primero registra el pago verificado.",
      PRODUCCION_INCOMPLETA:
        "Todavia hay productos pendientes de elaborar.",
      LOTES_NO_ENTREGABLES:
        "El pedido contiene lotes bloqueados, vencidos o inconsistentes. Revisa el inventario.",
      RESERVA_INCONSISTENTE:
        "Las reservas del pedido no coinciden con sus cantidades. Revisa el inventario antes de entregar.",
      USUARIO_INVALIDO:
        "No tienes permiso para realizar esta operacion."
    };

    for (const clave of Object.keys(mensajes)) {
      if (msg.includes(clave)) {
        return { error: mensajes[clave] };
      }
    }

    return {
      error: "PED-510: no se pudo cambiar el estado."
    };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/pedidos");
  revalidatePath("/admin/pedidos/" + d.code);

  return { ok: true };
}

const esqEnviar = z.object({ code: z.string().trim().regex(/^PED-[0-9]{4,}$/) });

export async function marcarEnviadoAccion(datos) {
  const yo = await usuarioActual();
  const ok = esqEnviar.safeParse(datos);
  if (!ok.success) return { error: "Datos no validos" };
  const { code } = ok.data;
  try {
    const sql = getSql();
    await sql`select public.marcar_enviado_pedido(${code}::text, ${yo.id}::integer)`;
  } catch (e) {
    const msg = String(e?.message || e);
    const mensajes = {
      PEDIDO_NO_EXISTE: "Pedido no encontrado.",
      ESTADO_NO_PERMITIDO: "Este pedido no puede marcarse como enviado.",
      SOLO_ENTREGA: "Solo los pedidos con entrega a domicilio se marcan como enviados.",
      FALTA_PAGO: "Primero registra el pago verificado.",
      PRODUCCION_INCOMPLETA: "Todavia hay productos pendientes de elaborar.",
      USUARIO_INVALIDO: "No tienes permiso para realizar esta operacion."
    };
    for (const clave of Object.keys(mensajes)) {
      if (msg.includes(clave)) return { error: mensajes[clave] };
    }
    return { error: "PED-512: no se pudo marcar como enviado." };
  }
  revalidatePath("/admin");
  revalidatePath("/admin/pedidos");
  revalidatePath("/admin/pedidos/" + code);
  return { ok: true };
}

// Anula. Si ya estaba pagado, primero registra la devolucion
export async function cancelarPedidoAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esqCancelar.safeParse(datos);
  if (!ok.success) return { error: "Escribe el motivo (minimo 3 letras)" };
  const { code, motivo } = ok.data;
  try {
    const sql = getSql();
    const [o] = await sql`select (select p.id from payments p where p.order_id = o.id and p.status = 'verificado' order by p.id desc limit 1) as pago, exists (select 1 from order_items i where i.order_id = o.id and i.entregado_at is not null) as parte from orders o where o.code = ${code}`;
    if (o?.parte) return { error: "Ya entregaste una parte. Quita solo el producto que falta." };
    await sql.transaction([
      ...(o?.pago ? [sql`select reembolsar_pago(${o.pago}::int, ${motivo}::text, ${yo.id}::int)`] : []),
      sql`select cancelar_pedido(${code}::text, ${motivo}::text, ${yo.id}::int) as r`,
    ]);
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

const esqItems = z.array(z.string().regex(/^[1-9][0-9]{0,17}$/)).min(1).max(300);

function refrescar(codes = []) {
  revalidatePath("/admin", "layout");
  for (const c of codes) revalidatePath("/admin/pedidos/" + c);
}

const traducir = (e, base) => {
  const msg = String(e?.message || e);
  const m = {
    FALTA_PAGO: "Primero registra el pago.",
    PRODUCCION_INCOMPLETA: "Todavía falta un producto de este pedido.",
    PRODUCCION_NO_PERMITIDA: "Este pedido todavía no está pagado ni confirmado.",
    LOTES_NO_ENTREGABLES: "El pedido tiene productos vencidos o bloqueados. Revisa el inventario.",
    RESERVA_INCONSISTENTE: "El stock apartado no coincide con el pedido. Revisa el inventario.",
    ES_EL_UNICO: "Es el único producto. Usa «Devolver y anular».",
    NO_SE_PUEDE_QUITAR: "Ese producto ya está listo o sale del stock. No se puede quitar.",
    ESTADO_NO_PERMITIDO: "El estado del pedido no permite este cambio.",
    ESTADO_NO_CANCELABLE: "Este pedido ya salió. No se puede anular.",
  };
  return m[Object.keys(m).find((k) => msg.includes(k))] || base;
};

// Pedido para pagar al recoger: se acepta antes de prepararlo
export async function confirmarPedidoAccion(datos) {
  const yo = await usuarioActual();
  const ok = esqEnviar.safeParse(datos);
  if (!ok.success) return { error: "Datos no validos" };
  const { code } = ok.data;
  const sql = getSql();
  const [o] = await sql`update orders set status = 'confirmado', updated_at = now() where code = ${code} and status = 'pendiente' and pago_al_recoger returning code`;
  if (!o) return { error: "Este pedido ya cambió. Recarga la página." };
  await fijarFecha(sql, code);
  await sql`insert into audit_log (user_id, action, entity, entity_id) values (${yo.id}, 'confirmar_pedido', 'orders', ${code})`;
  refrescar([code]);
  return { ok: true };
}

// Ya esta listo o ya llego: sirve para un producto o para toda la lista de un proveedor
export async function marcarListoAccion(datos) {
  const yo = await usuarioActual();
  const ok = esqItems.safeParse(datos?.ids);
  if (!ok.success) return { error: "Datos no validos" };
  const sql = getSql();
  const filas = await sql`select id::text as id, code, se_elabora, qty, qty_produced from items_pedido where id = any(${ok.data}::bigint[]) and falta`;
  if (!filas.length) return { error: "Ya estaba marcado. Recarga la página." };
  try {
    await sql.transaction(filas.map((i) => i.se_elabora
      ? sql`select registrar_produccion(${i.code}::text, ${i.id}::bigint, ${i.qty_produced}::int, ${i.qty}::int, ${yo.id}::int)`
      : sql`update order_items set llego_at = now() where id = ${i.id}::bigint`));
  } catch (e) {
    return { error: traducir(e, "No se pudo marcar. Recarga la página e intenta otra vez.") };
  }
  const codes = [...new Set(filas.map((i) => i.code))];
  refrescar(codes);
  return { ok: true, n: codes.length };
}

// Se envio la lista al proveedor
export async function marcarPedidoAccion(datos) {
  await usuarioActual();
  const ok = esqItems.safeParse(datos?.ids);
  if (!ok.success) return { error: "Datos no validos" };
  await getSql()`update order_items set pedido_at = now() where id = any(${ok.data}::bigint[]) and pedido_at is null`;
  refrescar();
  return { ok: true };
}

// Entrega una parte. Cuando no queda ninguna, el pedido termina solo.
// "cobrar" registra el efectivo de quien paga al recoger.
export async function entregarAccion(datos) {
  const yo = await usuarioActual();
  const ok = z.object({ code: esqEnviar.shape.code, ids: esqItems, cobrar: z.boolean().optional() }).safeParse(datos);
  if (!ok.success) return { error: "Datos no validos" };
  const { code, ids, cobrar } = ok.data;
  const sql = getSql();
  const items = await sql`select id::text as id, se_elabora, qty, qty_produced, directo, falta, entregado_at from items_pedido where code = ${code}`;
  const [o] = await sql`select status, pago_al_recoger, exists (select 1 from payments p where p.order_id = orders.id and p.status = 'verificado') as pagado from orders where code = ${code}`;
  if (!o || !["confirmado", "preparando", "enviado"].includes(o.status)) return { error: "El estado del pedido no permite entregarlo." };
  const ahora = items.filter((i) => ids.includes(i.id) && !i.entregado_at);
  if (!ahora.length) return { error: "Ya estaba entregado. Recarga la página." };
  if (ahora.some((i) => i.falta && !i.directo)) return { error: "Todavía falta un producto de esta entrega." };
  if (!o.pagado && !(cobrar && o.pago_al_recoger)) return { error: "Primero registra el pago." };
  const ultima = items.every((i) => i.entregado_at || ids.includes(i.id));
  const pasos = [];
  if (!o.pagado) pasos.push(sql`select registrar_pago(${code}::text, 'efectivo'::text, null::text, ${yo.id}::int)`);
  // Lo que entrega el proveedor directo se marca listo y entregado a la vez
  for (const i of ahora.filter((x) => x.falta)) {
    pasos.push(i.se_elabora
      ? sql`select registrar_produccion(${code}::text, ${i.id}::bigint, ${i.qty_produced}::int, ${i.qty}::int, ${yo.id}::int)`
      : sql`update order_items set llego_at = now() where id = ${i.id}::bigint`);
  }
  pasos.push(sql`update order_items set entregado_at = now() where id = any(${ahora.map((i) => i.id)}::bigint[])`);
  if (ultima) pasos.push(sql`select avanzar_estado_pedido(${code}::text, ${o.status === "enviado" ? "enviado" : "preparando"}::text, ${yo.id}::int)`);
  try {
    await sql.transaction(pasos);
  } catch (e) {
    return { error: traducir(e, "No se pudo registrar la entrega. Recarga la página.") };
  }
  refrescar([code]);
  return { ok: true, termino: ultima };
}

// Calei tenia extra: el pan pasa a la semana anterior
export async function adelantarPanAccion(datos) {
  const yo = await exigirAdmin();
  const ok = esqEnviar.safeParse(datos);
  if (!ok.success) return { error: "Datos no validos" };
  const { code } = ok.data;
  const sql = getSql();
  const f = await sql`
    update order_items i set production_date = i.production_date - 7 from orders o
    where o.id = i.order_id and o.code = ${code} and o.status in ('confirmado', 'preparando') and i.sale_mode = 'scheduled' and i.qty_produced < i.qty
      and i.production_date - 7 >= (now() at time zone 'America/La_Paz')::date
      and not exists (select 1 from semanas_sin_pan s where s.fecha = i.production_date - 7)
    returning i.id, i.production_date`;
  if (!f.length) return { error: "Ya no se puede adelantar." };
  await sql`update orders set delivery_date = ${f[0].production_date}::date where code = ${code} and delivery_date is not null and not exists (select 1 from items_pedido x where x.code = ${code} and x.falta and coalesce(x.llega, (x.ready_from at time zone 'America/La_Paz')::date) > ${f[0].production_date}::date)`;
  await sql`insert into audit_log (user_id, action, entity, entity_id) values (${yo.id}, 'adelantar_pan', 'orders', ${code})`;
  refrescar([code]);
  return { ok: true };
}

// Un producto no va a llegar: se quita y se devuelve solo esa parte
export async function quitarFaltanteAccion(datos) {
  const yo = await exigirAdmin();
  const ok = z.object({ code: esqEnviar.shape.code, id: esqItems.element }).safeParse(datos);
  if (!ok.success) return { error: "Datos no validos" };
  const { code, id } = ok.data;
  const sql = getSql();
  try {
    const [r] = await sql`select quitar_faltante(${code}::text, ${id}::bigint, ${yo.id}::int) as monto`;
    // Si solo quedaban partes ya entregadas, el pedido termina
    const [q] = await sql`select count(*) filter (where entregado_at is null)::int as n from items_pedido where code = ${code}`;
    if (q.n === 0) await sql`select avanzar_estado_pedido(${code}::text, 'preparando'::text, ${yo.id}::int)`;
    refrescar([code]);
    return { ok: true, monto: Number(r.monto) };
  } catch (e) {
    return { error: traducir(e, "No se pudo quitar. Recarga la página.") };
  }
}
