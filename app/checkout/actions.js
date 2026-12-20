"use server";
import { z } from "zod";
import { crearPedido } from "../../lib/services/pedidos";
import { getSql } from "../../lib/db";
import { avisarPedidoNuevo } from "../../lib/services/correo-pedido";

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
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Elige una fecha válida").nullable().optional(),
  alRecoger: z.boolean().optional(),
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
    const nombres = { name: "Nombre", phone: "Celular", address: "Dirección", method: "Método", fecha: "Fecha", items: "Productos" };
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
  try {
    const sql = getSql();
    const r = await sql`select count(*)::int as n from orders o join customers c on c.id = o.customer_id where c.phone = ${d.phone} and o.created_at > now() - interval '1 hour'`;
    if (r[0].n >= 3) {
      await registrarFallo(d.phone, d.name, "PED-003", "Rate limit", d.items);
      return { ok: false, codigo: "PED-003", mensaje: "Hiciste varios pedidos seguidos. Intenta de nuevo en un rato o escríbenos por WhatsApp." };
    }
  } catch (e) {
    // si falla el control, no bloqueamos la venta
  }
  if (d.fecha) {
    // Lo semanal no puede pedirse para antes del dia en que se elabora
    const sql = getSql();
    const [m] = await sql`
      select max(c.production_date)::text as minima
      from variants v join products p on p.id = v.product_id left join brands b on b.id = p.brand_id
      join production_schedules s on s.active and s.id = coalesce(p.production_schedule_id, (select min(id) from production_schedules where active))
      cross join lateral proximo_ciclo_produccion(s.production_weekday, s.cutoff_days_before, s.cutoff_time, now()) c
      where v.id = any(${d.items.map((i) => i.id)}) and (p.sale_mode = 'scheduled' or b.semanal)`;
    if (m?.minima && d.fecha < m.minima) {
      return { ok: false, codigo: "FECHA_MUY_PRONTA", campo: "fecha", mensaje: "Esa fecha es muy pronta. Elige desde el " + m.minima.split("-").reverse().join("/") + "." };
    }
  }
  const res = await crearPedido({
    name: d.name,
    phone: d.phone,
    email: null,
    address: d.address || null,
    method: d.method,
    notes: d.notes || null,
    fecha: d.fecha || null,
    alRecoger: d.method === "recojo" && d.alRecoger === true,
    enPartes: d.method === "entrega" && d.enPartes === true,
    items: d.items,
    idempotencyKey: d.idempotencyKey || null,
  });
  if (!res.ok) await registrarFallo(d.phone, d.name, res.codigo || "ERR", res.mensaje, d.items);
  if (res.ok) await avisarPedidoNuevo(res, d);
  return res;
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
  return { ok: cambios.length === 0, cambios };
}
