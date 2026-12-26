import { getSql } from "../db";
import { fijarFecha } from "./fechas";

const MENSAJES = {
  CALENDARIO_INACTIVO: "La produccion semanal todavia no esta habilitada. Consulta disponibilidad por WhatsApp.",
  SIN_STOCK: "Un producto ya no tiene stock suficiente. Revisa tu carrito.",
  VARIANTE_INVALIDA: "Un producto del carrito ya no esta disponible.",
  DATOS_CLIENTE: "Falta tu nombre o telefono.",
  CALENDARIO_INACTIVO: "Por ahora no recibimos pedidos de este producto.",
  FALTA_DIRECCION: "Falta la direccion de entrega.",
  CARRITO_VACIO: "Tu carrito esta vacio.",
  CANTIDAD: "La cantidad de un producto no es valida.",
  METODO_ENTREGA: "Metodo de entrega no valido.",
  FECHA_MUY_PRONTA: "Esa fecha es muy pronta para un producto a pedido. Elige una fecha posterior.",
  FECHA_INVALIDA: "La fecha de entrega no es válida.",
  FALTA_FECHA: "Elige una fecha de entrega.",
  LLAVE_INVALIDA: "Recarga la pagina e intenta de nuevo.",
};

export async function crearPedido(d) {
  const sql = getSql();
  try {
    const rows = await sql`select crear_pedido_v3(${d.idempotencyKey || null}::text, ${d.name}::text, ${d.phone}::text, ${d.email}::text, ${d.address}::text, ${d.method}::text, ${d.notes}::text, ${JSON.stringify(d.items)}::jsonb, null::date) as r`;
    const r = rows[0].r;
    // Clientes autorizados quedan confirmados y pueden pagar despues.
    if (!r.repetido) {
      if (d.pagoDespues) {
        await sql`
          update orders
          set pago_despues = true,
              paga_hasta = null,
              en_partes = ${!!d.enPartes},
              status = 'confirmado',
              confirmed_at = coalesce(confirmed_at, now()),
              updated_at = now()
          where id = ${r.id}
        `;
        await fijarFecha(sql, r.code);
      } else {
        await sql`update orders set en_partes = ${!!d.enPartes}, paga_hasta = now() + interval '24 hours' where id = ${r.id}`;
      }
      // Si el punto no se puede guardar en su campo, va en la direccion para no perderlo
      if (d.ubicacion) await sql`update orders set ubicacion = ${d.ubicacion} where id = ${r.id}`.catch((e) => {
        console.error("ubicacion:", e?.message || e);
        return sql`update orders set delivery_address = concat_ws(' ', delivery_address, ${"https://www.google.com/maps?q=" + d.ubicacion}::text) where id = ${r.id}`;
      });
    }
    return { ok: true, id: r.id, code: r.code, total: Number(r.total), fecha: r.fecha || null, porEncargo: !!r.por_encargo, pagoDespues: !!d.pagoDespues };
  } catch (e) {
    const msg = String(e && e.message ? e.message : e);
    const m = msg.match(/(SIN_STOCK|VARIANTE_INVALIDA|CALENDARIO_INACTIVO):(\d+)/);
    if (m) return { ok: false, codigo: m[1], variantId: Number(m[2]), mensaje: MENSAJES[m[1]] };
    for (const clave of Object.keys(MENSAJES)) {
      if (msg.includes(clave)) return { ok: false, codigo: clave, mensaje: MENSAJES[clave] };
    }
    console.error("crearPedido PED-001:", msg);
    return { ok: false, codigo: "PED-001", mensaje: "No se pudo crear el pedido. Intenta de nuevo o escribenos por WhatsApp." };
  }
}
