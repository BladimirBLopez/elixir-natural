-- db/11: productos por pedido y fecha de entrega. Solo agrega columnas; no cambia nada existente.
alter table products add column if not exists por_pedido boolean not null default false;
alter table products add column if not exists lead_hours int not null default 24 check (lead_hours between 1 and 720);
alter table orders add column if not exists delivery_date date;
select table_name, column_name, data_type, column_default from information_schema.columns where (table_name = 'products' and column_name in ('por_pedido', 'lead_hours')) or (table_name = 'orders' and column_name = 'delivery_date') order by table_name, column_name;
