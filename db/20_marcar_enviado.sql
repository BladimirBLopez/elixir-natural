-- db/20: marcar pedido como enviado (solo entrega a domicilio). Aditivo, no cambia db/15.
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

  SELECT id, code, status, delivery_method INTO o FROM public.orders WHERE code = p_code FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'PEDIDO_NO_EXISTE'; END IF;
  IF o.status IS DISTINCT FROM 'preparando' THEN RAISE EXCEPTION 'ESTADO_NO_PERMITIDO'; END IF;
  IF o.delivery_method IS DISTINCT FROM 'entrega' THEN RAISE EXCEPTION 'SOLO_ENTREGA'; END IF;

  IF NOT EXISTS (SELECT 1 FROM public.payments WHERE order_id = o.id AND status = 'verificado') THEN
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
