import { getSql } from "../db";

export async function listarProductosAdmin() {
  const sql = getSql();
  return await sql`select p.id, p.name, p.slug, p.status, p.sort_order, p.featured, p.requires_cold_chain, coalesce((select json_agg(json_build_object('id', v.id, 'label', v.label, 'sku', v.sku, 'price', v.price, 'cost', v.cost, 'min_stock', v.min_stock, 'active', v.active) order by v.price, v.id) from variants v where v.product_id = p.id), '[]'::json) as variantes from products p order by p.sort_order, p.id`;
}

export async function cargarProductoAdmin(id) {
  const sql = getSql();
  const f = await sql`select p.id, p.name, p.slug, p.description, p.status, p.sort_order, p.featured, p.requires_cold_chain, p.image_url, coalesce((select json_agg(json_build_object('id', v.id, 'label', v.label, 'sku', v.sku, 'price', v.price, 'cost', v.cost, 'min_stock', v.min_stock, 'active', v.active) order by v.price, v.id) from variants v where v.product_id = p.id), '[]'::json) as variantes from products p where p.id = ${id} limit 1`;
  return f[0] || null;
}
