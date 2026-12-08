import { getSql } from "../db";

export async function cargarComisiones(mes) {
  const sql = getSql();
  const inicio = mes + "-01";
  const filas = await sql`select coalesce(b.name, '(marca borrada)') as marca, oi.commission_pct as pct, coalesce(sum(oi.line_total), 0) as venta, coalesce(sum(oi.line_total * oi.commission_pct / 100), 0) as comision, coalesce(sum(case when oi.unit_cost > 0 then oi.line_total - oi.unit_cost * oi.qty else 0 end), 0) as ya_contado, coalesce(sum(case when oi.unit_cost = 0 then oi.qty else 0 end), 0)::int as sin_costo_u, coalesce(sum(case when oi.unit_cost = 0 then oi.line_total else 0 end), 0) as sin_costo_bs from order_items oi join orders o on o.id = oi.order_id join variants v on v.id = oi.variant_id join products p on p.id = v.product_id left join brands b on b.id = p.brand_id where oi.commission_pct is not null and o.status <> 'cancelado' and exists (select 1 from payments pa where pa.order_id = o.id and pa.status = 'verificado' and (coalesce(pa.verified_at, pa.created_at) at time zone 'America/La_Paz') >= ${inicio}::date and (coalesce(pa.verified_at, pa.created_at) at time zone 'America/La_Paz') < (${inicio}::date + interval '1 month')) group by 1, 2 order by 1`;
  let ajuste = 0;
  let sinCostoU = 0;
  let sinCostoBs = 0;
  const lista = filas.map((x) => {
    const comision = Number(x.comision);
    ajuste += comision - Number(x.ya_contado);
    sinCostoU += x.sin_costo_u;
    sinCostoBs += Number(x.sin_costo_bs);
    return { marca: x.marca, pct: Number(x.pct), venta: Number(x.venta), comision };
  });
  return { filas: lista, ajuste, sinCostoU, sinCostoBs };
}

export async function cargarPanelMarcas() {
  const sql = getSql();
  const marcas = await sql`select id, name, commission_pct from brands order by name`;
  const prods = await sql`select id, name, brand_id from products order by name`;
  return {
    marcas: marcas.map((b) => ({
      id: b.id,
      name: b.name,
      pct: Number(b.commission_pct),
      productos: prods.filter((p) => p.brand_id === b.id).map((p) => ({ id: p.id, name: p.name })),
    })),
    libres: prods.filter((p) => !p.brand_id).map((p) => ({ id: p.id, name: p.name })),
  };
}
