"use server";
import { z } from "zod";
import { crearPedido } from "../../lib/services/pedidos";
import { getSql } from "../../lib/db";
import { avisarPedidoNuevo } from "../../lib/services/correo-pedido";

const esquema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(7).max(20),
  email: z.string().trim().max(120).optional().or(z.literal("")),
  address: z.string().trim().max(200).optional().or(z.literal("")),
  method: z.enum(["entrega", "recojo"]),
  notes: z.string().trim().max(300).optional().or(z.literal("")),
  idempotencyKey: z.string().regex(/^[A-Za-z0-9-]{16,64}$/).optional(),
  items: z.array(z.object({ id: z.number().int().positive(), qty: z.number().int().min(1).max(50) })).min(1).max(30),
});

export async function crearPedidoAccion(datos) {
  const p = esquema.safeParse(datos);
  if (!p.success) {
    return { ok: false, codigo: "PED-002", mensaje: "Revisa los datos del formulario." };
  }
  const d = p.data;
  let tel = d.phone.replace(/[^0-9]/g, "");
  if (tel.length === 11 && tel.startsWith("591")) tel = tel.slice(3);
  if (!/^[67][0-9]{7}$/.test(tel)) {
    return { ok: false, codigo: "PED-004", mensaje: "Escribe un celular de Bolivia de 8 dígitos (empieza con 6 o 7) para avisarte por WhatsApp." };
  }
  d.phone = tel;
  try {
    const sql = getSql();
    const r = await sql`select count(*)::int as n from orders o join customers c on c.id = o.customer_id where c.phone = ${d.phone} and o.created_at > now() - interval '1 hour'`;
    if (r[0].n >= 3) {
      return { ok: false, codigo: "PED-003", mensaje: "Hiciste varios pedidos seguidos. Intenta de nuevo en un rato o escríbenos por WhatsApp." };
    }
  } catch (e) {
    // si falla el control, no bloqueamos la venta
  }
  const res = await crearPedido({
    name: d.name,
    phone: d.phone,
    email: d.email || null,
    address: d.address || null,
    method: d.method,
    notes: d.notes || null,
    items: d.items,
    idempotencyKey: d.idempotencyKey || null,
  });
  if (res.ok) await avisarPedidoNuevo(res, d);
  return res;
}
