-- 15_integridad_comercial.sql
-- Exportado de Neon (estado real). Solo create or replace; no destructivo.
-- Depende de 01..14.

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

    SELECT id, code, status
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

        IF NOT EXISTS (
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

CREATE OR REPLACE FUNCTION public.finalizar_reserva_pedido()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN

    IF NEW.channel IS DISTINCT FROM 'web' THEN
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

CREATE OR REPLACE FUNCTION public.planificar_confirmacion_pedido()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN

    NEW.confirmed_at := COALESCE(
        NEW.confirmed_at,
        now()
    );

    -- Elaboracion por encargo y modalidad mixta

    UPDATE public.order_items
    SET
        ready_from =
            NEW.confirmed_at +
            make_interval(
                hours => lead_hours_snapshot
            ),

        ready_until =
            CASE
                WHEN lead_hours_max_snapshot IS NOT NULL
                THEN NEW.confirmed_at +
                    make_interval(
                        hours => lead_hours_max_snapshot
                    )
                ELSE NULL
            END

    WHERE order_id = NEW.id
    AND batch_id IS NULL
    AND sale_mode IN (
        'make_to_order',
        'hybrid'
    )
    AND lead_hours_snapshot IS NOT NULL;

    -- Produccion semanal automatica

    UPDATE public.order_items oi
    SET production_date = (
        SELECT c.production_date
        FROM public.proximo_ciclo_produccion(
            oi.production_weekday_snapshot,
            oi.cutoff_days_snapshot,
            oi.cutoff_time_snapshot,
            NEW.confirmed_at
        ) c
    )
    WHERE oi.order_id = NEW.id
    AND oi.sale_mode = 'scheduled'
    AND oi.batch_id IS NULL
    AND oi.production_schedule_id IS NOT NULL
    AND oi.production_date IS NULL;

    RETURN NEW;

END;
$function$;

CREATE OR REPLACE FUNCTION public.registrar_produccion(p_code text, p_item bigint, p_esperado integer, p_total_producido integer, p_user integer)
 RETURNS jsonb
 LANGUAGE plpgsql
AS $function$
DECLARE
    o record;
    it record;
BEGIN

    -- Validar responsable

    IF p_user IS NULL THEN
        RAISE EXCEPTION 'USUARIO_INVALIDO';
    END IF;

    -- Bloquear pedido durante la operacion

    SELECT id, code, status
    INTO o
    FROM public.orders
    WHERE code = p_code
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'PEDIDO_NO_EXISTE';
    END IF;

    IF o.status NOT IN (
        'confirmado', 'preparando'
    ) THEN
        RAISE EXCEPTION 'PRODUCCION_NO_PERMITIDA';
    END IF;

    -- Bloquear linea del pedido

    SELECT *
    INTO it
    FROM public.order_items
    WHERE id = p_item
    AND order_id = o.id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'LINEA_NO_EXISTE';
    END IF;

    -- Solamente productos que requieren elaboracion

    IF it.batch_id IS NOT NULL
       OR it.sale_mode IS NULL
       OR it.sale_mode NOT IN (
           'make_to_order',
           'scheduled',
           'hybrid'
       )
    THEN
        RAISE EXCEPTION 'NO_REQUIERE_PRODUCCION';
    END IF;

    -- Verificar planificacion

    IF it.sale_mode = 'scheduled'
       AND it.production_date IS NULL
    THEN
        RAISE EXCEPTION 'FALTA_PLANIFICACION';
    END IF;

    IF it.sale_mode IN (
        'make_to_order', 'hybrid'
    )
       AND it.ready_from IS NULL
    THEN
        RAISE EXCEPTION 'FALTA_PLANIFICACION';
    END IF;

    -- Evitar modificaciones simultaneas

    IF p_esperado IS DISTINCT FROM
       it.qty_produced
    THEN
        RAISE EXCEPTION 'PRODUCCION_MODIFICADA';
    END IF;

    -- Validar cantidad producida

    IF p_total_producido IS NULL
       OR p_total_producido <= it.qty_produced
       OR p_total_producido > it.qty
    THEN
        RAISE EXCEPTION 'CANTIDAD_PRODUCCION_INVALIDA';
    END IF;

    -- Registrar avance

    UPDATE public.order_items
    SET
        qty_produced = p_total_producido,

        produced_at = CASE
            WHEN p_total_producido = qty
                THEN now()
            ELSE NULL
        END

    WHERE id = it.id;

    -- Registrar trazabilidad

    INSERT INTO public.audit_log (
        user_id,
        action,
        entity,
        entity_id,
        detail
    )
    VALUES (
        p_user,
        'registrar_produccion',
        'orders',
        o.code,
        jsonb_build_object(
            'item_id', it.id,
            'producto', it.product_name,
            'cantidad_solicitada', it.qty,
            'produccion_anterior', it.qty_produced,
            'produccion_actual', p_total_producido,
            'avance',
                p_total_producido - it.qty_produced
        )
    );

    RETURN jsonb_build_object(
        'ok', true,
        'item_id', it.id,
        'solicitado', it.qty,
        'producido', p_total_producido,
        'pendiente',
            it.qty - p_total_producido,
        'completo',
            p_total_producido = it.qty
    );

END;
$function$;

CREATE OR REPLACE FUNCTION public.crear_pedido_v2(p_name text, p_phone text, p_email text, p_address text, p_method text, p_notes text, p_items jsonb, p_fecha date)
 RETURNS jsonb
 LANGUAGE plpgsql
AS $function$
declare
  v_customer int;
  v_order int;
  v_code text;
  v_total numeric(10,2) := 0;
  v_need int;
    v_schedule_id integer;
    v_schedule_day integer;
    v_cutoff_days integer;
    v_cutoff_time time;
  v_take int;
  v_today date := (now() at time zone 'America/La_Paz')::date;
  v_hay_pp boolean := false;
  v_max_lead int := 0;
  v_min date;
  v_fecha date := p_fecha;
  it record;
  vr record;
  b record;
begin
  if coalesce(trim(p_name), '') = '' or coalesce(trim(p_phone), '') = '' then
    raise exception 'DATOS_CLIENTE';
  end if;
  if p_method not in ('entrega', 'recojo') then
    raise exception 'METODO_ENTREGA';
  end if;
  if p_method = 'entrega' and coalesce(trim(p_address), '') = '' then
    raise exception 'FALTA_DIRECCION';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'CARRITO_VACIO';
  end if;
  if p_fecha is not null and (p_fecha < v_today or p_fecha > v_today + 60) then
    raise exception 'FECHA_INVALIDA';
  end if;

  select id into v_customer from customers where phone = trim(p_phone) order by id limit 1;
  if v_customer is null then
    insert into customers (name, phone, email, address)
    values (trim(p_name), trim(p_phone), nullif(trim(p_email), ''), nullif(trim(p_address), ''))
    returning id into v_customer;
  else
    update customers
    set name = trim(p_name),
        email = coalesce(nullif(trim(p_email), ''), email),
        address = coalesce(nullif(trim(p_address), ''), address)
    where id = v_customer;
  end if;

  insert into orders (customer_id, delivery_method, delivery_address, notes)
  values (v_customer, p_method, nullif(trim(p_address), ''), nullif(trim(p_notes), ''))
  returning id, code into v_order, v_code;

  for it in
    select (e->>'id')::int as variant_id, coalesce(sum((e->>'qty')::int), 0)::int as qty
    from jsonb_array_elements(p_items) e
    group by 1
    order by 1
  loop
    if it.qty < 1 or it.qty > 50 then
      raise exception 'CANTIDAD';
    end if;

    select v.id, v.label, v.price, p.name as pname, p.por_pedido, p.lead_hours,
        coalesce(
            p.sale_mode,
            CASE WHEN p.por_pedido
                THEN 'hybrid'
                ELSE 'stock'
            END
        ) AS sale_mode,
        p.production_schedule_id, p.lead_hours_max, v.units_per_pack into vr
    from variants v join products p on p.id = v.product_id
    where v.id = it.variant_id and v.active and p.status = 'published';
    if not found then
      raise exception 'VARIANTE_INVALIDA:%', it.variant_id;
    end if;


    v_schedule_id := NULL;
    v_schedule_day := NULL;
    v_cutoff_days := NULL;
    v_cutoff_time := NULL;

    IF vr.sale_mode = 'scheduled' THEN

        SELECT
            id,
            production_weekday,
            cutoff_days_before,
            cutoff_time
        INTO
            v_schedule_id,
            v_schedule_day,
            v_cutoff_days,
            v_cutoff_time
        FROM public.production_schedules
        WHERE id = vr.production_schedule_id
        AND active = true
        FOR SHARE;

        IF NOT FOUND THEN
            RAISE EXCEPTION
                'CALENDARIO_INACTIVO:%',
                it.variant_id;
        END IF;

    END IF;

    v_need := it.qty;

    -- MODALIDADES_COMERCIALES_V1
    IF vr.sale_mode IN ('stock', 'hybrid') THEN
    for b in
      select id, qty_available from batches
      where variant_id = it.variant_id and status = 'active' and qty_available > 0
        and (expires_on is null or expires_on >= greatest(v_today, coalesce(p_fecha, v_today)))
      order by expires_on nulls last, id
      for update
    loop
      exit when v_need = 0;
      v_take := least(v_need, b.qty_available);

      update batches
      set qty_available = qty_available - v_take,
          status = case when qty_available - v_take = 0 then 'depleted' else status end
      where id = b.id;

      insert into order_items (order_id, variant_id, batch_id, product_name, variant_label, unit_price, qty, line_total, sale_mode, lead_hours_snapshot,
        lead_hours_max_snapshot,
        production_schedule_id,
        production_weekday_snapshot,
        cutoff_days_snapshot,
        cutoff_time_snapshot, units_per_pack_snapshot)
      values (v_order, vr.id, b.id, vr.pname, vr.label, vr.price, v_take, vr.price * v_take, vr.sale_mode,
        vr.lead_hours,
        vr.lead_hours_max,
        v_schedule_id,
        v_schedule_day,
        v_cutoff_days,
        v_cutoff_time, vr.units_per_pack);

      insert into stock_movements (variant_id, batch_id, type, qty, reason, ref_type, ref_id)
      values (vr.id, b.id, 'reserva', v_take, 'Reserva ' || v_code, 'order', v_order);

      v_total := v_total + vr.price * v_take;
      v_need := v_need - v_take;
    end loop;
    END IF;

    if v_need > 0 then
      if vr.sale_mode NOT IN (
          'make_to_order',
          'scheduled',
          'hybrid'
      ) then
        raise exception 'SIN_STOCK:%', it.variant_id;
      end if;
      v_hay_pp := true;
      IF vr.sale_mode <> 'scheduled' THEN
          v_max_lead := greatest(
              v_max_lead,
              vr.lead_hours
          );
      END IF;
      insert into order_items (order_id, variant_id, batch_id, product_name, variant_label, unit_price, qty, line_total, sale_mode, lead_hours_snapshot,
        lead_hours_max_snapshot,
        production_schedule_id,
        production_weekday_snapshot,
        cutoff_days_snapshot,
        cutoff_time_snapshot, units_per_pack_snapshot)
      values (v_order, vr.id, null, vr.pname, vr.label, vr.price, v_need, vr.price * v_need, vr.sale_mode,
        vr.lead_hours,
        vr.lead_hours_max,
        v_schedule_id,
        v_schedule_day,
        v_cutoff_days,
        v_cutoff_time, vr.units_per_pack);
      v_total := v_total + vr.price * v_need;
    end if;
  end loop;

  if v_max_lead > 0 then
    v_min := ((now() at time zone 'America/La_Paz') + make_interval(hours => v_max_lead))::date;
    if v_fecha is not null and v_fecha < v_min then
      raise exception 'FECHA_MUY_PRONTA:%', v_min;
    end if;
  end if;

  update orders set subtotal = v_total, total = v_total, delivery_date = v_fecha, updated_at = now() where id = v_order;

  return jsonb_build_object('id', v_order, 'code', v_code, 'total', v_total, 'fecha', v_fecha, 'por_encargo', v_hay_pp);
end;
$function$;

CREATE OR REPLACE FUNCTION public.cancelar_pedido(p_code text, p_motivo text, p_user integer)
 RETURNS jsonb
 LANGUAGE plpgsql
AS $function$
declare
  o record;
  it record;
begin
  if coalesce(trim(p_motivo), '') = '' then
    raise exception 'FALTA_MOTIVO';
  end if;

  select id, code, status into o from orders where code = p_code for update;
  if not found then
    raise exception 'PEDIDO_NO_EXISTE';
  end if;
  if o.status not in ('pendiente', 'confirmado', 'preparando') then
    raise exception 'ESTADO_NO_CANCELABLE:%', o.status;
  end if;


    IF EXISTS (
        SELECT 1
        FROM public.payments
        WHERE order_id = o.id
        AND status = 'verificado'
    ) THEN
        RAISE EXCEPTION 'PEDIDO_COBRADO';
    END IF;

  for it in
    select variant_id, batch_id, qty from order_items where order_id = o.id and batch_id is not null
  loop
    update batches
    set qty_available = qty_available + it.qty,
        
        status = CASE
            WHEN status = 'blocked'
                THEN 'blocked'

            WHEN status = 'expired'
                OR expires_on <
                    (now() AT TIME ZONE 'America/La_Paz')::date
                THEN 'expired'

            WHEN status = 'depleted'
                THEN 'active'

            ELSE status
        END

    where id = it.batch_id;

    insert into stock_movements (variant_id, batch_id, type, qty, reason, ref_type, ref_id, user_id)
    values (it.variant_id, it.batch_id, 'liberacion', it.qty, 'Cancelado ' || o.code, 'order', o.id, p_user);
  end loop;

  update payments set status = 'rechazado', notes = coalesce(notes || ' | ', '') || 'Pedido cancelado'
  where order_id = o.id and status = 'pendiente';

  update orders
  set status = 'cancelado', cancel_reason = trim(p_motivo), updated_at = now()
  where id = o.id;

  insert into audit_log (user_id, action, entity, entity_id, detail)
  values (p_user, 'cancelar_pedido', 'orders', o.code, 
        jsonb_build_object(
            'motivo', trim(p_motivo),

            'produccion_sin_reintegrar',
            COALESCE(
                (
                    SELECT jsonb_agg(
                        jsonb_build_object(
                            'item_id', oi.id,
                            'producto', oi.product_name,
                            'presentacion', oi.variant_label,
                            'cantidad', oi.qty_produced
                        )
                        ORDER BY oi.id
                    )
                    FROM public.order_items oi
                    WHERE oi.order_id = o.id
                    AND oi.batch_id IS NULL
                    AND oi.qty_produced > 0
                ),
                '[]'::jsonb
            )
        )
);

  return jsonb_build_object('code', o.code, 'status', 'cancelado');
end;
$function$;

CREATE OR REPLACE FUNCTION public.registrar_pago(p_code text, p_metodo text, p_ref text, p_user integer)
 RETURNS jsonb
 LANGUAGE plpgsql
AS $function$
DECLARE
    o record;
    v_pay integer;
BEGIN

    IF coalesce(p_metodo, '') NOT IN (
        'transferencia', 'efectivo'
    ) THEN
        RAISE EXCEPTION 'METODO_INVALIDO';
    END IF;

    SELECT *
    INTO o
    FROM public.orders
    WHERE code = p_code
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'PEDIDO_NO_EXISTE';
    END IF;

    IF o.status = 'cancelado' THEN
        RAISE EXCEPTION 'PEDIDO_CANCELADO';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.payments
        WHERE order_id = o.id
        AND status = 'verificado'
    ) THEN
        RAISE EXCEPTION 'YA_PAGADO';
    END IF;

    INSERT INTO public.payments (
        order_id,
        method,
        amount,
        status,
        reference,
        verified_by,
        verified_at
    )
    VALUES (
        o.id,
        p_metodo,
        o.total,
        'verificado',
        nullif(trim(p_ref), ''),
        p_user,
        now()
    )
    RETURNING id INTO v_pay;

    UPDATE public.orders
    SET status = 'preparando',
        updated_at = now()
    WHERE id = o.id
    AND status IN ('pendiente', 'confirmado');

    INSERT INTO public.audit_log (
        user_id,
        action,
        entity,
        entity_id,
        detail
    )
    VALUES (
        p_user,
        'registrar_pago',
        'orders',
        o.code,
        jsonb_build_object(
            'monto', o.total,
            'metodo', p_metodo,
            'referencia', nullif(trim(p_ref), '')
        )
    );

    RETURN jsonb_build_object(
        'id', v_pay,
        'monto', o.total
    );

