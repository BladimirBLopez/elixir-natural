"use server";
import { z } from "zod";
import { crearPedido } from "../../lib/services/pedidos";
import { getSql } from "../../lib/db";
import { avisarPedidoNuevo } from "../../lib/services/correo-pedido";
import { estimarFecha } from "../../lib/services/fechas";

async function registrarFallo(phone, name, code, msg, items) {
  try {
    const sql = getSql();
    await sql`insert into failed_checkouts (phone, name, error_code, error_message, cart_json) values (${phone || null}, ${name || null}, ${code}, ${msg}, ${JSON.stringify(items || [])})`;
  } catch (e) { /* no bloquear */ }
}

const esquema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(7).max(20),
  address: z.string().trim().max(200).optional().or(z.literal("")),
  method: z.enum(["entrega", "recojo"]),
  notes: z.string().trim().max(300).optional().or(z.literal("")),
  ubicacion: z.string().regex(/^-?\d{1,2}\.\d{1,6},-?\d{1,3}\.\d{1,6}$/).optional().or(z.literal("")),
  enPartes: z.boolean().optional(),
  idempotencyKey: z.string().regex(/^[A-Za-z0-9-]{16,64}$/).optional(),
  items: z.array(z.object({ id: z.number().int().positive(), qty: z.number().int().min(1).max(50) })).min(1).max(30),
});

export async function crearPedidoAccion(datos) {
  const p = esquema.safeParse(datos);
  if (!p.success) {
    const campos = p.error.flatten().fieldErrors;
    const primerCampo = Object.keys(campos)[0];
    const primerMsg = campos[primerCampo]?.[0] || "Dato inválido";
    const nombres = { name: "Nombre", phone: "Celular", address: "Dirección", method: "Método", ubicacion: "Ubicación", items: "Productos" };
    const msgFinal = (nombres[primerCampo] || primerCampo) + ": " + primerMsg;
    await registrarFallo(datos?.phone, datos?.name, "PED-002", msgFinal, datos?.items);
    return { ok: false, codigo: "PED-002", mensaje: msgFinal, campo: primerCampo };
  }
  const d = p.data;
  let tel = d.phone.replace(/[^0-9]/g, "");
  if (tel.length === 11 && tel.startsWith("591")) tel = tel.slice(3);
  if (!/^[67][0-9]{7}$/.test(tel)) {
    return { ok: false, codigo: "PED-004", mensaje: "Escribe un celular de Bolivia de 8 dígitos (empieza con 6 o 7) para avisarte por WhatsApp." };
  }
  d.phone = tel;
  const sqlCliente = getSql();
  const [clienteExistente] = await sqlCliente`
    select id, name, phone
    from customers
    where right(regexp_replace(phone, '[^0-9]', '', 'g'), 8) = ${tel}
      and phone <> 'MOSTRADOR'
    order by id desc
    limit 1
  `;
  if (clienteExistente?.phone) {
    d.phone = clienteExistente.phone;
    d.name = clienteExistente.name || d.name;
  }
  const sqlPermiso = getSql();
  const [clienteAutorizado] = await sqlPermiso`
    select puede_pagar_despues
    from customers
    where right(regexp_replace(phone, '[^0-9]', '', 'g'), 8) = ${tel}
      and phone <> 'MOSTRADOR'
    order by id desc
    limit 1
  `;
  const pagoDespues = clienteAutorizado?.puede_pagar_despues === true;
  try {
    const sql = getSql();
    const r = await sql`select count(*)::int as n from orders o join customers c on c.id = o.customer_id where right(regexp_replace(c.phone, '[^0-9]', '', 'g'), 8) = ${tel} and o.created_at > now() - interval '1 hour'`;
    if (r[0].n >= 3) {
      await registrarFallo(d.phone, d.name, "PED-003", "Rate limit", d.items);
      return { ok: false, codigo: "PED-003", mensaje: "Hiciste varios pedidos seguidos. Intenta de nuevo en un rato o escríbenos por WhatsApp." };
    }
  } catch (e) {
    // si falla el control, no bloqueamos la venta
  }
  // Con el punto del GPS no hace falta escribir la direccion
  if (d.method === "entrega" && !d.address && d.ubicacion) d.address = "Ubicación en el mapa";
  const res = await crearPedido({
    name: d.name,
    phone: d.phone,
    email: null,
    address: d.address || null,
    method: d.method,
    notes: d.notes || null,
    ubicacion: d.method === "entrega" ? d.ubicacion || null : null,
    enPartes: d.method === "entrega" && d.enPartes === true,
    items: d.items,
    idempotencyKey: d.idempotencyKey || null,
    pagoDespues,
  });
  if (!res.ok) await registrarFallo(d.phone, d.name, res.codigo || "ERR", res.mensaje, d.items);
  if (res.ok) await avisarPedidoNuevo(res, { ...d, phone: tel });
  return res;
}

export async function consultarPagoDespues(phone) {
  let tel = String(phone || "").replace(/[^0-9]/g, "");
  if (tel.length === 11 && tel.startsWith("591")) tel = tel.slice(3);
  if (!/^[67][0-9]{7}$/.test(tel)) return { autorizado: false };
  const sql = getSql();
  const [cliente] = await sql`
    select puede_pagar_despues
    from customers
    where right(regexp_replace(phone, '[^0-9]', '', 'g'), 8) = ${tel}
      and phone <> 'MOSTRADOR'
    order by id desc
    limit 1
  `;
  return { autorizado: cliente?.puede_pagar_despues === true };
}

export async function revalidarCarrito(items) {
  "use server";
  const sql = getSql();
  const ids = items.map(i => i.id);
  const rows = await sql`
    select v.id, v.price, v.active, p.name, p.status as prod_status, p.sale_mode,
           coalesce(sum(b.qty_available) filter (where b.status = 'active'
             and (b.expires_on is null or b.expires_on >= (now() at time zone 'America/La_Paz')::date)), 0)::int as stock
    from variants v
    join products p on p.id = v.product_id
    left join batches b on b.variant_id = v.id
    where v.id = any(${ids})
    group by v.id, v.price, v.active, p.name, p.status, p.sale_mode
  `;
  const map = Object.fromEntries(rows.map(r => [r.id, r]));
  const cambios = [];
  for (const item of items) {
    const r = map[item.id];
    if (!r || !r.active || r.prod_status !== "published") {
      cambios.push({ id: item.id, tipo: 'no_disponible', name: item.name });
    } else if (Number(r.price) !== Number(item.price)) {
      cambios.push({ id: item.id, tipo: 'precio', name: item.name, antes: item.price, ahora: Number(r.price) });
    } else if (r.sale_mode === 'stock' && r.stock < item.qty) {
      cambios.push({ id: item.id, tipo: 'stock', name: item.name, disponible: r.stock });
    }
  }
  return { ok: cambios.length === 0, cambios, estimada: await estimarFecha(sql, ids) };
}
