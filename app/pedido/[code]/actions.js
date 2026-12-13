"use server";
import { getSql } from "../../../lib/db";

export async function buscarPedido(code, ultimos4) {
  if (!code || !ultimos4 || ultimos4.length !== 4) {
    return { ok: false, mensaje: "Ingresa los últimos 4 dígitos de tu celular." };
  }
  const sql = getSql();
  const rows = await sql`
    select o.id, o.code, o.status, o.total, o.delivery_method, o.created_at,
           c.name, c.phone,
           coalesce(
             (select sum(p.amount) from payments p where p.order_id = o.id and p.status = 'verified'),
             0
           ) as pagado
    from orders o
    join customers c on c.id = o.customer_id
    where o.code = ${code.toUpperCase()}
      and c.phone like ${'%' + ultimos4}
    limit 1
  `;
  if (rows.length === 0) {
    return { ok: false, mensaje: "No encontramos ese pedido. Verifica el código y los últimos 4 dígitos." };
  }
  const o = rows[0];
  const items = await sql`
    select oi.qty, oi.unit_price, oi.variant_label, p.name
    from order_items oi
    join variants v on v.id = oi.variant_id
    join products p on p.id = v.product_id
    where oi.order_id = ${o.id}
  `;
  return {
    ok: true,
    pedido: {
      code: o.code,
      estado: o.status,
      total: Number(o.total),
      pagado: Number(o.pagado),
      metodo: o.delivery_method,
      nombre: o.name,
      fecha: o.created_at,
      items: items.map(i => ({ name: i.name, label: i.variant_label, qty: i.qty, price: Number(i.unit_price) }))
    }
  };
}
