import { getSql } from "../db";

export async function cargarCompras() {
  const sql = getSql();
  const [compras, proveedores] = await Promise.all([
    sql`select p.id, p.total, p.notes, p.voided_at, p.void_reason, to_char(p.created_at at time zone 'America/La_Paz', 'YYYY-MM-DD HH24:MI') as fecha, s.name as proveedor, u.name as usuario, coalesce((select json_agg(json_build_object('producto', pr.name, 'label', v.label, 'qty', i.qty, 'costo', i.unit_cost, 'codigo', b.batch_code) order by i.id) from purchase_items i join variants v on v.id = i.variant_id join products pr on pr.id = v.product_id left join batches b on b.id = i.batch_id where i.purchase_id = p.id), '[]'::json) as items from purchases p left join suppliers s on s.id = p.supplier_id left join users u on u.id = p.user_id order by p.id desc limit 50`,
    sql`select id, name, phone from suppliers where active order by name`,
  ]);
  return { compras, proveedores };
}