END;
$function$;

CREATE OR REPLACE FUNCTION public.reembolsar_pago(p_payment integer, p_motivo text, p_user integer)
 RETURNS jsonb
 LANGUAGE plpgsql
AS $function$
DECLARE
    p record;
    v_order integer;
BEGIN

    IF coalesce(trim(p_motivo), '') = '' THEN
        RAISE EXCEPTION 'MOTIVO_OBLIGATORIO';
    END IF;

    SELECT order_id
    INTO v_order
    FROM public.payments
    WHERE id = p_payment;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'PAGO_NO_EXISTE';
    END IF;

    -- Bloquear primero el pedido

    PERFORM 1
    FROM public.orders
    WHERE id = v_order
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'PEDIDO_NO_EXISTE';
    END IF;

    -- Despues bloquear el pago

    SELECT *
    INTO p
    FROM public.payments
    WHERE id = p_payment
    AND order_id = v_order
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'PAGO_NO_EXISTE';
    END IF;

    IF p.status <> 'verificado' THEN
        RAISE EXCEPTION 'PAGO_NO_VERIFICADO';
    END IF;

    UPDATE public.payments
    SET
        status = 'reembolsado',
        notes = coalesce(notes || ' | ', '')
            || 'Reembolso: '
            || trim(p_motivo)
    WHERE id = p_payment;

    INSERT INTO public.audit_log (
        user_id,
        action,
        entity,
        entity_id,
        detail
    )
    VALUES (
        p_user,
        'reembolsar_pago',
        'payments',
        p_payment::text,
        jsonb_build_object(
            'motivo', trim(p_motivo),
            'monto', p.amount
        )
    );

    RETURN jsonb_build_object(
        'id', p_payment,
        'reembolsado', true
    );

