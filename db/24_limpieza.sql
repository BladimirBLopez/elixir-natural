-- db/24: quita funciones y tabla que nadie usa. Ya ejecutado en Neon.
begin;
drop function public.crear_pedido(text, text, text, text, text, text, jsonb);
drop function public.registrar_compra(integer, text, integer, jsonb);
alter table public.categories drop column group_id;
drop table public.category_groups;
commit;
