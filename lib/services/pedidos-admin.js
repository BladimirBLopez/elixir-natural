import { getSql } from "../db";
import { cuandoEsta, tareaPedido, metodoDe } from "../pedido-flujo.mjs";

export async function listarPedidos() {
  const sql = getSql();

  const filas = await sql`
    WITH deudas AS (
      SELECT o.id
      FROM orders o
      WHERE o.status = 'entregado' AND o.pago_despues
      AND NOT EXISTS (
        SELECT 1 FROM payments p
        WHERE p.order_id = o.id
        AND p.status IN ('verificado', 'reembolsado')
      )
    ),
    seleccion AS (
      SELECT o.*
      FROM orders o
      WHERE o.status NOT IN (
        'entregado', 'cancelado'
      )
      OR o.id IN (SELECT id FROM deudas)

      UNION ALL

      SELECT historial.*
      FROM (
        SELECT o.*
        FROM orders o
        WHERE o.status IN (
          'entregado', 'cancelado'
        )
        AND o.id NOT IN (SELECT id FROM deudas)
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
      o.pago_al_recoger,
      o.pago_despues,
      (SELECT k.estado FROM comprobantes k WHERE k.order_id = o.id ORDER BY k.id DESC LIMIT 1) AS comprobante,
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
        count(*) FILTER (WHERE i.falta) AS por_elaborar
      FROM items_pedido i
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
      alRecoger: o.pago_al_recoger,
      pagoDespues: o.pago_despues === true,
      comprobante: o.comprobante,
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
  const ords = await sql`select o.id, o.code, o.status, o.created_at, o.delivery_method, o.delivery_address, o.total, o.notes, o.delivery_date::text as delivery_date, o.pago_al_recoger, o.pago_despues, o.en_partes, o.paga_hasta, to_jsonb(o)->>'ubicacion' as ubicacion, c.name as cliente, c.phone from orders o join customers c on c.id = o.customer_id where o.code = ${code} limit 1`;
  const o = ords[0];
  if (!o) return null;
  const [items, pays, comps] = await Promise.all([
    sql`select id::text as id, product_name, variant_label, unit_price, qty, batch_id, piezas, proveedor, semanal, directo, se_elabora, falta, entregado_at, pedido_at, ready_from, ready_until, llega::text as llega, (sale_mode = 'scheduled' and falta and llega - 7 >= (now() at time zone 'America/La_Paz')::date and not exists (select 1 from semanas_sin_pan s where s.fecha = llega - 7)) as adelantable from items_pedido where order_id = ${o.id} order by id`,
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
      END AS status,
      EXISTS (
        SELECT 1 FROM payments p
        WHERE p.order_id = ${o.id}
        AND p.status IN ('verificado', 'reembolsado')
      ) AS dinero
    `,
    sql`select k.id, k.estado, k.imagen is not null as hay, exists (select 1 from comprobantes x where x.huella = k.huella and x.order_id <> k.order_id) as repetido from comprobantes k where k.order_id = ${o.id} order by k.id desc limit 1`,
  ]);
  return {
    id: o.code,
    estado: o.status,
    cliente: o.cliente,
    telefono: o.phone,
    total: Number(o.total),
    entrega: o.delivery_method === "recojo" ? "Recojo" : "Entrega: " + (o.delivery_address || "sin direccion"),
    ubicacion: o.ubicacion || null,
    fecha: fechaBolivia(o.created_at),
    creado: o.created_at,
    conDinero: pays[0]?.dinero === true,
    pago: pays[0] ? pays[0].status : "pendiente",
    nota: o.notes || "",
    fechaEntrega: o.delivery_date,
    alRecoger: o.pago_al_recoger,
    pagoDespues: o.pago_despues === true,
    enPartes: o.en_partes,
    pagaHasta: fechaBolivia(o.paga_hasta),
    comprobante: comps[0] ? { id: comps[0].id, estado: comps[0].estado, hay: comps[0].hay, repetido: comps[0].repetido } : null,
    items: items.map((i) => ({
      itemId: i.id,
      producto: i.product_name,
      presentacion: i.variant_label,
      precio: Number(i.unit_price),
      cantidad: i.qty,
      piezas: i.piezas,
      proveedor: i.proveedor,
      semanal: i.semanal,
      directo: i.directo,
      falta: i.falta,
      pedido: !!i.pedido_at,
      entregado: !!i.entregado_at,
      adelantable: i.adelantable ? i.llega : null,
      quitable: i.batch_id == null && i.falta,
      cuando: cuandoEsta({ entregado: !!i.entregado_at, falta: i.falta, llega: i.llega, desde: i.ready_from, hasta: i.ready_until, porElaborar: i.se_elabora }),
    })),
  };
}


function fechaBolivia(valor) {
  if (!valor) return null;

  // "26 dic, 14:30". El ano solo se escribe si no es el actual
  const zona = { timeZone: "America/La_Paz" }, d = new Date(valor);
  const ano = (x) => x.toLocaleDateString("es-BO", { ...zona, year: "numeric" });
  return d.toLocaleDateString("es-BO", { ...zona, day: "numeric", month: "short", ...(ano(d) === ano(new Date()) ? {} : { year: "numeric" }) })
    + ", " + d.toLocaleTimeString("es-BO", { ...zona, hour: "2-digit", minute: "2-digit", hour12: false });
}