END;
$function$;

CREATE OR REPLACE FUNCTION public.crear_venta_mostrador(p_items jsonb, p_pago text, p_user integer, p_nota text)
 RETURNS jsonb
 LANGUAGE plpgsql
AS $function$
declare
  v_customer int;
  v_order int;
  v_code text;
  v_total numeric(10,2) := 0;
  v_need int;
  v_take int;
  v_today date := (now() at time zone 'America/La_Paz')::date;
  it record;
  vr record;
  b record;
begin
  if p_pago not in ('efectivo', 'qr', 'transferencia') then
    raise exception 'METODO_PAGO';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'CARRITO_VACIO';
  end if;

  select id into v_customer from customers where phone = 'MOSTRADOR' limit 1;
  if v_customer is null then
    insert into customers (name, phone) values ('Venta en mostrador', 'MOSTRADOR') returning id into v_customer;
  end if;

  insert into orders (customer_id, status, delivery_method, channel, notes)
  values (v_customer, 'entregado', 'recojo', 'mostrador', nullif(trim(p_nota), ''))
  returning id, code into v_order, v_code;

  for it in
    select (e->>'id')::int as variant_id, coalesce(sum((e->>'qty')::int), 0)::int as qty
    from jsonb_array_elements(p_items) e
    group by 1
    order by 1
  loop
    if it.qty < 1 or it.qty > 500 then
      raise exception 'CANTIDAD';
    end if;

    select v.id, v.label, v.price, p.name as pname, v.units_per_pack into vr
    from variants v join products p on p.id = v.product_id
    where v.id = it.variant_id and v.active and p.status = 'published';
    if not found then
      raise exception 'VARIANTE_INVALIDA:%', it.variant_id;
    end if;

    v_need := it.qty;
    for b in
      select id, qty_available from batches
      where variant_id = it.variant_id and status = 'active' and qty_available > 0
        and (expires_on is null or expires_on >= v_today)
      order by expires_on nulls last, id
      for update
    loop
      exit when v_need = 0;
      v_take := least(v_need, b.qty_available);

      update batches
      set qty_available = qty_available - v_take,
          status = case when qty_available - v_take = 0 then 'depleted' else status end
      where id = b.id;

      insert into order_items (order_id, variant_id, batch_id, product_name, variant_label, unit_price, qty, line_total, units_per_pack_snapshot)
      values (v_order, vr.id, b.id, vr.pname, vr.label, vr.price, v_take, vr.price * v_take, vr.units_per_pack);

      insert into stock_movements (variant_id, batch_id, type, qty, reason, ref_type, ref_id, user_id)
      values (vr.id, b.id, 'salida', v_take, 'Venta mostrador ' || v_code, 'order', v_order, p_user);

      v_total := v_total + vr.price * v_take;
      v_need := v_need - v_take;
    end loop;

    if v_need > 0 then
      raise exception 'SIN_STOCK:%', it.variant_id;
    end if;
  end loop;

  update orders set subtotal = v_total, total = v_total, updated_at = now() where id = v_order;

  insert into payments (order_id, method, amount, status, verified_by, verified_at)
  values (v_order, p_pago, v_total, 'verificado', p_user, now());

  insert into audit_log (user_id, action, entity, entity_id, detail)
  values (p_user, 'venta_mostrador', 'orders', v_code, jsonb_build_object('total', v_total, 'pago', p_pago));

  return jsonb_build_object('id', v_order, 'code', v_code, 'total', v_total);
