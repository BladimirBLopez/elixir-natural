import { getSql } from "../db";
import { cuandoEsta, partesPedido, tareaPedido, textoCliente } from "../pedido-flujo.mjs";

// Datos del pedido que puede ver el cliente. Los usa su pagina
export async function cargarPedidoCliente(code) {
  const sql = getSql();
  const [o] = await sql`
    select o.id, o.code, o.status, o.total, o.delivery_method, o.created_at, o.paga_hasta, o.pago_al_recoger, o.pago_despues, o.en_partes,
           o.delivery_date::text as delivery_date, c.name,
           coalesce((select sum(p.amount) from payments p where p.order_id = o.id and p.status = 'verificado'), 0) as pagado,
           (select k.estado from comprobantes k where k.order_id = o.id order by k.id desc limit 1) as comprobante
    from orders o join customers c on c.id = o.customer_id
    where o.code = ${code} limit 1`;
  if (!o) return null;
  const items = await sql`
    select product_name, variant_label, unit_price, qty, proveedor, semanal, directo, se_elabora, falta, entregado_at, ready_from, ready_until, llega::text as llega
    from items_pedido where order_id = ${o.id} order by id`;
  // Mientras no se confirma, la fecha es estimada
  const [e] = await sql`
    select max(coalesce(x.llega, ((now() + make_interval(hours => coalesce(i.lead_hours_max_snapshot, i.lead_hours_snapshot))) at time zone 'America/La_Paz')::date))::text as fecha
    from items_pedido x join order_items i on i.id = x.id where x.order_id = ${o.id} and x.falta`;
  const total = Number(o.total), pagado = Number(o.pagado);
  const tarea = tareaPedido({
    estado: o.status, pago: pagado >= total && pagado > 0 ? "verificado" : "pendiente", metodo: o.delivery_method,
    porElaborar: items.filter((i) => i.falta).length, alRecoger: o.pago_al_recoger, pagoDespues: o.pago_despues === true, comprobante: o.comprobante,
  });
  const lista = items.map((i) => ({
    name: i.product_name, label: i.variant_label, qty: i.qty, price: Number(i.unit_price),
    proveedor: i.proveedor, semanal: i.semanal, directo: i.directo,
    cuando: cuandoEsta({ entregado: !!i.entregado_at, falta: i.falta, llega: i.llega, desde: i.ready_from, hasta: i.ready_until, porElaborar: i.se_elabora }),
  }));
  return {
    code: o.code, estado: o.status, tarea, ...textoCliente(tarea === "cobrar" && o.comprobante === "rechazado" ? "no_coincide" : tarea),
    rechazado: o.comprobante === "rechazado" && pagado < total && (tarea === "cobrar" || o.pago_despues === true),
    total, pagado, metodo: o.delivery_method, alRecoger: o.pago_al_recoger, pagoDespues: o.pago_despues === true, pagaHasta: tarea === "cobrar" ? o.paga_hasta : null,
    nombre: o.name, fecha: o.created_at, fechaPedida: o.delivery_date, estimada: o.status === "pendiente" ? e?.fecha || null : null,
    partes: partesPedido(lista, o.en_partes),
  };
}
