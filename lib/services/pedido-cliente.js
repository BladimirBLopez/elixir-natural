import { getSql } from "../db";
import { cuandoEsta, tareaPedido, textoCliente } from "../pedido-flujo.mjs";

// Datos del pedido que puede ver el cliente. Los usan su pagina y los correos
export async function cargarPedidoCliente(code) {
  const sql = getSql();
  const [o] = await sql`
    select o.id, o.code, o.status, o.total, o.channel, o.delivery_method, o.created_at,
           o.delivery_date::text as delivery_date, c.name, c.email,
           coalesce((select sum(p.amount) from payments p where p.order_id = o.id and p.status = 'verificado'), 0) as pagado
    from orders o join customers c on c.id = o.customer_id
    where o.code = ${code} limit 1`;
  if (!o) return null;
  const items = await sql`
    select product_name, variant_label, unit_price, qty, batch_id, sale_mode, qty_produced,
           production_date::text as production_date, ready_from, ready_until
    from order_items where order_id = ${o.id} order by id`;
  const porHacer = (i) => i.batch_id == null && ["make_to_order", "scheduled", "hybrid"].includes(i.sale_mode);
  const total = Number(o.total), pagado = Number(o.pagado);
  const tarea = tareaPedido({
    estado: o.status,
    pago: pagado >= total ? "verificado" : "pendiente",
    metodo: o.delivery_method,
    porElaborar: items.filter((i) => porHacer(i) && i.qty_produced < i.qty).length,
  });
  return {
    code: o.code, estado: o.status, tarea, ...textoCliente(tarea), total, pagado,
    metodo: o.delivery_method, canal: o.channel, nombre: o.name, correo: o.email || "",
    fecha: o.created_at, fechaPedida: o.delivery_date,
    items: items.map((i) => ({
      name: i.product_name, label: i.variant_label, qty: i.qty, price: Number(i.unit_price),
      cuando: cuandoEsta({
        modo: i.sale_mode, conStock: i.batch_id != null, elaborado: porHacer(i) && i.qty_produced >= i.qty,
        produccion: i.production_date, desde: i.ready_from, hasta: i.ready_until,
      }),
    })),
  };
}