end;
$function$;

CREATE OR REPLACE FUNCTION public.registrar_compra(p_supplier integer, p_notes text, p_user integer, p_items jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
AS $function$
declare
  v_purchase int;
  v_total numeric(10,2) := 0;
  v_batch int;
  it record;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'COMPRA_VACIA';
  end if;

  insert into purchases (supplier_id, notes, user_id)
  values (p_supplier, nullif(trim(p_notes), ''), p_user)
  returning id into v_purchase;

  for it in
    select (e->>'variant_id')::int as variant_id,
           trim(e->>'codigo') as codigo,
           (e->>'qty')::int as qty,
           (e->>'costo')::numeric(10,2) as costo,
           nullif(e->>'vence', '')::date as vence
    from jsonb_array_elements(p_items) e
  loop
    if it.qty < 1 or it.costo < 0 or coalesce(it.codigo, '') = '' then
      raise exception 'ITEM_INVALIDO';
    end if;
    if not exists (select 1 from variants where id = it.variant_id and active) then
      raise exception 'VARIANTE_INVALIDA:%', it.variant_id;
    end if;

    insert into batches (variant_id, batch_code, produced_on, expires_on, qty_initial, qty_available, storage_notes)
    values (it.variant_id, it.codigo, current_date, it.vence, it.qty, it.qty, 'Compra ' || v_purchase)
    returning id into v_batch;

    insert into purchase_items (purchase_id, variant_id, batch_id, qty, unit_cost)
    values (v_purchase, it.variant_id, v_batch, it.qty, it.costo);

    insert into stock_movements (variant_id, batch_id, type, qty, reason, ref_type, ref_id, user_id)
    values (it.variant_id, v_batch, 'entrada', it.qty, 'Compra ' || v_purchase, 'purchase', v_purchase, p_user);

    update variants set cost = it.costo where id = it.variant_id;

    v_total := v_total + it.qty * it.costo;
  end loop;

  update purchases set total = v_total where id = v_purchase;

  insert into audit_log (user_id, action, entity, entity_id, detail)
  values (p_user, 'registrar_compra', 'purchases', v_purchase::text, jsonb_build_object('total', v_total));

  return jsonb_build_object('id', v_purchase, 'total', v_total);
end;
$function$;

CREATE OR REPLACE FUNCTION public.anular_compra(p_purchase integer, p_motivo text, p_user integer)
 RETURNS jsonb
 LANGUAGE plpgsql
AS $function$
declare
  p record;
  it record;
  b record;
begin
  if coalesce(trim(p_motivo), '') = '' then
    raise exception 'MOTIVO_OBLIGATORIO';
  end if;

  select * into p from purchases where id = p_purchase for update;
  if not found then
    raise exception 'COMPRA_NO_EXISTE';
  end if;
  if p.voided_at is not null then
    raise exception 'YA_ANULADA';
  end if;

  -- primero revisar todos los lotes; si uno se vendio, no se toca nada
  for it in select * from purchase_items where purchase_id = p_purchase loop
    select * into b from batches where id = it.batch_id for update;
    if not found or b.qty_available <> b.qty_initial then
      raise exception 'COMPRA_CON_VENTAS';
    end if;
  end loop;

  for it in select * from purchase_items where purchase_id = p_purchase loop
    update batches set qty_available = 0, status = 'blocked' where id = it.batch_id;
    insert into stock_movements (variant_id, batch_id, type, qty, reason, ref_type, ref_id, user_id)
    values (it.variant_id, it.batch_id, 'salida', it.qty, 'Anulacion compra ' || p_purchase, 'purchase', p_purchase, p_user);
  end loop;

  update purchases set voided_at = now(), void_reason = trim(p_motivo) where id = p_purchase;

  insert into audit_log (user_id, action, entity, entity_id, detail)
  values (p_user, 'anular_compra', 'purchases', p_purchase::text, jsonb_build_object('motivo', trim(p_motivo), 'total', p.total));

  return jsonb_build_object('id', p_purchase, 'anulada', true);
end;
$function$;

CREATE OR REPLACE FUNCTION public.proximo_ciclo_produccion(p_weekday integer, p_cutoff_days integer, p_cutoff_time time without time zone, p_reference timestamp with time zone)
 RETURNS TABLE(production_date date, closes_at timestamp with time zone)
 LANGUAGE sql
 STABLE STRICT
AS $function$
    WITH local_date AS (
        SELECT
            (p_reference AT TIME ZONE
             'America/La_Paz')::date AS hoy
        WHERE p_weekday BETWEEN 1 AND 7
        AND p_cutoff_days BETWEEN 0 AND 6
    ),
    candidate AS (
        SELECT hoy + (
            (
                p_weekday
                - extract(isodow FROM hoy)::integer
                + 7
            ) % 7
        ) AS dia
        FROM local_date
    ),
    next_cycle AS (
        SELECT
            CASE
                WHEN p_reference >= (
                    (dia - p_cutoff_days
                     + p_cutoff_time)
                    AT TIME ZONE 'America/La_Paz'
                )
                THEN dia + 7
                ELSE dia
            END AS dia
        FROM candidate
    )
    SELECT
        dia,
        (dia - p_cutoff_days + p_cutoff_time)
        AT TIME ZONE 'America/La_Paz'
    FROM next_cycle;
$function$;

drop trigger if exists orders_planificar_confirmacion on orders;
CREATE TRIGGER orders_planificar_confirmacion BEFORE UPDATE OF status ON public.orders FOR EACH ROW WHEN (((old.status = 'pendiente'::text) AND (new.status = ANY (ARRAY['confirmado'::text, 'preparando'::text])))) EXECUTE FUNCTION planificar_confirmacion_pedido();

drop trigger if exists orders_finalizar_reserva on orders;
CREATE TRIGGER orders_finalizar_reserva AFTER UPDATE OF status ON public.orders FOR EACH ROW WHEN (((old.status IS DISTINCT FROM new.status) AND (new.status = 'entregado'::text))) EXECUTE FUNCTION finalizar_reserva_pedido();

commit;
