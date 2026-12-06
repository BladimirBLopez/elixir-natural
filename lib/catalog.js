// Única puerta de datos de la tienda.
// Al conectar Neon solo se cambia este archivo; las páginas no se tocan.
import { unstable_noStore as noStore } from "next/cache";
import { getSql } from "./db";

async function cargarProductos() {
  const sql = getSql();
  const [prods, vars, stocks] = await Promise.all([
    sql`select p.id, p.name, p.slug, p.description, p.image_url, p.requires_cold_chain, p.featured, p.por_pedido, p.lead_hours, c.slug as category_slug from products p left join categories c on c.id = p.category_id where p.status = 'published' order by p.sort_order, p.id`,
    sql`select id, product_id, label, sku, price from variants where active = true order by price, id`,
    sql`select variant_id, coalesce(sum(qty_available), 0)::int as stock from batches where status = 'active' and qty_available > 0 and (expires_on is null or expires_on >= (now() at time zone 'America/La_Paz')::date) group by variant_id`,
  ]);
  const stockMap = new Map(stocks.map((s) => [s.variant_id, s.stock]));
  return prods
    .map((p) => ({
      id: p.id,
      categorySlug: p.category_slug,
      name: p.name,
      slug: p.slug,
      description: p.description || "",
      image: p.image_url || null,
      coldChain: p.requires_cold_chain,
      featured: p.featured,
      porPedido: !!p.por_pedido,
      leadHours: p.lead_hours,
      variants: vars
        .filter((v) => v.product_id === p.id)
        .map((v) => ({ id: v.id, label: v.label, sku: v.sku, price: Number(v.price), stock: stockMap.get(v.id) || 0, porPedido: !!p.por_pedido, leadHours: p.lead_hours })),
    }))
    .filter((p) => p.variants.length > 0);
}

export const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP || "59171312890";

export async function getCategories() {
  noStore();
  const sql = getSql();
  return await sql`select id, name, slug from categories order by id`;
}

export async function getProducts({ category } = {}) {
  noStore();
  const todos = await cargarProductos();
  return category ? todos.filter((p) => p.categorySlug === category) : todos;
}

export async function getFeatured() {
  noStore();
  const todos = await cargarProductos();
  return todos.filter((p) => p.featured);
}

export async function getProduct(slug) {
  noStore();
  const todos = await cargarProductos();
  return todos.find((p) => p.slug === slug) || null;
}

export function minPrice(p) {
  return Math.min(...p.variants.map((v) => v.price));
}

export function fmt(n) {
  return "Bs " + Number(n).toFixed(2).replace(/\.00$/, "");
}
