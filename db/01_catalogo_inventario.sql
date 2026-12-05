create table if not exists users (
  id serial primary key,
  email text not null unique,
  name text not null,
  phone text,
  password_hash text not null,
  role text not null default 'customer' check (role in ('admin','staff','customer')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists categories (
  id serial primary key,
  name text not null,
  slug text not null unique
);

create table if not exists products (
  id serial primary key,
  category_id int references categories(id),
  name text not null,
  slug text not null unique,
  description text,
  image_url text,
  requires_cold_chain boolean not null default false,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_at timestamptz not null default now()
);

create table if not exists variants (
  id serial primary key,
  product_id int not null references products(id) on delete cascade,
  label text not null,
  sku text not null unique,
  price numeric(10,2) not null check (price >= 0),
  cost numeric(10,2) not null default 0 check (cost >= 0),
  min_stock int not null default 0,
  active boolean not null default true
);

create table if not exists batches (
  id serial primary key,
  variant_id int not null references variants(id),
  batch_code text not null,
  produced_on date,
  expires_on date,
  qty_initial int not null check (qty_initial >= 0),
  qty_available int not null check (qty_available >= 0),
  storage_notes text,
  status text not null default 'active' check (status in ('active','depleted','expired','blocked')),
  created_at timestamptz not null default now(),
  unique (variant_id, batch_code)
);

create table if not exists stock_movements (
  id bigserial primary key,
  variant_id int not null references variants(id),
  batch_id int references batches(id),
  type text not null check (type in ('entrada','salida','ajuste','merma','reserva','liberacion')),
  qty int not null,
  reason text,
  ref_type text,
  ref_id int,
  user_id int references users(id),
  created_at timestamptz not null default now()
);

create table if not exists settings (
  key text primary key,
  value text,
  updated_at timestamptz not null default now()
);

create table if not exists audit_log (
  id bigserial primary key,
  user_id int references users(id),
  action text not null,
  entity text not null,
  entity_id text,
  detail jsonb,
  created_at timestamptz not null default now()
);

insert into categories (name, slug) values
  ('Probióticos','probioticos'),
  ('Miel y derivados','miel-y-derivados'),
  ('Café','cafe')
on conflict (slug) do nothing;

insert into products (category_id, name, slug, description, requires_cold_chain, status)
select c.id, v.name, v.slug, v.descr, v.cold, 'published'
from (values
  ('probioticos','Kéfir de leche','kefir-de-leche','Kéfir de leche natural.',true),
  ('miel-y-derivados','Miel natural','miel-natural','Miel natural de abeja.',false),
  ('miel-y-derivados','Propóleo en spray','propoleo-en-spray','Propóleo en spray.',false),
  ('cafe','Café','cafe','Café en grano o molido.',false),
  ('miel-y-derivados','Crema de miel','crema-de-miel','Crema de miel.',false)
) as v(cat, name, slug, descr, cold)
join categories c on c.slug = v.cat
on conflict (slug) do nothing;

insert into variants (product_id, label, sku, price)
select p.id, v.label, v.sku, v.price
from (values
  ('kefir-de-leche','1 litro','KEF-1L',50),
  ('miel-natural','500 g','MIE-500',35),
  ('miel-natural','1 kg','MIE-1K',70),
  ('propoleo-en-spray','Unidad','PRO-SPR',25),
  ('cafe','Grano 250 g','CAF-G250',50),
  ('cafe','Molido 250 g','CAF-M250',50),
  ('crema-de-miel','200 g','CRM-200',30)
) as v(slug, label, sku, price)
join products p on p.slug = v.slug
on conflict (sku) do nothing;
