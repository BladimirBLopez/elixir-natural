import { getSql } from "../db";

export async function cargarInventario() {
  const sql = getSql();

  const filas = await sql`
    WITH reservas AS (
      SELECT
        oi.batch_id,
        SUM(oi.qty) AS reservado
      FROM public.order_items oi
      JOIN public.orders o ON o.id = oi.order_id
      WHERE oi.batch_id IS NOT NULL
      AND o.channel <> 'mostrador'
      AND o.status IN (
        'pendiente', 'confirmado', 'preparando', 'enviado'
      )
      GROUP BY oi.batch_id
    ),

    lotes_calculados AS (
      SELECT
        b.*,
        p.name AS producto,
        v.label,

        COALESCE(r.reservado, 0) AS reservado,

        CASE
          WHEN b.status = 'active'
          AND (
            b.expires_on IS NULL OR
            b.expires_on >=
              (now() AT TIME ZONE 'America/La_Paz')::date
          )
          THEN b.qty_available
          ELSE 0
        END AS disponible,

        CASE
          WHEN b.status IN ('blocked', 'expired')
          OR b.expires_on <
            (now() AT TIME ZONE 'America/La_Paz')::date
          THEN COALESCE(r.reservado, 0)
          ELSE 0
        END AS reserva_riesgo,

        b.qty_available +
          COALESCE(r.reservado, 0)
          AS fisico_estimado,

        b.expires_on -
          (now() AT TIME ZONE 'America/La_Paz')::date
          AS dias_vence,

        b.expires_on::text AS vence,
        b.produced_on::text AS elaboracion

      FROM public.batches b
      JOIN public.variants v ON v.id = b.variant_id
      JOIN public.products p ON p.id = v.product_id
      LEFT JOIN reservas r ON r.batch_id = b.id
    ),

    produccion AS (
      SELECT
        oi.variant_id,
        SUM(oi.qty - oi.qty_produced)
          AS pendiente
      FROM public.order_items oi
      JOIN public.orders o ON o.id = oi.order_id
      WHERE oi.batch_id IS NULL
      AND oi.sale_mode IN (
        'make_to_order', 'scheduled'
      )
      AND o.status IN (
        'confirmado', 'preparando'
      )
      GROUP BY oi.variant_id
    ),

    saldos AS (
      SELECT
        variant_id,
        SUM(disponible) AS stock,
        SUM(reservado) AS reservado,
        SUM(fisico_estimado) AS fisico_estimado,
        SUM(qty_available - disponible)
          AS no_vendible,
        SUM(reserva_riesgo) AS reserva_riesgo
      FROM lotes_calculados
      GROUP BY variant_id
    ),

    resumen AS (
      SELECT
        v.id,
        p.id AS product_id,
        p.name AS producto,
        p.status AS estado_producto,
        p.sort_order,
        v.label,
        v.price,
        v.min_stock,
        v.units_per_pack,

        COALESCE(
          p.sale_mode,
          CASE WHEN p.por_pedido
            THEN 'make_to_order'
            ELSE 'stock'
          END
        ) AS modalidad,

        COALESCE(s.stock, 0) AS stock,
        COALESCE(s.reservado, 0) AS reservado,
        COALESCE(s.fisico_estimado, 0)
          AS fisico_estimado,
        COALESCE(s.no_vendible, 0)
          AS no_vendible,
        COALESCE(s.reserva_riesgo, 0)
          AS reserva_riesgo,
        COALESCE(pr.pendiente, 0)
          AS produccion_pendiente

      FROM public.variants v
      JOIN public.products p ON p.id = v.product_id
      LEFT JOIN saldos s ON s.variant_id = v.id
      LEFT JOIN produccion pr ON pr.variant_id = v.id
      WHERE v.active
    ),

    lotes_recientes AS (
      SELECT *
      FROM lotes_calculados
      ORDER BY expires_on NULLS LAST, id DESC
      LIMIT 100
    )

    SELECT jsonb_build_object(
      'variantes',
      COALESCE(
        (
          SELECT jsonb_agg(
            to_jsonb(r)
            ORDER BY sort_order, product_id, price, id
          )
          FROM resumen r
        ),
        '[]'::jsonb
      ),

      'lotes',
      COALESCE(
        (
          SELECT jsonb_agg(
            to_jsonb(l)
            ORDER BY expires_on NULLS LAST, id DESC
          )
          FROM lotes_recientes l
        ),
        '[]'::jsonb
      )
    ) AS inventario
  `;

  return filas[0].inventario;
}

export async function cargarMovimientos() {
  const sql = getSql();
  const filas = await sql`
    SELECT m.id,
      m.type AS tipo,
      m.qty,
      to_char(m.created_at AT TIME ZONE 'America/La_Paz', 'DD/MM HH24:MI') AS cuando,
      p.name AS producto,
      v.label,
      b.batch_code AS tanda,
      u.name AS quien
    FROM public.stock_movements m
    JOIN public.variants v ON v.id = m.variant_id
    JOIN public.products p ON p.id = v.product_id
    LEFT JOIN public.batches b ON b.id = m.batch_id
    LEFT JOIN public.users u ON u.id = m.user_id
    ORDER BY m.id DESC
    LIMIT 30
  `;
  return filas;
}
