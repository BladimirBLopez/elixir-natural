import { getSql } from "../db";

export async function cargarDashboard() {
  const sql = getSql();
  const [r1, r2, r3, r4, r5, r6, r7, r8, r9] = await Promise.all([
    sql`select coalesce(sum(p.amount) filter (where (coalesce(p.verified_at, p.created_at) at time zone 'America/La_Paz')::date = (now() at time zone 'America/La_Paz')::date), 0) as hoy, coalesce(sum(p.amount) filter (where date_trunc('month', coalesce(p.verified_at, p.created_at) at time zone 'America/La_Paz') = date_trunc('month', now() at time zone 'America/La_Paz')), 0) as mes from payments p join orders o on o.id = p.order_id where p.status = 'verificado' and o.status <> 'cancelado'`,
    sql`select to_char(d, 'DD/MM') as dia, coalesce(sum(x.amount), 0) as ventas from generate_series((now() at time zone 'America/La_Paz')::date - 6, (now() at time zone 'America/La_Paz')::date, interval '1 day') d left join (select p.amount, (coalesce(p.verified_at, p.created_at) at time zone 'America/La_Paz')::date as f from payments p join orders o on o.id = p.order_id where p.status = 'verificado' and o.status <> 'cancelado') x on x.f = d::date group by d order by d`,
    sql`select v.id, p.name as producto, p.por_pedido, v.label, v.min_stock, coalesce(sum(b.qty_available) filter (where b.status = 'active' and (b.expires_on is null or b.expires_on >= (now() at time zone 'America/La_Paz')::date)), 0)::int as stock from variants v join products p on p.id = v.product_id left join batches b on b.variant_id = v.id where v.active group by p.name, p.por_pedido, v.label, v.min_stock, v.id order by p.name, v.id`,
    sql`select count(*) filter (where expires_on < (now() at time zone 'America/La_Paz')::date)::int as vencidos, count(*) filter (where expires_on >= (now() at time zone 'America/La_Paz')::date and expires_on <= (now() at time zone 'America/La_Paz')::date + 7)::int as pronto from batches where status = 'active' and qty_available > 0 and expires_on is not null`,
    sql`select count(*)::int as n, coalesce(sum(o.total), 0) as t from orders o where o.status <> 'cancelado' and not exists (select 1 from payments p where p.order_id = o.id and p.status = 'verificado')`,
    sql`select count(*)::int as n from orders o where o.status = 'preparando' and exists (select 1 from payments p where p.order_id = o.id and p.status = 'verificado')`,
    sql`select count(*)::int as n from orders where status <> 'cancelado'`,
    sql`select count(*)::int as n from orders o where o.status <> 'cancelado' and o.created_at < now() - interval '1 day' and not exists (select 1 from payments p where p.order_id = o.id and p.status = 'verificado')`,
    sql`select count(*)::int as n from variants v where v.active and v.cost = 0`,
  ]);
  return {
    hoy: Number(r1[0].hoy),
    mes: Number(r1[0].mes),
    semana: r2.map((x) => ({ dia: x.dia, ventas: Number(x.ventas) })),
    stock: r3.map((x) => ({ id: x.id, producto: x.producto + " (" + x.label + ")", stock: x.stock, minimo: x.min_stock, porPedido: !!x.por_pedido })),
    vencidos: r4[0].vencidos,
    porVencer: r4[0].pronto,
    sinCobrarN: r5[0].n,
    sinCobrarTotal: Number(r5[0].t),
    porEntregar: r6[0].n,
    pedidos: r7[0].n,
    sinCobrarViejos: r8[0].n,
    sinCosto: r9[0].n,
  };
}
