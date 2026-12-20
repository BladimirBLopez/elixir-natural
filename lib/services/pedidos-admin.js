import { getSql } from "../db";
import { nombreModalidad } from "../comercial.mjs";
import { tareaPedido, metodoDe } from "../pedido-flujo.mjs";

export async function listarPedidos() {
  const sql = getSql();

  const filas = await sql`
    WITH seleccion AS (
      SELECT o.*
      FROM orders o
      WHERE o.status NOT IN (
        'entregado', 'cancelado'
      )

      UNION ALL

      SELECT historial.*
      FROM (
        SELECT o.*
        FROM orders o
        WHERE o.status IN (
          'entregado', 'cancelado'
        )
        ORDER BY o.id DESC
        LIMIT 200
      ) historial
    )
    SELECT
      o.id,
      o.code,
      o.status,
      o.created_at,
      o.delivery_method,
      o.delivery_address,
      o.delivery_date::text AS delivery_date,
      o.total,
      c.name AS cliente,
      CASE
        WHEN EXISTS (
          SELECT 1 FROM payments p
          WHERE p.order_id = o.id
          AND p.status = 'verificado'
          AND p.amount >= o.total
        ) THEN 'verificado'
        WHEN pago.status = 'verificado'
          THEN 'pendiente'
        ELSE coalesce(pago.status, 'pendiente')
      END AS pago,
      coalesce(detalle.items, '[]'::jsonb) AS items,
      coalesce(detalle.por_elaborar, 0)::int
        AS por_elaborar
    FROM seleccion o
    JOIN customers c ON c.id = o.customer_id
    LEFT JOIN LATERAL (
      SELECT p.status
      FROM payments p
      WHERE p.order_id = o.id
      ORDER BY p.id DESC
      LIMIT 1
    ) pago ON true
    LEFT JOIN LATERAL (
      SELECT
        jsonb_agg(
          jsonb_build_object(
            'producto', i.product_name,
            'presentacion', i.variant_label,
            'precio', i.unit_price,
            'cantidad', i.qty
          ) ORDER BY i.id
        ) AS items,
        count(*) FILTER (
          WHERE i.batch_id IS NULL
          AND i.sale_mode IN (
            'make_to_order', 'scheduled', 'hybrid'
          )
          AND i.qty_produced < i.qty
        ) AS por_elaborar
      FROM order_items i
      WHERE i.order_id = o.id
    ) detalle ON true
    ORDER BY
      CASE WHEN o.status IN (
        'entregado', 'cancelado'
      ) THEN 1 ELSE 0 END,
      o.id DESC
  `;

  return filas.map((o) => {
    const entrega = o.delivery_method === "recojo"
      ? "Recojo"
      : "Entrega: " + (
          o.delivery_address || "sin direccion"
        );

    const pedido = {
      id: o.code,
      estado: o.status,
      cliente: o.cliente,
      fecha: fechaBolivia(o.created_at),
      fechaEntrega: o.delivery_date,
      total: Number(o.total),
      pago: o.pago,
      entrega,
      porElaborar: Number(o.por_elaborar),
      items: o.items.map((i) => ({
        ...i,
        precio: Number(i.precio),
        cantidad: Number(i.cantidad)
      }))
    };

    return {
      ...pedido,
      tarea: tareaPedido({
        ...pedido,
        metodo: metodoDe(entrega)
      })
    };
  });
}

export async function obtenerPedido(code) {
  const sql = getSql();
  const ords = await sql`select o.id, o.code, o.status, o.created_at, o.delivery_method, o.delivery_address, o.total, o.notes, o.confirmed_at, o.delivery_date::text as delivery_date, c.name as cliente, c.phone from orders o join customers c on c.id = o.customer_id where o.code = ${code} limit 1`;
  const o = ords[0];
  if (!o) return null;
  const [items, pays] = await Promise.all([
    sql`select product_name, variant_label, unit_price, qty, id::text as item_id, qty_produced, produced_at, units_per_pack_snapshot, batch_id, sale_mode, production_date::text as production_date, ready_from, ready_until from order_items where order_id = ${o.id} order by id`,
    sql`
      SELECT CASE
        WHEN EXISTS (
          SELECT 1 FROM payments p
          WHERE p.order_id = ${o.id}
          AND p.status = 'verificado'
          AND p.amount >= ${o.total}::numeric
        ) THEN 'verificado'
        ELSE coalesce((
          SELECT CASE
            WHEN status = 'verificado'
              THEN 'pendiente'
            ELSE status
          END
          FROM payments
          WHERE order_id = ${o.id}
          ORDER BY id DESC
          LIMIT 1
        ), 'pendiente')
      END AS status
    `,
  ]);
  return {
    id: o.code,
    estado: o.status,
    cliente: o.cliente,
    telefono: o.phone,
    total: Number(o.total),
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
        o.code AS pedido_code,
        CASE
          WHEN oi.sale_mode IS NULL
            THEN 'historico'
          WHEN o.status = 'pendiente'
            THEN 'pendiente'
          WHEN NOT EXISTS (
            SELECT 1
            FROM payments p
            WHERE p.order_id = o.id
              AND p.status = 'verificado'
              AND p.amount >= o.total
          )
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
      COUNT(DISTINCT order_id) AS pedidos,
      ARRAY_AGG(DISTINCT pedido_code ORDER BY pedido_code)
        AS pedido_codes,
      (
        production_date <
          (now() AT TIME ZONE 'America/La_Paz')::date
        OR ready_until < now()
      ) AS retrasado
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
    codigos: x.pedido_codes || [],
    retrasado: x.situacion === "planificado"
      && Boolean(x.retrasado),
    produccion: x.production_date,
    desde: fechaBolivia(x.ready_from),
    hasta: fechaBolivia(x.ready_until)
  }));
}
