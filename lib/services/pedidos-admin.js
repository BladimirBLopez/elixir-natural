import { getSql } from "../db";
import { nombreModalidad } from "../comercial.mjs";

export async function listarPedidos() {
  const sql = getSql();
  const [ords, items, pays] = await Promise.all([
    sql`select o.id, o.code, o.status, o.created_at, o.delivery_method, o.delivery_address, c.name as cliente from orders o join customers c on c.id = o.customer_id order by o.id desc limit 200`,
    sql`select order_id, product_name, variant_label, unit_price, qty from order_items order by id`,
    sql`select distinct on (order_id) order_id, status from payments order by order_id, id desc`,
  ]);
  return ords.map((o) => ({
    id: o.code,
    estado: o.status,
    cliente: o.cliente,
    fecha: new Date(o.created_at).toLocaleString("es-BO", { timeZone: "America/La_Paz" }),
    pago: (pays.find((p) => p.order_id === o.id) || { status: "pendiente" }).status,
    entrega: o.delivery_method === "recojo" ? "Recojo" : "Entrega: " + (o.delivery_address || "sin direccion"),
    items: items
      .filter((i) => i.order_id === o.id)
      .map((i) => ({ producto: i.product_name, presentacion: i.variant_label, precio: Number(i.unit_price), cantidad: i.qty })),
  }));
}

export async function obtenerPedido(code) {
  const sql = getSql();
  const ords = await sql`select o.id, o.code, o.status, o.created_at, o.delivery_method, o.delivery_address, o.notes, o.confirmed_at, o.delivery_date::text as delivery_date, c.name as cliente, c.phone from orders o join customers c on c.id = o.customer_id where o.code = ${code} limit 1`;
  const o = ords[0];
  if (!o) return null;
  const [items, pays] = await Promise.all([
    sql`select product_name, variant_label, unit_price, qty, id::text as item_id, qty_produced, produced_at, units_per_pack_snapshot, batch_id, sale_mode, production_date::text as production_date, ready_from, ready_until from order_items where order_id = ${o.id} order by id`,
    sql`select status from payments where order_id = ${o.id} order by id desc limit 1`,
  ]);
  return {
    id: o.code,
    estado: o.status,
    cliente: o.cliente,
    telefono: o.phone,
    entrega: o.delivery_method === "recojo" ? "Recojo" : "Entrega: " + (o.delivery_address || "sin direccion"),
    fecha: new Date(o.created_at).toLocaleString("es-BO", { timeZone: "America/La_Paz" }),
    pago: pays[0] ? pays[0].status : "pendiente",
    nota: o.notes || "",
    confirmado: fechaBolivia(o.confirmed_at),
    fechaEntrega: o.delivery_date,
    items: items.map((i) => ({
      producto: i.product_name,
      presentacion: i.variant_label,
      precio: Number(i.unit_price),
      cantidad: i.qty,
      modalidad: i.sale_mode
        ? nombreModalidad(i.sale_mode)
        : null,
      porElaborar: i.batch_id == null,
      itemId: i.item_id,
      cantidadProducida: Number(i.qty_produced),
      piezasPorPaquete: i.units_per_pack_snapshot == null
        ? null
        : Number(i.units_per_pack_snapshot),
      producidoEn: fechaBolivia(i.produced_at),
      produccionControlable:
        i.batch_id == null &&
        ["make_to_order", "scheduled", "hybrid"]
          .includes(i.sale_mode),
      planificado: i.sale_mode === "scheduled"
        ? Boolean(i.production_date)
        : Boolean(i.ready_from),
      produccion: i.production_date,
      desde: fechaBolivia(i.ready_from),
      hasta: fechaBolivia(i.ready_until),
    })),
  };
}


function fechaBolivia(valor) {
  if (!valor) return null;

  return new Date(valor).toLocaleString("es-BO", {
    timeZone: "America/La_Paz"
  });
}

export async function listarProduccion() {
  const sql = getSql();

  const filas = await sql`
    WITH lineas AS (
      SELECT
        oi.*,
        CASE
          WHEN oi.sale_mode IS NULL
            THEN 'historico'
          WHEN o.status = 'pendiente'
            THEN 'pendiente'
          WHEN oi.sale_mode = 'scheduled'
            AND oi.production_date IS NULL
            THEN 'sin_planificar'
          WHEN oi.sale_mode IN ('make_to_order', 'hybrid')
            AND oi.ready_from IS NULL
            THEN 'sin_planificar'
          ELSE 'planificado'
        END AS situacion
      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      WHERE o.status IN (
        'pendiente', 'confirmado', 'preparando'
      )
      AND oi.batch_id IS NULL
      AND oi.qty_produced < oi.qty
      AND (
        oi.sale_mode IS NULL OR
        oi.sale_mode IN (
          'scheduled', 'make_to_order', 'hybrid'
        )
      )
    )
    SELECT
      variant_id,
      product_name,
      variant_label,
      sale_mode,
      situacion,
      units_per_pack_snapshot,
      production_date::text AS production_date,
      ready_from,
      ready_until,
      SUM(qty - qty_produced) AS cantidad,
      COUNT(DISTINCT order_id) AS pedidos
    FROM lineas
    GROUP BY
      variant_id,
      product_name,
      variant_label,
      sale_mode,
      situacion,
      units_per_pack_snapshot,
      production_date,
      ready_from,
      ready_until
    ORDER BY
      production_date NULLS LAST,
      ready_from NULLS LAST,
      product_name
  `;

  return filas.map((x) => ({
    producto: x.product_name,
    presentacion: x.variant_label,
    modalidad: x.sale_mode
      ? nombreModalidad(x.sale_mode)
      : "Encargo antiguo",
    situacion: x.situacion,
    cantidad: Number(x.cantidad),
    piezasPorPaquete: x.units_per_pack_snapshot == null
      ? null
      : Number(x.units_per_pack_snapshot),
    pedidos: Number(x.pedidos),
    produccion: x.production_date,
    desde: fechaBolivia(x.ready_from),
    hasta: fechaBolivia(x.ready_until)
  }));
}
