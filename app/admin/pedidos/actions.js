"use server";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSql } from "../../../lib/db";
import { usuarioActual, exigirAdmin } from "../../../lib/guard";
import { avisarCliente } from "../../../lib/services/correo-pedido";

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
  after(() => avisarCliente(code, ["en_camino"]));
  revalidatePath("/admin");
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
    if (msg.includes("PEDIDO_COBRADO")) return { error: "Primero debes reembolsar el pago antes de cancelar." };
    if (msg.includes("FALTA_MOTIVO")) return { error: "Falta el motivo" };
    if (msg.includes("PEDIDO_NO_EXISTE")) return { error: "Pedido no encontrado" };
    return { error: "PED-511: no se pudo anular. Avisa al administrador." };
  }
  after(() => avisarCliente(code, ["cancelado"]));
  revalidatePath("/admin/pedidos");
  revalidatePath("/admin/pedidos/" + code);
  return { ok: true };
}


const esqProduccion = z.object({
  code: z.string().trim().regex(/^PED-[0-9]{4,}$/),
  itemId: z.string()
    .regex(/^[1-9][0-9]{0,18}$/)
    .refine((v) => {
      return /^[1-9][0-9]{0,18}$/.test(v) &&
        BigInt(v) <= 9223372036854775807n;
    }),
  esperado: z.number().int().min(0).max(500),
  producido: z.number().int().min(1).max(500)
});

export async function registrarProduccionAccion(datos) {
  const yo = await exigirAdmin();

  const validacion = esqProduccion.safeParse(datos);

  if (!validacion.success) {
    return {
      error: "Datos de produccion no validos"
    };
  }

  const d = validacion.data;

  try {
    const sql = getSql();

    await sql`
      select public.registrar_produccion(
        ${d.code}::text,
        ${d.itemId}::bigint,
        ${d.esperado}::integer,
        ${d.producido}::integer,
        ${yo.id}::integer
      )
    `;

  } catch (e) {
    const msg = String(e?.message || e);

    const mensajes = {
      PEDIDO_NO_EXISTE:
        "Pedido no encontrado.",
      LINEA_NO_EXISTE:
        "Producto no encontrado en el pedido.",
      PRODUCCION_NO_PERMITIDA:
        "El estado del pedido no permite registrar produccion.",
      NO_REQUIERE_PRODUCCION:
        "Este producto no requiere elaboracion.",
      FALTA_PLANIFICACION:
        "Primero debe planificarse la elaboracion.",
      FALTA_PAGO:
        "Primero registra el pago completo verificado.",
      PRODUCCION_MODIFICADA:
        "La cantidad fue modificada. Recarga el pedido.",
      CANTIDAD_PRODUCCION_INVALIDA:
        "La cantidad producida no es valida."
    };

    for (const clave of Object.keys(mensajes)) {
      if (msg.includes(clave)) {
        return { error: mensajes[clave] };
      }
    }

    return {
      error: "PROD-500: no se pudo registrar la produccion."
    };
  }

  // Solo avisa cuando ya no falta elaborar nada
  after(() => avisarCliente(d.code, ["recoger", "enviar"]));

  revalidatePath("/admin");
  revalidatePath("/admin/pedidos");
  revalidatePath("/admin/pedidos/" + d.code);

  return { ok: true };
}
