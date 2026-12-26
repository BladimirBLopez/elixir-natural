import { getSql } from "../db";
import { MODALIDADES, resolverModalidad } from "../comercial.mjs";

const MENSAJES = {
  SIN_STOCK: "Un producto no tiene stock suficiente.",
  VARIANTE_INVALIDA: "Un producto ya no esta disponible.",
  METODO_PAGO: "Metodo de pago no valido.",
  CARRITO_VACIO: "No hay productos en la venta.",
  CANTIDAD: "Una cantidad no es valida.",
};

export async function listarParaVenta() {
  const sql = getSql();
  const f = await sql`select v.id, v.sku, p.name as producto, p.image_url, p.sale_mode, p.por_pedido, c.name as seccion, v.label, v.price, coalesce(sum(b.qty_available) filter (where b.status = 'active' and (b.expires_on is null or b.expires_on >= (now() at time zone 'America/La_Paz')::date)), 0)::int as stock from variants v join products p on p.id = v.product_id left join categories c on c.id = p.category_id left join batches b on b.variant_id = v.id where v.active and p.status = 'published' group by p.name, p.sort_order, p.id, p.image_url, c.name, v.label, v.price, v.id order by p.sort_order, p.id, v.price, v.id`;
  return f.filter((x) => { const m = resolverModalidad(x.sale_mode, x.por_pedido); return m === MODALIDADES.STOCK || (m === MODALIDADES.MIXTO && x.stock > 0); }).map((x) => ({ id: x.id, producto: x.producto, image: x.image_url || null, seccion: x.seccion || "Sin sección", label: x.label, sku: x.sku, price: Number(x.price), stock: x.stock }));
}

export async function listarParaPedidoManual() {
  const sql = getSql();
  const f = await sql`
    select v.id, p.name as producto, c.name as seccion, v.label, v.price,
      coalesce(sum(b.qty_available) filter (
        where b.status = 'active'
          and (b.expires_on is null or b.expires_on >= (now() at time zone 'America/La_Paz')::date)
      ), 0)::int as stock
    from variants v
    join products p on p.id = v.product_id
    left join categories c on c.id = p.category_id
    left join batches b on b.variant_id = v.id
    where v.active and p.status = 'published'
    group by v.id, p.name, c.name, v.label, v.price
    order by p.name, v.price, v.id
  `;
  return f.map((x) => ({
    id: x.id,
    producto: x.producto,
    seccion: x.seccion || "Sin sección",
    label: x.label,
    price: Number(x.price),
    stock: Number(x.stock),
  }));
}

export async function crearVentaMostrador(d) {
  const sql = getSql();
  try {
    const rows = await sql`select crear_venta_mostrador(${JSON.stringify(d.items)}::jsonb, ${d.pago}::text, ${d.userId}::int, ${d.nota}::text) as r`;
    const r = rows[0].r;
    return { ok: true, code: r.code, total: Number(r.total) };
  } catch (e) {
    const msg = String(e && e.message ? e.message : e);
    const m = msg.match(/(SIN_STOCK|VARIANTE_INVALIDA):(\d+)/);
    if (m) return { error: MENSAJES[m[1]] };
    for (const k of Object.keys(MENSAJES)) {
      if (msg.includes(k)) return { error: MENSAJES[k] };
    }
    return { error: "VTA-500: no se pudo registrar la venta. Avisa al administrador." };
  }
}

export async function listarVentasHoy() {
  const sql = getSql();
  try {
    const f = await sql`select o.id, o.code, o.status, o.total, to_char(o.created_at at time zone 'America/La_Paz', 'HH24:MI') as hora, (select p.method from payments p where p.order_id = o.id order by p.id desc limit 1) as metodo, coalesce((select string_agg(x.t, ', ' order by x.t) from (select sum(i.qty)::text || ' x ' || i.product_name || case when i.variant_label <> 'Unidad' then ' (' || i.variant_label || ')' else '' end as t from order_items i where i.order_id = o.id group by i.product_name, i.variant_label) x), '') as detalle from orders o where o.channel = 'mostrador' and (o.created_at at time zone 'America/La_Paz')::date = (now() at time zone 'America/La_Paz')::date order by o.id desc limit 200`;
    return f.map((x) => ({ id: x.id, code: x.code, estado: x.status, total: Number(x.total), hora: x.hora, metodo: x.metodo || "", detalle: x.detalle || "" }));
  } catch (e) {
    return [];
  }
}
