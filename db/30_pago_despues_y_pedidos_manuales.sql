-- Clientes autorizados: su pedido se prepara, sale y se entrega aunque paguen despues.
-- Pedidos creados en el panel: se preparan y descuentan stock igual que los de la tienda.
-- No borra ni cambia datos. Se puede ejecutar mas de una vez. Depende de 15, 20, 26 y 29.
begin;

CREATE OR REPLACE FUNCTION public.avanzar_estado_pedido(p_code text, p_esperado text, p_user integer)
 RETURNS jsonb
 LANGUAGE plpgsql
AS $function$
DECLARE
    o record;
    v_nuevo text;
BEGIN

    IF NOT EXISTS (
        SELECT 1
        FROM public.users
        WHERE id = p_user
        AND active = true
        AND role IN ('admin', 'staff')
        AND must_change_password IS NOT TRUE
    ) THEN
        RAISE EXCEPTION 'USUARIO_INVALIDO';
    END IF;

    SELECT id, code, status, pago_despues
    INTO o
    FROM public.orders
    WHERE code = p_code
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'PEDIDO_NO_EXISTE';
    END IF;

    IF o.status IS DISTINCT FROM p_esperado THEN
        RAISE EXCEPTION 'PEDIDO_MODIFICADO';
    END IF;

    v_nuevo := CASE o.status
        WHEN 'pendiente' THEN 'preparando'
        WHEN 'confirmado' THEN 'preparando'
        WHEN 'preparando' THEN 'entregado'
        WHEN 'enviado' THEN 'entregado'
        ELSE NULL
    END;

    IF v_nuevo IS NULL THEN
        RAISE EXCEPTION 'ESTADO_NO_PERMITIDO';
    END IF;

    -- Validaciones antes de entregar

    IF v_nuevo = 'entregado' THEN

        -- Un cliente autorizado puede recibir y pagar despues
        IF NOT o.pago_despues AND NOT EXISTS (
            SELECT 1
            FROM public.payments
            WHERE order_id = o.id
            AND status = 'verificado'
        ) THEN
            RAISE EXCEPTION 'FALTA_PAGO';
        END IF;

        IF EXISTS (
            SELECT 1
            FROM public.order_items
            WHERE order_id = o.id
            AND batch_id IS NULL
            AND sale_mode IN (
                'make_to_order',
                'scheduled',
                'hybrid'
            )
            AND qty_produced < qty
        ) THEN
            RAISE EXCEPTION
                'PRODUCCION_INCOMPLETA';
        END IF;

    END IF;

    UPDATE public.orders
    SET
        status = v_nuevo,
        updated_at = now()
    WHERE id = o.id;

    INSERT INTO public.audit_log (
        user_id,
        action,
        entity,
        entity_id,
        detail
    )
    VALUES (
        p_user,
        'estado_pedido',
        'orders',
        o.code,
        jsonb_build_object(
            'de', o.status,
            'a', v_nuevo
        )
    );

    RETURN jsonb_build_object(
        'ok', true,
        'estado', v_nuevo
    );

END;
$function$;

CREATE OR REPLACE FUNCTION public.marcar_enviado_pedido(p_code text, p_user integer)
RETURNS jsonb
LANGUAGE plpgsql
AS $function$
DECLARE
  o record;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.users WHERE id = p_user AND active = true AND role IN ('admin', 'staff') AND must_change_password IS NOT TRUE) THEN
    RAISE EXCEPTION 'USUARIO_INVALIDO';
  END IF;

  SELECT id, code, status, delivery_method, pago_despues INTO o FROM public.orders WHERE code = p_code FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'PEDIDO_NO_EXISTE'; END IF;
  IF o.status IS DISTINCT FROM 'preparando' THEN RAISE EXCEPTION 'ESTADO_NO_PERMITIDO'; END IF;
  IF o.delivery_method IS DISTINCT FROM 'entrega' THEN RAISE EXCEPTION 'SOLO_ENTREGA'; END IF;

  IF NOT o.pago_despues AND NOT EXISTS (SELECT 1 FROM public.payments WHERE order_id = o.id AND status = 'verificado') THEN
    RAISE EXCEPTION 'FALTA_PAGO';
  END IF;

  IF EXISTS (SELECT 1 FROM public.order_items WHERE order_id = o.id AND batch_id IS NULL AND sale_mode IN ('make_to_order', 'scheduled', 'hybrid') AND qty_produced < qty) THEN
    RAISE EXCEPTION 'PRODUCCION_INCOMPLETA';
  END IF;

  UPDATE public.orders SET status = 'enviado', updated_at = now() WHERE id = o.id;

  INSERT INTO public.audit_log (user_id, action, entity, entity_id, detail)
  VALUES (p_user, 'estado_pedido', 'orders', o.code, jsonb_build_object('de', 'preparando', 'a', 'enviado'));

  RETURN jsonb_build_object('ok', true, 'estado', 'enviado');
END;
$function$;

