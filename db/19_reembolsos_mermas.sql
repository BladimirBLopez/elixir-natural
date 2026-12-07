BEGIN;

ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS refunded_at timestamptz;

CREATE OR REPLACE FUNCTION public.payments_marcar_reembolso()
RETURNS trigger LANGUAGE plpgsql AS $f$
BEGIN
  IF NEW.status = 'reembolsado'
     AND OLD.status IS DISTINCT FROM 'reembolsado' THEN
    NEW.refunded_at := COALESCE(NEW.refunded_at, now());
  END IF;
  RETURN NEW;
END;
$f$;

DROP TRIGGER IF EXISTS payments_marcar_reembolso ON public.payments;
CREATE TRIGGER payments_marcar_reembolso
  BEFORE UPDATE OF status ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.payments_marcar_reembolso();

CREATE OR REPLACE FUNCTION public.registrar_merma(
  p_batch bigint, p_qty integer, p_motivo text, p_user integer)
RETURNS jsonb LANGUAGE plpgsql AS $f$
DECLARE b record;
BEGIN
  IF p_qty IS NULL OR p_qty < 1 THEN
    RAISE EXCEPTION 'CANTIDAD_INVALIDA';
  END IF;
  IF coalesce(trim(p_motivo), '') = '' THEN
    RAISE EXCEPTION 'MOTIVO_OBLIGATORIO';
  END IF;
  SELECT * INTO b FROM public.batches WHERE id = p_batch FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'LOTE_NO_EXISTE';
  END IF;
  IF p_qty > b.qty_available THEN
    RAISE EXCEPTION 'MERMA_MAYOR_AL_STOCK';
  END IF;
  UPDATE public.batches
  SET qty_available = qty_available - p_qty,
      status = CASE WHEN qty_available - p_qty = 0 AND status = 'active'
                    THEN 'depleted' ELSE status END
  WHERE id = p_batch;
  INSERT INTO public.stock_movements
    (variant_id, batch_id, type, qty, reason, ref_type, ref_id, user_id)
  VALUES
    (b.variant_id, b.id, 'merma', p_qty, 'Merma: ' || trim(p_motivo),
     'batch', b.id, p_user);
  INSERT INTO public.audit_log (user_id, action, entity, entity_id, detail)
  VALUES (p_user, 'registrar_merma', 'batches', b.id::text,
    jsonb_build_object('cantidad', p_qty, 'motivo', trim(p_motivo),
                       'variant_id', b.variant_id));
  RETURN jsonb_build_object('lote', b.id, 'merma', p_qty,
                            'queda', b.qty_available - p_qty);
END;
$f$;

COMMIT;
