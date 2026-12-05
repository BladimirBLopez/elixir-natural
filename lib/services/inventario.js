import { getSql } from "../db";

export async function cargarInventario() {
  const sql = getSql();
  const [vars, lotes] = await Promise.all([
    sql`select v.id, p.name as producto, v.label, v.min_stock, coalesce(sum(b.qty_available) filter (where b.status = 'active' and (b.expires_on is null or b.expires_on >= (now() at time zone 'America/La_Paz')::date)), 0)::int as stock from variants v join products p on p.id = v.product_id left join batches b on b.variant_id = v.id where v.active group by p.name, p.sort_order, p.id, v.label, v.min_stock, v.id order by p.sort_order, p.id, v.price, v.id`,
    sql`select b.id, b.batch_code, b.qty_initial, b.qty_available, b.status, b.storage_notes, to_char(b.expires_on, 'YYYY-MM-DD') as vence, to_char(b.produced_on, 'YYYY-MM-DD') as elaboracion, p.name as producto, v.label from batches b join variants v on v.id = b.variant_id join products p on p.id = v.product_id order by b.expires_on nulls last, b.id desc limit 100`,
  ]);
  return { variantes: vars, lotes };
}
