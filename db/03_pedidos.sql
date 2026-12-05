-- db/03: orden de productos, clientes, pedidos y pagos
-- No borra nada. Seguro de correr una sola vez.

alter table products add column if not exists sort_order int not null default 0;

update products set sort_order = 10 where id = 1;
update products set sort_order = 20 where id = 4;
update products set sort_order = 30 where id = 3;
update products set sort_order = 40 where id = 5;
update products set sort_order = 50 where id = 2;

create table if not exists customers (
  id serial primary key,
  user_id int references users(id),
  name text not null,
  phone text not null,
  email text,
  address text,
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists customers_phone_idx on customers (phone);

create sequence if not exists order_seq start 1;

create table if not exists orders (
  id serial primary key,
  code text not null unique default ('PED-' || lpad(nextval('order_seq')::text, 4, '0')),
  customer_id int not null references customers(id),
  status text not null default 'pendiente' check (status in ('pendiente','confirmado','preparando','enviado','entregado','cancelado')),
  delivery_method text not null default 'entrega' check (delivery_method in ('entrega','recojo')),
  delivery_address text,
  subtotal numeric(10,2) not null default 0 check (subtotal >= 0),
  discount_total numeric(10,2) not null default 0 check (discount_total >= 0),
  total numeric(10,2) not null default 0 check (total >= 0),
  notes text,
  cancel_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_customer_idx on orders (customer_id);
create index if not exists orders_status_idx on orders (status, created_at);

create table if not exists order_items (
  id bigserial primary key,
  order_id int not null references orders(id),
  variant_id int not null references variants(id),
  batch_id int references batches(id),
  product_name text not null,
  variant_label text not null,
  unit_price numeric(10,2) not null check (unit_price >= 0),
  qty int not null check (qty > 0),
  line_total numeric(10,2) not null check (line_total >= 0)
);
create index if not exists order_items_order_idx on order_items (order_id);

create table if not exists payments (
  id serial primary key,
  order_id int not null references orders(id),
  method text not null check (method in ('qr','transferencia','efectivo')),
  amount numeric(10,2) not null check (amount >= 0),
  status text not null default 'pendiente' check (status in ('pendiente','verificado','rechazado','reembolsado')),
  reference text,
  verified_by int references users(id),
  verified_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists payments_order_idx on payments (order_id);
