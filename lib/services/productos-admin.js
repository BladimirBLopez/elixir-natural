import { getSql } from "../db";

export async function listarProductosAdmin() {
  const sql = getSql();
  return await sql`select p.id, p.name, p.slug, p.status, p.sort_order, p.featured, p.requires_cold_chain, p.por_pedido, p.sale_mode, p.lead_hours, p.lead_hours_max, p.image_url, (select c.name from categories c where c.id = p.category_id) as categoria, coalesce((select json_agg(json_build_object('id', v.id, 'label', v.label, 'sku', v.sku, 'price', v.price, 'cost', v.cost, 'min_stock', v.min_stock, 'active', v.active, 'units_per_pack', v.units_per_pack, 'stock', coalesce((select sum(b.qty_available) from batches b where b.variant_id = v.id and b.status = 'active' and (b.expires_on is null or b.expires_on >= (now() at time zone 'America/La_Paz')::date)), 0)) order by v.price, v.id) from variants v where v.product_id = p.id), '[]'::json) as variantes from products p where p.status <> 'archived' order by p.sort_order, p.id`;
}

export async function cargarProductoAdmin(id) {
  const sql = getSql();
  const f = await sql`select p.id, p.name, p.slug, p.description, p.status, p.sort_order, p.featured, p.requires_cold_chain, p.image_url, p.category_id, p.por_pedido, p.lead_hours, p.sale_mode, p.lead_hours_max, coalesce((select json_agg(json_build_object('id', v.id, 'label', v.label, 'sku', v.sku, 'price', v.price, 'cost', v.cost, 'min_stock', v.min_stock, 'active', v.active, 'units_per_pack', v.units_per_pack, 'stock', coalesce((select sum(b.qty_available) from batches b where b.variant_id = v.id and b.status = 'active' and (b.expires_on is null or b.expires_on >= (now() at time zone 'America/La_Paz')::date)), 0), 'apartado', coalesce((select sum(oi.qty) from order_items oi join orders o on o.id = oi.order_id where oi.variant_id = v.id and oi.batch_id is not null and o.channel = 'web' and o.status in ('pendiente','confirmado','preparando','enviado')), 0)) order by v.price, v.id) from variants v where v.product_id = p.id), '[]'::json) as variantes from products p where p.id = ${id} and p.status <> 'archived' limit 1`;
  return f[0] || null;
}
// rebuild 1797278421
