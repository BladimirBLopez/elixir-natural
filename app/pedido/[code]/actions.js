"use server";
import { headers } from "next/headers";
import { getSql } from "../../../lib/db";

export async function buscarPedido(code, ultimos4) {
  const codigo = String(code || "").trim().toUpperCase();
  const digitos = String(ultimos4 || "");
  if (!/^PED-[0-9]{4,}$/.test(codigo) || !/^[0-9]{4}$/.test(digitos)) {
    return { ok: false, mensaje: "Ingresa los últimos 4 dígitos de tu celular." };
  }
  const sql = getSql();
  // Maximo 5 fallos por pedido cada 15 minutos (usa la misma tabla del login)
  const llave = "pedido:" + codigo;
  const fallos = await sql`select count(*)::int as n from login_attempts where email = ${llave} and success = false and created_at > now() - interval '15 minutes'`;
  if (fallos[0].n >= 5) {
    return { ok: false, mensaje: "Demasiados intentos. Espera 15 minutos e intenta de nuevo." };
  }
  const rows = await sql`
    select o.id, o.code, o.status, o.total, o.delivery_method, o.created_at,
           c.name, c.phone,
           coalesce(
             (select sum(p.amount) from payments p where p.order_id = o.id and p.status = 'verificado'),
             0
           ) as pagado
    from orders o
    join customers c on c.id = o.customer_id
    where o.code = ${codigo}
      and right(c.phone, 4) = ${digitos}
    limit 1
  `;
  if (rows.length === 0) {
    const ip = ((await headers()).get("x-forwarded-for") || "").split(",")[0].trim() || null;
    await sql`insert into login_attempts (email, ip, success) values (${llave}, ${ip}, false)`;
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
