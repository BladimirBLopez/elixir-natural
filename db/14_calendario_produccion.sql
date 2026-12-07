BEGIN;

SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '20s';

-- Calendarios reutilizables de produccion

CREATE TABLE public.production_schedules (
    id serial PRIMARY KEY,
    code text NOT NULL UNIQUE,
    name text NOT NULL,

    production_weekday integer NOT NULL
        CHECK (production_weekday BETWEEN 1 AND 7),

    cutoff_days_before integer
        CHECK (cutoff_days_before BETWEEN 0 AND 6),

    cutoff_time time,

    active boolean NOT NULL DEFAULT false,

    created_at timestamptz NOT NULL DEFAULT now(),

    CHECK (
        (cutoff_days_before IS NULL
         AND cutoff_time IS NULL)
        OR
        (cutoff_days_before IS NOT NULL
         AND cutoff_time IS NOT NULL)
    ),

    CHECK (
        NOT active OR (
            cutoff_days_before IS NOT NULL
            AND cutoff_time IS NOT NULL
        )
    )
);

-- Relacionar productos con su calendario

ALTER TABLE public.products
ADD COLUMN production_schedule_id integer
REFERENCES public.production_schedules(id);

-- Registrar calendario semanal de panaderia.
-- El horario de cierre queda pendiente.

INSERT INTO public.production_schedules (
    code,
    name,
    production_weekday
)
VALUES (
    'panaderia-semanal',
    'Panaderia artesanal - Aguarrica',
    6
);

-- Vincular los cinco productos semanales

DO $$
DECLARE
    cantidad integer;
BEGIN

    UPDATE public.products
    SET production_schedule_id = (
        SELECT id
        FROM public.production_schedules
        WHERE code = 'panaderia-semanal'
    )
    WHERE id IN (12, 13, 14, 15, 17)
    AND sale_mode = 'scheduled';

    GET DIAGNOSTICS cantidad = ROW_COUNT;

    IF cantidad <> 5 THEN
        RAISE EXCEPTION
            'Revisar productos semanales';
    END IF;

END;
$$;

-- Motor de calculo del proximo ciclo.
-- Utiliza siempre el horario de Bolivia.

CREATE FUNCTION public.proximo_ciclo_produccion(
    p_weekday integer,
    p_cutoff_days integer,
    p_cutoff_time time,
    p_reference timestamptz
)
RETURNS TABLE (
    production_date date,
    closes_at timestamptz
)
LANGUAGE sql
STABLE
STRICT
AS $$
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
$$;

-- Pruebas automaticas antes de confirmar.
-- Viernes 18:00 es solo un horario de prueba.

DO $$
DECLARE
    resultado date;
BEGIN

    -- Antes del cierre

    SELECT production_date INTO resultado
    FROM public.proximo_ciclo_produccion(
        6, 1, '18:00',
        '2026-12-11 17:59:00-04'
    );

    IF resultado IS DISTINCT FROM
        DATE '2026-12-12' THEN
        RAISE EXCEPTION 'Error antes del cierre';
    END IF;

    -- Exactamente al cierre

    SELECT production_date INTO resultado
    FROM public.proximo_ciclo_produccion(
        6, 1, '18:00',
        '2026-12-11 18:00:00-04'
    );

    IF resultado IS DISTINCT FROM
        DATE '2026-12-19' THEN
        RAISE EXCEPTION 'Error en hora de cierre';
    END IF;

    -- Cambio automatico de semana

    SELECT production_date INTO resultado
    FROM public.proximo_ciclo_produccion(
        6, 1, '18:00',
        '2026-12-12 10:00:00-04'
    );

    IF resultado IS DISTINCT FROM
        DATE '2026-12-19' THEN
        RAISE EXCEPTION 'Error de siguiente ciclo';
    END IF;

END;
$$;

COMMIT;
