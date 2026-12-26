import { getSql } from "../db";

export async function listarClientes() {
  const sql = getSql();
  const f = await sql`
    with ped as (
      select o.id, o.status, o.created_at, c.id as customer_id, c.name, c.phone, c.puede_pagar_despues,
        coalesce(nullif(right(regexp_replace(c.phone, '[^0-9]', '', 'g'), 8), ''), c.phone) as clave,
        coalesce((select sum(p.amount) from payments p where p.order_id = o.id and p.status = 'verificado'), 0) as cobrado
      from orders o join customers c on c.id = o.customer_id
      where c.phone <> 'MOSTRADOR'
    )
    select clave,
      (array_agg(customer_id order by id desc))[1] as id,
      (array_agg(name order by id desc))[1] as nombre,
      (array_agg(phone order by id desc))[1] as phone,
      (array_agg(puede_pagar_despues order by id desc))[1] as puede_pagar_despues,
      (count(*) filter (where status <> 'cancelado'))::int as pedidos,
      coalesce(sum(cobrado) filter (where status <> 'cancelado'), 0) as cobrado,
      max(created_at) as ultimo
    from ped
    group by clave
    order by max(created_at) desc
    limit 200`;
  return f.map((x) => ({
    id: x.id,
    clave: x.clave,
    nombre: x.nombre,
    telefono: x.phone,
    puedePagarDespues: x.puede_pagar_despues === true,
    pedidos: x.pedidos,
    cobrado: Number(x.cobrado),
    ultimo: new Date(x.ultimo).toLocaleDateString("es-BO", { timeZone: "America/La_Paz" }),
  }));
}

export async function listarClientesParaPedido() {
  const sql = getSql();
  const filas = await sql`
    select c.id, c.name, c.phone, c.address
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
  }));
}
