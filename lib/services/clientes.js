import { getSql } from "../db";

export async function listarClientes() {
  const sql = getSql();
  const f = await sql`
    select c.id,
      c.name as nombre,
      c.phone as phone,
      c.address as direccion,
      c.puede_pagar_despues,
      coalesce(nullif(right(regexp_replace(c.phone, '[^0-9]', '', 'g'), 8), ''), c.phone) as clave,
      (select count(*)::int from orders o where o.customer_id = c.id and o.status <> 'cancelado') as pedidos,
      coalesce((
        select sum(p.amount)
        from payments p
        join orders o on o.id = p.order_id
        where o.customer_id = c.id
          and o.status <> 'cancelado'
          and p.status = 'verificado'
      ), 0) as cobrado,
      (select max(o.created_at) from orders o where o.customer_id = c.id) as ultimo
    from customers c
    where c.phone <> 'MOSTRADOR'
      and coalesce(trim(c.phone), '') <> ''
    order by coalesce((select max(o.created_at) from orders o where o.customer_id = c.id), c.created_at) desc
    limit 200`;
  return f.map((x) => ({
    id: x.id,
    clave: x.clave,
    nombre: x.nombre,
    telefono: x.phone,
    direccion: x.direccion || "",
    puedePagarDespues: x.puede_pagar_despues === true,
    pedidos: x.pedidos,
    cobrado: Number(x.cobrado),
    ultimo: x.ultimo ? new Date(x.ultimo).toLocaleDateString("es-BO", { timeZone: "America/La_Paz" }) : "Sin pedidos",
  }));
}

export async function listarClientesParaPedido() {
  const sql = getSql();
  const filas = await sql`
    select c.id, c.name, c.phone, c.address, c.puede_pagar_despues
    from customers c
    where c.phone <> 'MOSTRADOR'
      and coalesce(trim(c.phone), '') <> ''
    order by c.name asc, c.id desc
  `;
  const vistos = new Set();
  return filas.filter((c) => {
    const clave = c.phone.replace(/[^0-9]/g, "");
    if (!clave || vistos.has(clave)) return false;
    vistos.add(clave);
    return true;
  }).map((c) => ({
    id: c.id,
    nombre: c.name,
    telefono: c.phone,
    direccion: c.address || "",
    puedePagarDespues: c.puede_pagar_despues === true,
  }));
}
