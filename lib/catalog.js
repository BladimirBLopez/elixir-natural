// Única puerta de datos de la tienda.
// Al conectar Neon solo se cambia este archivo; las páginas no se tocan.
import { unstable_noStore as noStore } from "next/cache";
import { getSql } from "./db";
import { resolverModalidad } from "./comercial.mjs";

async function cargarProductos() {
  const sql = getSql();
  const [prods, vars, stocks] = await Promise.all([
    sql`select p.id, p.name, p.slug, p.description, p.image_url, p.requires_cold_chain, p.featured, p.por_pedido, p.lead_hours, p.sale_mode, p.lead_hours_max, coalesce(s.active, false) as schedule_active, ciclo.production_date::text as production_date, c.slug as category_slug from products p left join categories c on c.id = p.category_id left join production_schedules s on s.id = p.production_schedule_id left join lateral proximo_ciclo_produccion(s.production_weekday, s.cutoff_days_before, s.cutoff_time, now()) ciclo on s.active where p.status = 'published' order by p.sort_order, p.id`,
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
      variants: vars
        .filter((v) => v.product_id === p.id)
        .map((v) => ({ id: v.id, label: v.label, sku: v.sku, unitsPerPack: v.units_per_pack, price: Number(v.price), stock: stockMap.get(v.id) || 0, saleMode: resolverModalidad(p.sale_mode, p.por_pedido), leadHoursMax: p.lead_hours_max, scheduleActive: p.schedule_active, productionDate: p.production_date, porPedido: !!p.por_pedido, leadHours: p.lead_hours })),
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

export async function getHomeCategories() {
  noStore();
  const sql = getSql();
  return await sql`
    select c.id, c.name, c.slug,
      coalesce(nullif(trim(c.image_url), ''), (
        select p.image_url
        from products p
        where p.category_id = c.id
          and p.status = 'published'
          and nullif(trim(p.image_url), '') is not null
        order by p.sort_order, p.id
        limit 1
      )) as image
    from categories c
    order by c.id
  `;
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

export async function getHomeGroups() {
  noStore();
  const cats = await getHomeCategories();
  let rel = [];
  try {
    const sql = getSql();
    rel = await sql`select c.id as cat_id, g.id, g.name, g.description, g.sort_order from categories c join category_groups g on g.id = c.group_id`;
  } catch (e) {
    rel = [];
  }
  const mapa = new Map();
  const sueltas = [];
  for (const c of cats) {
    const r = rel.find((x) => x.cat_id === c.id);
    if (!r) { sueltas.push(c); continue; }
    if (!mapa.has(r.id)) mapa.set(r.id, { id: "g" + r.id, name: r.name, desc: r.description, order: r.sort_order, cats: [] });
    mapa.get(r.id).cats.push(c);
  }
  const grupos = [...mapa.values()]
    .sort((a, b) => a.order - b.order)
    .map((g) => ({
      id: g.id,
      name: g.name,
      desc: g.desc,
      href: "/tienda?categoria=" + g.cats.map((c) => c.slug).join(","),
      image: (g.cats.find((c) => c.image) || {}).image || null,
    }));
  for (const c of sueltas) {
    grupos.push({ id: "c" + c.id, name: c.name, slug: c.slug, desc: null, href: "/tienda?categoria=" + c.slug, image: c.image || null });
  }
  return grupos;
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