CREATE OR REPLACE FUNCTION public.finalizar_reserva_pedido()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN

    IF NEW.channel = 'mostrador' THEN
        RETURN NEW;
    END IF;



    -- Bloquear los lotes asignados mientras
    -- se verifica la entrega

    PERFORM b.id
    FROM public.batches b
    WHERE EXISTS (
        SELECT 1
        FROM public.order_items oi
        WHERE oi.order_id = NEW.id
        AND oi.batch_id = b.id
    )
    ORDER BY
        b.variant_id,
        b.expires_on NULLS LAST,
        b.id
    FOR UPDATE OF b;

    -- Impedir entregas de lotes no aptos

    IF EXISTS (
        SELECT 1
        FROM public.order_items oi
        JOIN public.batches b
            ON b.id = oi.batch_id
        WHERE oi.order_id = NEW.id
        AND (
            b.status NOT IN ('active', 'depleted')
            OR b.variant_id <> oi.variant_id
            OR b.expires_on <
                (now() AT TIME ZONE 'America/La_Paz')::date
        )
    ) THEN

        RAISE EXCEPTION 'LOTES_NO_ENTREGABLES';

    END IF;

    -- Compatibilidad con pedidos antiguos


    IF NOT EXISTS (
        SELECT 1
        FROM public.stock_movements
        WHERE ref_type = 'order'
        AND ref_id = NEW.id
        AND type = 'reserva'
    ) THEN

        RETURN NEW;

    END IF;

    -- Conciliar las reservas con las lineas
    -- del pedido antes de registrar la salida

    IF EXISTS (
        WITH reservas AS (
            SELECT
                variant_id,
                batch_id,

                SUM(
                    CASE
                        WHEN type = 'reserva'
                            THEN qty
                        WHEN type = 'liberacion'
                            THEN -qty
                        ELSE 0
                    END
                ) AS cantidad

            FROM public.stock_movements

            WHERE ref_type = 'order'
            AND ref_id = NEW.id
            AND type IN ('reserva', 'liberacion')

            GROUP BY variant_id, batch_id
        ),

        asignaciones AS (
            SELECT
                variant_id,
                batch_id,
                SUM(qty) AS cantidad

            FROM public.order_items

            WHERE order_id = NEW.id
            AND batch_id IS NOT NULL

            GROUP BY variant_id, batch_id
        )

        SELECT 1
        FROM reservas r

        FULL JOIN asignaciones a
            ON a.variant_id = r.variant_id
            AND a.batch_id = r.batch_id

        WHERE r.cantidad
            IS DISTINCT FROM a.cantidad

    ) THEN

        RAISE EXCEPTION
            'RESERVA_INCONSISTENTE';

    END IF;

    -- 3. Cerrar reserva y registrar salida

    INSERT INTO public.stock_movements (
        variant_id,
        batch_id,
        type,
        qty,
        reason,
        ref_type,
        ref_id
    )

    SELECT
        a.variant_id,
        a.batch_id,
        m.tipo,
        a.cantidad::integer,
        m.motivo || NEW.code,
        'order',
        NEW.id

    FROM (
        SELECT
            variant_id,
            batch_id,
            SUM(qty) AS cantidad

        FROM public.order_items

        WHERE order_id = NEW.id
        AND batch_id IS NOT NULL

        GROUP BY variant_id, batch_id
    ) a

    CROSS JOIN (
        VALUES
            (
                'liberacion',
                'Cierre reserva por entrega '
            ),
            (
                'salida',
                'Salida definitiva '
            )
    ) AS m(tipo, motivo);

    -- No descontar nuevamente qty_available

    RETURN NEW;

END;
$function$;

create or replace view items_pedido as
select i.id, i.order_id, o.code, i.product_name, i.variant_label, i.unit_price, i.qty, i.line_total, i.batch_id,
       i.sale_mode, i.qty_produced, i.units_per_pack_snapshot as piezas, i.ready_from, i.ready_until,
       i.pedido_at, i.entregado_at, b.id as proveedor_id, coalesce(b.name, 'Elixir Natural') as proveedor,
       coalesce(b.semanal, false) as semanal,
       (coalesce(b.entrega_directa, false) and o.delivery_method = 'entrega') as directo,
       coalesce(b.entrega_directa, false) as por_pedido,
       (i.batch_id is null and i.sale_mode in ('make_to_order', 'scheduled', 'hybrid')) as se_elabora,
       (i.entregado_at is null and o.channel <> 'mostrador' and o.status not in ('entregado', 'cancelado') and case
          when i.batch_id is null and i.sale_mode in ('make_to_order', 'scheduled', 'hybrid') then i.qty_produced < i.qty
          else coalesce(b.semanal, false) and i.llego_at is null end) as falta,
       case when i.sale_mode = 'scheduled' or coalesce(b.semanal, false) then coalesce(i.production_date, (
          select c.production_date from production_schedules s,
            lateral public.proximo_ciclo_produccion(s.production_weekday, s.cutoff_days_before, s.cutoff_time, coalesce(o.confirmed_at, now())) c
          where s.active order by s.id limit 1)) end as llega
from order_items i
join orders o on o.id = i.order_id
join variants v on v.id = i.variant_id
join products p on p.id = v.product_id
left join brands b on b.id = p.brand_id;

commit;
