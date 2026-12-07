import { getSql } from "../db";

export async function cargarFinanzas(mesPedido) {
  const sql = getSql();
  let mes = /^\d{4}-(0[1-9]|1[0-2])$/.test(mesPedido || "") ? mesPedido : null;
  if (!mes) {
    const m = await sql`select to_char(now() at time zone 'America/La_Paz', 'YYYY-MM') as m`;
    mes = m[0].m;
  }
  const inicio = mes + "-01";
  const [res, gastos, sinPago, nav] = await Promise.all([
    sql`select (coalesce((select sum(p.amount) from payments p join orders o on o.id = p.order_id where p.status in ('verificado', 'reembolsado') and o.status <> 'cancelado' and (coalesce(p.verified_at, p.created_at) at time zone 'America/La_Paz') >= ${inicio}::date and (coalesce(p.verified_at, p.created_at) at time zone 'America/La_Paz') < (${inicio}::date + interval '1 month')), 0) - coalesce((select sum(p.amount) from payments p where p.status = 'reembolsado' and (coalesce((to_jsonb(p)->>'refunded_at')::timestamptz, p.verified_at, p.created_at) at time zone 'America/La_Paz') >= ${inicio}::date and (coalesce((to_jsonb(p)->>'refunded_at')::timestamptz, p.verified_at, p.created_at) at time zone 'America/La_Paz') < (${inicio}::date + interval '1 month')), 0)) as ingresos, coalesce((select sum(oi.unit_cost * oi.qty) from order_items oi join orders o on o.id = oi.order_id where o.status <> 'cancelado' and exists (select 1 from payments p where p.order_id = o.id and p.status = 'verificado' and (coalesce(p.verified_at, p.created_at) at time zone 'America/La_Paz') >= ${inicio}::date and (coalesce(p.verified_at, p.created_at) at time zone 'America/La_Paz') < (${inicio}::date + interval '1 month'))), 0) as costo, coalesce((select sum(oi.line_total) from order_items oi join orders o on o.id = oi.order_id where oi.unit_cost = 0 and o.status <> 'cancelado' and exists (select 1 from payments p where p.order_id = o.id and p.status = 'verificado' and (coalesce(p.verified_at, p.created_at) at time zone 'America/La_Paz') >= ${inicio}::date and (coalesce(p.verified_at, p.created_at) at time zone 'America/La_Paz') < (${inicio}::date + interval '1 month'))), 0) as venta_sin_costo, coalesce((select sum(oi.qty) from order_items oi join orders o on o.id = oi.order_id where oi.unit_cost = 0 and o.status <> 'cancelado' and exists (select 1 from payments p where p.order_id = o.id and p.status = 'verificado' and (coalesce(p.verified_at, p.created_at) at time zone 'America/La_Paz') >= ${inicio}::date and (coalesce(p.verified_at, p.created_at) at time zone 'America/La_Paz') < (${inicio}::date + interval '1 month'))), 0)::int as sin_costo, coalesce((select sum(amount) from expenses where voided_at is null and spent_on >= ${inicio}::date and spent_on < (${inicio}::date + interval '1 month')), 0) as total_gastos`,
    sql`select id, category, description, amount, to_char(spent_on, 'YYYY-MM-DD') as fecha, voided_at, void_reason from expenses where spent_on >= ${inicio}::date and spent_on < (${inicio}::date + interval '1 month') order by spent_on desc, id desc limit 200`,
    sql`select count(*)::int as n, coalesce(sum(o.total), 0) as t from orders o where o.status <> 'cancelado' and not exists (select 1 from payments p where p.order_id = o.id and p.status = 'verificado')`,
    sql`select to_char(${inicio}::date - interval '1 month', 'YYYY-MM') as ant, to_char(${inicio}::date + interval '1 month', 'YYYY-MM') as sig, to_char(now() at time zone 'America/La_Paz', 'YYYY-MM') as actual`,
  ]);
  // los gastos anulados no suman: el total viene de SQL
  const totalGastos = Number(res[0].total_gastos);
  const comprasFila = await sql`select coalesce(sum(total), 0) as t from purchases where voided_at is null and (created_at at time zone 'America/La_Paz') >= ${inicio}::date and (created_at at time zone 'America/La_Paz') < (${inicio}::date + interval '1 month')`;
  const compras = Number(comprasFila[0].t);
  const ingresos = Number(res[0].ingresos);
  const costo = Number(res[0].costo);
  const ventaSinCosto = Number(res[0].venta_sin_costo);
  return {
    mes,
    ingresos,
    costo,
    sinCosto: res[0].sin_costo,
    gastos,
    totalGastos,
    compras,
    ventaSinCosto,
    ganancia: ingresos - ventaSinCosto - costo - totalGastos,
    sinPagoN: sinPago[0].n,
    sinPagoTotal: Number(sinPago[0].t),
    ant: nav[0].ant,
    sig: nav[0].sig,
    actual: nav[0].actual,
  };
}
