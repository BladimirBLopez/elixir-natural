import { getSql } from "../db";

export async function cargarDashboard() {
  const sql = getSql();
  const [r1, r2, r3, r4, r5] = await Promise.all([
    sql`select coalesce(sum(total) filter (where (created_at at time zone 'America/La_Paz')::date = (now() at time zone 'America/La_Paz')::date), 0) as hoy, coalesce(sum(total) filter (where date_trunc('month', created_at at time zone 'America/La_Paz') = date_trunc('month', now() at time zone 'America/La_Paz')), 0) as mes, count(*) filter (where status = 'pendiente') as pendientes from orders where status <> 'cancelado'`,
    sql`select to_char(d, 'DD/MM') as dia, coalesce(sum(o.total), 0) as ventas from generate_series((now() at time zone 'America/La_Paz')::date - 6, (now() at time zone 'America/La_Paz')::date, interval '1 day') d left join orders o on (o.created_at at time zone 'America/La_Paz')::date = d::date and o.status <> 'cancelado' group by d order by d`,
    sql`select p.name as producto, v.label, v.min_stock, coalesce(sum(b.qty_available) filter (where b.status = 'active' and (b.expires_on is null or b.expires_on >= (now() at time zone 'America/La_Paz')::date)), 0)::int as stock from variants v join products p on p.id = v.product_id left join batches b on b.variant_id = v.id where v.active group by p.name, v.label, v.min_stock, v.id order by p.name, v.id`,
    sql`select p.name as producto, b.batch_code, b.qty_available, to_char(b.expires_on, 'DD/MM/YYYY') as vence from batches b join variants v on v.id = b.variant_id join products p on p.id = v.product_id where b.status = 'active' and b.qty_available > 0 and b.expires_on is not null order by b.expires_on limit 5`,
    sql`select count(*)::int as n from orders where status <> 'cancelado'`,
  ]);
  return {
    hoy: Number(r1[0].hoy),
    mes: Number(r1[0].mes),
    pendientes: Number(r1[0].pendientes),
    semana: r2.map((x) => ({ dia: x.dia, ventas: Number(x.ventas) })),
    stock: r3.map((x) => ({ producto: x.producto + " (" + x.label + ")", stock: x.stock, minimo: x.min_stock })),
    vencen: r4,
    pedidos: r5[0].n,
  };
}
