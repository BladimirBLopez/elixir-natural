-- Dos personas con el mismo celular ya no comparten nombre: se busca por celular y nombre
do $mig$
declare
  d text := pg_get_functiondef('public.crear_pedido_v2(text,text,text,text,text,text,jsonb,date)'::regprocedure);
  viejo text := 'from customers where phone = trim(p_phone) order by id limit 1;';
  nuevo text := 'from customers where phone = trim(p_phone) and lower(trim(name)) = lower(trim(p_name)) order by id limit 1;';
begin
  if position(nuevo in d) > 0 then return; end if;
  if length(d) - length(replace(d, viejo, '')) <> length(viejo) then
    raise exception 'FUNCION_DISTINTA';
  end if;
  execute replace(d, viejo, nuevo);
end $mig$;
