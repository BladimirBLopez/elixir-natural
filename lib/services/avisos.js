import { getSql } from "../db";

const bs = (n) =>
  "Bs " + Number(n).toLocaleString("es-BO");

const plural = (n, uno, varios) =>
  n + " " + (n === 1 ? uno : varios);

export async function cargarAvisos() {
  const sql = getSql();

  const [cobro, entrega, costo, lotes, stock, riesgo, produccion] =
    await Promise.all([

    sql`
      SELECT
        count(*)::int AS n,
        coalesce(sum(o.total), 0) AS t,
        count(*) FILTER (
          WHERE o.created_at < now() - interval '1 day'
          AND EXISTS (
            SELECT 1 FROM order_items i
            WHERE i.order_id = o.id
            AND i.batch_id IS NOT NULL
          )
        )::int AS viejos
      FROM orders o
      WHERE o.status IN (
        'pendiente','confirmado','preparando','enviado'
      )
      AND NOT EXISTS (
        SELECT 1 FROM payments p
        WHERE p.order_id = o.id
        AND p.status = 'verificado'
        AND p.amount >= o.total
      )
    `,

    sql`
      SELECT count(*)::int AS n
      FROM orders o
      WHERE o.status = 'preparando'
      AND EXISTS (
        SELECT 1 FROM payments p
        WHERE p.order_id = o.id
        AND p.status = 'verificado'
        AND p.amount >= o.total
      )
      AND NOT EXISTS (
        SELECT 1 FROM order_items i
        WHERE i.order_id = o.id
        AND i.batch_id IS NULL
        AND i.qty_produced < i.qty
        AND (
          i.sale_mode IS NULL OR
          i.sale_mode IN (
            'scheduled','make_to_order','hybrid'
          )
        )
      )
    `,

    sql`
      SELECT count(*)::int AS n
      FROM variants v
      JOIN products p ON p.id = v.product_id
      WHERE v.active
      AND p.status = 'published'
      AND v.cost = 0
    `,

    sql`
      SELECT
        count(*) FILTER (
          WHERE status = 'expired'
          OR expires_on <
            (now() AT TIME ZONE 'America/La_Paz')::date
        )::int AS vencidos,

        count(*) FILTER (
          WHERE status = 'active'
          AND expires_on BETWEEN
            (now() AT TIME ZONE 'America/La_Paz')::date
          AND
            (now() AT TIME ZONE 'America/La_Paz')::date + 7
        )::int AS pronto,

        count(*) FILTER (
          WHERE status = 'blocked'
        )::int AS bloqueados

      FROM batches
      WHERE qty_available > 0
    `,

    sql`
      SELECT
        coalesce(
          p.sale_mode,
          CASE WHEN p.por_pedido
            THEN 'make_to_order'
            ELSE 'stock'
          END
        ) AS modalidad,

        v.min_stock,

        coalesce(sum(b.qty_available) FILTER (
          WHERE b.status = 'active'
          AND (
            b.expires_on IS NULL OR
            b.expires_on >=
              (now() AT TIME ZONE 'America/La_Paz')::date
          )
        ), 0)::int AS stock

      FROM variants v
      JOIN products p ON p.id = v.product_id
      LEFT JOIN batches b ON b.variant_id = v.id
      WHERE v.active
      AND p.status = 'published'

      GROUP BY
        v.id,
        p.sale_mode,
        p.por_pedido,
        v.min_stock
    `,

    sql`
      SELECT count(DISTINCT o.id)::int AS n
      FROM orders o
      JOIN order_items i ON i.order_id = o.id
      JOIN batches b ON b.id = i.batch_id
      WHERE o.status IN (
        'pendiente','confirmado','preparando','enviado'
      )
      AND (
        b.status IN ('blocked','expired')
        OR b.variant_id <> i.variant_id
        OR b.expires_on <
          (now() AT TIME ZONE 'America/La_Paz')::date
      )
    `,

    sql`
      SELECT
        count(DISTINCT o.id)::int AS n,

        count(DISTINCT o.id) FILTER (
          WHERE (
            i.production_date <
              (now() AT TIME ZONE 'America/La_Paz')::date
            OR i.ready_until < now()
          )
        )::int AS retrasados

      FROM orders o
      JOIN order_items i ON i.order_id = o.id

      WHERE o.status IN ('confirmado','preparando')
      AND i.batch_id IS NULL
      AND i.qty_produced < i.qty
      AND i.sale_mode IN (
        'scheduled','make_to_order','hybrid'
      )
      AND EXISTS (
        SELECT 1 FROM payments p
        WHERE p.order_id = o.id
        AND p.status = 'verificado'
        AND p.amount >= o.total
      )
    `

  ]);

  const sinStock = stock.filter(s =>
    s.modalidad === "stock" &&
    s.stock === 0
  ).length;

  const bajos = stock.filter(s =>
    s.modalidad === "stock" &&
    s.min_stock > 0 &&
    s.stock <= s.min_stock
  ).length;

  const avisos = [];

  function agregar(n, uno, varios, href, rojo = false) {
    if (n > 0) {
      avisos.push({
        t: plural(n, uno, varios),
        href,
        rojo
      });
    }
  }

  const c = cobro[0];

  if (c.n > 0) {
    avisos.push({
      t: plural(
        c.n,
        "pedido sin cobrar",
        "pedidos sin cobrar"
      ) + " (" + bs(c.t) + ")",
      href: "/admin/pedidos?tarea=cobrar",
      rojo: true
    });
  }

  agregar(
    riesgo[0].n,
    "pedido con lote no apto",
    "pedidos con lotes no aptos",
    "/admin/inventario",
    true
  );

  agregar(
    c.viejos,
    "pedido impagado que retiene stock hace mas de un dia",
    "pedidos impagados que retienen stock hace mas de un dia",
    "/admin/pedidos?tarea=cobrar",
    true
  );

  agregar(
    produccion[0].retrasados,
    "pedido con produccion retrasada",
    "pedidos con produccion retrasada",
    "/admin/pedidos/preparar",
    true
  );

  agregar(
    lotes[0].vencidos,
    "lote vencido con existencias",
    "lotes vencidos con existencias",
    "/admin/inventario",
    true
  );

  agregar(
    sinStock,
    "presentacion sin stock",
    "presentaciones sin stock",
    "/admin/inventario",
    true
  );

  agregar(
    bajos,
    "presentacion bajo el minimo",
    "presentaciones bajo el minimo",
    "/admin/inventario"
  );

  agregar(
    lotes[0].bloqueados,
    "lote bloqueado con existencias",
    "lotes bloqueados con existencias",
    "/admin/inventario"
  );

  agregar(
    lotes[0].pronto,
    "lote proximo a vencer",
    "lotes proximos a vencer",
    "/admin/inventario"
  );

  agregar(
    produccion[0].n,
    "pedido pendiente de elaboracion",
    "pedidos pendientes de elaboracion",
    "/admin/pedidos/preparar"
  );

  agregar(
    entrega[0].n,
    "pedido cobrado por entregar",
    "pedidos cobrados por entregar",
    "/admin/pedidos?tarea=entregar"
  );

  agregar(
    costo[0].n,
    "presentacion sin costo registrado",
    "presentaciones sin costo registrado",
    "/admin/productos"
  );

  return avisos;
}
