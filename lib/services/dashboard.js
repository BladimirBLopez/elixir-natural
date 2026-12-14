import { getSql } from "../db";

export async function cargarDashboard() {
  const sql = getSql();
  const [r1, r2, r3, r4] = await Promise.all([
    sql`select coalesce(sum(p.amount) filter (where (coalesce(p.verified_at, p.created_at) at time zone 'America/La_Paz')::date = (now() at time zone 'America/La_Paz')::date), 0) as hoy, coalesce(sum(p.amount) filter (where date_trunc('month', coalesce(p.verified_at, p.created_at) at time zone 'America/La_Paz') = date_trunc('month', now() at time zone 'America/La_Paz')), 0) as mes from payments p join orders o on o.id = p.order_id where p.status = 'verificado' and o.status <> 'cancelado'`,
    sql`select to_char(d, 'DD/MM') as dia, coalesce(sum(x.amount), 0) as ventas from generate_series((now() at time zone 'America/La_Paz')::date - 6, (now() at time zone 'America/La_Paz')::date, interval '1 day') d left join (select p.amount, (coalesce(p.verified_at, p.created_at) at time zone 'America/La_Paz')::date as f from payments p join orders o on o.id = p.order_id where p.status = 'verificado' and o.status <> 'cancelado') x on x.f = d::date group by d order by d`,
    sql`select v.id, m.name as marca, p.name as producto, p.por_pedido, p.sale_mode, v.label, v.min_stock, coalesce(sum(b.qty_available) filter (where b.status = 'active' and (b.expires_on is null or b.expires_on >= (now() at time zone 'America/La_Paz')::date)), 0)::int as stock from variants v join products p on p.id = v.product_id left join batches b on b.variant_id = v.id left join brands m on m.id = p.brand_id where v.active and p.status <> 'archived' group by m.name, p.name, p.por_pedido, p.sale_mode, v.label, v.min_stock, v.id order by p.name, v.id`,
    sql`select name from brands order by name`,
  ]);
  return {
    hoy: Number(r1[0].hoy),
    mes: Number(r1[0].mes),
    marcas: r4.map((x) => x.name),
    semana: r2.map((x) => ({ dia: x.dia, ventas: Number(x.ventas) })),
    stock: r3.map((x) => ({ id: x.id, marca: x.marca, producto: x.producto + " (" + x.label + ")", stock: x.stock, minimo: x.min_stock, porPedido: !!x.por_pedido, modalidad: x.sale_mode || (x.por_pedido ? "make_to_order" : "stock") })),
  };
}
