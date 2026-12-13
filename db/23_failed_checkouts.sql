begin;

create table if not exists failed_checkouts (
  id            serial primary key,
  phone         text,
  name          text,
  error_code    text not null,
  error_message text,
  cart_json     jsonb,
  ip            text,
  created_at    timestamptz not null default now()
);

create index if not exists idx_failed_checkouts_created
  on failed_checkouts (created_at desc);

commit;
