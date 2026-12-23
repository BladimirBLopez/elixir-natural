// Única puerta de datos de la tienda.
// Al conectar Neon solo se cambia este archivo; las páginas no se tocan.
import { unstable_noStore as noStore } from "next/cache";
import { getSql } from "./db";
import { resolverModalidad } from "./comercial.mjs";

async function cargarProductos() {
  const sql = getSql();
  const [prods, vars, stocks] = await Promise.all([
    sql`select p.id, p.name, p.slug, p.description, p.image_url, p.requires_cold_chain, p.featured, p.por_pedido, p.lead_hours, p.sale_mode, p.lead_hours_max, coalesce(s.active, false) as schedule_active, ciclo.production_date::text as production_date, c.slug as category_slug, b.origin as brand_origin, b.name as proveedor, coalesce(b.semanal, false) as semanal, coalesce(b.entrega_directa, false) as directo from products p left join brands b on b.id = p.brand_id left join categories c on c.id = p.category_id left join production_schedules s on s.id = coalesce(p.production_schedule_id, case when b.semanal then (select min(id) from production_schedules where active) end) left join lateral proximo_ciclo_produccion(s.production_weekday, s.cutoff_days_before, s.cutoff_time, now()) ciclo on s.active where p.status = 'published' order by p.sort_order, p.id`,
    sql`select id, product_id, label, sku, price, units_per_pack from variants where active = true order by price, id`,
    sql`select variant_id, coalesce(sum(qty_available), 0)::int as stock from batches where status = 'active' and qty_available > 0 and (expires_on is null or expires_on >= (now() at time zone 'America/La_Paz')::date) group by variant_id`,
  ]);
  const stockMap = new Map(stocks.map((s) => [s.variant_id, s.stock]));
  let fotos = [];
  try {
    fotos = await sql`select product_id, url from product_images order by sort_order, id`;
  } catch (e) {
    fotos = [];
  }
  return prods
    .map((p) => ({
      id: p.id,
      categorySlug: p.category_slug,
      name: p.name,
      slug: p.slug,
      description: p.description || "",
      image: p.image_url || null,
      images: fotos.filter((x) => x.product_id === p.id).map((x) => x.url),
      coldChain: p.requires_cold_chain,
      featured: p.featured,
      saleMode: resolverModalidad(p.sale_mode, p.por_pedido), leadHoursMax: p.lead_hours_max, scheduleActive: p.schedule_active, productionDate: p.production_date, porPedido: !!p.por_pedido,
      leadHours: p.lead_hours,
      brandOrigin: p.brand_origin || null,
      semanal: p.semanal,
      variants: vars
        .filter((v) => v.product_id === p.id)
        .map((v) => ({ id: v.id, label: v.label, sku: v.sku, unitsPerPack: v.units_per_pack, price: Number(v.price), stock: stockMap.get(v.id) || 0, saleMode: resolverModalidad(p.sale_mode, p.por_pedido), leadHoursMax: p.lead_hours_max, scheduleActive: p.schedule_active, productionDate: p.production_date, porPedido: !!p.por_pedido, leadHours: p.lead_hours, proveedor: p.proveedor, semanal: p.semanal, directo: p.directo })),
    }))
    .filter((p) => p.variants.length > 0);
}

export const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP || "59171312890";

export async function getPublicCategories() {
  noStore();
  const sql = getSql();
  return await sql`select id, name, slug from categories where visible order by sort_order, id`;
}

export async function getCategories() {
  noStore();
  const sql = getSql();
  return await sql`select id, name, slug from categories order by id`;
}


export async function getProducts({ category } = {}) {
  noStore();
  const todos = await cargarProductos();
  const set = category ? String(category).split(",") : null;
  return set ? todos.filter((p) => set.includes(p.categorySlug)) : todos;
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


export async function getHomeSections() {
  noStore();
  const sql = getSql();
  const rows = await sql`select c.id, c.name, c.slug, c.description, coalesce(nullif(trim(c.image_url), ''), (select p.image_url from products p where p.category_id = c.id and p.status = 'published' and nullif(trim(p.image_url), '') is not null order by p.sort_order, p.id limit 1)) as image from categories c where c.visible order by c.sort_order, c.id`;
  return rows.map((c) => ({
    id: "c" + c.id,
    name: c.name,
    desc: c.description || null,
    slug: c.slug,
    href: "/tienda?categoria=" + c.slug,
    image: c.image || null,
  }));
}

// Proximo pan: dia en que llega y hasta cuando se puede pedir. Null si no hay calendario activo
export async function getProximoPan() {
  noStore();
  try {
    const sql = getSql();
    const [r] = await sql`select c.production_date::text as dia, c.closes_at as cierra from production_schedules s, lateral proximo_ciclo_produccion(s.production_weekday, s.cutoff_days_before, s.cutoff_time, now()) c where s.active order by s.id limit 1`;
    return r || null;
  } catch (e) {
    return null;
  }
}
